#!/usr/bin/env node
/**
 * 换皮生成器：从 baseline/ 重新生成 packages/，幂等。
 * 每次运行都把 packages/ 删掉重建，所以永远不要在 packages/ 里手改代码 —— 手改会被抹掉。
 *
 * 用法：
 *   node scripts/rebrand.mjs            # 生成
 *   node scripts/rebrand.mjs --dry-run  # 只报告，不落盘
 *   node scripts/rebrand.mjs --report   # 生成后打印报告摘要
 *
 * 设计原则（为什么不是无脑全局替换）：
 *   1. 包名（package.json name / cordis.patch.yml name）必须带 scope，避免与官方 ds-bot 撞包。
 *   2. 源码里的插件标识（export const name）用连字符形式 mark-bot，不用 @mark/bot —— 因为它会
 *      出现在 CSS class、localStorage key、路由片段里，带 @ 和 / 进去会把样式和存储键弄坏。
 *   3. NOTICE / LICENSE 是 Apache-2.0 的合规义务，不替换，只在 NOTICE 追加「已修改」声明。
 *   4. 数据目录 join(dshHome,'bot') 必须改成自己的，否则新旧两版写同一份 state.json 会互相覆盖。
 */
import {
  readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync,
} from 'node:fs'
import { join, extname, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConfig } from './lib/cfg.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const CFG = loadConfig()
const MONO = CFG.resolved.layout === 'monorepo'

const DRY = process.argv.includes('--dry-run')
const TEXT_EXT = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.json', '.yml', '.yaml', '.md', '.txt', '.svg',
  '.html', '.css', '.xml', '.toml', '.sh', '.ps1', '',
])
const MAX_BYTES = 8 * 1024 * 1024
const ALWAYS_KEEP = new Set(['LICENSE', 'NOTICE'])

/** 把 config 里的占位/真值整理成替换用的字面量 */
const hostNoProto = CFG.hostBase.replace(/^https?:\/\//, '')
const upstreamHttps = 'https://github.com/Fei2411/DS-Bot'

/** 包名别名：@yuyu/plugin-market → @mark/market。必须排在通用 @yuyu/ 规则之前，
 *  否则包名结构会被替换坏（会变成 @mark/plugin-market，与真实包名不符，装不上）。 */
const ALIAS_RULES = Object.entries(CFG.packages)
  .filter(([, m]) => typeof m.fromName === 'string' && m.fromName.startsWith('@'))
  .map(([newName, m]) => ({
    id: `pkgAlias(${m.fromName})`,
    re: new RegExp(m.fromName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w-])', 'g'),
    rep: () => newName,
  }))

/**
 * 保护名单：这些字符串一个字符都不能动，先摘出来替换完再放回去。
 * io.github.fei2411.dsbot 在 computer/index.js 的 PROTECTED_IDS 里，是「Bot 禁止操作的应用」
 * 安全黑名单。改了它，Bot 就能点击自己的审批卡片、给自己授权 —— 这是安全问题，不是品牌问题。
 */
const GUARDED = ['io.github.fei2411.dsbot']

/**
 * 通用品牌替换表。顺序是从具体到泛化 —— 顺序错了会二次污染，
 * 例如先做 yuyu→mark 再做 @yuyu/→@mark/ 就白做了。
 */
const RULES = [
  ...ALIAS_RULES,
  { id: 'upstreamRepo', re: /Fei2411\/DS-Bot/g, rep: () => (CFG.resolved.ready ? `${CFG.resolved.owner}/${CFG.resolved.name}` : 'TODO-OWNER/TODO-REPO') },
  { id: 'upstreamRef', re: /Fei2411/g, rep: () => (CFG.resolved.ready ? CFG.resolved.owner : 'TODO-OWNER') },
  { id: 'upstreamRefLower', re: /fei2411/g, rep: () => (CFG.resolved.ready ? CFG.resolved.owner.toLowerCase() : 'todo-owner') },
  { id: 'indexUrl', re: /https:\/\/fan-geo\.com:8443\/plugins\/index\.json/g, rep: () => CFG.indexUrl },
  { id: 'indexUrlBare', re: /https:\/\/fan-geo\.com\/plugins\/index\.json/g, rep: () => CFG.indexUrl },
  { id: 'hostBase', re: /https:\/\/fan-geo\.com:8443/g, rep: () => CFG.hostBase },
  { id: 'hostBaseBare', re: /https:\/\/fan-geo\.com/g, rep: () => CFG.hostBase },
  { id: 'hostBare', re: /fan-geo\.com:8443/g, rep: () => hostNoProto },
  { id: 'hostBareNoPort', re: /fan-geo\.com/g, rep: () => hostNoProto },
  { id: 'scopedYuyu', re: /@yuyu\//g, rep: () => `${CFG.scope}/` },
  { id: 'yuyuLower', re: /yuyu/g, rep: () => CFG.scope.replace('@', '') },
  { id: 'yuyuCamel', re: /YuYu/g, rep: () => CFG.brandEn },
  { id: 'yuyuCap', re: /Yuyu/g, rep: () => CFG.brandEn },
  { id: 'yuyuUpper', re: /YUYU/g, rep: () => CFG.brandEn.toUpperCase() },
  { id: 'cnYuyu', re: /鱼鱼/g, rep: () => CFG.brandZh },
  { id: 'dsBotUpper', re: /DS-BOT/g, rep: () => `${CFG.brandEn.toUpperCase()}-BOT` },
  { id: 'dsBotCap', re: /DS-Bot/g, rep: () => `${CFG.brandZh} ${CFG.brandSuffix}` },
  { id: 'dsBotSpace', re: /DS Bot/g, rep: () => `${CFG.brandZh} ${CFG.brandSuffix}` },
  { id: 'dsBotId', re: /ds-bot/g, rep: () => 'mark-bot' },
]

/** cordis.patch.yml 里 name: 后面跟包名的地方，必须带 scope */
const YAML_NAME_RE = /(name:\s*)["']?ds-bot(\/[A-Za-z0-9._\-\/]+)?["']?/g

function applyRules(text, filePath) {
  const hits = {}
  let out = text

  // 先把受保护的字符串换成占位 token，替换完再原样放回
  const slots = []
  for (const g of GUARDED) {
    if (out.includes(g)) {
      const token = `\u0000GUARD${slots.length}\u0000`
      slots.push(g)
      out = out.replaceAll(g, token)
      hits.protected = (hits.protected || 0) + 1
    }
  }

  // 数据目录：只在这里出现，独立替换，避免误伤 SOURCE_KIND = 'bot'
  if (out.includes("join(dshHome, 'bot')")) {
    out = out.replaceAll("join(dshHome, 'bot')", `join(dshHome, '${CFG.dataDir}')`)
    hits.dataDir = 1
  }

  if (extname(filePath) === '.yml' || extname(filePath) === '.yaml') {
    let n = 0
    out = out.replace(YAML_NAME_RE, (_m, lead, sub) => {
      n++
      return `${lead}"${CFG.scope}/bot${sub || ''}"`
    })
    if (n > 0) hits.yamlPackageName = n
  }

  for (const rule of RULES) {
    let n = 0
    out = out.replace(rule.re, (...args) => {
      n++
      return typeof rule.rep === 'function' ? rule.rep(...args) : rule.rep
    })
    if (n > 0) hits[rule.id] = (hits[rule.id] || 0) + n
  }

  // 受保护的字符串原样放回
  slots.forEach((g, i) => { out = out.replaceAll(`\u0000GUARD${i}\u0000`, g) })

  return { out, hits }
}

function isTextFile(p) {
  if (!TEXT_EXT.has(extname(p).toLowerCase())) return false
  try { return statSync(p).size <= MAX_BYTES } catch { return false }
}

function copyTree(src, dst, acc) {
  mkdirSync(dst, { recursive: true })
  for (const e of readdirSync(src, { withFileTypes: true })) {
    const s = join(src, e.name)
    const d = join(dst, e.name)
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name === '.git') continue
      copyTree(s, d, acc)
    } else {
      copyFileSync(s, d)
      acc.push({ src: s, dst: d })
    }
  }
}

/** package.json 用结构化改写，不用文本替换 —— 字段级控制更可靠 */
function rewriteManifest(file, pkgName, meta, report) {
  const pkg = JSON.parse(readFileSync(file, 'utf8'))
  const before = JSON.stringify(pkg)
  pkg.name = pkgName
  pkg.version = meta.version
  pkg.description = meta.description
  delete pkg.homepage
  delete pkg.bugs
  // 仓库地址：monorepo 时三个包同属一个仓库，用 directory 指明各自子目录；
  // 多仓库时才是一个包一个 .git。写错不会导致装不上（package.json 的 repository 只用于展示），
  // 但会让人点进一个 404 的地址，所以按 layout 算对。
  pkg.repository = MONO
    ? { type: 'git', url: `${CFG.gitBase}.git`, directory: `packages/${meta.dir}` }
    : { type: 'git', url: `${CFG.repoUrl}/${meta.dir}.git`, directory: '.' }
  pkg.engines = { ...(pkg.engines || {}), dsh: CFG.engines.dsh }
  if (Array.isArray(pkg.keywords) && !pkg.keywords.includes('mark')) pkg.keywords.push('mark')
  writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n', 'utf8')
  report.manifest = {
    name: pkg.name, version: pkg.version,
    engines: pkg.engines,
    cleared: ['homepage', 'bugs', 'repository(上游)'],
    bytesBefore: before.length,
  }
}

/** README 是市场详情页的第一屏，不能留「The 马克 Bot plugin」这种中英混血，也不能留悬空链接。 */
function polishReadme(file, meta) {
  let t = readFileSync(file, 'utf8')
  const h1 = t.match(/^#\s+(.+)$/m)
  if (!h1) return
  t = t.replace(/^#\s+.+$/m, `# ${meta.title}`)
  t = t.replace(/\[project page\]\(\.\.\/README\.md\)/g, `[项目主页](${CFG.hostBase})`)
  t = t.replace(/\(\.\.\/README\.md\)/g, `(${CFG.hostBase})`)
  const block = [
    '',
    `> ${meta.description}`,
    '>',
    `> 安装：DSH 侧栏「插件」→ 右上角添加索引地址 → 装「${CFG.brandZh}集市」→ 在集市里装本插件 → 完全退出 DSH 再打开。`,
    '',
  ].join('\n')
  if (!t.includes(`> ${meta.description}`)) t = t.replace(/^#\s+.+$/m, (m) => `${m}\n${block}`)
  writeFileSync(file, t, 'utf8')
}

function main() {
  const report = { generatedAt: new Date().toISOString(), dryRun: DRY, packages: [], pending: [], totals: {} }

  for (const [pkgName, meta] of Object.entries(CFG.packages)) {
    const srcDir = join(ROOT, 'baseline', meta.from)
    const dstDir = join(ROOT, 'packages', meta.dir)
    if (!existsSync(srcDir)) throw new Error(`基线缺失：${srcDir}`)

    if (!DRY) {
      rmSync(dstDir, { recursive: true, force: true })
      const acc = []
      copyTree(srcDir, dstDir, acc)
    }

    const pkgReport = {
      name: pkgName, dir: meta.dir, from: meta.from,
      files: 0, changed: 0, replacements: {}, keptUpstream: [], skipped: [], errors: [],
    }

    const walk = (dir) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, e.name)
        if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.git') walk(full); continue }
        pkgReport.files++
        const name = basename(full)

        if (ALWAYS_KEEP.has(name)) {
          pkgReport.keptUpstream.push(name)
          if (!DRY && name === 'NOTICE') {
            let txt = readFileSync(full, 'utf8')
            if (!txt.includes('Modified by Mark')) txt += CFG.upstreamNotice
            writeFileSync(full, txt, 'utf8')
          }
          continue
        }

        if (!isTextFile(full)) { pkgReport.skipped.push(`${name} (非文本/过大)`); continue }

        try {
          if (name === 'package.json' && dirname(full) === dstDir) {
            if (!DRY) rewriteManifest(full, pkgName, meta, pkgReport)
            pkgReport.changed++
            continue
          }
          const src = readFileSync(full, 'utf8')
          const { out, hits } = applyRules(src, full)
          if (out !== src) {
            pkgReport.changed++
            for (const [k, v] of Object.entries(hits)) {
              pkgReport.replacements[k] = (pkgReport.replacements[k] || 0) + v
              report.totals[k] = (report.totals[k] || 0) + v
            }
            if (!DRY) writeFileSync(full, out, 'utf8')
          }
        } catch (err) {
          pkgReport.errors.push(`${name}: ${err.message}`)
        }
      }
    }

    if (!DRY) {
      walk(dstDir)
      const readme = join(dstDir, 'README.md')
      if (existsSync(readme)) polishReadme(readme, meta)
    } else {
      // dry-run：只统计 baseline
      const walkSrc = (dir) => {
        for (const e of readdirSync(dir, { withFileTypes: true })) {
          const full = join(dir, e.name)
          if (e.isDirectory()) { if (e.name !== 'node_modules') walkSrc(full); continue }
          pkgReport.files++
          if (!isTextFile(full) || ALWAYS_KEEP.has(basename(full))) continue
          const { hits } = applyRules(readFileSync(full, 'utf8'), full)
          if (Object.keys(hits).length) {
            pkgReport.changed++
            for (const [k, v] of Object.entries(hits)) {
              pkgReport.replacements[k] = (pkgReport.replacements[k] || 0) + v
              report.totals[k] = (report.totals[k] || 0) + v
            }
          }
        }
      }
      walkSrc(srcDir)
    }

    const pendingManifest = JSON.parse(readFileSync(join(srcDir, 'package.json'), 'utf8'))
    // 缺 engines 是上游的已知债，这里显式记录一下，别让它是隐形的
    if (!pendingManifest.engines?.dsh) pkgReport.errors.push('上游缺 engines.dsh —— 已自动补齐')

    report.packages.push(pkgReport)
  }

  if (!CFG.resolved.ready) {
    report.pending.push('config.json 的 repo.owner / repo.name 还没填 —— 四个发布 URL 仍是占位符，不能发布')
  }
  for (const [k, v] of Object.entries({ hostBase: CFG.hostBase, indexUrl: CFG.indexUrl, repoUrl: CFG.repoUrl })) {
    if (/todo-git-host/i.test(String(v))) report.pending.push(`${k} 仍是占位符：${v}`)
  }

  mkdirSync(join(ROOT, 'dist'), { recursive: true })
  writeFileSync(join(ROOT, 'dist', 'rebrand-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8')

  const line = (s) => process.stdout.write(s + '\n')
  line(`rebrand ${DRY ? '(dry-run)' : 'OK'}  packages=${report.packages.length}`)
  for (const p of report.packages) {
    line(`  ${p.name.padEnd(16)} files=${String(p.files).padStart(3)} changed=${String(p.changed).padStart(3)} replacements=${JSON.stringify(p.replacements)}`)
    if (p.keptUpstream.length) line(`    kept upstream: ${p.keptUpstream.join(', ')}`)
    if (p.skipped.length) line(`    skipped: ${p.skipped.join(', ')}`)
    for (const e of p.errors) line(`    note: ${e}`)
  }
  if (report.pending.length) { line('PENDING:'); for (const p of report.pending) line('  ! ' + p) }
  line('report -> dist/rebrand-report.json')
}

main()
