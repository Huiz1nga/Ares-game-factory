# 回声车场 · 本地三包联调

从工程根目录运行，环境为 Node.js 24、npm、系统 tar、Chrome。首次安装用 `npm ci`。不要把整个工程根目录作为静态目录开放。

```sh
npm run build
node tools/pack.mjs
npm start
```

在另一个终端运行 `node tests/pack.mjs http://127.0.0.1:47922`。如果本地服务已经运行，跳过 `npm start`。只需试驾时可直接打开 `dist/index.html`。联调页位于 [本地宿主](http://127.0.0.1:47922/host.html)。

## 文件与版本

- `dist/play.json.gz` 只含 asset_map、game_code、game_config、persistent_storage_config、game_metadata、task_plan 六项。game_code 取自 `work/embedded.html`，页面内联资源，启动由宿主负责。版本默认取自 package.json，可显式传给 `node tools/pack.mjs v0.1.0`。
- `packs/full.json.gz` 保持这六项不变，附有 workspace.files 的 UTF-8 相对路径文件表、指向同级归档的 workspace_url、形如 echo-crash@版本 的 session_version_id。
- `packs/workspace.tar.gz` 为可编辑的源码、工具、测试、锁文件、许可及说明文件。排除构建物、缓存、依赖目录、测试录像和研究参考。解到空目录，安装锁定依赖并重跑上述命令可复查。归档按固定顺序写入并将时间戳置零。
- 这组命令会刷新当前的三个产物，保留旧版时先将其复制到单独的版本目录。若改动源码，请先重建网页再打包。不要把 full 或 workspace 放入玩家服务路由。

## 本地验证范围

宿主只取一次玩家包，使用浏览器 DecompressionStream 解压。每次进入均创建只有 allow-scripts 权限的新 iframe，写入 window.gameConfig 后调用 window.run('play')。只有当前帧在不透明来源发送的 echo-crash 事件可更新界面。退出或切换时等到 ZAOCHANG_DISPOSED 后再更换实例。

脚本将 full 与 play 逐字段比较，用系统 tar 核对文件名与解出的字节，并检查 HTTP 不可获得私有包和源码。Chrome 驱动真实键盘输入，检查就绪、行驶、暂停、继续、临时改目标、恢复原版、退出、三次释放回执和网络请求。脚本点击重开，重开后物理状态和各配置的胜负差异另由游戏操作测试核验。

临时目标通过同一玩家包的独立实例修改，刷新或还原可返回原版。它不生成另一个发布版本。此联调页仅用于本机接口复核，正式平台接入及发布由总控决定。
