#!/usr/bin/env node
/**
 * 一键发布到 GitHub：建仓库 → 提交 → 推送 → 开 Pages → 重算 commit → 发索引 → 自检。
 * 幂等，可以反复跑；任何一步失败都会停下并说清是第几步。
 *
 * 用法：
 *   node scripts/publish.mjs --dry-run        # 只在本地 git init + commit，不联网、不推送
 *   node scripts/publish.mjs                  # 正式发布（需要 token）
 *   node scripts/publish.mjs --owner=xxx      # 临时覆盖 config.json 里的 owner
 *
 * token 从环境变量读，不要在命令行里传（会进 shell 历史）：
 *   PowerShell:  $env:GITHUB_TOKEN = "ghp_..."   ; node scripts/publish.mjs
 *   bash:        GITHUB_TOKEN=ghp_... node scripts/publish.mjs
 *
 * 为什么索引要单独一个 commit：
 *   index.json 里必须写死包的 commit SHA，而 index.json 本身又在这个仓库里。
 *   如果写「自己的 commit」，就成了自指，SHA 算不出来。所以分两次：
 *   第一次提交包（SHA_A）→ 索引里写 SHA_A → 第二次只提交索引（SHA_B）。
 *   索引指向 SHA_A，那个 commit 里包是全的，安装时 checkout 得到正确内容。
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { loadConfig, ROOT } from './lib/cfg.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const CFG = loadConfig()
const argv = process.argv.slice(2)
const DRY = argv.includes('--dry-run')
const SKIP_PAGES_POLL = argv.includes('--no-wait')
const argOf = (n) => {
  const hit = argv.find(a => a.startsWith(`--${n}=`))
  return hit === undefined ? undefined : hit.slice(n.length + 3)
}

const OWNER = argOf('owner') ?? CFG.resolved.owner
const REPO = argOf('repo') ?? CFG.resolved.name
const BRANCH = CFG.resolved.branch

/**
 * token 三个来源，优先级从高到低：
 *   1. 环境变量 GITHUB_TOKEN / GH_TOKEN
 *   2. 仓库根目录的 .env.local（已在 .gitignore 里，永不入库）
 *   3. --token= 参数（不推荐，会进 shell 历史）
 *
 * 第二种是给人用的：token 贴进 .env.local 就不会出现在聊天记录或命令行历史里，
 * 而且后面重跑不用再输一次。
 */
function readDotEnvLocal() {
  const p = join(ROOT, '.env.local')
  if (!existsSync(p)) return {}
  const out = {}
  for (const line of readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (m === null) continue
    out[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return out
}
const dotenv = readDotEnvLocal()
const TOKEN = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN ?? dotenv.GITHUB_TOKEN ?? dotenv.GH_TOKEN ?? argOf('token') ?? ''

const log = (s = '') => process.stdout.write(s + '\n')
const step = (n, s) => log(`\n[${n}] ${s}`)
const die = (msg, hint) => {
  process.stderr.write(`\n✗ ${msg}\n`)
  if (hint) process.stderr.write(`  ${hint}\n`)
  process.exit(1)
}

// ---------------------------------------------------------------- git helpers
// 代理是可选的网络补丁，不进仓库配置：设了环境变量才走，换网络不需要改任何文件。
// 直连被 TLS 中断时（schannel: server closed abruptly / CONNECT 502），用它绕过去。
const GIT_PROXY = process.env.GIT_PROXY ?? ''

function git(args, opts = {}) {
  const full = GIT_PROXY ? ['-c', `http.proxy=${GIT_PROXY}`, ...args] : args
  try {
    return execFileSync('git', full, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: opts.quiet ? ['ignore', 'pipe', 'pipe'] : 'pipe',
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }).trim()
  } catch (e) {
    const detail = (e.stderr || e.stdout || e.message || '').toString().trim()
    throw new Error(`git ${args[0]} 失败：${detail}`)
  }
}

const hasGit = existsSync(join(ROOT, '.git'))

const GITIGNORE = `# 发布产物与中间物
node_modules/
dist/*
!dist/index.json
*.log

# 上游基线源码：不发布。它是 Apache-2.0 的第三方代码，
# 发布仓库只放我们自己的产物，避免把别人的仓库内容重新分发一遍。
baseline/

# 本地环境
.env
.env.*
.DS_Store
`

function ensureGitIgnore() {
  const p = join(ROOT, '.gitignore')
  if (!existsSync(p)) writeFileSync(p, GITIGNORE, 'utf8')
}

// ---------------------------------------------------------------- 1. 本地提交
function localCommit() {
  step(1, '本地 git 初始化与提交')
  ensureGitIgnore()

  if (!hasGit) {
    git(['init', '-b', BRANCH])
    log('  git init -b ' + BRANCH)
  } else {
    // 分支名可能不叫 main，统一切过去，否则后面 push HEAD:main 会推错
    const cur = git(['rev-parse', '--abbrev-ref', 'HEAD'])
    if (cur !== BRANCH) {
      try {
        git(['checkout', '-B', BRANCH])
        log(`  分支 ${cur} → ${BRANCH}`)
      } catch { /* 空仓库没有提交，checkout -B 可能报错，忽略 */ }
    }
  }

  // 仓库级身份，不动全局配置
  git(['config', 'user.name', OWNER || 'Mark'])
  git(['config', 'user.email', `${(OWNER || 'mark').toLowerCase()}@users.noreply.github.com`])
  try { git(['config', 'core.autocrlf', 'false']) } catch { /* 非致命 */ }

  git(['add', '-A'])
  let changed = true
  try { git(['diff', '--cached', '--quiet']); changed = false } catch { changed = true }

  if (changed) {
    git(['commit', '-m', `publish: ${new Date().toISOString().slice(0, 19).replace('T', ' ')}`])
    log('  已提交')
  } else {
    log('  无变更，跳过提交')
  }

  const head = git(['rev-parse', 'HEAD'])
  log(`  HEAD = ${head.slice(0, 12)}…`)
  return head
}

// ---------------------------------------------------------------- 2. GitHub API
async function api(path, init = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'mark-dsh-publisher',
      ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...init.headers,
    },
  })
  const text = await res.text()
  let json = null
  try { json = text === '' ? null : JSON.parse(text) } catch { /* 非 JSON */ }
  return { status: res.status, ok: res.ok, json, text }
}

async function whoami() {
  step(2, '校验 token')
  const r = await api('/user')
  if (!r.ok) {
    if (r.status === 401) die('token 无效或已过期（401）', '重新生成一个，确认复制时没有漏字符')
    die(`/user 返回 ${r.status}：${(r.json?.message) ?? r.text.slice(0, 200)}`)
  }
  const login = r.json.login
  log(`  已登录：${login}`)
  if (OWNER !== '' && login.toLowerCase() !== OWNER.toLowerCase()) {
    log(`  ! token 属于 ${login}，但 config 写的是 ${OWNER} —— 仓库会建在 ${login} 名下`)
    log(`    要建在组织下，用 --owner=<org>，并确认 token 对该组织有 repo 权限`)
  }
  return login
}

async function ensureRepo(login) {
  step(3, `确保仓库存在：${OWNER}/${REPO}`)
  const get = await api(`/repos/${OWNER}/${REPO}`)
  if (get.ok) {
    const priv = get.json.private
    log(`  已存在（${priv ? '私有' : '公开'}）`)
    if (priv) {
      log('  ! 私有仓库装不了：插件安装走匿名 git clone，私有仓库会在用户机器上要求登录')
      log('    建议改成公开：Settings → Danger Zone → Change visibility')
    }
    return { created: false, private: priv }
  }
  if (get.status !== 404) die(`查询仓库失败 ${get.status}：${get.json?.message ?? ''}`)

  const isSelf = login.toLowerCase() === OWNER.toLowerCase()
  const body = {
    name: REPO,
    private: false,
    auto_init: false,
    description: `${CFG.brandZh}${CFG.brandSuffix ? '' : ''}插件源：${Object.keys(CFG.packages).join(' / ')}`,
    has_issues: true,
    has_wiki: false,
  }
  const r = isSelf
    ? await api('/user/repos', { method: 'POST', body: JSON.stringify(body) })
    : await api(`/orgs/${OWNER}/repos`, { method: 'POST', body: JSON.stringify(body) })

  if (!r.ok) {
    if (r.status === 403) die('没有建仓库权限（403）', 'token 需要 Administration:write（细粒度）或 repo 权限（经典）')
    if (r.status === 422) die(`建仓库被拒（422）：${r.json?.message ?? ''}`, '仓库名可能已被占用，改 config.json 的 repo.name')
    die(`建仓库失败 ${r.status}：${r.json?.message ?? r.text.slice(0, 200)}`)
  }
  log(`  已创建：${r.json.html_url}`)
  return { created: true, private: false }
}

function push(branch) {
  step(4, '推送到 GitHub')
  const basic = Buffer.from(`x-access-token:${TOKEN}`).toString('base64')
  const auth = `http.https://github.com/.extraheader=AUTHORIZATION: basic ${basic}`

  try { git(['remote', 'get-url', 'origin'], { quiet: true }) } catch {
    git(['remote', 'add', 'origin', `https://github.com/${OWNER}/${REPO}.git`])
  }
  // remote 里不放 token，凭据只在这次命令的 header 里，不落盘
  try {
    git(['-c', auth, 'push', '-u', 'origin', `HEAD:${branch}`, '--force-with-lease'])
  } catch (e) {
    // 空仓库首次推送时 --force-with-lease 可能因无远端引用而失败，退回普通 push
    git(['-c', auth, 'push', '-u', 'origin', `HEAD:${branch}`])
  }
  log(`  已推送 HEAD → ${branch}`)
}

// ---------------------------------------------------------------- 5. 索引
// 索引必须在「推送之后」生成：它要写死远端可见的 commit SHA。
// 本地还没推送就生成，会得到一个远端不存在的 SHA，用户装的时候 git fetch 直接失败。

async function pushIndex(branch) {
  step(6, '提交并推送索引')
  const idx = join(ROOT, 'dist', 'index.json')
  if (!existsSync(idx)) die('dist/index.json 没生成出来', '先跑 node scripts/gen-index.mjs 看具体报错')

  git(['add', '-f', 'dist/index.json'])
  let changed = true
  try { git(['diff', '--cached', '--quiet']); changed = false } catch { changed = true }
  if (changed) {
    git(['commit', '-m', `index: ${new Date().toISOString().slice(0, 19).replace('T', ' ')}`])
    log('  索引已提交')
  } else {
    log('  索引无变化，跳过提交')
  }

  const basic = Buffer.from(`x-access-token:${TOKEN}`).toString('base64')
  const auth = `http.https://github.com/.extraheader=AUTHORIZATION: basic ${basic}`
  git(['-c', auth, 'push', 'origin', `HEAD:${branch}`])
  log('  已推送')
}

async function enablePages() {
  step(7, '开启 GitHub Pages')
  const body = JSON.stringify({ source: { branch: BRANCH, path: '/' }, build_type: 'legacy' })

  const post = await api(`/repos/${OWNER}/${REPO}/pages`, { method: 'POST', body })
  if (post.ok || post.status === 409) {
    log(post.ok ? '  Pages 已开启' : '  Pages 本来就开着')
    return
  }
  if (post.status === 403) die('没有开 Pages 的权限（403）', 'token 需要 Pages:write；或者你到 Settings → Pages 手动把分支设为 ' + BRANCH + ' / root')
  if (post.status === 422) {
    // 常见于分支还没被 Pages 识别，PUT 一次
    const put = await api(`/repos/${OWNER}/${REPO}/pages`, { method: 'PUT', body })
    if (put.ok) { log('  Pages 已更新配置'); return }
    die(`开 Pages 失败（422）：${post.json?.message ?? ''}`, '到 Settings → Pages 手动选 Deploy from a branch → ' + BRANCH + ' → / (root)')
  }
  die(`开 Pages 失败 ${post.status}：${post.json?.message ?? post.text.slice(0, 200)}`)
}

async function waitPages() {
  step(8, '等待 Pages 生效并拉回索引自检')
  const url = `${CFG.indexUrl}?t=${Date.now()}`
  log(`  ${url}`)
  if (SKIP_PAGES_POLL) { log('  (跳过等待)'); return null }

  const deadline = Date.now() + 180_000
  let last = ''
  while (Date.now() < deadline) {
    const r = await fetch(url, { headers: { 'User-Agent': 'mark-dsh-publisher' } })
    if (r.ok) {
      const text = await r.text()
      log(`  已上线（${r.status}，${text.length} 字节）`)
      return text
    }
    last = String(r.status)
    await new Promise(res => setTimeout(res, 6000))
  }
  log(`  超时未生效（最后一次 ${last}）。Pages 首次构建通常 30–90 秒，稍后重跑 --no-wait 之外的第一步即可检查`)
  log(`  手动检查：${CFG.indexUrl}`)
  return null
}

/** 用官方解析器验线上索引 —— 能过就一定能被集市读进来 */
async function validateOnline(text) {
  step(9, '用 DSH 官方解析器校验线上索引')
  if (text === null) { log('  跳过（没拿到内容）'); return false }
  const validator = process.env.DSH_MARKET_INDEX_VALIDATOR
    ?? 'C:/Users/lin/.dsh/profiles/desktop/node_modules/@yuyu/plugin-market/node_modules/@deepseek-ai/dsh-plugin-market-index/lib/index.js'
  if (!existsSync(validator)) { log('  跳过（本机没有官方校验器）'); return true }
  try {
    const mod = await import('file:///' + validator.replace(/\\/g, '/'))
    const parsed = mod.parseMarketIndex(JSON.parse(text), CFG.indexUrl)
    log(`  ✓ 通过。标题「${parsed.title}」，${parsed.plugins.length} 个插件`)
    for (const p of parsed.plugins) {
      const v = p.versions[0]
      log(`    ${p.name} ${v.version} → ${mod.marketInstallTarget(p.name, v).spec}`)
    }
    return true
  } catch (e) {
    process.stderr.write(`  ✗ 校验失败：${e.message}\n`)
    return false
  }
}

// ---------------------------------------------------------------- main
async function main() {
  if (!CFG.resolved.ready && DRY === false) {
    die('config.json 的 repo.owner 还没填', '把自己 GitHub 用户名填进 "repo": { "owner": "你的用户名" }')
  }
  log(`目标：${OWNER}/${REPO}  分支 ${BRANCH}  layout ${CFG.resolved.layout}`)
  log(`索引：${CFG.indexUrl}`)

  const head = localCommit()

  if (DRY) {
    // 本地提交完就能出真索引，因为 commit 已经存在了
    step(2, '生成索引（--dry-run 只验证，不推送）')
    const out = execFileSync(process.execPath, [join(HERE, 'gen-index.mjs')], { cwd: ROOT, encoding: 'utf8' })
    process.stdout.write(out)
    log('\n--dry-run 完成。本地 commit 已建立，但没有推送、没有建仓库。')
    log('下一步：设好 GITHUB_TOKEN 后跑 node scripts/publish.mjs')
    return
  }

  if (TOKEN === '') {
    die('没有拿到 token', [
      '两种给法，任选一种：',
      '  a) 在工程根目录建 .env.local，写一行 GITHUB_TOKEN=ghp_xxx（推荐，不会进聊天记录和 shell 历史）',
      '  b) $env:GITHUB_TOKEN = "ghp_xxx" 然后跑本脚本',
    ].join('\n  '))
  }

  const login = await whoami()
  await ensureRepo(login)
  push(BRANCH)

  // 推送后 commit 才算「远端可见」，索引必须引用这个 SHA
  const remoteHead = git(['rev-parse', 'HEAD'])
  step(5, `生成索引（指向 ${remoteHead.slice(0, 12)}…）`)
  const out = execFileSync(process.execPath, [join(HERE, 'gen-index.mjs'), `--commit=${remoteHead}`], {
    cwd: ROOT, encoding: 'utf8',
  })
  process.stdout.write(out)

  await pushIndex(BRANCH)
  await enablePages()
  const online = await waitPages()
  const ok = await validateOnline(online)

  log('\n' + '─'.repeat(60))
  if (ok) {
    log('发布完成。配置 DSH 的插件源为：')
    log(`  ${CFG.indexUrl}`)
  } else {
    log('仓库和 Pages 都已就绪，但线上索引还没验过。稍等 1 分钟重跑：')
    log('  node scripts/publish.mjs --no-wait')
  }
}

// gen-index 需要 --commit=<sha>，这里没用它的 run()，改成显式调用
main().catch(e => die(e.message))
