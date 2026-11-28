# 发布与安装手册

目标：把三个包发布到一个公开仓库，拿到一个能填进 DSH 的索引地址；再在一台干净电脑上装到能用。

每步末尾有判据，**过不了别进下一步**。

---

## ⚠ 当前状态：0–4 节已全部完成，直接从第 5 节开始

| 项 | 值 |
|---|---|
| GitHub 账号 | `mark-dsh` |
| 仓库 | `https://github.com/mark-dsh/mark-dsh`（公开） |
| **索引地址** | **`https://mark-dsh.github.io/mark-dsh/dist/index.json`** |
| 索引 commit | `8c056390f94c7a615c5a74f06a59e1c3dc3ca654` |
| token | 已在本地 `.env.local`（被 `.gitignore` 挡住，不入库） |

第 0–4 节保留下来，是给**以后重发/换机器发布**用的。装载机上不需要做，直接从第 5 节开始。

---

## 0. 前置检查

```powershell
foreach ($c in 'git','node') {
  $g = Get-Command $c -ErrorAction SilentlyContinue
  if ($g) { "$c OK -> $($g.Source)" } else { "$c 缺失" }
}
```

- `git` 必须有
- `node` 必须有，**20 以上**（发布脚本用了内置 fetch）

**判据**：两个都 OK，`node -v` 显示 v20+。

---

## 1. 填两个字段

打开 `config.json`，只改 `repo` 块里的 `owner`：

```json
"repo": {
  "provider": "github",
  "owner": "你的GitHub用户名",
  "name": "mark-dsh",
  "branch": "main",
  "layout": "monorepo"
}
```

`owner` 一填，四个发布 URL 会自动推导出来，**不要手改它们**：

| 推导结果 | 值 |
|---|---|
| 仓库 | `https://github.com/<owner>/mark-dsh` |
| 索引 | `https://<owner>.github.io/mark-dsh/dist/index.json` |
| 安装源 | `git+https://github.com/<owner>/mark-dsh.git` |

**判据**：`node -e "import('./scripts/lib/cfg.mjs').then(m=>{const c=m.loadConfig();console.log(c.resolved.ready, c.indexUrl)})"` 输出 `true` 和一个 github.io 地址。

---

## 2. 本地生成并自检

```powershell
cd D:\mark-dsh
node scripts\rebrand.mjs
node scripts\publish.mjs --dry-run
```

`--dry-run` 做三件事：git 初始化、提交、生成索引。**不联网、不建仓库、不推送。**

**判据**：
- `rebrand` 输出 `PENDING:` 一节为空
- 生成的文件是 `dist\index.json`（不是 `index.pending.json`）

如果还是 pending，看它打印的原因 —— 通常是 `owner` 没填或 URL 里还有 `todo`。

---

## 3. 拿一个 token

GitHub → Settings → Developer settings → **Personal access tokens** → Tokens (classic) → Generate new token。

勾这三个：

- `repo`（建仓库、推送）
- `workflow`（GitHub 有时要求）
- `read:org`（token 不属于仓库 owner 时需要）

细粒度 token 的话，权限要 `Administration: write` + `Contents: write` + `Pages: write`。

**不要把 token 写进任何会被提交的文件，也不建议贴在聊天或命令行里（会留下记录）。**

在工程根目录建一个 `.env.local`，只写一行：

```
GITHUB_TOKEN=ghp_你的token
```

这个文件已在 `.gitignore` 里（`.env.*`），永远不会进仓库。发布脚本会自动读它。

**判据**：`node -e "const f=require('fs').readFileSync('.env.local','utf8');console.log(f.startsWith('GITHUB_TOKEN='))"` 输出 `true`。

---

## 4. 一条命令发布

```powershell
cd D:\mark-dsh
node scripts\publish.mjs
```

它按顺序做九件事，任何一步失败会停下并说明是哪一步：

1. 本地 git 提交
2. 校验 token
3. 建仓库（已存在就跳过）
4. 推送
5. 用**远端可见的 commit** 生成索引
6. 提交并推送索引
7. 开 GitHub Pages
8. 等 Pages 生效（首次 30–90 秒）
9. 拉回线上索引，用 DSH 官方解析器验一遍

**判据**：最后打印「发布完成」，并且第 9 步显示 `✓ 通过`，同时列出三条 `git+https://...&path:/packages/...` 安装串。

**推送被 TLS 中断时**（报 `schannel: server closed abruptly (missing close_notify)` 或 `CONNECT tunnel failed, response 502`）：

```powershell
$env:GIT_PROXY = "http://127.0.0.1:7892"
node scripts\publish.mjs
```

代理是可选的网络补丁，只在这一条命令里生效，不写进任何 git 配置。换网络不用改文件。
本机实测：直连推 GitHub 必断，走本地代理一次通过。

首次跑大概率卡在第 8 步（Pages 还没构建完）。等一分钟重跑：

```powershell
node scripts\publish.mjs --no-wait
```

---

## 5. 在 DSH 里装

1. 打开 DSH → 侧栏「插件」→ 右上角「添加插件市场索引地址」
2. 填这一行（可以先去浏览器打开确认能返回 JSON）：

```
https://mark-dsh.github.io/mark-dsh/dist/index.json
```

3. 列表里找「马克集市」→ 安装
4. **完全退出 DSH 再打开**（不是最小化，任务栏右键退出）
5. 在「马克集市」里找「马克 Bot」→ 安装
6. 再完全退出重开一次

**判据**：侧栏出现「马克」和「马克集市」；点「马克」能新建 Bot。

---

## 6. 配模型接口

设置 → 模型：填接口地址（OpenAI 兼容）、模型名、你自己的密钥。

**判据**：跟 Bot 说「你好」，几秒内回话。

---

## 7. 总验收

| # | 动作 | 判据 |
|---|---|---|
| 1 | 完全退出重开 | 侧栏「马克」还在，不报错 |
| 2 | 新建一个 Bot | 能建，能改人设 |
| 3 | 跟主 Bot 说话 | 几秒内回，记得上下文 |
| 4 | 让 Bot 派活给另一个 Bot | 有 Bot 间消息记录 |
| 5 | 建一个群，拉两个 Bot | 能 @ 派活、能收回报 |
| 6 | **装一遍官方的 `ds-bot`** | 两个并存、互不覆盖 |

第 6 条别跳过。这是唯一能证明「不会把别人装的东西顶掉」的硬办法。

---

## 装不上先看这里

**索引读不到**
- 浏览器能不能直接打开索引地址？不能就是 Pages 没开或还没构建完
- 仓库设置里 Pages 的分支要是 `main`、目录 `/ (root)`

**「不是插件」/ 装完没反应**
- 三条安装串里的 commit 是不是 40 位小写 hex
- `path:/packages/mark-bot` 这一段必须在 —— 我们是单仓库三子目录，少了它 pnpm 会在仓库根找 package.json，找不到就报错
- 仓库必须是**公开**的。私有仓库会让 pnpm 在你机器上要账号密码，DSH 会直接判失败

**克隆特别慢 / 超时**
- 国内直连 GitHub 克隆 5MB 仓库可能要几分钟，DSH 的安装有超时
- 应急：把仓库镜像到 Gitee，改 `repo.owner` 指向镜像（`provider` 目前只支持 github，需要时再扩）

**装上了但侧栏没有**
- 一定完全退出重开
- 看日志：`%USERPROFILE%\.dsh\` 下最近修改的 `.log`
- `engines.dsh` 锁的是 `>=0.2.2-rc.5 <0.3.0-0`，DSH 版本超出这个范围会静默不装

**报 `Cannot find module`**
- `packages/` 被手工改过。重跑 `node scripts\rebrand.mjs` 覆盖回来

---

## 一句话提醒

这套东西验证的是「**格式合法、语法正确、入口齐全、官方解析器能读**」，还差最后一环：**真机装一次**。

所以第 5 步的判据（浏览器能直接打开索引地址）必须先过。那个地址打不开，后面全是白折腾。
