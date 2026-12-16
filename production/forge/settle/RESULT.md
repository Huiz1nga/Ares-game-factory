# 晴屿营造 · 从空地到小城

本批只新增 `production/forge/settle/`。入口 [index.mjs](index.mjs) 单文件导出 `createScene(config)`，画面由 Canvas 2D 几何绘制，无运行时依赖、网络、DOM 或外部素材。内部合成验证，未作真人验收、发布或百科重映射。

## 接线与玩法

```js
import {createScene} from './production/forge/settle/index.mjs'
const config = {engine:'settle', pattern:'sweep', world:'ink', feel:'flow',
  difficulty:'normal', seed:73, target:5}
const scene = createScene(config)
scene.snapshot()
scene.draw(ctx) // 960 × 540 逻辑画布，首帧可直接画
scene.step(1/60, {left:false,right:false,up:false,down:false,action:true})
scene.step(1/60, {}) // 松开确认，下一次按下才会真正落地
scene.reset()
```

给通用外壳的控制建议为 `['确认','方向键选地，确认打开建造。上下选建筑，确认落地，左键取消',true]`。实测当前 `mountPlayer` 的通用五键已可操作。主入口、映射、通用导出由总控接入。

- 5 列 3 行，从中央空地起步。方向键选址，确认挑建筑，上下循环，右键也可下一项，左键取消。落地后保留上次类型。长按确认不会重复建造。移动过程中按确认，在抵达时打开选择。
- 右边显示工期秒数、材料、当前人口或产能或街景分。选择时在棋盘上预演线路、居民、停工和收益。再次确认才结算。已有建筑可改建，仅收差价，拆除全额退料。同种确认原样返回。山岩不能施工。
- 只有正交邻接生效。达到目标马上获胜，超时落败。可以先建房再补设施，拆除会让相关住户迁出或工坊停工，不能重复赚分。界面左上角的分数由外壳显示，当前值最多计到目标数。

| 路线 | 可复现的决策 | 计分 |
|---|---|---|
| `sweep` 城市 | 中央水塔花 2 料，相邻住宅各 2 料。若在塔正上和正左建房，左上角加 1 料的公园可同时服务两户。若该格有岩石，可换另一侧。 | 每座有水住宅住 1 人，同一户兼邻公园再住 1 人。同类不叠加。 |
| `switch` 基地 | 风塔 3 料供 5 电。矿场 2 料耗 1 电产 4 矿。工坊 2 料消耗 1 电和 1 矿。每片相连建筑是独立网络，先供矿场再供工坊，同类按左上起逐行分配。拆桥会分网。 | 每座正在生产的工坊计 1。矿工 1 人，工坊工人 2 人。每秒每座开工的工坊产货 1 件，货量只记录产出。等待不会涨分。 |
| `pulse` 街景 | 房屋 2 料，景观各 1 料。花树服务左右，池塘服务上下。可先种树造池再接上房屋，两类景观可以同时引入居民。 | 有景住宅每座 1 分，每对相邻的有景住宅连成街再加 1 分。双景增加人口，不重复算房屋分。 |

四个世界分别画雪峰松林、暖色台地、夜城灯带和山水楼阁。住房对应积雪山墙、圆顶、发光楼和青瓦屋檐。世界不改变数值。手感 `snap / flow / weight` 对应移格 4 / 9 / 15 帧，长按首发后等待 15 / 23 / 31 帧再以 8 / 14 / 20 帧重复，重手感先加速再减速。种子取 1 至 9999，决定山岩和风景。难度 `easy / normal / hard` 对应山岩 1 / 2 / 3 格，工期为 45+19T / 30+14T / 15+11T 秒。T 是目标 3、5 或 7。材料为 2T 加路线底额，再加难度余量 6 / 3 / 0。基地底额为 5 × ⌈T/4⌉，其余底额 6。

`snapshot()` 暴露 `status,score,target,hint` 和 `phase`（map / choose，外壳会覆盖 mode）、`cursor,tiles,cells,links,networks`、`money,funds,remaining`、`population,output,goods,homes,streets`。`score` 截止于目标，`value` 是实际总值。`preview` 记录可行性、材料差价、原始增减、受影响格和预计分数，`last` 记录实际落地。格号从左上角 0 起按行至 14。

## 复验与证据

从项目根目录运行。Node 逻辑测试仅用内置模块。

```powershell
node --test production/forge/settle/tests/*.test.mjs
node production/forge/settle/tests/matrix.mjs --record
```

- [单元测试](tests/settle.test.mjs) 10 项通过，覆盖立即绘制、重置、邻接与断供、拆建退料、连街、控制缓冲、材料不足和超时。 [回放器](tests/replay.mjs) 的 `makeDriver(config)` 返回 `(snapshot,tick) => input`，只读公开快照，根据邻居、成本、网络和空地选择下一步。
- [矩阵](evidence/matrix.json) 共 243 条策略轨迹，三路线、三难度、三手感、三目标、种子 1 / 73 / 9999。每条在四个世界同输入复播，972 局全部获胜，1,626 次落地逐项比对预览。每条另做静置、长按确认、每 8 帧确认、去方向保留原确认节奏、去确认保留原方向五类对照，共 1,215 局全部零分超时。
- 全种子逐难度归并得到 8 / 28 / 56 种障碍布局。每种取一个代表种子，以重手感、目标 7 和两种落点偏好验证三路线，552 局获胜。276 组双解对照中 176 组落成不同布局。其余两次偏好收敛到相同布局，未穷举所有解。
- [键盘与视觉](evidence/visual.json) 在离线 Chrome 首帧立即绘制，实际键盘建塔、缓冲开菜单、入住、取消改建、重置首帧像素一致。8 个场景各取 960 × 540、352 × 198 两档。示例有 [雪岭开局](evidence/alpine-opening-960.png)、[公园增住](evidence/dusk-preview-352.png)、[双景连街](evidence/ink-pond-960.png)、[独立电网](evidence/dusk-islands-352.png)、[并网生产](evidence/neon-network-960.png)、[拆桥预览](evidence/neon-cut-352.png)。
- [触控记录](evidence/touch.json) 在隔离的 352 × 460 模拟触屏环境中载入原版外壳，按真实帧时钟点触控按钮，普通难度目标 5 全部达标，结算后再来一局均清零。实际墙钟为 [城市](evidence/sweep-touch.png) 18 次约 9.26 秒、[基地](evidence/switch-touch.png) 35 次约 17.78 秒、[街景](evidence/pulse-touch.png) 23 次约 11.77 秒。由脚本做决策，不能推断真人学习速度或实体手机帧率。

可选复跑浏览器证据用本机现有 Playwright 和 Chrome。`PW` 可指向已装 Playwright 的目录，`GAME_CHROME` 可指定本机浏览器。浏览器脚本只读取场景与公共外壳，使用隔离临时上下文，不开服务。去掉 `--record` 可不重写证据。

```powershell
$env:PW=(Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node production/forge/settle/tests/visual.mjs --record
node production/forge/settle/tests/touch.mjs --record
```

## 适配边界

只读 `library/live-catalog.mjs` 的 3,341 条公开档案，按 `play.includes` 统计建造 183、基地建设 148、城市营造 107、装饰 16、沙盒 252、管理 212、资源管理 95。标签会重合。建议以选址和建造为前提，再区分市政服务、相邻供能生产、景观住宅。仅有管理、沙盒或资源标签不能证明适配。未核销 124 / 127 条语义审查记录，未读取保留评测题。

这是限时、有限地块、可随时改建的邻接建造局。没有道路寻路、税制交易、长期人口模拟、自由三维地形、家具整理、离线挂机或经营存档。不宣称覆盖制作、员工管理、任意自动化流水线或完整城市模拟。
