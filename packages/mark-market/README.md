# 马克集市

> 马克集市：自有的 DSH 插件市场入口，预置马克索引源，装完可在侧栏逛集市、一键装插件。
>
> 安装：DSH 侧栏「插件」→ 右上角添加索引地址 → 装「马克集市」→ 在集市里装本插件 → 完全退出 DSH 再打开。


装它之后，DSH 的 **Plugins → Discover** 里直接出现马克插件源；在列表里选产品、点安装、确认即可。
更新同样是卡片上的按钮，逐个确认，不做后台自动安装。

- 预置索引：`https://todo-git-host.example.com:8443/plugins/index.json`（唯一预置源；自行加源请用 Discover 的 Index sources 对话框）
- 索引里的包分两种形态：git 源（`https://todo-git-host.example.com:8443/plugins-git/<repo>.git` + 固定 commit）与 npm 源（走公共 registry）；tgz 只作下载备份，不是安装主路径

## 关于预置索引源（0.2.2 起写在这里）

**预置的这个索引源是马克自己的源，不是 DSH 官方源，也不是第三方公共源。它的可用性由马克负责。**

这不是免责话术，是这次事故的根因：0.2.1 预置的是不带端口的 `https://todo-git-host.example.com:8443/plugins/index.json`，而站点 443 已按要求关闭，学员装了市场后「读不到索引源」——市场界面在，条目一条没有。0.2.2 把预置源改成带端口的形式，并在下面给出当场自查的方法。

出问题时的自查顺序：

```bash
# 1. 索引本身能不能取到（应 200，并给出字节数）
curl -sS -o /tmp/index.json -w '%{http_code} %{size_download}\n' https://todo-git-host.example.com:8443/plugins/index.json

# 2. 取到了就看格式与条数（应 format=1）
python3 -c "import json;d=json.load(open('/tmp/index.json'));print(d['format'],len(d['plugins']))"

# 3. 条目里的 git 源能不能拉（抽一条）
curl -sS -o /dev/null -w '%{http_code}\n' https://todo-git-host.example.com:8443/plugins-git/dsh-doubao-live.git/info/refs
```

第 1 步就失败，是源端的问题，归马克；第 1 步通过而第 3 步失败，是仓或路径的问题，同样归马克。两条都通过却装不上，才是宿主侧或包本身的问题。
