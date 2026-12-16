# Ares Game Factory · 造场

从一段可接手的实机片段或三款游戏参考出发，制作、试玩、修改并导出原创网页小游戏。当前是团队内部可运行的验证版。先体验一条完整路径，再看制作逻辑和验收记录。

**[团队协作](CONTRIBUTING.md)　[验收手册](docs/ACCEPTANCE.md)　[独立审计与下一步](docs/INDEPENDENT_AUDIT.md)　[资产清单](ASSETS.json)**

## 三款首发游戏

[Parabox 自动交接](integration/parabox/README.md)提供三款游戏的打包、清单校验、六个入口的浏览器实测和子模块补丁。完整安装依赖和浏览器后，在已同步的 Ares main 上执行 `npm run parabox:prepare`，默认不向 Parabox 写入。

[源码与接手说明](games/flagships/README.md)涵盖 [09 燃雪山脊](games/flagships/09-alpine-world/)、[10 回声车场](games/flagships/10-echo-crash/) 和 [11 金野突围](games/flagships/11-golden-field/)。拉取后双击 `games/flagships/index.html` 就能离线试玩。只做单款优化时，可按接手说明只下载对应目录。下方平台入口仍保留原先的联调版本。

## 第一次运行

准备 Git、Node.js 24（实测 24.16.0，带 npm）和新版 Chrome 或 Edge。公开仓库可直接克隆，推送权限见[团队协作](CONTRIBUTING.md)。完整克隆包含视频和实机资料，预留至少 2 GB 空间。无需另装 Git LFS。

```sh
git clone --depth 1 https://github.com/alonessares-bit/Ares-game-factory.git
cd Ares-game-factory
npm start
```

打开 **[发现页示例](http://127.0.0.1:47461/studio/highlights/?clip=clip-101)**。点击接手，开始游戏，进入创作室，改一个目标并导出可编辑版 HTML。双击下载的文件，离线修改后再次导出，再次打开应保留新目标。按 Ctrl+C 停止服务。

- 启动、规则生成示例和基础验收使用 Node 内置能力，无需先安装依赖、配置模型密钥、开通数据库或连接原开发机。商店封面按来源联网加载，断网时可能只有文字与占位。
- Windows 也可在安装 Node 后双击 `启动造场.cmd`。PowerShell 若阻止 npm.ps1，可用 `npm.cmd start`。端口占用时在 PowerShell 执行 `$env:ZAOCHANG_PORT='47462'` 后重新启动，并以终端网址为准。
- 服务只监听本机。不要直接将开发服务器、源码和创作包暴露到公网。团队协作使用分支和 PR。

## 体验入口

| 要看什么 | 操作 | 能核对什么 |
| --- | --- | --- |
| [平台首页](http://127.0.0.1:47461/) / [游戏百科](http://127.0.0.1:47461/studio/?view=library) | 先运行 `npm start` | 查找 3,341 条参考，查看标签与来源 |
| [三款创作室](http://127.0.0.1:47461/studio/forge/) | 分别选择玩法、画面、手感 | 观察支持项、缺口、试玩和导出 |
| [发现与接手](http://127.0.0.1:47461/studio/highlights/) / [像素机甲](http://127.0.0.1:47461/lab/tidebreak/play/) | 点开片段或直接对战 | 115 条团队实录及独立游戏原型 |
| 需求生成示例 | `npm run demo` | 读取 [示例需求](production/authoring/examples/snow.json)，输出试玩、二创、配方和回执的本地路径 |
| [燃雪山脊](http://127.0.0.1:47463/) | 新终端执行 `npm run start:alpine` | WebGL 2 山地运动及本机计时榜 |
| [滑雪版本对比](http://127.0.0.1:47834/) / [果汁铺版本对比](http://127.0.0.1:47816/) | 分别运行 `npm run host:alpine` / `npm run host:juice` | 切换玩家包，观察规则变化、暂停或退出 |
| 山地六赛制创作室 | `npm run build:editor` | 双击 `games/editor/dist/燃雪山脊-看高光做我的比赛.html`，可离线演示 |

如已有山地游戏服务在运行，仓库根目录的启动脚本会使用独立端口 47463。若此端口也被占用，可指定空闲端口运行，例如 `node games/alpine/tools/server.mjs 47464`。

这是有限玩法组件与参数的组合。百科数量只表示可浏览范围。保留三款原选顺序的 100 组固定内部样本中，88 组可操作，56 组通过三项主证据检查，23 组达到部分玩法还原，完整核心还原 0 组。详见[审计口径](docs/INDEPENDENT_AUDIT.md)。实录由团队制作，不代表真实用户流量。付费、正式账号、多租户、任意游戏自动生成、手机实机表现尚未在本交付中验收。

## 开发与验证

```sh
npm run check:team
npm run check:all
```

第一条验证资产、站点、播放器、导出、技能和历史进度。第二条包含第一条，并增加平台、玩法和组合测试。详细步骤见[验收手册](docs/ACCEPTANCE.md)。

浏览器验收及重新构建滑雪包需要开发依赖。若已有 Chrome，可跳过浏览器下载，在 PowerShell 中设置 `$env:GAME_CHROME='C:\Program Files\Google\Chrome\Application\chrome.exe'`，或在其他系统将 GAME_CHROME 设为浏览器可执行文件路径。

```sh
npm ci
npx playwright install chromium
npm run smoke:browser
npm run build:juice
npm run build:alpine
```

果汁铺每次生成新的 `.local/juice/delivery-*/versions/`，滑雪输出到 `.local/alpine/tour22-create/`。两者都产生 `play.json.gz`、`full.json.gz`、`workspace.tar.gz`。滑雪相同内容允许复用，修改源码后请用新路径和版本号，例如 `node games/alpine/tools/distribute.mjs .local/alpine/trial-v2 trial-v2`。运行时只向玩家提供 play 包。两套示例共用六字段格式，宿主事件与打包器仍有差异。

## 代码地图

| 内容 | 从哪里开始 |
| --- | --- |
| 用户端、创作、发现 | [lab](lab/)、[studio](studio/)、[studio/highlights](studio/highlights/)、[server.mjs](server.mjs) |
| 百科、能力、融合 | [library](library/)、[资料来源](library/SOURCES.md)、[fusion](fusion/)、[production/forge](production/forge/) |
| 模型工作说明 Skill | [总导演](skills/zaochang-game-director/SKILL.md)、[需求](brief/skill/SKILL.md)、[制作](production/authoring/SKILL.md)、[生产流程](production/pipeline/SKILL.md)、[规则工具包](factory/kit/SKILL.md) |
| 自动执行和验收 Harness | [流程编排](production/pipeline/harness.mjs)、[需求判定](production/authoring/plan.mjs)、[交付](production/authoring/deliver.mjs)、[测试](checks/)、[跨轮对比](tools/compare-rounds.mjs) |
| 源码、素材与分包 | [山地](games/alpine/)、[美术](games/alpine-art/)、[编辑器](games/editor/)、[果汁铺](production/shipping/sample/)、[机甲](lab/tidebreak/)、[播放器](integration/) |
| 研究与记录 | [开源研究](research/opensource/)、[第 22 轮证据](docs/pm/evidence/round22/)、[iOS 研究](ios-lab/)、[历史说明](HISTORY.md) |

## 交付范围

本仓从造场平台工作区整理为独立协作基线，保留可运行源码、制作流程、自研和随包依赖资产、测试样本、指定版本玩家包及必要证据。旧分支历史、本机凭据、真实人员记录、保密留出题、浏览器状态、缓存、旧构建和重复录屏不随仓库分发。历史报告中指向原机目录、私有样本或旧归档的命令不属于干净克隆的验收入口。归档中的旧版说明和端口以本页为准。

[旧版 21 款游戏检索表](skills/zaochang-game-director/references/assets.md)包含 592 个历史文件记录，权利状态待核验。这里只随附索引，不自动提取或上传那批原始素材。它与本次交付的实物清单分开计算。

[资产清单](ASSETS.json)按路径记录媒体、字体、玩家包及指定模板的字节数、SHA-256 与用途。百科收录信息和官方链接不授予复用原作的权利。山地项目的 [署名](games/alpine/game/CREDITS.txt)、[Three.js 许可](games/alpine/game/THREE-LICENSE.txt) 和 [Inter 许可](games/alpine/game/Inter-OFL.txt) 需随素材保留。团队外分发前逐项核对来源与授权。
