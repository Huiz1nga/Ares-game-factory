# 潜湾归航 · 远征采集

[直接打开单文件试玩](evidence/play.html)　[桌面实机画面](evidence/desktop.png)　[352 像素窄屏](evidence/mobile.png)

用方向键或屏幕四向键游动，靠近贝壳按空格或「采集」。也可以点贝游过去采，点水面下方的空处走位，点两侧气泉补氧，点灯船回营。**在船边停留 0.8 秒，等金环合拢才卸货。** 擦过锚圈能补氧。离船太早仍背着货，下一次停靠重新计时。

## 为什么值得再跑一趟

带货返船一次，永久扩一格背包，气瓶上限增加 1.6。成长仅持续到本局结束。带货会减速且增加耗氧，深水也更费氧。两侧气泉分别补至多 3 点，每趟各一次。缺氧会被救回船，花掉 4 秒，随身收获掉回原贝，已入库收获保留。计时结束仍未满分则失败。

| 路线 | 首次操作与第二种选择 | 真实代价 |
|---|---|---|
| sweep 深湾负重 | 先采一枚浅贝回船扩包，或从两礁间直下先拿深贝 | 浅贝 1 珠占 1 格，深贝 2 珠占 2 格，另耗 0.55 氧。起初只有两格，扩包后可深浅同带 |
| switch 日月配对 | 日月同趟带回可配一对，或先交一枚，补氧后再取另一色 | 单色寄存先扩包但不计分，船上每配成一对才得 1 分。八处采完且已送回，仍缺分才会长出下一批 |
| pulse 趁潮取珠 | 看箭头和潮钟，选将要亮的那侧。也可直接撬闭贝 | 亮贝 2 珠。闭贝 1 珠，按难度另耗 1.6、2 或 2.4 氧。深水潮流会把人推向开贝侧，行进中可能换潮 |

两根礁柱会挡路。玩家可绕外侧气泉或从中间走。点选路径只绕开可见礁柱，不替玩家等潮、自动返航、挑目标、规避超载或拒绝冒险。漂流可能让停在水中的人移位。点击贝时按实际采集帧判定潮窗。重复点击会覆盖旧目的地。

四个海域用山塔、冰峰与松林、台地与棕榈、城市高架列车区分水面，水下也有不同礁石轮廓。世界改变画面，相同配置下航线物理保持一致。三种手感改变最高速度、加速和松键滑行。难度改变出航时长、氧量，潮汐局还会改变潮周期、推力和撬贝成本。

## 接入

本次只新增本目录，不改共用引擎、工作台、映射或原测试。以下路径相对本目录。

```js
import {createScene} from './index.mjs'
import {controlScheme, firstStep, explainFeel, makeDemo, decisionFor, createGestures} from './adapter.mjs'
import {makeDriver} from './tests/replay.mjs'
const c = {engine:'expedition',world:'ink',pattern:'sweep',feel:'flow',difficulty:'normal',seed:42,target:5}
const scene = createScene(c)
const gestures = createGestures(c)
const drive = makeDriver(c)
```

- [index.mjs](index.mjs) 只导出 `createScene(c)`。无导入和顶层 DOM，支持去掉 `export` 单独封装。调用 `step(1/60, input)`，五键依次为 left、right、up、down、action。采集取按下沿。重开用 `reset()`，`draw(ctx)` 使用 960×540 逻辑画布。
- `snapshot()` 提供状态、分数、目标、提示、坐标速度、氧耗、负重、潮窗、船存、贝与礁柱位置、返航记录。最近可采点为 `near`，无点为 -1。`atCamp` 表示位于锚圈，`dock/unloadFrames` 表示这次卸货已停留帧数和要求帧数。返船只在完成卸货时加分。快照是独立副本。
- [adapter.mjs](adapter.mjs) 中 `controlScheme(c)` 返回按钮名、说明和开启上下键的三元组。`firstStep(c)` 返回首局提示。`decisionFor(c)` 返回 prompt、move、cost、alternative。`makeDemo(c)` 与 `explainFeel(c)` 对齐旧对照接口。默认速度同样按住右键再松手，90 帧后灵敏、平顺、厚重分别向右 174、157、141 像素。
- `createGestures(c)` 可单独提取，作为 `mountPlayer` 的第四个参数。传 `tap(x,y,snapshot)` 逻辑坐标，每个有任务的逻辑帧调用一次 `step(snapshot)`，返回公开键或 null。提供 `pending()` 和 `clear()`。原外壳负责键盘、手柄、暂停、重开时取消。指令最长 540 帧，失效或救援后取消。
- `makeDriver(c)` 返回 `(snapshot,tick)=>input`，只供测试。依据距离、负重、氧量、缺色和当前潮钟选目的地，复用同一个直点适配器，逐帧在场景外发按键。无场景读档、无未来试跑。默认试玩页未打包驱动器。总控可按引擎选择同名接口，无需修改旧模块逻辑。

## 真实验证与反例

均为内部合成输入。不同检查存在样本重叠，不能合计成真人成功率。

- [常规矩阵](evidence/matrix.json) 覆盖 4 世界 × 3 路线 × 3 难度 × 3 手感 × 3 目标 × 3 种子（1、5000、9999）。正常单次 972/972 胜。首趟采到后故意一直下潜至缺氧，随后交还同一走法，972/972 胜。每局重置后按原键复跑，终局快照一致。
- [逐种子](evidence/seeds.json) 固定雪岭、困难、厚重、目标 7，种子 1 至 9999，三路线各 9999 胜。配对途中有两次救回，最慢一局 3303 帧，剩余 11.95 秒。此处只验证这一组高压参数覆盖所有种子，未把所有参数与所有种子做笛卡尔积。
- [困难补样](evidence/extra.json) 125 个等步长分散种子，每个取一个世界，三手感、目标 7、三路线共 1125/1125 胜。配对最低剩氧 0.15，真人余量仍需复核。[只追眼前亮贝](evidence/no-clock.json) 的潮汐走法 373/375 胜，2 局因多次缺氧救回而超时，按公开潮钟估算到达侧后 375/375 胜。[即时卸货对照下的旧走法](evidence/instant-no-clock.json) 另保留两条早期失利。
- [固定输入](evidence/loops.json) 选水墨，5 个种子、3 手感、3 难度和 3 目标，每条脚本每路线 135 局。28 条脚本含静置、长按、重复确认和 6 类路径各 4 种时长。原先路过即卸货时 [328/11340 胜](evidence/instant-loops.json)，连续停靠后 22/11340 胜，负重 6、配对 0、潮汐 16。目标 3 仍有 16 胜，目标 5 有 6 胜，目标 7 为 0。单条最高是潮汐方框 127 帧每段，7/135 胜。十字 93 帧每段从潮汐 53/135 降到 0/135。未检测按键脚本，未穷举所有循环。即时卸货仅由 [测试对照](tests/scene.mjs) 在内存替换停靠常量，常规验收直接使用现版场景。
- 10 项单测覆盖首次采集、靠船中断、重贝拒收、跨趟配对、换潮盈亏、气泉、救援、礁柱、输入中断、手感节奏等。额外单测包含三路线各 32 种恒定键位组合（简单、目标 3），全为零分失败。
- [隔离 Edge](tests/browser.mjs) 以实际共享外壳在内存中选用本组件的控制说明。桌面键盘 4/4、352 像素模拟触点 4/4 胜，普通目标 3，另验按键抢占、暂停、重开和画布采集。已查看两张拼图。用可控时钟逐帧推进，模拟触点跳过系统指针捕获，图中是结算后重开的画面与上一局帧数。没有测实体手机、真人可读性、原生指针捕获或主页面集成。试玩页另测三路线切换、启动、暂停和重开。

## 复验

在本目录运行，测试使用 Node 内置模块。浏览器命令额外需要 Windows、PowerShell 7、Edge，可用 `GAME_EDGE` 指向本机程序。临时配置仅在 `tests/tmp/` 内创建，离线运行，无端口。

```powershell
node --test tests/expedition.test.mjs
node tests/matrix.mjs
node tests/matrix.mjs --extra
node tests/matrix.mjs --no-clock
node tests/matrix.mjs --instant --no-clock
node tests/blind.mjs
node tests/blind.mjs --instant
node tests/seeds.mjs
node tests/browser.mjs
node tests/preview.mjs --smoke
```

默认命令复查已有结果。矩阵、离线页的源码摘要或逐字节比对会反映基线与换行变化。浏览器检查运行时断言，无逐像素锁定。正式接入前建议保留停靠提示与按键抢占，优先用真人复核配对深水返航和闭贝代价是否容易理解。
