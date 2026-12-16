# 行动预算 · 三种玩法的可选挑战

[打开离线试玩](evidence/play.html) · [55 秒双路录像](evidence/budget.mp4) · [桌面画面](evidence/desktop.png) · [352 像素画面](evidence/mobile.png)

打开试玩后可选择「果汁工坊」「城镇营造」「双料装箱」。勾选或取消「预算挑战」后按「按设置开局」。切到「双路回放」可看两套走法在同一开局的首次超支、操作和结算，也可以拖动时间轴。回放固定为水墨、平顺、普通、目标 5、种子 42，试玩允许新配置。

**原目标、原计时和原资源不变。** 挑战要求完成原局时累计花费不超限。花光预算后仍可执行免费动作，例如让已经派出的艇继续装箱。超支不可撤销，玩家可以完成原局或立即重来。原局完成但超支时外层返回失败，原分数、画面和原结果保留。

| 支持分支 | 3 / 5 / 7 分预算 | 怎样节省 | 样例两套走法实际开支 |
|---|---|---|---|
| workshop.pulse 合批榨汁 | 8 / 14 / 18 | 每次开机 2 格，精酿、交单各 1 格，采果免费。先卖一杯升级，攒四份果再双出，分两单卖 | 5 次开机花 16 格，3 次开机花 12 格 |
| settle.sweep 先园后宅 | 5 / 7 / 9 | 新住宅与已有公园横竖相邻花 1 格，否则花 3 格。水塔、公园、拆除各 1 格，改建按新建筑计费。先排水塔与公园，再建住宅 | 先建住宅花 11 格，先园后宅花 6 格 |
| dispatch.switch 少跑空程 | 4 / 6 / 8 | 每艘派出、改派、召回各 1 格。两岛各派一艇先备料，调一艇去装箱，另一艇看下单补料 | 两次派出和五次改派花 7 格，少改派一次花 6 格 |

营造另有**完全相同的终局布局**对照。按同样位置把住宅排在公园前面花 12 格，改为先建公园只花 6 格。普通模式两种顺序都通过。装箱若等满仓，可能推迟首单。三种预算共用一个账本接口，每种价格都由已发生的原局动作决定。

## 接入

只需 [index.mjs](index.mjs)，无导入、DOM、额外素材和外部状态。可保留 ES 模块或将整个文件去掉两个 `export` 放入单文件闭包。嵌入时同时保留 `budgetFor` 和 `wrapBudget`。

```js
import {budgetFor, wrapBudget} from './index.mjs'
import {createScene} from '../../forge/settle/index.mjs'

const config = {engine:'settle', pattern:'sweep', world:'ink',
  difficulty:'normal', feel:'flow', target:5, seed:42}
const offer = budgetFor(config)
const create = wrapBudget(createScene)
// 在用户明确选择预算挑战后再启用
const scene = create({...config, challenge:'budget'})
scene.step(1/60, {action:true})
const {goal,budget} = scene.snapshot()
```

- `budgetFor(c)` 为支持的组合返回 key、title、unit、limit、description、tip、conditions。其余返回 null。推荐开局前展示限额、计价和首步。预览缺省目标为 5，运行仍需原场景合法配置。
- `wrapBudget(createScene)` 仅对 `challenge:'budget'` 生效。未启用时，原配置和实例原样透传。显式开启不支持的组合会报错，调用端应先读 offer。与原 decision 目标共用同一个 challenge 字段，单局二选一。接入现有播放器时把包装工厂传给 `mountPlayer`，传入带 challenge 的配置，沿用该游戏原有手势工厂和键位。首屏还应显示 description、tip，玩家才能知道哪些动作收费。
- `snapshot().goal` 提供 summary、progress、complete、baseStatus。现有外壳可显示余额与当前价格。`budget` 提供 limit、spent、带正负的 left、over、tick、counts、last、firstOver、next、baseStatus、baseHint 和 complete。last 与 firstOver 是计费帧、动作代码、中文名、成本、累计额的独立副本。next 为工位、可落地的建筑预览或排队指令的报价，无明确对象时为空。预览不扣费。
- 仅通过原场景 `step` 前后的公开快照计费。果汁产量一次加两杯只收一笔。园边住宅看落地前的四邻，补公园不能追溯，拆回原料也不退格。派艇看累计计数差，不按按键边沿或最后一条消息猜测。方向、等待、取消、被拒动作免费。连按进入原队列后按实际生效次序逐笔扣费。费用不从用户提供的 limit 或进度字段读入。重开清账，普通失败不会因省钱变成胜利。全程用固定 60 Hz 逻辑步，场景绘制、原按键与资源不改动。
- [九段录像数据](evidence/tapes.json) 的每段含配置、原结果、预算结果、计费明细、首次超支、终局摘要和 `tape`。按段逐帧送 `[mask,frames]`，位值从低到高为左、右、上、下、确认。通过整局重放重建账本，不接受外部写入账本。交互页展示 original 和 save 两段。loose 供复核另一种选择。示范走法见 [tests/replay.mjs](tests/replay.mjs)，不打包到生产模块。

## 复验结果

- [交叉矩阵](evidence/matrix.json) 覆盖三种玩法，每种 4 世界 × 3 手感 × 3 难度 × 3 目标 × 3 种子。每种走法 972 局。每段输入复演到独立的原场景和启用预算的场景，去掉外层附加字段并取原状态与提示后，完整快照一致。未观察到抹分、修改资源、覆盖原局失败或重开残留。
- 省预算走法 972/972 通过。组件原走法 972/972 完成原局，其中 36 局工坊同时满足预算。另一种走法 972/972 完成原局，216 局装箱在料齐后就开工也通过预算。以上两类正例说明允许不同策略，不能认为每个普通玩家都会超支。
- [高压与反例](evidence/pressure.json) 固定困难、厚重、目标 7、雪岭，每种另测 131 个分散种子，共 393/393 达标。三条无反馈固定输入共 729 局，原局 104 胜，其中果汁循环 81 胜、装箱循环 23 胜，挑战均未达标。未穷举按键序列，不保证所有机械操作都无法获胜。没有针对输入频率或特定作品打补丁。
- 9 项单测通过，覆盖同实例透传、输入连按、短按排队、拒绝动作、余额副本、拆改、末单超支、原局失败、重置、重放和同布局异序。隔离 Chrome 本地打开 HTML，三种模式分别复核普通、超支、节省三次完整键盘结算，共 9 局。352 像素触屏模拟另复核三种玩法画布直点记账、暂停、重开。已查看两张实绘图和视频三组结算抽帧。录像为本地合成操作，1280 × 640、30 fps、H.264、无音轨、共 1650 帧，各段原速重放并在结尾停留 2 秒，见 [视频记录](evidence/film.json)。
- 限制为三条指定分支，未注册主线。三分目标的工坊和装箱余量小，超支后只能重开才可重新挑战。线下客户端只能防止正常输入漏计、重复扣费和回退，不能防篡改客户端。没有实体手机、真人理解度或公平性证据。总控接入时建议先作自选进阶项，保存 challenge 字段，同时保留普通入口。

在本目录执行下列命令。常规核验只读既有证据，浏览器另用本目录内新建的临时配置，不使用服务器。浏览器脚本需要本机 Chrome，可通过 CHROME 指定程序。录像脚本默认核对视频及来源摘要，初次编码使用本地 FFmpeg。旧证据不会自动重写，主线源文件变化后如单文件比对不一致，应另作版本复核。

```powershell
node --test tests/budget.test.mjs
node tests/matrix.mjs
node tests/pressure.mjs
node tests/preview.mjs
node tests/browser.mjs
node tests/film.mjs
```
