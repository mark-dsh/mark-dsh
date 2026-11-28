// 马克技能包（@mark/skills）· DSH 插件入口
// 只做一件事：把包内 skills/<名字>/SKILL.md 注册成宿主的技能（ctx.skills provider）。
// 技能的正文按需加载：list() 只给名字与描述，get() 才读全文——不把 39 份正文塞进上下文。
//
// 与 mark-bot 的做法一致（mark-bot/src/host/goal-skills.js、lib/skills.js），
// 与宿主自带的 skill-office 也是同一条路：inject ['skills'] + registerProvider。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, isAbsolute, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Cordis 插件标识。 */
export const name = 'mark-skills'
/** 需要技能服务；没有 skills 服务时本插件不激活（与宿主自带技能插件同样处理）。 */
export const inject = ['skills']

const PROVIDER = 'mark-skills'
const DEFAULT_ROOT = join(dirname(fileURLToPath(import.meta.url)), 'skills')

// rank 只在「同一层里同名」时决定谁赢（宿主 registry：候选按 rank 升序排，first-wins）：
//   100 项目 .dsh/skills ／ 200 项目 .agents/skills ／ 250 runtime ／ 300 custom
//   400 ~/.dsh/skills ／ 500 ~/.agents/skills ／ 550 mark-bot 自带（goal-grill / office）
//   600 宿主自带（BUNDLED_SKILL_RANK）
// 取 560：比用户与项目的本地副本大（本地能盖掉我们这份），比 mark-bot 自带的 550 大、
// 比宿主自带的 600 小——两边都不抢，也不会与 550/500 撞号后靠注册顺序掷骰子。
const RANK = 560

/**
 * 读 SKILL.md 的 frontmatter：只取 description，其余字段不解释。
 * @param raw 文件全文
 * @param path 用于报错的文件路径
 * @returns 描述与去掉 frontmatter 的正文
 * @throws frontmatter 缺失或没有 description 时
 */
function parseSkill(raw, path) {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(raw)
  const metadata = frontmatter?.[1]
    ? Object.fromEntries(
      frontmatter[1]
        .split('\n')
        .map(line => /^(\w[\w-]*):\s*(.+)$/u.exec(line.trim())?.slice(1) ?? [])
        .filter(parts => parts.length === 2),
    )
    : {}
  if (typeof metadata.description !== 'string' || metadata.description.length === 0) {
    throw new Error(`${PROVIDER}: ${path} 缺少 frontmatter description`)
  }
  return { description: metadata.description, content: raw.slice(frontmatter[0].length).trim() }
}

/**
 * 扫一遍技能根目录。缺 SKILL.md 或 frontmatter 不合规的目录跳过并记一条警告，
 * 不让一份坏技能拖垮其余 38 份。
 * @param root 技能根目录（绝对路径）
 * @param logger 可选：宿主 ctx.logger
 * @returns 候选数组，顺序按目录名
 */
function candidates(root, logger) {
  if (!existsSync(root)) return []
  const list = []
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name.startsWith('_')) continue
    const directory = join(root, entry.name)
    const locator = join(directory, 'SKILL.md')
    if (!existsSync(locator)) {
      logger?.warn?.(`${PROVIDER}: 技能「${entry.name}」缺 SKILL.md，已跳过`)
      continue
    }
    let description
    try {
      description = parseSkill(readFileSync(locator, 'utf8'), locator).description
    } catch (error) {
      logger?.warn?.(`${PROVIDER}: 技能「${entry.name}」不可用：${String(error)}`)
      continue
    }
    list.push({
      name: entry.name,
      description,
      invocation: { modelInvocable: true, userInvocable: true },
      provider: PROVIDER,
      source: 'bundled',
      rank: RANK,
      resourceBase: { kind: 'directory', path: directory.split(sep).join('/') },
      locator,
    })
  }
  return list
}

/**
 * 构造 provider。每次 list() 重新扫盘，宿主自身的采集窗口决定缓存；
 * get() 才读全文，正文改动下一次采集即生效。
 * @param root 技能根目录
 * @param logger 可选：宿主 ctx.logger
 */
export function createProvider(root = DEFAULT_ROOT, logger) {
  return {
    name: PROVIDER,
    list: () => Promise.resolve(candidates(root, logger)),
    async get(candidate) {
      const { description, content } = parseSkill(readFileSync(candidate.locator, 'utf8'), candidate.locator)
      return { ...candidate, description, content }
    },
  }
}

/**
 * Cordis 入口。
 * @param ctx 宿主上下文，含 skills 服务与 logger
 * @param config 可选 { assetRoot }：把技能根指到别处（默认用包内 skills/）
 * @throws assetRoot 不是绝对路径时
 */
export function apply(ctx, config = {}) {
  const root = config.assetRoot ?? DEFAULT_ROOT
  if (!isAbsolute(root)) throw new Error(`${PROVIDER}: assetRoot 必须是绝对目录`)
  // registerProvider 收的是同步工厂（内部 create(control) 调用），不是 provider 对象：
  // 传对象会抛 TypeError: create is not a function（1.0.0 的真实故障）。
  ctx.skills.registerProvider(() => createProvider(root, ctx.logger))
}
