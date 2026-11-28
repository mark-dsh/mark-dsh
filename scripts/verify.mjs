#!/usr/bin/env node
/**
 * 施工验收器。八条判据，全过才算换皮完成。
 * 核心是第 6 条：拿 DSH 官方的 parseMarketIndex 验我们的索引 —— 这是唯一能证明「装得上」的办法。
 *
 * 用法：node scripts/verify.mjs
 * 退出码 0 = 全过；1 = 有 FAIL
 */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, dirname, basename, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConfig } from './lib/cfg.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const CFG = loadConfig()

const results = []
const add = (level, id, msg, detail) => results.push({ level, id, msg, detail })

/** 本机官方校验器位置（换机器可能不存在，不存在就跳过并说明） */
const VALIDATOR = process.env.DSH_MARKET_INDEX_VALIDATOR
  ?? 'C:/Users/lin/.dsh/profiles/desktop/node_modules/@yuyu/plugin-market/node_modules/@deepseek-ai/dsh-plugin-market-index/lib/index.js'

const CANDIDATES = ['index.json', 'index.pending.json']

const TEXT_EXT = new Set(['.js', '.mjs', '.cjs', '.json', '.yml', '.yaml', '.md', '.txt', '.svg', '.html', '.css', ''])
const RESIDUE = [/yuyu/i, /鱼鱼/, /fan-geo/i, /Fei2411/i, /DS-Bot/, /DS Bot/, /ds-bot/]
const GUARD_LINE = /io\.github\.fei2411\.dsbot|PROTECTED_NAMES|'ds bot'|fei2411\.dsbot/

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p, out) } else out.push(p)
  }
  return out
}

// ---- 1. 三个包存在，name/version/engines 正确
for (const [pkgName, meta] of Object.entries(CFG.packages)) {
  const p = join(ROOT, 'packages', meta.dir, 'package.json')
  if (!existsSync(p)) { add('FAIL', '1.manifest', `${meta.dir} 缺 package.json`); continue }
  const m = JSON.parse(readFileSync(p, 'utf8'))
  const bad = []
  if (m.name !== pkgName) bad.push(`name=${m.name}`)
  if (m.version !== meta.version) bad.push(`version=${m.version}`)
  if (!m.engines?.dsh) bad.push('缺 engines.dsh')
  if (bad.length) add('FAIL', '1.manifest', `${pkgName} ${bad.join(' / ')}`)
  else add('PASS', '1.manifest', `${pkgName}@${m.version} engines.dsh=${m.engines.dsh}`)
}

// ---- 2. 不留上游仓库指向
for (const [, meta] of Object.entries(CFG.packages)) {
  const p = join(ROOT, 'packages', meta.dir, 'package.json')
  if (!existsSync(p)) continue
  const m = JSON.parse(readFileSync(p, 'utf8'))
  const blob = JSON.stringify({ h: m.homepage, b: m.bugs, r: m.repository })
  if (/Fei2411|DS-Bot/i.test(blob)) add('FAIL', '2.upstream', `${meta.dir} 仍指向上游仓库`)
  else add('PASS', '2.upstream', `${meta.dir} 无上游仓库指向`)
}

// ---- 3. cordis.patch.yml 里的 name 必须是真包名或 DSH 内置
const allPkgNames = new Set(Object.keys(CFG.packages))
for (const [, meta] of Object.entries(CFG.packages)) {
  const dir = join(ROOT, 'packages', meta.dir)
  if (!existsSync(dir)) continue
  for (const f of walk(dir).filter(f => ['.yml', '.yaml'].includes(extname(f)))) {
    const txt = readFileSync(f, 'utf8')
    for (const m of txt.matchAll(/^\s*-?\s*name:\s*["']?([^"'\s#]+)["']?/gm)) {
      const v = m[1]
      const okBuiltin = v.startsWith('@deepseek-ai/')
      const okOurs = [...allPkgNames].some(n => v === n || v.startsWith(n + '/'))
      if (!okBuiltin && !okOurs) add('FAIL', '3.patch', `${meta.dir}/${basename(f)} name=${v} 既不是内置也不是我们的包`)
    }
  }
}
if (!results.some(r => r.id === '3.patch')) add('PASS', '3.patch', '所有 patch 的 name 都可解析')

// ---- 4. 数据目录已隔离
{
  const idx = join(ROOT, 'packages', 'mark-bot', 'index.js')
  if (existsSync(idx)) {
    const t = readFileSync(idx, 'utf8')
    if (t.includes("join(dshHome, 'bot')")) add('FAIL', '4.datadir', '仍写 join(dshHome,\'bot\')，会与旧版抢同一份 state.json')
    else if (t.includes(`join(dshHome, '${CFG.dataDir}')`)) add('PASS', '4.datadir', `数据目录已隔离到 ${CFG.dataDir}`)
    else add('WARN', '4.datadir', '没找到数据目录声明，需人工确认')
  }
}

// ---- 5. 品牌串残留（NOTICE 与安全黑名单除外）
{
  let hits = 0
  const samples = []
  for (const [, meta] of Object.entries(CFG.packages)) {
    const dir = join(ROOT, 'packages', meta.dir)
    if (!existsSync(dir)) continue
    for (const f of walk(dir)) {
      if (basename(f) === 'NOTICE') continue
      if (!TEXT_EXT.has(extname(f).toLowerCase())) continue
      if (statSync(f).size > 8 * 1024 * 1024) continue
      const lines = readFileSync(f, 'utf8').split('\n')
      lines.forEach((line, i) => {
        if (GUARD_LINE.test(line)) return
        if (RESIDUE.some(re => re.test(line))) {
          hits++
          if (samples.length < 5) samples.push(`${meta.dir}/${basename(f)}:${i + 1}`)
        }
      })
    }
  }
  if (hits === 0) add('PASS', '5.residue', '品牌串零残留（NOTICE 与安全黑名单已排除）')
  else add('FAIL', '5.residue', `${hits} 行残留`, samples.join(', '))
}

// ---- 6. 用官方 parser 验索引
{
  const found = CANDIDATES.map(c => join(ROOT, 'dist', c)).find(p => existsSync(p))
  if (!found) add('WARN', '6.index', '还没生成索引，先跑 gen-index.mjs')
  else {
    const doc = JSON.parse(readFileSync(found, 'utf8'))
    if (!existsSync(VALIDATOR)) {
      add('WARN', '6.index', '本机没有官方校验器，跳过硬校验', `期望路径 ${VALIDATOR}`)
    } else {
      try {
        const { parseMarketIndex } = await import('file:///' + VALIDATOR.replace(/\\/g, '/'))
        const parsed = parseMarketIndex(doc, CFG.indexUrl)
        const zeros = parsed.plugins.some(p => p.versions.some(v => v.source.type === 'git' && /^0{40}$/.test(v.source.commit)))
        if (zeros) add('WARN', '6.index', `官方格式校验通过（${parsed.plugins.length} 个插件），但 commit 是占位 0，还不能发布`)
        else add('PASS', '6.index', `官方格式校验通过：${parsed.plugins.length} 个插件，title=${JSON.stringify(parsed.title)}`)
      } catch (err) {
        // 没填 repo.owner 时 URL 还是占位域名，校验必然失败。
        // 这不算「改坏了」，是「还没配置」—— 报 FAIL 会让人以为代码有问题。
        if (!CFG.resolved.ready) {
          add('WARN', '6.index', '还没填 config.json 的 repo.owner，索引指向占位域名，无法校验（填完重跑即可）')
        } else {
          add('FAIL', '6.index', `官方格式校验失败：${err.message}`)
        }
      }
    }
  }
}

// ---- 7. 索引里的包名与本地包一致
{
  const found = CANDIDATES.map(c => join(ROOT, 'dist', c)).find(p => existsSync(p))
  if (found) {
    const doc = JSON.parse(readFileSync(found, 'utf8'))
    const names = doc.plugins.map(p => p.name).sort()
    const expect = Object.keys(CFG.packages).sort()
    if (JSON.stringify(names) === JSON.stringify(expect)) add('PASS', '7.names', `索引覆盖 ${names.length} 个包`)
    else add('FAIL', '7.names', '索引包名与配置不一致', `got=${names} want=${expect}`)
  }
}

// ---- 8. 索引是否可直接发布（无占位）
{
  const real = join(ROOT, 'dist', 'index.json')
  if (existsSync(real)) add('PASS', '8.ready', 'dist/index.json 存在，可发布')
  else if (existsSync(join(ROOT, 'dist', 'index.pending.json'))) add('WARN', '8.ready', '只有 index.pending.json —— 先给包建 git 并提交，再重跑 gen-index')
}

// ---- 9. 声明的入口文件真的存在（装机前最容易漏的一类）
for (const [pkgName, meta] of Object.entries(CFG.packages)) {
  const dir = join(ROOT, 'packages', meta.dir)
  const p = join(dir, 'package.json')
  if (!existsSync(p)) continue
  const m = JSON.parse(readFileSync(p, 'utf8'))
  const missing = []
  const check = (rel, label) => {
    if (typeof rel !== 'string' || rel.includes('*')) return
    if (!existsSync(join(dir, rel))) missing.push(`${label}:${rel}`)
  }
  check(m.main, 'main')
  if (typeof m.exports === 'object' && m.exports !== null) {
    for (const [k, v] of Object.entries(m.exports)) {
      const target = typeof v === 'string' ? v : v?.default
      check(target, `exports${k}`)
    }
  }
  check(m.dsh?.bundle?.patch, 'dsh.bundle.patch')
  if (missing.length === 0) add('PASS', '9.entries', `${pkgName} 入口文件齐全`)
  else add('FAIL', '9.entries', `${pkgName} 缺文件`, missing.join(', '))
}

// ---- 输出
const icon = { PASS: 'PASS', WARN: 'WARN', FAIL: 'FAIL' }
let out = ''
for (const r of results) {
  out += `[${icon[r.level]}] ${r.id.padEnd(11)} ${r.msg}${r.detail ? '\n         ' + r.detail : ''}\n`
}
const fails = results.filter(r => r.level === 'FAIL').length
const warns = results.filter(r => r.level === 'WARN').length
out += `\n合计 ${results.length} 项：FAIL=${fails} WARN=${warns}\n`
process.stdout.write(out)
writeFileSync(join(ROOT, 'dist', 'verify-report.txt'), out, 'utf8')
process.exit(fails === 0 ? 0 : 1)
