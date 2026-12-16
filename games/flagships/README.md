# 造场 · 三款首发游戏开发交接

2026 年 12 月 16 日。三个目录可以单独开发，各有源码、依赖锁文件、构建脚本和测试。要快速看效果，用电脑上的 Chrome 或 Edge 双击打开本目录的 [index.html](index.html)，选择游戏，浏览器后退返回。需要 WebGL 2 和硬件加速。离线试玩无需 Node、账号或服务。本机共享成绩榜需启动雪山服务。

| [09 燃雪山脊 · AW09](09-alpine-world/) | [10 回声车场 · 0.8.0](10-echo-crash/) | [11 金野突围 · 1.5.0](11-golden-field/) |
| --- | --- | --- |
| ![七号山站自由滑行](preview/alpine.jpg) | ![弯道激斗赛](preview/echo.jpg) | ![白隼近战](preview/field.jpg) |
| 自由滑行中按 Q 换装备。体验林道、山站、索道和五项运动。 | 1–4 选车，W 加速，B 换赛道。八车争抢弯心，留意损伤图标和掉轮后的操控。 | 切换到北线伏击后出击。K 格挡并松开反击，按住 J 追斩。 |

## 只拉游戏代码

在新目录执行以下命令。只需要一款时，把最后一行的路径换成表格中的单款目录，例如 `games/flagships/10-echo-crash`。这样只需在该目录内开发，可跳过平台的历史录屏。总选单需要三个目录都在。

```sh
git clone --depth 1 --filter=blob:none --sparse --branch codex/flagships-20261216 https://github.com/alonessares-bit/Ares-game-factory.git
cd Ares-game-factory
git sparse-checkout set games/flagships
```

## 选一款开始改

安装 Node.js 24（自带 npm）。进入下表中的一个目录，依次执行 `npm ci`、`npm test`、`npm run build`、`npm start`。在 Windows PowerShell 中也可用 `npm.cmd`。每个游戏独立安装依赖，根目录安装无法替代。按 Ctrl+C 结束对应服务。

| 目录与开发地址 | 从哪里改 | 如何验证 |
| --- | --- | --- |
| [09-alpine-world](09-alpine-world/README.md) · [自由滑行](http://127.0.0.1:47828/?course=free&sport=ski&speed=16) | `game/alpine-rider.js` 姿态，`game/mtb07.js` 山地车，`game/village.js` 村落，`game/chase.js` 镜头，`game/src/` 赛道与规则 | 开发服务直接读源码。重新构建会更新 `output/燃雪山脊-直接试玩.html`。可用 `node tools/server.mjs 47829` 换端口。 |
| [10-echo-crash](10-echo-crash/README.md) · [弯道激斗赛](http://127.0.0.1:47922/?pack) | `src/garage.js` 车型，`src/tyres.js` 操控，`src/structure.js` 车损，`src/drivers.js` 对手，`src/view.js` 画面 | 修改后重新构建，刷新 `dist/index.html?pack`。联调玩家包需再运行 `node tools/pack.mjs`。保持服务运行，另开终端在本目录执行 `node tests/pack.mjs`。 |
| [11-golden-field](11-golden-field/README.md) · [金野突围](http://127.0.0.1:47924/) | `field/game.mjs` 战斗，`field/halcyon.mjs` 白隼模型，`field/view.mjs` 场景，`field/impact.mjs` 反馈 | 构建后刷新 `release/GoldenField.html`。执行 `npm run field:check` 检查本地文件。保持服务运行，在本目录另开终端执行 `npm run check` 检查旧战区与机库。 |

## 提交前

1. 从本次交接分支切出自己的分支。优先改对应游戏的源码，并用该项目的构建脚本更新试玩页。保留 `11-golden-field/release/` 的三个 HTML，旧战区和机库有相互引用。
2. 记录改动前后同一场景、同一操作下的差异。用实际浏览器复测开始、操作和重开。触控模拟无法验证实体手机帧率、耗电或发热。
3. 完整检出仓库时，在根目录执行 `npm ci`、`npx playwright install chromium`、`node games/flagships/smoke.mjs`，可用环境变量 `GAME_CHROME` 指向已有 Chrome 以省去浏览器下载。该脚本断网从选单分别启动三款游戏，检查雪山计时、车速和机甲战斗界面。仅需重拍封面时加 `--capture`。
4. 暂存已审核的改动。在完整仓库根目录运行 `node tools/assets.mjs --write` 和 `npm run check:team`，检查并提交 `ASSETS.json`。稀疏检出时可用 `git sparse-checkout disable` 拉齐文件后再做全仓校验。无需提交依赖、临时打包目录、录屏和个人配置。

## 素材与版本边界

- 三张预览图由本目录的试玩页实机截取。雪山自研资产及 Three.js、Inter 许可见 [CREDITS](09-alpine-world/game/CREDITS.txt)、[MIT](09-alpine-world/game/THREE-LICENSE.txt)、[OFL](09-alpine-world/game/Inter-OFL.txt)。车辆模型和程序音效见 [ASSETS](10-echo-crash/ASSETS.md)。机甲由项目代码生成，参考片及原始录音未随仓库分发。
- 使用已打包、能从源码复建的版本。版本号分别沿用雪山交付编号、赛车与机甲包版本。原平台的 `games/alpine`、`lab/tidebreak` 和历史播放器保持原样。本目录提供独立开发入口，未替换线上游戏。
- 仓库公开可读。请保留第三方许可。公开可读不代表所有素材都取得了再发行授权。
