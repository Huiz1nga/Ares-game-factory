# 雪山果汁铺 · 三包联调

**在本目录运行 `node host.mjs`，用 Edge 打开 [127.0.0.1:47816](http://127.0.0.1:47816/)。** 需要 Node.js 24。端口占用时运行 `node host.mjs 47817`。按 Ctrl+C 停止。仅作本机验证，无须登录或联网。

## 两分钟试完

1. 点画面里的果树、榨汁机、柜台，循环交小单。也可以按空格、右、空格、右、空格完成首单。果树再生后再采。第一次操作开始计时。
2. 原版限时 63 秒，第三单结算，结余 20 币。切到二创版，限时 89 秒，第三单仍营业，第五单结算，结余 30 币。换回原版可复现。以上金额按不升级、只交小单计算。
3. 「临时试改」把本版改成 5 或 7 单，点「试一局」立即新开。点「恢复本版」撤销临时参数。两种操作都复用已下载的试玩包，不会发布版本。

## 交给谁

每版在 `versions/snow-juice/v1` 或 `v2`，各有且仅有以下三个文件。打包器会拒绝同号覆盖。

| 文件 | 使用方与内容 |
|---|---|
| play.json.gz | 玩家只取此文件。六个顶层字段为 asset_map、game_code、game_config、persistent_storage_config、game_metadata、task_plan。game_code 是完整内联 HTML 字符串，两版代码相同。|
| full.json.gz | 二创读取。另含 workspace.files、workspace_url、session_version_id。v2 从 v1 的 full 生成，唯一玩法改动是 target 从 3 变为 5。|
| workspace.tar.gz | 开发者解出独立配置、纯规则、测试、渲染壳、README 与无依赖打包器。解压后按包内 README 重建或二创。|

宿主仅允许请求首页和两份 play。解压 gzip 后在 `sandbox="allow-scripts"` 的 srcdoc 中设置 `window.gameConfig`，调用 `window.run('play')` 或 `window.run('preview')`。切换时由旧局执行 `destroy()`，宿主收到回执后移除旧框。试验中没有超时。全程不授予同源。此接口仅用于已核对的本地模板。

**待对齐**　workspace.files 暂用相对路径到 UTF‑8 源码的映射，workspace_url 为相对归档路径，session_version_id 暂用作品号加版本号。存储额度为 0，fields 为空。版本分配、权限、线上地址与生产接口待平台确认。

[查看内部自动化记录](proof/results.json) 和 [文件校验表](SHA256SUMS.txt)。截图依次为 [开局](proof/01-v1-start.png)、[三单结算](proof/02-v1-won.png)、[五单版的第三单](proof/03-v2-third.png)、[五单结算](proof/04-v2-won.png)、[恢复原版](proof/05-v1-restored.png)、[手机模拟](proof/06-mobile-first.png)。仅验证第 19 轮这一款，尚无真人验收、实体手机或线上接入结果。
