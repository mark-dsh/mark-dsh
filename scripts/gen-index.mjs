#!/usr/bin/env node
/**
 * 生成 DSH 插件市场索引（format 1）。
 *
 * 格式依据：@deepseek-ai/dsh-plugin-market-index 的 parseMarketIndex()，不是猜的。
 * 几条容易踩的硬规则：
 *   - 顶层 title 必填；format 必须是数字 1
 *   - 每个 plugin 必须有 name（合法 npm 包名）和 versions（非空）
 *   - 每个 version 必须有 version（精确 SemVer）+ publishTimestamp（整数 Unix 秒）+ source
 *   - git source 的 commit 必须是 40 位小写 hex，url 必须是 https 且 pathname 至少两段
 *   - 插件不能重名，同一插件内版本不能重复
 *
 * 用法：
 *   node scripts/gen-index.mjs                          # 从各包目录的 .git 读 commit
 *   node scripts/gen-index.mjs --commit=abcdef...(40)   # 单包场景手动指定
 *   node scripts/gen-index.mjs --allow-pending          # 允许生成占位索引（文件名带 pending）
 *
 * 没有 commit 时默认拒绝生成正式索引 —— 避免出现「看起来对、装的时候 git 找不到 commit」的假货。
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { loadConfig } from './lib/cfg.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const CFG = loadConfig()

/**
 * monorepo 模式：三个包在同一个仓库的三个子目录里，共用同一个 commit，
 * 用 source.path 区分装哪个目录。官方解析器 source() 明确支持 git 的 path 字段，
 * 生成的安装串是 git+URL.git#<commit>&path:/packages/xxx。
 * 好处是仓库只建一个、推送只推一次、commit 只有一个，少两个失败点。
 */
const MONO = CFG.resolved.layout === 'monorepo'
const ALLOW_PENDING = process.argv.includes('--allow-pending')
const argOf = (name) => {
  const hit = process.argv.find(a => a.startsWith(`--${name}=`))
  return hit === undefined ? undefined : hit.slice(name.length + 3)
}
const FORCED_COMMIT = argOf('commit')

const GIT_URL_OK = (u) => {
  try {
    const url = new URL(u)
    return url.protocol === 'https:' && !url.search && !url.hash
      && url.username === '' && url.password === ''
      && (url.pathname.match(/\//g) || []).length >= 2
  } catch { return false }
}

function gitCommitOf(dir) {
  if (FORCED_COMMIT) return FORCED_COMMIT
  if (!existsSync(join(dir, '.git'))) return null
  try {
    return execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  } catch { return null }
}

function gitCommitTime(dir) {
  if (!existsSync(join(dir, '.git'))) return null
  try {
    const s = execFileSync('git', ['-C', dir, 'log', '-1', '--format=%ct'], { encoding: 'utf8' }).trim()
    const n = Number(s)
    return Number.isInteger(n) && n > 0 ? n : null
  } catch { return null }
}

const problems = []
const plugins = []
const pending = []

// monorepo 模式下所有包共用根仓库的 commit，先取一次
const repoCommit = MONO ? gitCommitOf(ROOT) : null
const repoTime = MONO ? gitCommitTime(ROOT) : null
if (MONO && repoCommit !== null && !/^[0-9a-f]{40}$/.test(repoCommit)) {
  problems.push(`根仓库 commit 不合法：${repoCommit}`)
}

for (const [pkgName, meta] of Object.entries(CFG.packages)) {
  const dir = join(ROOT, 'packages', meta.dir)
  const manifestPath = join(dir, 'package.json')
  if (!existsSync(manifestPath)) { problems.push(`缺包：${meta.dir}（先跑 rebrand.mjs）`); continue }

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  if (manifest.name !== pkgName) problems.push(`${meta.dir}: package.json name=${manifest.name} 与配置 ${pkgName} 不一致`)

  const commit = FORCED_COMMIT ?? (MONO ? repoCommit : gitCommitOf(dir))
  const ts = (MONO ? repoTime : gitCommitTime(dir)) ?? Math.floor(Date.now() / 1000)

  if (!commit) {
    pending.push(meta.dir)
    problems.push(MONO
      ? `${meta.dir}: 根目录还不是 git 仓库（或还没提交），monorepo 模式需要根仓库有 commit`
      : `${meta.dir}: 没有 git commit（目录不是 git 仓库，或未传 --commit）`)
  } else if (!/^[0-9a-f]{40}$/.test(commit)) {
    problems.push(`${meta.dir}: commit 必须是 40 位小写 hex，当前是 ${commit}`)
  }

  const urlBase = MONO ? `${CFG.gitBase}.git` : `${CFG.gitBase}/${meta.dir}.git`
  if (!GIT_URL_OK(urlBase)) problems.push(`${meta.dir}: git url 不合规（必须 https、无 query/fragment、pathname 至少两段）：${urlBase}`)

  const subPath = MONO ? `packages/${meta.dir}` : undefined

  plugins.push({
    name: pkgName,
    title: meta.title,
    description: meta.description,
    author: CFG.brandZh,
    homepage: CFG.hostBase,
    repository: { url: CFG.gitBase, ...(subPath === undefined ? {} : { directory: subPath }) },
    versions: [{
      version: manifest.version,
      publishTimestamp: ts,
      source: {
        type: 'git',
        url: urlBase,
        commit: commit ?? '0'.repeat(40),
        ...(subPath === undefined ? {} : { path: subPath }),
      },
      engines: { dsh: CFG.engines.dsh },
    }],
  })
}

const doc = {
  format: 1,
  title: `${CFG.brandZh}集市`,
  description: `${CFG.brandZh} Bot 团队、技能包与插件的自有点分发源。`,
  plugins,
}

const blocking = problems.filter(p => !p.includes('没有 git commit'))
// 三个条件同时满足才允许出正式索引：URL 不是占位符、没有格式错误、每个包都有真 commit。
// 少任何一条都只出 index.pending.json —— 一个指向不存在域名的索引，比没有索引更坏。
if (!CFG.resolved.ready) {
  problems.push('config.json 的 repo.owner / repo.name 未填，发布 URL 仍是占位符')
}
const canWriteReal = blocking.length === 0 && pending.length === 0 && CFG.resolved.ready

mkdirSync(join(ROOT, 'dist'), { recursive: true })

const outName = canWriteReal ? 'index.json' : 'index.pending.json'
writeFileSync(join(ROOT, 'dist', outName), JSON.stringify(doc, null, 2) + '\n', 'utf8')

// 人读清单
const lines = [
  `# ${CFG.brandZh}集市 · 插件源清单`,
  `# 生成时间 ${new Date().toISOString()}`,
  `# 索引地址 ${CFG.indexUrl}`,
  '',
]
for (const p of plugins) {
  const v = p.versions[0]
  lines.push(`${p.name}  ${v.version}`)
  lines.push(`  ${p.title} — ${p.description}`)
  lines.push(`  git+${v.source.url}#${v.source.commit}`)
  lines.push('')
}
writeFileSync(join(ROOT, 'dist', 'plugins.txt'), lines.join('\n'), 'utf8')

writeFileSync(join(ROOT, 'dist', 'index-report.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  output: `dist/${outName}`,
  readyToPublish: canWriteReal,
  pendingRepos: pending,
  problems,
  plugins: plugins.map(p => ({ name: p.name, version: p.versions[0].version, commit: p.versions[0].source.commit })),
}, null, 2) + '\n', 'utf8')

process.stdout.write(`index -> dist/${outName}\n`)
for (const p of plugins) process.stdout.write(`  ${p.name.padEnd(16)} ${p.versions[0].version.padEnd(8)} commit=${p.versions[0].source.commit.slice(0, 8)}…\n`)
if (!canWriteReal) {
  process.stdout.write('\n未就绪，原因：\n')
  for (const p of problems) process.stdout.write(`  - ${p}\n`)
  if (pending.length > 0) {
    if (MONO) {
      process.stdout.write('\nmonorepo 模式：根目录需要先成为一个有 commit 的 git 仓库。一条命令搞定：\n')
      process.stdout.write('  node scripts/publish.mjs --dry-run   # 本地初始化 + 提交，只做不推\n')
    } else {
      process.stdout.write('\n这些包还没有 git commit。两条路：\n')
      process.stdout.write('  a) 在各包目录 git init && git add -A && git commit -m "init"，然后重跑本脚本\n')
      process.stdout.write('  b) 推到自己的 git 服务器后，用 --commit=<40位sha> 指定\n')
    }
  }
  process.stdout.write(`\n占位版已写到 dist/index.pending.json —— 不要发布它${ALLOW_PENDING ? '' : '（加 --allow-pending 只是允许生成，不代表可用）'}。\n`)
}
