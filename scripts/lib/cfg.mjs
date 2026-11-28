/**
 * 配置装载器：把 config.json 里的 repo 块展开成 4 个发布 URL。
 *
 * 为什么要有这一层：四个 URL（hostBase / gitBase / indexUrl / repoUrl）是给 rebrand.mjs
 * 做字面替换用的，必须存在；但它们其实是 repo.owner + repo.name 的函数。
 * 手写四处容易改三漏一，所以统一在这里推。
 *
 * 规则：repo.owner 不是 TODO 时，用 repo 块覆盖四个 URL；否则保留 config.json 里的占位符，
 * 让下游脚本继续报「未就绪」，而不是悄悄发布一个指向不存在域名的索引。
 */
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

const PLACEHOLDER = /todo/i

export function isPlaceholder(v) {
  return typeof v !== 'string' || v.trim() === '' || PLACEHOLDER.test(v)
}

export function loadConfig() {
  const cfg = JSON.parse(readFileSync(join(ROOT, 'config.json'), 'utf8'))
  const repo = cfg.repo ?? {}
  const provider = repo.provider ?? 'github'
  // 环境变量优先级最高：临时换账号或跑测试时不用改 config.json，
  // 避免把测试用的 owner 留在配置文件里被误发布。
  const owner = String(process.env.DSH_REPO_OWNER ?? repo.owner ?? '').trim()
  const name = String(process.env.DSH_REPO_NAME ?? repo.name ?? '').trim()
  const branch = String(repo.branch ?? 'main').trim()
  const layout = String(repo.layout ?? 'monorepo').trim()

  cfg.repo = { provider, owner, name, branch, layout }
  cfg.resolved = {
    owner,
    name,
    branch,
    layout,
    ready: !isPlaceholder(owner) && !isPlaceholder(name),
  }

  if (cfg.resolved.ready) {
    if (provider !== 'github') throw new Error(`暂只支持 github，当前 repo.provider=${provider}`)
    const lower = owner.toLowerCase()
    cfg.hostBase = `https://github.com/${owner}/${name}`
    cfg.gitBase = `https://github.com/${owner}/${name}`
    cfg.indexUrl = `https://${lower}.github.io/${name}/dist/index.json`
    cfg.repoUrl = `git+https://github.com/${owner}/${name}`
    cfg.resolved.pagesBase = `https://${lower}.github.io/${name}`
    cfg.resolved.cloneUrl = `https://github.com/${owner}/${name}.git`
  }

  return cfg
}
