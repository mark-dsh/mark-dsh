# 马克 Bot 套件 · 施工工程

这是 `@mark/*` 三个包的**源码 + 生成工具链**。不是文档，是可以直接拷到新电脑上装的东西。

原样来自同团队的鱼鱼版（`ds-bot 0.5.10` / `@yuyu/plugin-market 0.2.6` / `@yuyu/skills-pack 1.0.1`），
本机原有安装**一个字没动**，这里是复制出来的独立副本。

---

## 现在到哪一步了

| 项 | 状态 | 证据 |
|---|---|---|
| 三个包换皮 | 完成 | `dist/rebrand-report.json`，约 1100 处替换 |
| JS 语法 | 128 个文件全过 | `node --check` |
| 索引格式 | **官方校验器通过** | 用 DSH 的 `parseMarketIndex()` 实跑，`verify.mjs` 第 6 项 |
| 品牌串残留 | 零（NOTICE 除外） | `verify.mjs` 第 5 项 |
| 入口文件完整性 | 三包齐全 | `verify.mjs` 第 9 项 |
| 本地仓库 | 已提交 | 204 个文件，`baseline/` 已排除 |
| 发布流水线 | 完成 | `scripts/publish.mjs`，九步全自动 |
| **索引发布** | **已上线** | `https://mark-dsh.github.io/mark-dsh/dist/index.json` |
| **仓库** | **已公开** | `https://github.com/mark-dsh/mark-dsh` |
| **安装路径实测** | **通过** | 独立 clone → checkout 索引指定 commit → 三包 `package.json` 齐全 |
| 真机装进 DSH | **没做过** | 按你的要求，本机不装 |

15 项验收：**FAIL=0**。线上索引用 DSH 官方 `parseMarketIndex()` 反解通过，三条安装串拼装正确。

---

## 四个命令

```powershell
node scripts/rebrand.mjs        # 从 baseline/ 重新生成 packages/（改了 config 就跑它）
node scripts/publish.mjs --dry-run   # 本地初始化 + 提交 + 出索引，不联网
node scripts/publish.mjs        # 建仓库 + 推送 + 开 Pages + 发索引 + 自检（需要 token）
node scripts/verify.mjs         # 15 项验收，看 FAIL 数
```

`packages/` 是**生成物**，每次 rebrand 会整个删掉重建 —— 不要在里面对着改代码，会被抹掉。
要改代码，改 `baseline/`，或者在 `rebrand.mjs` 里加规则。

---

## 目录

```
config.json          ← 唯一配置源。填 repo.owner 即可，四个 URL 自动推导
baseline/            ← 原始副本（未改），ds-bot / plugin-market / skills-pack（不进 git）
packages/            ← 生成物：mark-bot / mark-market / mark-skills
scripts/
  lib/cfg.mjs        ← 配置装载：repo.owner → 四个发布 URL
  rebrand.mjs        ← 换皮生成器（幂等）
  gen-index.mjs      ← 索引生成器（严格按 format 1 schema，单仓库 + source.path）
  publish.mjs        ← 一键发布到 GitHub（九步，幂等）
  verify.mjs         ← 15 项自动验收
dist/
  index.json         ← 正式索引（唯一入库的产物）
  index.pending.json ← 占位索引，**不要发布**
  plugins.txt        ← 人读清单
  rebrand-report.json / verify-report.txt
INSTALL.md           ← 发布与安装手册，每步带判据
MIGRATION.md         ← 与旧版共存、旧数据怎么处理
```

---

## 四个设计决定，以及为什么

**1. 源码里的插件标识是 `mark-bot`，不是 `@mark/bot`**

`package.json` 的 `name` 必须是 `@mark/bot`（scoped，避免和官方 `ds-bot` 撞包）。
但 `index.js` 里的 `export const name` 用了连字符形式 —— 因为这个字符串会进 CSS class、
localStorage key、日志名、路由片段，带 `@` 和 `/` 进去会把样式和存储键弄坏。
两者不需要相等，DSH 不靠它做包解析。

**2. 数据目录从 `bot` 改成了 `mark`**

这是原版最隐蔽的坑：`const home = config.home ?? join(dshHome, 'bot')`。
新旧两版如果都留在同一台机器上，会**写同一份 `state.json`**，互相覆盖、互相踩。
改包名不解决这个问题，必须改目录。

**3. `NOTICE` 和 `LICENSE` 不动**

Apache-2.0 的硬性义务：保留归属声明。所以 `NOTICE` 里那 28 处旧品牌串是**故意留的**，
只在末尾追加了一段「Modified by Mark (2026)」。删了或改了，这个包就不能合法分发。

**4. `io.github.fei2411.dsbot` 一个字符都没改**

它在 `computer/index.js` 的 `PROTECTED_IDS` 里，是「Bot 禁止操作的应用」安全黑名单。
改了它，Bot 就能点击自己的审批卡片、给自己授权。这是安全问题，不是品牌问题。
`verify.mjs` 里有一条专门保护它。

---

## 三件我没做、需要你定的事

**① GitHub 账号、仓库与索引 —— 已完成。** `mark-dsh` 账号已建，仓库已公开，
索引已上线，token 存在本地 `.env.local`（被 `.gitignore` 挡住，不入库）。
以后要重发：`node scripts/publish.mjs`（网络直连被 TLS 中断时加 `GIT_PROXY=http://127.0.0.1:7892`）。

**② 图标。** 现在沿用原包的图标资源。要换，替换 `packages/mark-market/` 下的资源文件。

**③ 技能包的内容。** 39 张卡我只做了品牌替换，没改内容。扫描结果是：
**39 张全是工程方法论**（验收判定、取证回单、安装诊断、发布守候、源码审读），
**没有一张是业务卡**（选品、话术、客服 SOP、投放）。

这个事实得摆出来：这批卡对「帮人把软件装好、交付验收」很有用，
但对你真正要卖的客户（食品厂老板、电商运营）基本用不上。
要让它值钱，得补自己的卡 —— 妈祖糕选品逻辑、莆田供应链话术、品牌提案结构。

---

## 用户怎么装（新电脑，三步）

**1. 在 DSH 里加插件源**

```
https://mark-dsh.github.io/mark-dsh/dist/index.json
```

**2. 侧栏进「马克集市」，装这三个**

| 包 | 装完是什么 |
|---|---|
| `@mark/bot` | 马克 Bot 本体：Bot 团队、互发消息、群聊派活 |
| `@mark/market` | 马克集市入口：预置自家索引，一键装插件 |
| `@mark/skills` | 马克技能包：39 张工程方法卡 |

**3. 判据**：侧栏出现「马克 Bot」，能新建一个 bot 并回一句话。

**安装串长这样**（DSH 自动生成，不用手填）：

```
git+https://github.com/mark-dsh/mark-dsh.git#8c056390…&path:/packages/mark-bot
```

**如果 clone 卡住**：国内直连 GitHub 拉 5MB 仓库可能超时。两个办法——
本机设代理让 git 走（`git config --global http.proxy http://127.0.0.1:7892`），
或者把仓库镜像到 Gitee 后改索引里的 `source.url`。

---

换皮省掉的是「从零写一个能跑的 DSH 插件」，省不掉「从渠道变成市场」。
订单、支付、分账、授权这四件事，这个工程里**一件都没有**。
现在是「一个能装、能跑的私有插件源」，还不是市场。
