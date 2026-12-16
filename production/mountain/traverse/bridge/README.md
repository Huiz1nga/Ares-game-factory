# 燃雪山脊 · 全山接力研发联调

本地、内部、双版本。包内包含源码和测试，不作为普通玩家附件。对外发送或部署前须另行确认。

## 先跑一遍

用 Node.js 24，在解压后的 compare.mjs 所在目录打开终端。下面的本机播放器不需要安装依赖。

```sh
node compare.mjs
```

打开终端打印的回环地址。退出用 Ctrl+C。没有默认账号、外部服务器、自动更新或线上排行榜。浏览器需支持 WebGL 2、DecompressionStream 和下载，推荐 Chrome 或 Edge。

1. 首次显示双板 → 摩托 → 单板 → 翼装 → 双板。点出发，共 36 道，主动暂停。
2. 点第二项切到摩托 → 单板 → 双板 → 翼装 → 摩托。切换横竖屏，点「看高光，接着玩」，在回放中导出挑战。用另一个窗口打开刚导出的 HTML，点击开始挑战，短按方向键。结算后可以继续导出自己的版本。
3. 切回第一项，再点退出。右上角应显示只读过两个玩家包，已释放三次。这里的释放次数指游戏返回的退出确认，不是内存泄漏结论。

## 交付结构

- versions/alpine-line/tour22-ski 与 tour22-bike 各有一套三包。项目相同，版本号不同。两个工作区各 49 个文件，唯一差异为 game/game_config.json 的 sport，从 ski 改为 bike。版本号、存储键和包散列相应变化。
- play.json.gz 是唯一玩家请求。解压得到 asset_map、game_code、game_config、persistent_storage_config、game_metadata、task_plan 六项。game_code 是同一段无外部资源的 HTML。宿主必须按版本传入完整 game_config，再调用 window.run("play")。默认赛制是 tour，光照为 sunset，基准速度每秒 22 米。target 只在短赛生效。两种出发装备分别计时。
- full.json.gz 另带 workspace.files、workspace_url、session_version_id。二进制图片和字体在文件表中按 base64 存放，其他为 UTF-8 文本。workspace.tar.gz 为相同内容的源码，无缓存、依赖目录或运行日志。联调服务器只提供界面和两个玩家包，不能从玩家端取得创作包或源码。
- 组件按配置、纯规则及测试、渲染外壳分工。game/src/tour.js 管轮换及动作目标，game/pass.js 管验证和回放，game/exchange.js、game/relay-world.js 和 game/game.js 管呈现。内嵌允许脚本和用户下载，不授予同源权限。外发挑战仅携带设置和必要操作，不打包排行榜。
- proof/rebuild.json 含两个版本的源文件数、独立 HTML、压缩包和内联代码的 SHA-256。普通测试各 31 项通过，为避免重复运行，额外一项跨浏览器本机榜单测试单独执行。proof/ranking.json 对应各自恢复的工作区。该项以四门短赛验证进程重启后的本机持久化。proof/host.json 是桌面播放器回执。全部为模拟，未接入线上身份、公开榜单或真机。

## 从源码做下一版

将选中版本的 workspace.tar.gz 解压到独立空目录。使用锁文件对应的现有 esbuild 0.28.2。可把 ZC_ESBUILD 设置为已安装的 esbuild/lib/main.js 路径。需要独立浏览器榜单测试时另备 Playwright 与浏览器。程序不会自动获取依赖。

```sh
node --test checks/rules.test.mjs checks/ranking.test.mjs checks/pack.test.mjs
node tools/build.mjs demo.html
node tools/distribute.mjs qa/rebuilt tour22-ski
```

上例针对双板版。原封不动还原摩托版时将最后参数改为 tour22-bike。比较三个产物 SHA-256 与 proof/rebuild.json。改动 game/game_config.json 后请使用未用过的版本号和空目录。打包器会拒绝以不同内容覆盖已有版本。页面只展示本次两版，新增版本另接入宿主并使用新的散列。
