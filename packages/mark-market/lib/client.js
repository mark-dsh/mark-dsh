// 马克市场（Mark Market）· 浏览器半 · 单文件经典脚本
//
// 为什么不是 ESM：宿主把每个 client bundle 当**经典脚本**注入，协议是
//   window.__ModuleLoader__.load({ id, factory: require => { …; return module.exports } })
// （@deepseek-ai/dsh-client-modules/src/client/system.ts:215-224：脚本执行后没有注册该 id 就报
//  `loaded without registering "…" via __ModuleLoader__.load`；ESM 的 import/export 会被当解析错误）。
//
// 这一版的渲染按《DESIGN-排序与信息架构-20261126.md》rev2：
//   分组 1/11/37、四级排序、一行摘要 + 点开展全文、吸顶搜索 + 四 chip、G3 默认折叠、三种空态。
//
// 判据铁律（设计稿 §2.1）：**只看状态位，整串子串判断一律不用。**
//   stateSlot = sub.split('｜')[0].trim()；desc = 第一个「｜」之后的全部
//   描述正文里可能出现「已装」「最新」「有新版本」——那些是文案，不是状态。
//   （上一版就是栽在这里：#15 马克插件市场 的描述正文里有「有新版本」，被误判成待更新。）
//
// 数据与判定仍全部取自宿主，不复制任何判定：
//   能不能升        BundleInfo.update?: 'registry' | 'git'      dsh-plugin-manager/src/types.ts:108-114
//                   由 updateRefusal() 判定                      src/index.ts:189-208
//   有没有新版本    MarketListingEntry.installation.status       dsh-plugin-market/src/index.ts:538-544
//   这一版能不能升  MarketListingVersion.update                  dsh-plugin-market/src/index.ts:513-521
//   页面通道        slots 给 tab 的 props：install / update / openPackage
window.__ModuleLoader__.load({
  id: '@mark/market',
  factory: require => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const react = require('react')
    const h = react.createElement
    const NS = 'markMarket'

    // ---------- 文案（状态位文案不在这里：它是判据的锚，见 SLOT） ----------
    const zh = {
      title: '马克市场',
      searchPlaceholder: '搜索名称或关键词（{n} 个）',
      chipAll: '全部 {n}',
      chipTodo: '待处理 {n}',
      chipInstall: '可安装 {n}',
      chipInstalled: '已安装 {n}',
      groupTodo: '待处理',
      groupInstall: '可安装',
      groupInstalled: '已安装',
      descTodo: '有新版可以动的先放最上面。',
      descInstall: '索引里有、本机没有。默认展开。',
      descInstalled: '本机已装。默认折叠。',
      collapse: '收起',
      expand: '展开',
      badge0: '可升级',
      badge1: '需重装',
      badgeRegistry: '可在插件页升级',
      badgeGitOther: '需换版本',
      badge2: '可安装',
      badge3: '最新',
      badge4: '来源不支持升级',
      badge5: '状态未知',
      badgeRemovableUnknown: '可卸载性未知',
      badge6: '与当前 DSH 不兼容',
      badge7: 'DSH 自带',
      badgeDifferent: '版本不一致',
      badgeIncompatVersion: '本版不兼容',
      groupIncompatible: '装不了',
      descIncompatible: '本机没装、当前 DSH 也装不了。既不算已装，也不算可安装。',
      hintReinstall: '要换版本请到「插件」页卸载后再装。',
      hintRemovableUnknown: '宿主这次没给这个包的数据，可卸载性未知；先别卸载。',
      install: '安装',
      confirmInstall: '再点一次「安装」确认装 v{v}（豁免件不代替你确认）',
      update: '升级',
      more: '展开详情（{n} 字）',
      less: '收起详情',
      noDesc: '（索引未给描述）',
      notCompatible: '与当前 DSH 不兼容',
      hintRegistry: '到「插件」页升级。',
      hintGitOther: '索引里那一版不是原仓库的提交。',
      hintPickVersion: '本版不兼容；可在「插件」页选其它版本。',
      installFailureNoteShort: '装不上？先别关、先别重试。存下对话框里那行报错；有「查看安装详情」就打开，把命令、退出码、日志里相关的几行一起存下来。删掉密码、令牌、带签名的下载链接和带用户名的本机路径，再发给我们。',
      installFailureNoteBody: '对话框里那行报错就是失败原因，要先存——终端输出有时不含它（例如 pnpm 已经装成功，但宿主判定包不兼容或不是插件包）。安装详情默认折叠，里面的「复制」只复制终端输出；安装位置、命令、退出码和完整日志路径是分开显示的，要另存一份。详情里会标一条「完整日志」的路径，文件名可能是 pnpm.log，也可能是别的（例如 git.log）。光有路径没用，我们看不到你机器上的文件——能从那条路径打开日志，就把里面与这次安装相关的几行一起存下来发我们；打不开就发你已经存下的那行报错。点「重试」或关掉对话框，会清掉对话框里显示的报错和日志路径（磁盘上的日志文件通常还在）。顺序：先存报错 → 有详情就打开、把上面几项存下来 → 再重试。只点那种不给任何权限的普通「重试」，最多两次；如果按钮会让你批准某个东西才能继续，别点，把存下来的发我们。如果对话框已经关了、而安装还在后台跑，去「插件」页的「已安装」看看有没有重新打开它的入口，有就打开、照样先存证；没有入口也别重新装一遍，把已经存下的发我们就行。发送前请删掉：内部地址、密钥或令牌、带签名的下载链接、私有包名（例如 @private/package@version）、带用户名的本机路径（例如 /Users/你的用户名/…），以及 registry 地址里可能带的用户名和密码（形如 https://用户:密码@源地址）。错误码和报错正文请保留，不要整段删。',
      emptyIndexTitle: '索引暂时取不到',
      emptyIndexBody: '本地已装的 {n} 个包仍可查看。',
      emptyAllTitle: '这里还没有内容',
      emptyAllBody: '检查插件源地址，或稍后再来。',
      emptySearchTitle: '没找到「{q}」',
      clearSearch: '清空搜索',
      retry: '重试',
      loading: '正在读取索引…',
      groupEmptyTitle: '这个分组暂时没有内容',
      groupEmptyBody: '换个分组，或清空筛选看看全部。',
      groupProvided: 'DSH 自带',
      descProvided: '随 DSH 安装一起提供，没装进本机配置；只在「全部」里出现。',
      verMismatch: '已装 {a} · 索引提供 {b}',
      resultCount: '筛选结果 {n} 个',
    }
    const en = {
      title: 'Mark Market',
      searchPlaceholder: 'Search name or keyword ({n})',
      chipAll: 'All {n}',
      chipTodo: 'To do {n}',
      chipInstall: 'Installable {n}',
      chipInstalled: 'Installed {n}',
      groupTodo: 'To do',
      groupInstall: 'Installable',
      groupInstalled: 'Installed',
      descTodo: 'Anything with an update comes first.',
      descInstall: 'In the index, not on this machine. Shown by default.',
      descInstalled: 'Installed here. Folded by default.',
      collapse: 'Collapse',
      expand: 'Expand',
      badge0: 'Update',
      badge1: 'Reinstall',
      badgeRegistry: 'Update on the Plugins page',
      badgeGitOther: 'Another version needed',
      badge2: 'Install',
      badge3: 'Latest',
      badge4: 'Source cannot update',
      badge5: 'Unknown',
      badgeRemovableUnknown: 'Removability unknown',
      badge6: 'Incompatible with this DSH',
      badge7: 'Bundled with DSH',
      badgeDifferent: 'Version differs',
      badgeIncompatVersion: 'This version is incompatible',
      groupIncompatible: 'Cannot install',
      descIncompatible: 'Not installed here, and this DSH cannot install it — counted as neither.',
      hintReinstall: 'Uninstall it on the Plugins page before installing another version.',
      hintRemovableUnknown: 'The host did not report this bundle, so whether it can be removed is unknown; do not uninstall yet.',
      install: 'Install',
      confirmInstall: 'Click Install again to confirm v{v} (an exemption does not confirm this install)',
      update: 'Update',
      more: 'Details ({n} chars)',
      less: 'Hide details',
      noDesc: '(the index gives no description)',
      notCompatible: 'Not compatible with this DSH',
      hintRegistry: 'Update it on the Plugins page.',
      hintGitOther: 'The indexed version is not a commit of the original repository.',
      hintPickVersion: 'This version is incompatible; pick another one on the Plugins page.',
      installFailureNoteShort: 'Trouble installing? Do not retry and do not close the dialog yet. Keep the error line; if the dialog offers installation details, open them and keep the command, the exit code and the relevant log lines too. Remove passwords, tokens, signed download links and local paths containing your account name before sending them to us.',
      installFailureNoteBody: 'The error line in the dialog is the reason the install failed, so keep it first — the terminal output sometimes omits it (for example pnpm succeeded but the host then rejected the package as incompatible or not a bundle). The installation details are collapsed by default and their copy button copies only the terminal output; the install location, the command, the exit code and the full log path are rendered separately, so save those as well. The details name a full-log path whose file may be pnpm.log or something else such as git.log. A path alone is useless to us because we cannot read files on your machine: if you can open that log, keep the lines relevant to this attempt and send them with the rest; if you cannot, send the error line you already kept. Retrying or closing the dialog clears the error and the log path shown in it, though the log file on disk usually remains. Order: keep the error first, open the details if available and keep those fields, then retry. Use only a plain retry that grants no permissions, at most twice; if the button would make you approve something first, do not press it — send us what you kept instead. If the dialog was closed while the installation kept running in the background, check the installed section on the plugins page for a way to reopen it, and if there is one, reopen it and keep the evidence there too; if there is none, do not start over — just send us what you already kept. Before sending, remove internal addresses, keys or tokens, signed download links, private package names (for example, @private/package@version), local paths containing your account name, and any username and password embedded in a registry URL (shaped like https://user:password@registry). Keep the error code and message; do not delete the entire passage.',
      emptyIndexTitle: 'The index cannot be reached',
      emptyIndexBody: 'The {n} packages installed here can still be viewed.',
      emptyAllTitle: 'Nothing here yet',
      emptyAllBody: 'Check the plugin source address, or come back later.',
      emptySearchTitle: 'No match for “{q}”',
      clearSearch: 'Clear search',
      retry: 'Retry',
      loading: 'Reading the index…',
      groupEmptyTitle: 'Nothing in this group yet',
      groupEmptyBody: 'Pick another group, or clear the filter to see everything.',
      groupProvided: 'Bundled with DSH',
      descProvided: 'Ships with the DSH installation, not added to this profile; shown under All only.',
      verMismatch: 'installed {a} · index {b}',
      resultCount: '{n} results',
    }

    // 状态位是判据的锚（设计稿 §2.1/§2.2），固定不随语言变——本地化只做 UI 文案。
    // 改这几个字等于改判据，改前先看设计稿与自测里的 49 张硬锚点。
    const SLOT = Object.freeze({
      update: '有新版本',
      installed: '已装',
      latest: '最新',
      blocked: '这份安装来源不支持升级',
      blockedKey: '不支持升级',
      incompatible: '与当前 DSH 不兼容',
      incompatVersion: '本版与当前 DSH 不兼容',
      different: '与索引提供的版本不同',
      indexOffered: '索引提供',
      provided: 'DSH 自带',
      // 宿主没给这个包的记录：既不能说它能升，也不能说它没有更新通道（Codex 六轮 P2-2）。
      removableUnknown: '可卸载性未知',
      separator: '｜',
    })

    // 官方白名单是数据，改名单不改规则（设计稿 §2.3）。
    const OFFICIAL = new Set(['马克 Bot', '马克插件市场', '马克技能包'])

    const EMPTY = Object.freeze({ bundles: [], entries: [], elsewhere: [], loading: false, problems: [], indexFailed: false })

    /** A localized text (string or language map) as the active-fallback string. */
    const text = (value, fallback) => {
      if (typeof value === 'string') return value
      if (value === undefined || value === null) return fallback
      return value.zh ?? value.en ?? fallback
    }

    /**
     * Unwrap a remote result: every `ctx.remote.*` call answers a `{ ok, value }` envelope
     * (参考实现 dsh-client-ui-plugin-market/lib/client.js：`const answer = await …listIndexes(); if (!answer.ok) …; const indexes = answer.value`).
     * 当裸值用会静默拿到 0 条——界面上就是「什么都没有」，不报错。
     */
    const call = async (promise) => {
      const answer = await promise
      if (answer === null || typeof answer !== 'object' || !('ok' in answer)) return answer
      if (answer.ok !== true) throw new Error(answer.error?.message ?? 'remote call refused')
      return answer.value
    }

    /**
     * 宿主的兼容性判定：compatible!==false 或主人做过豁免（exempted）都算能装。
     * 单看 compatible 会把豁免包说成「装不了」（Codex 二轮 P2-2）。
     */
    const compatibleOf = (version) => version?.compatibility?.compatible !== false
      || version?.compatibility?.exempted === true

    /** One index entry with the host's own facts attached; never a verdict of ours. */
    const describe = (entry, bundle) => {
      const versions = entry.versions ?? []
      const version = entry.defaultVersion ?? versions[0]?.version
      const chosen = versions.find(candidate => candidate.version === version) ?? versions[0]
      const install = chosen?.install
      const installation = entry.installation ?? { status: 'not-installed' }
      const updatable = bundle?.update === 'git' && chosen?.update === true && install?.spec !== undefined
        ? { version: chosen.version, spec: install.spec }
        : undefined
      // 有新版但本页升不了时，说清是哪一种；状态位统一成「这份安装来源不支持升级」，
      // 指路（去插件页 / 非原仓库提交）放到摘要前缀，不占状态位。
      // 三态，不是一个二选一：
      //   undefined   本页有通道能升（或压根不是「有新版」）
      //   'unknown'   宿主这次没给这个包的记录 —— 不知道有没有通道，也不知道能不能卸
      //   'no-channel' 宿主明确给了记录且没有 update：这条安装来源确认不支持升级
      // 把前两者混成 'no-channel'，就会把「不知道」说成「劝你卸载」（Codex 六轮 P2-2）。
      const blocked = installation.status !== 'update-available' || updatable !== undefined
        ? undefined
        : bundle === undefined
          ? 'unknown'
          : bundle.update === undefined
            ? 'no-channel'
            : bundle.update === 'registry'
              ? 'registry'
              : 'git-other'
      return {
        name: entry.name,
        title: text(entry.title, entry.name),
        description: text(entry.description, ''),
        version,
        spec: install?.spec,
        registry: install?.registry,
        installation,
        // 宿主说了算：只读 / 由安装自带 / 装不进 profile 的包卸不掉，
        // 这时不能给「先卸载再装」的指路（Codex 四轮 P3-1）。
        // 三态：宿主说 true 才可卸，说 false 即不可卸，没给字段＝不知道（undefined 不等于 false）。
        removable: bundle === undefined || bundle.removable === undefined ? undefined : bundle.removable === true,
        // 宿主的 MarketCompatibility：{compatible:false, runtimeVersion, requirements, exempted}。
        // exempted=true 表示主人给这个包做过兼容性豁免——原生 Discover 认这个旗标，照样能装。
        // 只看 compatible 会把它判成「装不了」，学员本来能装的包被我们劝退（Codex 二轮 P2-2）。
        compatible: compatibleOf(chosen),
        // 兼容性只对「当前显示的那一版」成立。别版有豁免时不能说整包装不了——
        // 原生 Discover 允许用户选那一版装（Codex 三轮 P2-2）。
        installableElsewhere: compatibleOf(chosen) !== true
          && versions.some(candidate => compatibleOf(candidate) === true),
        updatable,
        blocked,
        // 索引里那一版本身能不能装（有豁免也算能装）。
        replaceable: compatibleOf(chosen) === true,
        // 只是允许装，不等于这一版已确认——豁免件安装前必须再问一次（cordis.patch.yml:3）。
        exempted: chosen?.compatibility?.exempted === true,
      }
    }

    /**
     * Build the market from a browser plugin context.
     * @param ctx - the browser plugin context (remote only; slots and locale stay here).
     * @returns the market the tab body binds.
     */
    const createMarket = (ctx) => {
      let snapshot = EMPTY
      const listeners = new Set()
      let disposed = false
      // 每次 refresh 领一个代数：旧请求晚回来时不许覆盖新目录（Codex 五轮 P2-2）。
      let generation = 0

      const emit = (next) => {
        if (disposed) return
        snapshot = { ...snapshot, ...next }
        for (const listener of listeners) listener()
      }
      const note = (problems, value) => {
        const message = String(value?.message ?? value)
        if (!problems.includes(message)) problems.push(message)
      }

      /**
       * Every configured index, in configured order; one entry per package name, first index wins.
       *
       * 三件 Codex 审出来的事，都在这里：
       *   P2-5 翻完宿主的 nextOffset（每页最多 100 条）——只取首页会让第 101 条之后的包「搜不到」。
       *   P2-6 failed 只看「有没有一个源成功」，与条目数无关：一源失败一源成功返回 0 条，那是空索引不是取不到。
       *   P2-7 force=true 时给 search 带 refresh:true，绕过宿主 10 分钟缓存——「重试」必须真的重取。
       * 三轮又两条：P2-1 failed 数的是「可用源」（被丢弃的源算失败，空索引算成功）；
       *              P3-3 重启翻页不带 refresh，吃宿主刚返回的那份替换文档。
       */
      const readIndexes = async (bundlesByName, problems, force) => {
        const sources = await call(ctx.remote.pluginMarket.listIndexes())
        const list = Array.isArray(sources) ? sources : []
        const entries = []
        const seen = new Set()
        // 数「有可用条目的源」，不是数「单页响应成功」：一个源翻页期间被丢弃时，
        // 它的页响应确实成功过，但一条可用条目都没留下——那是读失败，不是成功
        // （Codex 三轮 P2-1）。合法空索引（读完、0 条）仍算可用。
        let usable = 0
        const MAX_PAGES = 20
        for (const source of list) {
          const localNames = []          // 本源这一轮收了谁，翻页重启时要能撤
          let sourceOk = 0               // 本源成功读到几页
          let snapshotAt                 // 第一页的 fetchedAt：后续页必须落在同一份文档上
          let restarted = false
          let gaveUp = false              // 本源的翻页被放弃：页读过，但没有一条可用条目
          let offset = 0
          for (let page = 0; page < MAX_PAGES; page += 1) {
            const query = { text: '', sort: { kind: 'index' }, offset, limit: 100 }
            // 只有第一页强制重取；后续页带上第一页的 fetchedAt，要求宿主给同一份快照。
            // 每页都 refresh 会让宿主每页重取一份新文档，中间有插入/重排就会漏包（Codex 二轮 P2-1）。
            // 只有最初那一次强制重取；重启翻页时不再带 refresh——
            // 宿主刚返回的替换文档就是可用快照，重启再逼它走一次网络，
            // 那次失败会让整份目录消失（Codex 三轮 P3-3）。
            if (page === 0 && force === true && !restarted) query.refresh = true
            else if (page > 0 && snapshotAt !== undefined) query.fetchedAt = snapshotAt
            let answer
            try {
              answer = await call(ctx.remote.pluginMarket.search(source.url, query))
            } catch (error) {
              note(problems, error)
              break
            }
            sourceOk += 1
            const at = answer?.fetchedAt
            if (page === 0) snapshotAt = at
            else if (at !== undefined && snapshotAt !== undefined && at !== snapshotAt) {
              // 文档在翻页中间换了：这份拼起来的列表不可信，撤掉本源已收的条目、从头再来一次。
              for (const name of localNames) { entries.splice(entries.findIndex(e => e.name === name), 1); seen.delete(name) }
              localNames.length = 0
              // 撤条目也要撤页数：否则「重启首页那次直接失败」时 sourceOk 还留着上一轮的那个 1，
              // 一条可用条目都没有却算读成功，横幅与「重试」都不出（Codex 四轮 P2-3）。
              sourceOk = 0
              if (restarted) {
                problems.push(`${source.url}：翻页期间索引持续变化，已放弃本源的翻页`)
                gaveUp = true
                break
              }
              restarted = true
              snapshotAt = undefined
              offset = 0
              page = -1
              continue
            }
            for (const entry of answer?.entries ?? []) {
              if (seen.has(entry.name)) continue
              seen.add(entry.name)
              localNames.push(entry.name)
              entries.push(describe(entry, bundlesByName.get(entry.name)))
            }
            const next = answer?.nextOffset
            if (next === null || next === undefined) break
            offset = next
            if (page === MAX_PAGES - 1) problems.push(`${source.url}：条目超过 ${MAX_PAGES * 100} 条，只读到前 ${MAX_PAGES * 100} 条`)
          }
          // 一个源只有在「至少读到一页、且没被丢弃」时才算可用；空索引照算可用。
          if (gaveUp !== true && sourceOk > 0) usable += 1
          // listIndexes 带的是「这次读取之前」的错误；本源这次读成了就不再报它（Codex 二轮 P2-4）。
          if (source?.error !== undefined && sourceOk === 0) problems.push(`${source.url}：${source.error}`)
        }
        return { entries, failed: list.length > 0 && usable === 0 }
      }

      const refresh = async (force) => {
        if (disposed) return
        const mine = ++generation
        emit({ loading: true, problems: [], indexFailed: false })
        const problems = []
        let bundles = []
        let entries = []
        let elsewhere = []
        let indexFailed = false
        try {
          const listed = await call(ctx.remote.pluginManager.listBundles())
          const rows = Array.isArray(listed) ? listed : (listed?.bundles ?? [])
          bundles = rows.map(row => ({
            name: row.name,
            version: row.version,
            // 宿主说了算。缺 update 就是宿主会拒升级（tgz / file: / 短 hash / 官方 / 只读）。
            update: row.update,
            installed: row.installed,
            // 宿主说这包卸不掉（只读 / 自带 / 不在 profile），就别劝人去卸载（Codex 四轮 P3-1）。
            removable: row.removable,
          }))
        } catch (error) {
          note(problems, error)
        }
        const listed = new Set()
        try {
          const byName = new Map(bundles.map(bundle => [bundle.name, bundle]))
          const read = await readIndexes(byName, problems, force === true)
          entries = read.entries
          indexFailed = read.failed
          for (const entry of entries) listed.add(entry.name)
        } catch (error) {
          // 索引整个取不到：置位给界面，让空态说「索引暂时取不到」而不是「0 条」。
          indexFailed = true
          note(problems, error)
        }
        // 索引失败也要算：本地已装的包照设计稿 §7 继续列出，不许因为索引挂了就变成空页。
        elsewhere = bundles
          .filter(bundle => bundle.installed === true && !listed.has(bundle.name))
          .map(bundle => ({ name: bundle.name, version: bundle.version, update: bundle.update }))
        // 代数对不上＝期间有更新的 refresh 完成过：这份结果已过期，不许写回目录（Codex 五轮 P2-2）。
        if (mine !== generation || disposed) return
        emit({ bundles, entries, elsewhere, indexFailed, loading: false, problems })
      }

      return {
        getSnapshot: () => snapshot,
        subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener) },
        refresh,
        bundlesChanged: () => { void refresh() },
        sourcesChanged: () => { void refresh() },
        // 「重试」走这条：带 refresh:true 真重取，不吃宿主缓存（Codex P2-7）。
        retry: () => { void refresh(true) },
        reset: () => { emit({ ...EMPTY }) },
        dispose: () => { disposed = true; listeners.clear() },
      }
    }

    // ================= 判据与排序（纯函数，自测直接调） =================

    const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? '?'))

    /**
     * 版本显示：本机装的那个在前；两个都确知且不同就把两个都写上（审查 F3）。
     * mismatch=true（宿主的 different-version：本机装的更高、或不是合法 SemVer）时不能用箭头——
     * 箭头读起来像升级路径，而这是降级或对不上（Codex 三轮 P3-6）。
     */
    const versionLabelOf = (installed, offered, mismatch, label) => {
      if (installed !== undefined && offered !== undefined && installed !== offered) {
        // 文案走 t()：英文界面不许出中文（Codex 四轮 P3-2）。SLOT 只做内部判据，不外露。
        return mismatch === true
          ? (label === undefined
            ? `${SLOT.installed} v${installed} · ${SLOT.indexOffered} v${offered}`
            : fill(label, { a: `v${installed}`, b: `v${offered}` }))
          : `v${installed} → v${offered}`
      }
      const only = installed ?? offered
      return only === undefined ? undefined : `v${only}`
    }

    /** 状态位 / 描述段：只按第一个「｜」切，别处不判状态（设计稿 §2.1）。 */
    const splitStatus = (sub) => {
      const raw = String(sub ?? '')
      const at = raw.indexOf(SLOT.separator)
      return at < 0
        ? { slot: raw.trim(), desc: '' }
        : { slot: raw.slice(0, at).trim(), desc: raw.slice(at + SLOT.separator.length) }
    }

    /** S0–S5（设计稿 §2.2）。入参是已经切好状态位的卡片。 */
    const statusRank = (card) => {
      const slot = card.slot
      // 「本版不兼容」必须先判：「本版与当前 DSH 不兼容」含「与当前 DSH 不兼容」这个子串。
      // 这一版不兼容、别版有豁免时包仍算可安装，只指路去选版本（Codex 三轮 P2-2）。
      if (slot.includes(SLOT.incompatVersion)) return 2
      // S6 与当前 DSH 不兼容：本机没有、也装不了，既不属于「可安装」，也不该混进「状态未知」。
      if (slot.includes(SLOT.incompatible)) return 6
      // S7 随 DSH 自带：不是本机装的，但也不是待装的。
      if (slot.includes(SLOT.provided)) return 7
      if (slot.startsWith(SLOT.update)) return slot.includes(SLOT.blockedKey) ? 1 : 0
      if (slot.startsWith(SLOT.installed)) {
        if (slot.includes(SLOT.latest)) return 3
        // S4 只认宿主给的机器字段 sourceCannotUpdate（bundle.update 缺失）。
        // 不许看 desc 的任何前缀——描述是索引的自由文本，凑巧这么开头就会误判（Codex P2-3）。
        if (card.sourceCannotUpdate === true) return 4
        // 「与索引提供的版本不同」也落这里：状态是已知的，只是跟索引对不上，仍需人看一眼。
        return 5
      }
      // 状态位既不是「有新版本」也不是「已装」＝索引里有、本机没有。
      return 2
    }

    // G1 待处理 / G2 可安装 / G3 已安装 / G4 装不了（未装且与当前 DSH 不兼容）/ G5 DSH 自带。
    // 自带件没装进 profile，就不许挂在「已安装」里假装自己在那儿：计数、chip 筛选、分区渲染
    // 全部只读 card.group 这一个地方，没有第二套判据（Codex 四轮遗留条）。
    const groupOf = (rank) => rank <= 1 ? 1 : rank === 2 ? 2 : rank === 6 ? 4 : rank === 7 ? 5 : 3

    /** norm(title)：小写 → 去 @scope/ → 去 dsh- / dsh_ → 去空格（设计稿 §2.4）。 */
    const normTitle = (title) => String(title ?? '')
      .toLowerCase()
      .replace(/^@[^/]+\//, '')
      .replace(/^dsh[-_]/, '')
      .replace(/[\s\u3000]/g, '')

    /** 一行摘要：首句 → 超 60 字截断加「…」→ 空则给占位（设计稿 §5）。 */
    const summarize = (description, empty) => {
      const flat = String(description ?? '').replace(/\s+/g, ' ').trim()
      if (flat === '') return empty
      const sentence = (flat.match(/^[^。！？；]*[。！？；]?/)?.[0] ?? '').trim() || flat
      return sentence.length > 60 ? `${sentence.slice(0, 60)}…` : sentence
    }

    /** 四级排序：状态枚举 → 官方白名单 → norm(title) → 原始标题码位（设计稿 §2.2–§2.5）。 */
    const compareCards = (a, b) => a.rank - b.rank
      || (b.official ? 1 : 0) - (a.official ? 1 : 0)
      || (a.norm < b.norm ? -1 : a.norm > b.norm ? 1 : 0)
      || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0)

    /**
     * 把行变成卡片：切状态位、定枚举、定组、算摘要、排序。
     * @param rows - [{ key, title, sub, indexDescription, version, button, run }]
     *   sub 是状态位｜描述段；indexDescription 是索引给的原描述（摘要只用它，判据不用）。
     * @param t - 取词函数（只用于「（索引未给描述）」这类占位）。
     */
    const buildCards = (rows, t) => rows.map(row => {
      const { slot, desc } = splitStatus(row.sub)
      const card = { ...row, slot, desc }
      card.rank = statusRank(card)
      card.group = groupOf(card.rank)
      card.official = OFFICIAL.has(row.title)
      card.norm = normTitle(row.title)
      card.summary = summarize(row.indexDescription, t('noDesc'))
      return card
    }).sort(compareCards)

    /**
     * 检索：标题 + 索引描述全文，不区分大小写，子串匹配（设计稿 §6）。
     * 检索用整串是允许的——它是用户主动输入的查询，不是状态判定。
     */
    const matchesKeyword = (card, keyword) => keyword === '' ? true
      : `${card.title} ${card.indexDescription}`.toLowerCase().includes(keyword)

    /**
     * 一次安装确认要锁住的东西：版本 + 来源。
     * 只存 package key 是不够的——目录一刷新，版本或来源就可能换，下一次点击提交的
     * 就是另一个目标，而学员确认过的还是旧的。cordis.patch.yml:3 写的是「逐个确认」，
     * 确认的必须是「确切这一版、这个来源」（Codex 六轮 P2-1）。
     */
    const confirmTargetOf = (action) => action === undefined ? undefined : {
      version: action.version,
      spec: action.spec,
      registry: action.registry,
    }

    /**
     * 挂起中的确认还作不作数。
     * 'ask'   还没问过，或者问的是另一个包 → 现在就该问
     * 'cancel' 目标变了（版本/来源任一处不同）→ 作废，并且不再拿旧目标提交
     * 'submit' 目标一字未变 → 可以提交
     */
    const confirmDecision = (pending, key, action) => {
      if (pending === undefined || pending === null || pending.key !== key) return 'ask'
      const now = confirmTargetOf(action)
      if (now === undefined) return 'cancel'
      return pending.target.version === now.version
        && pending.target.spec === now.spec
        && pending.target.registry === now.registry
        ? 'submit'
        : 'cancel'
    }

    /** 这张卡给哪个按钮。只有两种是真能用的：
     *   update  宿主通道接受（updatable 由 updateRefusal + 该版 update 布尔共同决定）
     *   install 本机没有、兼容、且索引给了 spec
     * 其余一律不给——安装不能替换已装副本（DiscoverSection.tsx:201-210），
     * 挂了「重装」就是死钮（Codex P2-1）。
     */
    const actionOf = (entry) => entry.updatable !== undefined
      ? 'update'
      : entry.installation?.status === 'not-installed' && entry.compatible === true && entry.spec !== undefined
        ? 'install'
        : null

    /**
     * 三组张数：[待处理, 可安装, 已安装]。
     * 只数 1–3 这三组：G4「装不了」既不算已装也不算可安装，G5「DSH 自带」没装进 profile。
     * 归属直接从 card.group 读——上一版这里有第二套（rank 7 → 0），
     * 于是「已安装 0」和 G3 分区里那张卡对不上（Codex 四轮遗留条）。
     */
    const countGroups = (cards) => {
      const counts = [0, 0, 0]
      for (const card of cards) if (card.group >= 1 && card.group <= 3) counts[card.group - 1] += 1
      return counts
    }

    /**
     * 快照 → 行。组件渲染与自测走同一份代码：两处各写一遍必漂
     * （上一版自测里就有一份照抄的行构造，判据一改两边就不同步）。
     * 行只带判据事实与文案键；按钮回调由组件层按 props 接上。
     * @param snapshot - the market snapshot.
     * @param t - 取词函数（可省；省了用 SLOT 那套内部文案，自测与兜底用）。
     */
    const buildRows = (snapshot, t) => {
      const rows = []
      for (const entry of snapshot.entries) {
        const installedVersion = entry.installation.installedVersion
        const have = installedVersion ?? entry.version
        // 两版都确知但不一致（宿主的 different-version：本机装的更高、或不是合法 SemVer）。
        const knownMismatch = installedVersion !== undefined && entry.version !== undefined
          && installedVersion !== entry.version
          && entry.installation.status !== 'not-installed'
          && entry.installation.status !== 'update-available'
        let slot
        let badgeKey
        let badgeTone
        let hintKey
        // 两半都用严格判定，缺省不算否定：
        //   A 宿主明确说卸不掉（removable===false）
        //   B 索引里有替代版，且那一版 incompatible 且未被豁免（replaceable===false）
        // 任一条成立才出阻塞态、才不劝卸载（Codex 五轮 P2-1）。
        const blockedNoReinstall = entry.blocked === 'no-channel'
          && (entry.removable === false
            || (entry.version !== undefined && entry.replaceable === false))
        // 宿主没给这个包的记录：不算「没有通道」，也不算「可以卸载」。
        const blockedUnknown = entry.blocked === 'unknown'
        if (entry.installation.status === 'not-installed') {
          if (entry.compatible === true) slot = String(entry.version ?? '')
          else if (entry.installableElsewhere === true) {
            // 这一版不兼容、别版有豁免：包仍算可安装，只把这一版标出来并指路选版本。
            slot = `${entry.version ?? ''} · ${SLOT.incompatVersion}`
            badgeKey = 'badgeIncompatVersion'
            badgeTone = 5
            hintKey = 'hintPickVersion'
          } else slot = `${entry.version ?? ''} · ${SLOT.incompatible}`
        } else if (entry.updatable !== undefined) {
          slot = `${SLOT.update} ${entry.updatable.version}`
        } else if (entry.installation.status === 'update-available') {
          // 有新版但本页升不了：状态位统一，指路进摘要前缀（不占状态位）。
          slot = blockedNoReinstall
            ? `${SLOT.installed} ${have ?? ''} · ${SLOT.blocked}`
            : blockedUnknown
              ? `${SLOT.update} ${entry.version ?? ''} · ${SLOT.removableUnknown}`
              : `${SLOT.update} ${entry.version ?? ''} · ${SLOT.blocked}`
        } else if (entry.installation.status === 'provided') {
          // 随 DSH 自带：不是本机装的，也不是待装的，给独立标记（Codex P3-9）。
          slot = `${SLOT.installed} ${have ?? ''} · ${SLOT.provided}`
        } else if (knownMismatch) {
          // 本机 2.0.0、索引只给 1.0.0：状态是已知的「对不上」，不是「未知」，
          // 更不能写成 v2.0.0 → v1.0.0 那种像升级路径的样子（Codex 三轮 P3-6）。
          slot = `${SLOT.installed} ${have} · ${SLOT.different}`
          badgeKey = 'badgeDifferent'
          badgeTone = 5
        } else if (installedVersion !== undefined && installedVersion === entry.version) {
          // 「最新」只在两个版本都确知且相等时成立；任一缺失一律落 S5——
          // 把「不知道」说成「最好了」，用户就不会再去管它（审查 F1）。
          slot = `${SLOT.installed} ${have ?? ''} · ${SLOT.latest}`
        } else {
          slot = `${SLOT.installed} ${have ?? ''}`
        }
        if (badgeKey === undefined) {
          // 灰底徽章文案按宿主给的 blocked 分：registry 是「能在插件页原地升」，
          // 不是「需重装」——把两者都叫需重装会逼用户去卸载（Codex 二轮 P2-3）。
          if (entry.blocked === 'registry') badgeKey = 'badgeRegistry'
          else if (entry.blocked === 'git-other') badgeKey = 'badgeGitOther'
          else if (blockedUnknown) { badgeKey = 'badgeRemovableUnknown'; badgeTone = 5 }
        }
        if (hintKey === undefined) {
          if (entry.blocked === 'registry') hintKey = 'hintRegistry'
          else if (entry.blocked === 'git-other') hintKey = 'hintGitOther'
          // 「先卸载再装」只在宿主真允许卸载时才说：只读 / 自带 / 装不进 profile 的包卸不掉，
          // 让主人去卸载是空指路（Codex 四轮 P3-1）。
          // 只有宿主明确说这一份「可以移除」才劝卸载；true 之外一律不给卸载指引。
          // 原来写的是 `!== false`：宿主没给字段（undefined）也算通过，等于拿「不知道」当「可以」。
          else if (entry.blocked === 'no-channel' && blockedNoReinstall !== true && entry.removable === true) hintKey = 'hintReinstall'
          else if (blockedUnknown) hintKey = 'hintRemovableUnknown'
        }
        // 「重装」不给按钮：宿主文档写明安装不能替换已装副本（DiscoverSection.tsx:201-210），
        // 挂了就是死钮（Codex P2-1）。改成摘要行一句指路。
        const button = actionOf(entry)
        const description = entry.description ?? ''
        rows.push({
          key: `e-${entry.name}`,
          title: entry.title || entry.name,
          sub: description === '' ? slot : `${slot}${SLOT.separator}${description}`,
          indexDescription: description,
          versionLabel: versionLabelOf(installedVersion, entry.version, knownMismatch, t === undefined ? undefined : t('verMismatch')),
          sourceCannotUpdate: blockedNoReinstall === true,
          badgeKey,
          badgeTone,
          hintKey,
          button,
          action: button === 'update'
            ? { kind: 'update', packageName: entry.name, version: entry.updatable.version, spec: entry.updatable.spec }
            : button === 'install'
              ? { kind: 'install', spec: entry.spec, registry: entry.registry, title: entry.title || entry.name, version: entry.version, exempted: entry.exempted === true }
              : undefined,
        })
      }
      for (const bundle of snapshot.elsewhere) {
        // 这份「来源不支持升级」是**本地生成的状态说明**，不是索引给的描述（索引里没有这个包）。
        // S4 的判据锚在它上面，所以必须放进 desc 位；摘要另用 indexDescription（空 → 「（索引未给描述）」）。
        const status = bundle.update === undefined ? SLOT.blocked : ''
        rows.push({
          key: `x-${bundle.name}`,
          title: bundle.name,
          sub: status === ''
            ? `${SLOT.installed} ${bundle.version ?? ''}${SLOT.separator}`
            : `${SLOT.installed} ${bundle.version ?? ''}${SLOT.separator}${status}`,
          indexDescription: '',
          versionLabel: versionLabelOf(bundle.version, undefined),
          // 宿主字段说了算：bundle.update 缺失 = 这条安装来源不支持升级（S4 的唯一判据）。
          sourceCannotUpdate: bundle.update === undefined,
          badgeKey: undefined,
          badgeTone: undefined,
          hintKey: undefined,
          button: null,
          action: undefined,
        })
      }
      return rows
    }

    /**
     * 空态该出哪几条（审查 F4 / 验收 N2）。四类各判各的，允许并列：
     *   index  索引拉不到（本地已装仍列）
     *   all    全空
     *   search 有关键词且无命中 —— 只有有关键词才叫「没找到」
     *   group  没有关键词、只是这个分组空 —— 不给「清空搜索」，因为没有搜索可清
     */
    const emptyStateKeys = ({ indexFailed, total, visible, keyword, chipGroup }) => {
      const keys = []
      if (indexFailed === true) keys.push('index')
      if (total === 0) keys.push('all')
      if (total > 0 && visible === 0) {
        if (keyword !== '') keys.push('search')
        else if (chipGroup !== 0) keys.push('group')
      }
      return keys
    }

    // ================= 样式（按设计稿 §4；全部行内，无外链） =================

    // 所有颜色都走宿主令牌：深浅两套由 body[data-ds-dark-theme] 换值，本页一个色值都不写死。
    // 这 11 个令牌都在宿主真实页面上取到过非空计算值（回执里有逐条计算值与明暗两套读数）。
    const T = {
      ink: 'var(--dsw-alias-label-primary)',
      ink2: 'var(--dsw-alias-label-secondary)',
      onInk: 'var(--dsw-alias-label-primary-foreground)',
      line: 'var(--dsw-alias-border-l2)',
      surface: 'var(--dsw-alias-bg-base)',
      layer: 'var(--dsw-alias-bg-layer-2)',
      business: 'var(--dsw-alias-state-business-primary)',
      warn: 'var(--dsw-alias-state-warn-primary)',
      success: 'var(--dsw-alias-state-success-primary)',
      danger: 'var(--dsw-alias-state-error-primary)',
    }
    /**
     * 语义底色：把宿主 state 令牌按比例混进当前底色（原生 Discover 的状态胶囊就是这么配的：
     * 底色带语义、字色取 label 层）。混的是令牌不是色值，深浅两套自动跟着换。
     */
    const tint = (token, percent) => `color-mix(in srgb, ${token} ${percent}%, var(--dsw-alias-bg-base))`
    // 徽章＝淡语义底 + label 字色。不拿 state 原色当字色：琥珀、绿那类强调色
    // 对 11px 小字只有 2:1 上下，写上去就是新的对比度坑。
    const BADGE = {
      0: { fg: T.ink, bg: tint(T.warn, 14) },
      1: { fg: T.ink2, bg: T.layer },
      2: { fg: T.ink, bg: tint(T.business, 12) },
      3: { fg: T.ink, bg: tint(T.success, 12) },
      4: { fg: T.ink2, bg: T.layer },
      5: { fg: T.ink, bg: tint(T.warn, 10) },
      6: { fg: T.ink, bg: tint(T.danger, 10) },
      7: { fg: T.ink2, bg: T.layer },
    }
    const S = {
      root: { padding: '0 24px 32px', maxWidth: 1400, color: T.ink, fontSize: 13, lineHeight: 1.55 },
      topbar: {
        // 吸顶保留，但让位给宿主插件页页头，滚动长列表时 Discover/Installed 页签仍然点得到（Codex 四轮 P2-1）。
        // top 用 --plugin-header-scroll-padding：它由宿主设在滚动容器（.pageBody）上、我们能继承，
        // 值就是「压缩后页头高度 + 8」。--plugin-header-paint-height 只设在页头元素自己身上，
        // 我们的 tab 内容不在它的子树里，读不到（实测 computed top 会掉成 0）。
        // 页头在滚动到 80px 后才压缩；而本栏要等内容滚过自身顶边（≥88px）才吸附，两者不冲突。
        // zIndex 压在宿主页头的 2 之下：即使瞬时重叠，也是页头盖我们，不是我们盖页签。
        position: 'sticky', top: 'var(--plugin-header-scroll-padding, 0px)', zIndex: 1,
        background: T.surface, borderBottom: `1px solid ${T.line}`,
        padding: '14px 0 12px', margin: '0 -24px', paddingLeft: 24, paddingRight: 24,
      },
      searchrow: { display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' },
      search: {
        flex: '1 1 220px', minWidth: 160, height: 32, border: `1px solid ${T.line}`, borderRadius: 8,
        padding: '0 12px', fontSize: 13, color: T.ink, background: T.layer,
        // 键盘用户必须看得见焦点：给一条能看见的焦点环，不做 outline:none（Codex P3-10）。
        outline: 'none',
        boxShadow: 'none',
      },
      searchFocused: { borderColor: T.ink, boxShadow: `0 0 0 2px ${T.line}` },
      chips: { display: 'flex', gap: 8, flexWrap: 'wrap' },
      chip: { height: 28, padding: '0 12px', borderRadius: 14, border: `1px solid ${T.line}`, background: T.surface, fontSize: 12, color: T.ink2, cursor: 'pointer' },
      // 选中态用「前景色作底、底色作字」的互反配对，深浅两套都自带对比。
      chipOn: { height: 28, padding: '0 12px', borderRadius: 14, border: `1px solid ${T.ink}`, background: T.ink, fontSize: 12, color: T.surface, cursor: 'pointer' },
      group: { marginTop: 20 },
      groupHead: { display: 'flex', alignItems: 'center', gap: 10 },
      groupName: { margin: 0, fontSize: 14, fontWeight: 600, letterSpacing: '.2px' },
      // 小字一律 label-secondary：tertiary 在浅色下只有 3.7:1，11–12px 不达 4.5（实测见回执）。
      groupCount: { marginLeft: 8, fontSize: 11, fontWeight: 500, color: T.ink2, background: T.layer, borderRadius: 9, padding: '1px 7px' },
      groupToggle: { marginLeft: 'auto', fontSize: 12, color: T.ink2, background: 'none', border: 0, cursor: 'pointer', padding: 0 },
      groupDesc: { margin: '4px 0 10px', fontSize: 12, color: T.ink2 },
      list: { listStyle: 'none', margin: 0, padding: 0 },
      card: { borderTop: `1px solid ${T.line}`, padding: '9px 0', listStyle: 'none' },
      // 窄面板里长徽章或一对长预发布版本号会把整行吃光，而唯一能缩到 0 的就是包名——
      // 允许换行，并给标题一个下限：宁可多占一行，也不让用户认不出这是哪个包（Codex 三轮 P3-5）。
      cardHead: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 8, rowGap: 4 },
      cardTitle: { fontSize: 13, fontWeight: 500, color: T.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: '1 1 120px', minWidth: 96 },
      badge: { fontSize: 11, lineHeight: '16px', padding: '0 7px', borderRadius: 8, whiteSpace: 'nowrap', flex: '0 0 auto' },
      // 长预发布版本号要能换行：白空格 nowrap + 固定 flex 会把它直接裁掉（Codex 四轮 P3-4）。
      cardVer: { fontSize: 11, color: T.ink2, fontVariantNumeric: 'tabular-nums', whiteSpace: 'normal', overflowWrap: 'anywhere', maxWidth: '100%', flex: '0 1 auto' },
      headButton: { marginLeft: 'auto', flex: '0 0 auto' },
      btnBase: { height: 26, padding: '0 12px', borderRadius: 7, fontSize: 12, cursor: 'pointer', border: `1px solid ${T.line}`, background: T.surface },
      btnInstall: { color: T.ink, borderColor: tint(T.business, 45), background: tint(T.business, 14) },
      // 主操作＝前景色作底、底色作字：深浅两套都自带最大对比，不写死任何一种。
      btnUpdate: { color: T.onInk, background: T.ink, borderColor: T.ink },
      btnReinstall: { color: T.ink2, borderColor: T.line, background: T.layer },
      sum: { margin: '3px 0 0', fontSize: 12, color: T.ink2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
      hint: { margin: '3px 0 0', fontSize: 12, color: T.ink2 },
      detail: { margin: '6px 0 0', fontSize: 12, color: T.ink2, background: T.layer, borderRadius: 6, padding: '8px 10px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' },
      more: { marginTop: 4, fontSize: 11, color: T.ink2, background: 'none', border: 0, padding: 0, cursor: 'pointer' },
      state: { marginTop: 20, padding: '14px 16px', border: `1px solid ${T.line}`, borderRadius: 8, background: T.surface },
      stateTitle: { margin: '0 0 6px', fontSize: 13, fontWeight: 500 },
      stateBody: { margin: 0, fontSize: 12, color: T.ink2 },
      stateAction: { marginTop: 10, height: 26, padding: '0 12px', fontSize: 12, borderRadius: 7, border: `1px solid ${T.line}`, background: T.surface, cursor: 'pointer' },
      problem: { margin: '10px 0 0', fontSize: 12, color: T.ink2 },
      installNote: { margin: '8px 0 0', fontSize: 12, color: T.ink2, lineHeight: 1.6, overflowWrap: 'anywhere' },
      installNoteSummary: { cursor: 'pointer', color: T.ink2, fontSize: 12, lineHeight: 1.6 },
      installNoteBody: { margin: '6px 0 0', fontSize: 12, color: T.ink2, lineHeight: 1.6, overflowWrap: 'anywhere' },
      // 读屏用：常驻但看不见，内容随筛选结果变化（Codex 四轮 P3-5）。
      live: { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 },
    }

    // ================= 组件 =================

    /** 状态徽章：文案与配色按设计稿 §4.2。 */
    const Badge = (props) => h('span', {
      className: 'mark-market-badge',
      style: { ...S.badge, color: BADGE[props.tone ?? props.rank].fg, background: BADGE[props.tone ?? props.rank].bg },
    }, props.label)

    /** 一张卡：标题 / 徽章 / 版本 / 动作 + 一行摘要 + 展开全文 + 展开按钮。默认收起。 */
    const Card = (props) => {
      const { card, t, open, onToggle } = props
      const canExpand = card.indexDescription !== '' && card.indexDescription !== undefined
      return h('li', { className: 'mark-market-card', style: S.card, 'data-group': card.group, 'data-rank': card.rank },
        h('div', { className: 'mark-market-main' },
          h('div', { className: 'mark-market-head', style: S.cardHead },
            h('span', { className: 'mark-market-title', style: S.cardTitle, title: card.title }, card.title),
            h(Badge, { rank: card.rank, tone: card.badgeTone, label: t(card.badgeKey ?? `badge${card.rank}`) }),
            card.versionLabel === undefined ? null : h('span', { className: 'mark-market-ver', style: S.cardVer }, card.versionLabel),
            card.button === null || card.button === undefined
              ? null
              : h('button', {
                type: 'button',
                className: `mark-market-action mark-market-action-${card.button}`,
                style: { ...S.btnBase, ...S.headButton,
                  ...(card.button === 'install' ? S.btnInstall : card.button === 'update' ? S.btnUpdate : S.btnReinstall) },
                onClick: card.run,
              }, t(card.button))),
          open
            ? h('div', null,
              // 展开态原来只有 detail，把 hint 吞掉了：豁免件第一次点安装时没有确认提示。
              card.hint === undefined ? null : h('p', { className: 'mark-market-hint', style: S.hint }, card.hint),
              h('p', { className: 'mark-market-detail', style: S.detail }, card.indexDescription))
            : h('p', { className: 'mark-market-sum', style: S.sum }, [card.hint, card.summary].filter(Boolean).join(' ')),
          canExpand
            ? h('button', {
              type: 'button',
              className: 'mark-market-more',
              style: S.more,
              'aria-expanded': open ? 'true' : 'false',
              onClick: onToggle,
            }, open ? t('less') : fill(t('more'), { n: card.indexDescription.length }))
            : null))
    }

    /** 一组：标题 + 张数 + 收起/展开（G3 默认折叠）+ 卡片列表。 */
    const Group = (props) => {
      const { index, label, count, desc, collapsed, onToggleCollapse, cards, t, openKeys, toggleCard } = props
      return h('section', { className: 'mark-market-group', 'data-group': index, style: S.group },
        h('header', { className: 'mark-market-group-head', style: S.groupHead },
          h('h2', { className: 'mark-market-group-name', style: S.groupName }, label,
            h('span', { className: 'mark-market-group-count', style: S.groupCount }, String(count))),
          // 只有 G3 可折叠；G1/G2 一直摊开（验收 N1）。
          // 强制展开时也不挂——点了关不掉、却会偷偷改掉保存的折叠偏好（Codex P3-8）。
          !props.collapsible || props.forceExpanded === true
            ? null
            : h('button', {
              type: 'button',
              className: 'mark-market-group-toggle',
              style: S.groupToggle,
              'aria-expanded': collapsed ? 'false' : 'true',
              onClick: onToggleCollapse,
            }, collapsed ? t('expand') : t('collapse'))),
        h('p', { className: 'mark-market-group-desc', style: S.groupDesc }, desc),
        collapsed
          ? null
          : h('ul', { className: 'mark-market-list', style: S.list },
            ...cards.map(card => h(Card, {
              key: card.key,
              card,
              t,
              open: openKeys.has(card.key),
              onToggle: () => toggleCard(card.key),
            }))))
    }

    /** 空态 / 错误态（设计稿 §7）。 */
    const StateBlock = (props) => h('div', { className: 'mark-market-state', style: S.state },
      h('h3', { className: 'mark-market-state-title', style: S.stateTitle }, props.title),
      h('p', { className: 'mark-market-state-body', style: S.stateBody }, props.body),
      props.action === undefined
        ? null
        : h('button', { type: 'button', className: 'mark-market-state-action', style: S.stateAction, onClick: props.onAction }, props.action))

    // ================= 页面 =================

    /**
     * The tab body: index entries grouped into 待处理 / 可安装 / 已安装, with search and chips.
     * @param props - slot owner props: t, install, update (git-only), openPackage.
     */
    const MarketSection = (props) => {
      const t = props.t
      const [snapshot, setSnapshot] = react.useState(() => market.getSnapshot())
      const [query, setQuery] = react.useState('')
      const [chip, setChip] = react.useState('all')
      const [folded, setFolded] = react.useState({ 3: true })
      const [openKeys, setOpenKeys] = react.useState(() => new Set())
      const [searchFocused, setSearchFocused] = react.useState(false)
      // 豁免件：第一次点只是要确认，第二次点才真装（cordis.patch.yml:3 逐次确认）。
      // 存的是 { key, target }，target 锁住确切的版本与来源——只存 key 会在刷新后装错版本。
      const [confirming, setConfirming] = react.useState(null)
      // 挂起的目标已经变了：这次刷新后既不该继续显示旧的确认，也不该接受这次提交。
      react.useEffect(() => {
        if (confirming === null) return
        const row = buildRows(market.getSnapshot(), props.t).find(item => item.key === confirming.key)
        if (row === undefined) { setConfirming(null); return }
        if (confirmDecision(confirming, confirming.key, row.action) === 'cancel') setConfirming(null)
      })

      react.useEffect(() => {
        const off = market.subscribe(() => setSnapshot(market.getSnapshot()))
        void market.refresh()
        return off
      }, [])

      const toggleCard = (key) => setOpenKeys(previous => {
        const next = new Set(previous)
        if (next.has(key)) next.delete(key); else next.add(key)
        return next
      })

      // ---- 行 → 卡片（行构造与自测同一份代码 buildRows；状态位是判据锚） ----
      const rows = buildRows(snapshot, t).map(row => {
        const pending = confirming !== null && confirming.key === row.key
          && confirmDecision(confirming, row.key, row.action) !== 'cancel'
          ? confirming
          : null
        return {
          ...row,
          // 确认提示要在「展开详情」时也看得见：原来只挂在摘要行上，
          // 展开后只渲染 detail，第一次点安装就没有任何提示（Codex 六轮 P2-1）。
          hint: pending !== null
            ? fill(t('confirmInstall'), { v: String(row.action?.version ?? '') })
            : (row.hintKey === undefined ? undefined : t(row.hintKey)),
          run: row.action === undefined
            ? undefined
            : row.action.kind === 'update'
              ? () => props.update({ packageName: row.action.packageName, version: row.action.version, spec: row.action.spec })
              : row.action.exempted === true
                ? () => {
                  const decision = confirmDecision(confirming, row.key, row.action)
                  if (decision === 'submit') {
                    setConfirming(null)
                    props.install({ spec: row.action.spec, registry: row.action.registry, title: row.action.title, version: row.action.version })
                    return
                  }
                  // 'cancel' 也走这里：旧确认作废，改成对新目标重新征求确认，一次都不拿旧目标提交。
                  setConfirming({ key: row.key, target: confirmTargetOf(row.action) })
                }
                : () => props.install({ spec: row.action.spec, registry: row.action.registry, title: row.action.title, version: row.action.version }),
        }
      })

      const cards = buildCards(rows, t)
      const counts = countGroups(cards)
      const total = cards.length
      const keyword = query.trim().toLowerCase()
      const passes = (card) => matchesKeyword(card, keyword)
      const chipGroup = { all: 0, todo: 1, install: 2, installed: 3 }[chip]
      // 筛选、计数、分区全部只读 card.group：一处判据，不许第二套（Codex 四轮遗留条）。
      const visible = cards.filter(card => passes(card) && (chipGroup === 0 || card.group === chipGroup))

      const sections = []
      const groupSpecs = [
        { index: 1, label: t('groupTodo'), desc: t('descTodo'), collapsible: false },
        { index: 2, label: t('groupInstall'), desc: t('descInstall'), collapsible: false },
        { index: 3, label: t('groupInstalled'), desc: t('descInstalled'), collapsible: true },
        { index: 4, label: t('groupIncompatible'), desc: t('descIncompatible'), collapsible: false },
        // 自带件独立成组：它们没装进 profile，混在「已安装」里会让计数与分区张数对不上。
        { index: 5, label: t('groupProvided'), desc: t('descProvided'), collapsible: false },
      ]
      for (const spec of groupSpecs) {
        const inGroup = visible.filter(card => card.group === spec.index)
        // G4「装不了」、G5「DSH 自带」只在真有这类条目时出现；其余有筛选时同样不占版面。
        if (inGroup.length === 0 && (spec.index === 4 || spec.index === 5 || keyword !== '' || chipGroup !== 0)) continue
        // G3 默认折叠；一旦用户按 chip 只选了已安装，就强制展开，免得不点开看不到东西。
        // G3 什么时候必须强制展开：
        //   · 索引拉不到（N3 / F5）——「本地已装的包仍可查看」不能有折叠加持的谎
        //   · 按 chip 只看已安装
        //   · 有关键词且命中落在 G3（Codex P2-4）——否则搜出 0 张卡，用户以为搜错了
        const g3Hit = inGroup.length > 0
        const forceExpanded = spec.collapsible
          && (chipGroup === 3 || snapshot.indexFailed === true || (keyword !== '' && g3Hit))
        const collapsed = spec.collapsible ? (folded[3] === true && !forceExpanded) : false
        sections.push(h(Group, {
          key: `g${spec.index}`,
          index: spec.index,
          label: spec.label,
          count: inGroup.length,
          desc: spec.desc,
          collapsed,
          collapsible: spec.collapsible,
          forceExpanded,
          onToggleCollapse: spec.collapsible
            ? () => setFolded(previous => ({ ...previous, 3: !(previous[3] === true) }))
            : () => {},
          cards: inGroup,
          t,
          openKeys,
          toggleCard,
        }))
      }

      // 空态三类各判各的、并列显示，不许用 else-if 互相吞（审查 F4 / 验收 N2）：
      //   索引拉不到 ≠ 全空 ≠ 搜索无命中 ≠ 分组为空
      const blocks = []
      const emptyKeys = emptyStateKeys({
        indexFailed: snapshot.indexFailed === true && snapshot.entries.length === 0,
        total,
        visible: visible.length,
        keyword,
        chipGroup,
      })
      if (emptyKeys.includes('index')) {
        blocks.push(h(StateBlock, {
          key: 's-index',
          title: t('emptyIndexTitle'),
          body: fill(t('emptyIndexBody'), { n: String(snapshot.elsewhere.length) }),
          action: t('retry'),
          onAction: () => { market.retry() },
        }))
      }
      if (!snapshot.loading && emptyKeys.includes('all')) {
        blocks.push(h(StateBlock, {
          key: 's-all',
          title: t('emptyAllTitle'),
          body: t('emptyAllBody'),
          action: t('retry'),
          onAction: () => { market.retry() },
        }))
      }
      if (emptyKeys.length > 0 && (emptyKeys.includes('search') || emptyKeys.includes('group'))) {
        if (emptyKeys.includes('search')) {
          // 有关键词才叫「没找到」。
          blocks.push(h(StateBlock, {
            key: 's-search',
            title: fill(t('emptySearchTitle'), { q: query.trim() }),
            body: t('emptyAllBody'),
            action: t('clearSearch'),
            onAction: () => { setQuery(''); setChip('all') },
          }))
        } else {
          // 没有关键词、只是这个分组空：不给「清空搜索」，因为没有搜索可清。
          blocks.push(h(StateBlock, {
            key: 's-group',
            title: t('groupEmptyTitle'),
            body: t('groupEmptyBody'),
          }))
        }
      }

      const chips = [
        { id: 'all', label: fill(t('chipAll'), { n: String(total) }) },
        { id: 'todo', label: fill(t('chipTodo'), { n: String(counts[0]) }) },
        { id: 'install', label: fill(t('chipInstall'), { n: String(counts[1]) }) },
        { id: 'installed', label: fill(t('chipInstalled'), { n: String(counts[2]) }) },
      ]

      return h('div', { className: 'mark-market', style: S.root },
        h('div', { className: 'mark-market-topbar', style: S.topbar },
          h('div', { className: 'mark-market-searchrow', style: S.searchrow },
            h('input', {
              className: 'mark-market-search',
              type: 'search',
              value: query,
              placeholder: fill(t('searchPlaceholder'), { n: String(total) }),
              'aria-label': fill(t('searchPlaceholder'), { n: String(total) }),
              style: searchFocused ? { ...S.search, ...S.searchFocused } : S.search,
              onFocus: () => setSearchFocused(true),
              onBlur: () => setSearchFocused(false),
              onChange: event => setQuery(event.target.value),
            }),
            h('div', { className: 'mark-market-chips', style: S.chips },
              ...chips.map(item => h('button', {
                key: item.id,
                type: 'button',
                className: `mark-market-chip${chip === item.id ? ' is-on' : ''}`,
                'aria-pressed': chip === item.id ? 'true' : 'false',
                style: chip === item.id ? S.chipOn : S.chip,
                onClick: () => setChip(item.id),
              }, item.label)))),
          // 读屏要有反馈：常驻 polite 状态区，筛选后条数变化（含 0）由它播报（Codex 四轮 P3-5）。
          h('p', {
            className: 'mark-market-live',
            role: 'status',
            'aria-live': 'polite',
            'aria-atomic': 'true',
            style: S.live,
          }, fill(t('resultCount'), { n: String(visible.length) }))),
        // 提示随列表滚动，不随工具栏吸顶；不依赖宿主回传安装结果。
        h('details', { className: 'mark-market-install-note', style: S.installNote },
          h('summary', { style: S.installNoteSummary }, t('installFailureNoteShort')),
          h('p', { style: S.installNoteBody }, t('installFailureNoteBody'))),
        ...blocks,
        ...sections,
        snapshot.loading && total === 0 ? h('p', { className: 'mark-market-problem', style: S.problem }, t('loading')) : null,
        ...snapshot.problems.map(problem => h('p', { key: `p-${problem}`, className: 'mark-market-problem', style: S.problem }, problem)))
    }

    // One package is one instance, so the tab body can read the market its apply() made.
    let market

    /** Services this page reads: the tab slot, its label, and the two remote namespaces it calls. */
    const inject = ['slots', 'locale', 'remote', 'remote.pluginMarket', 'remote.pluginManager']

    /**
     * Contribute the Mark Market tab to the Plugins page.
     * @param ctx - the browser plugin context.
     */
    const apply = (ctx) => {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'mark-market: dictionaries')
      market = createMarket(ctx)
      ctx.effect(() => () => { market.dispose() }, 'mark-market: market')

      ctx.effect(() => {
        const offs = [
          ctx.remote.$on('plugin-manager/changed', () => { market.bundlesChanged() }),
          ctx.remote.$on('plugin-market/changed', () => { market.sourcesChanged() }),
          ctx.on('connection/reset', () => { market.reset() }),
        ]
        return () => { for (const off of offs) off() }
      }, 'mark-market: host invalidations')

      const t = ctx.locale.bind(NS)
      ctx.slots.inject('plugins.tab', () => ctx.slots.register({
        name: 'plugins.tab',
        id: 'mark',
        label: () => t('title'),
        order: 10,
        locale: NS,
        inject: () => market,
      }, MarketSection))
    }

    exports.apply = apply
    exports.inject = inject
    // 宿主只读 apply / inject；下面这些导出给自测直接调判据，不靠 DOM 反推。
    exports.createMarket = createMarket
    exports.MarketSection = MarketSection
    exports.splitStatus = splitStatus
    exports.statusRank = statusRank
    exports.groupOf = groupOf
    exports.normTitle = normTitle
    exports.summarize = summarize
    exports.compareCards = compareCards
    exports.buildCards = buildCards
    exports.countGroups = countGroups
    exports.buildRows = buildRows
    exports.matchesKeyword = matchesKeyword
    exports.actionOf = actionOf
    exports.confirmTargetOf = confirmTargetOf
    exports.confirmDecision = confirmDecision
    exports.emptyStateKeys = emptyStateKeys
    exports.versionLabelOf = versionLabelOf
    exports.OFFICIAL = OFFICIAL
    exports.SLOT = SLOT
    return module.exports
  },
})
