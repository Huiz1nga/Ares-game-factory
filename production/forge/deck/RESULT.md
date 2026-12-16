# 星灯渡 · 卡牌资源与连锁

第 11 轮 B 组独立组件，基线 `1f2755b`。所有新增内容在 `production/forge/deck/`。以三张手牌累积灯光，在天亮前点亮 3、5 或 7 盏灯。一张牌最多点亮一盏，超过门槛的灯光可以带到下一盏，最多保留到还差一点。天亮未完成就失败。

[开局 · 960](evidence/alpine-opening-960.png) · [连锁 · 352](evidence/ink-chain-352.png) · [选牌升级 · 352](evidence/dusk-draft-352.png) · [换牌后 · 960](evidence/neon-deck-960.png)

## 接入

生产只需要 [index.mjs](index.mjs)。单文件、单导出，不注册输入监听、不读写存储、不加载资源。所有卡面和场景用 Canvas 2D 图元绘制。外壳负责开始、暂停、得分、结算和重开。

```js
import {createScene} from '/production/forge/deck/index.mjs'

const config = {engine:'deck', world:'alpine', pattern:'pulse',
  feel:'flow', difficulty:'normal', seed:73, target:5}
const scene = createScene(config)
const first = scene.snapshot()
scene.draw(ctx)                        // 960 × 540，无需预热
scene.step(1/60, {action:true})        // 打出开局选中的苔鹿
scene.step(1/60, {})                   // 松开
scene.reset()
```

**总控建议** 将 `action` 显示为「确认」，启用上下键，主提示为「左右选牌，确认出牌。↓回收或加牌，↑恢复默认」。播放器实测版本暂显示「加速」，只提供左右与 action 这三个触控键。三键足够走通正常出牌、缺能回收和默认换牌路线。主动回收或改为加牌需要上下键。未改动外壳、档案、映射和导出，尚未在正式选款流程验收。

## 操作与取舍

- 金框和上提标出选中牌。左右循环换牌，按住可连续切换。确认只读按下沿。切换中确认会排队一次，到位前再切换可取消。左上闪电是耗能，下方显示这次实际回能或增加的灯光，已经包含额外奖励。右上和下方路线提示给出加成。
- **普通和挑战采用轮换出牌。** 补到刚使用位置的新牌先亮出牌面并暂时锁定。需实际打出或回收另一格的手牌，上一格才解锁。光标移回、等待、连按确认或切到回收模式都不能跳过。进入升级选择时三个选项全部开放，升级结束后新手牌可直接使用。轻松模式保留同一格连续出牌。
- 能量上限 5。能量不足时牌面改成「回收」，确认弃掉该牌并回能 1。也可以按下主动回收，按上恢复正常出牌。回收不点灯，会中断连锁。回能在上限处截断。
- 开局是六张有独立编号的基础牌，三张在手、三张待抽。打出或回收只替换当前牌，其余两张可留到下一手。抽牌堆空时先洗回旧弃牌，再弃置刚出的牌。底部两端显示抽牌和弃牌数。
- 升级时从三张进阶牌中选一张，默认换走同色第一张基础牌。旧牌的编号从手牌、抽牌堆或弃牌堆永久移除。按下则保留旧牌并将新牌加入本局牌组，按上可改回替换。同色基础牌已换完时只能加牌。新牌立即入手，挤出的旧手牌进入抽牌堆底。**选牌本身不计分**。

| 路线 | 核心机制 | 实测差异 |
|---|---|---|
| `pulse` 连锁 | 绿起手、蓝接续多 1 灯光、红收尾多 3 灯光。不按顺序仍可用牌。每亮两盏升级一次。 | 种子 73 普通局，苔鹿、潮鲸、日隼得 9 灯光，亮 1 盏。先潮鲸再苔鹿和日隼得 5 灯光，亮 0 盏。剩余能量均为 1。 |
| `switch` 构筑 | 每点亮一盏就从三张进阶牌中换牌或加牌，最后一盏直接结算。 | 换牌后牌组仍为 6 张，旧编号消失。改用加牌后牌组为 7 张，旧编号仍在。两种情况下新牌均能打出并洗回。 |
| `sweep` 能量循环 | 正好用尽返还 2 能量，满能时打耗能牌多 3 灯光。每亮两盏升级一次。 | 2 能量打日隼后返到 2。满能打日隼得 6 灯光，同卡在构筑路线得 3。 |

| 花色 | 基础牌 | 进阶牌 |
|---|---|---|
| 绿 | 苔鹿回 2 能量，露芽回 1 能量并得 1 灯光 | 森冠回 3 能量并得 1 灯光 |
| 蓝 | 潮鲸耗 1 得 2 灯光，月贝免费得 1 灯光 | 白鲲耗 1 得 4 灯光 |
| 红 | 日隼耗 2 得 3 灯光，星焰耗 3 得 5 灯光 | 金羽耗 2 得 6 灯光 |

## 参数与观测

- 雪岭有极光、山峰、雪松和飘雪。暖色沙海有沙丘、石柱和天灯。夜城有穹顶轨道、楼群与流光。水墨江山有层峦、宝塔和雁群。世界不改变出牌结果。种子影响初始位置、抽牌顺序、灯光门槛、洗牌和升级选项排序。
- 灵敏、平顺、厚重的换牌耗时依次为 4、9、16 帧，按住方向首次重发在第 15、24、32 帧，之后每 8、14、21 帧重发。固定每秒 60 帧。
- 轻松、普通、挑战的初始能量为 3、2、1。每盏需 5、6 至 7、7 至 8 灯光。期限分别为 28 加每灯 15 秒、18 加每灯 11 秒、12 加每灯 8 秒。5 目标普通局限时 73 秒。
- `snapshot()` 给出 `status / score / target / hint` 和 `phase`。`play` 阶段从 `hand` 选牌，`draft` 阶段从 `offers` 选升级，`selected` 为 0 至 2。`move / pending` 反映切换与排队确认。`hand[i].playable` 表示该牌能否操作，`resting` 是暂锁下标，`-1` 表示没有暂锁。`denied` 是尝试操作暂锁牌的次数。`preview` 是当前可见的耗能、回能、返能、灯光和加成预估，暂锁牌的预估收益记零并标 `blocked`。`drawPile / discard / deckSize / swaps / additions / shuffles` 可追踪独立牌号。`chain / chains / refunds / bursts / spent / recovered / generated / overflow` 用于比较牌序和资源。`event / serial / last / age` 记录最近动作，`time / remaining` 单位为秒。快照返回副本。

## 内部演练

[重玩策略](tests/replay.mjs) 只读公开手牌和可见资源，根据当前手牌效果、剩余能量和连锁加成决定下一次按键。创建 `const drive=makeDriver(config)`，每帧执行 `scene.step(1/60,drive(scene.snapshot(), tick))`，从 `tick=0` 开始。不会改写快照或注入分数。

**五盏灯的模拟触控**使用现有播放器原文件、隔离 Chrome、352 像素宽、原生时钟。脚本给新手牌留 1.6 秒，换位后留 0.55 秒，升级时留 2.25 秒。下表为从点击开始到确认胜利的实际经过时间。[浏览器记录](evidence/touch.json)保留每次触控、逐灯时间和重开结果。

| 普通难度、种子 73 | 操作次数 | 用时 | 无操作对照 |
|---|---:|---:|---|
| 连锁、平顺 | 29 | 36.45 秒 | 73 秒，0 分失败 |
| 构筑、厚重 | 28 | 37.10 秒 | 73 秒，0 分失败 |
| 能量循环、灵敏 | 25 | 31.83 秒 | 73 秒，0 分失败 |

- [10 项基础测试](tests/deck.test.mjs)和 [3 项删键回归](tests/controls.test.mjs)通过。覆盖即建即画、快照隔离、卡序、换牌与加牌、洗回、返能、缓冲输入、失败和重开。
- [组合回放](evidence/matrix.json)覆盖 3 路线 × 3 手感 × 3 难度 × 3 目标 × 3 种子。243 条轨迹在四个世界同输入重放，972 局通关。243 次不操作均零分失败。记录中含胜负、逐张操作与点灯帧号。普通五灯快速策略约 8.38 至 13.65 秒。
- [全部种子](evidence/seedscan.json)固定水墨、挑战、厚重和 7 灯，三条路线各测 1 至 9,999，合计 29,997 局全部可达。最长 1,655 帧。以上都是内部合成结果，尚无真人首玩或实体手机结论。
- [视觉记录](evidence/visual.json)比对 Node 与 Chrome 的公开快照，重置后首帧像素相同，保留每张图的输入帧号和校验值。

| 实绘状态 | 960 × 540 | 352 × 198 |
|---|---|---|
| 雪岭开局 | [桌面](evidence/alpine-opening-960.png) | [手机](evidence/alpine-opening-352.png) |
| 水墨连锁 | [桌面](evidence/ink-chain-960.png) | [手机](evidence/ink-chain-352.png) |
| 沙海升级 | [桌面](evidence/dusk-draft-960.png) | [手机](evidence/dusk-draft-352.png) |
| 夜城换牌 | [桌面](evidence/neon-deck-960.png) | [手机](evidence/neon-deck-352.png) |
| 用尽返能 | [桌面](evidence/dusk-refund-960.png) | [手机](evidence/dusk-refund-352.png) |

## 复审复测

[独立复审](../../../docs/pm/review-11b.md)记录的公开条件为组牌、普通、雪岭、平顺、种子 42、目标 5，复审方原轨迹为 403 帧。原先打出后同位置立即补入可用牌，缺能时自动回收，升级还会自动用当前选项替换基础牌。由此同一格可以自给自足。

- [旧版对照](evidence/before.json)保存旧源码散列和本组独立操作的逐次确认帧。上面这组条件每 20 帧只按确认，旧版第 361 帧达到 5 分。旧版自有策略删方向后在种子 42 的构筑局为 4 分，在种子 73 的构筑局和能量循环局均为 5 分。没有读取复审方的保留输入，未声称逐帧重现其 403 帧序列。
- [新旧同节奏对照](evidence/contrast.json)将这 12 组旧版确认时刻原样重放，新版 12 组均为 0 分。另对 3 路线 × 3 目标 × 3 手感 × 普通和挑战 × 4 种子逐一检验。216 组主动选择均通关。保留原确认时刻删方向、每 20 帧确认一次、固定最左牌、去确认、静置五类对照均为 0 分。删键对照先到主动终点记录成绩，此后只等到收市确认判负。
- 同一出牌次数，另用只选可用牌、优先保能、同能量选高灯光的策略。216 组中有 192 组分数较低。普通、雪岭、平顺、种子 42、目标 5 的三条路线分别在 11、13、14 次出牌达到 5 分。同次数优先保能均为 3 分。此项在出牌预算耗尽时取样，不代表换策略后一定无法通关。

## 适配范围

[全库标签统计](evidence/scope.json)在 3,341 条公开记录中按明确卡牌相关标签去重，得到 153 条复核候选。可提炼有限手牌的使用顺序、抽弃循环、局内换牌与加牌、能量管理和三选一奖励。仅有 Rogue、资源管理或策略标签不足以说明有卡牌玩法。未实现对手 AI、战斗单位、集换交易、固定牌型倍率、地图分支或跨局成长。未自动为任何条目分配引擎。

## 复验命令

在项目根目录执行。逻辑只用 Node 内置模块。视觉和触控使用机器已有 Playwright 与 Chrome，在隔离空白页加载本地模块，无需服务或端口。可用 `GAME_CHROME` 指定浏览器，省略 `--record` 可只核验。

```powershell
node --check production/forge/deck/index.mjs
node --test production/forge/deck/tests/deck.test.mjs production/forge/deck/tests/controls.test.mjs
node production/forge/deck/tests/contrast.mjs --record
node production/forge/deck/tests/matrix.mjs --record
node production/forge/deck/tests/seedscan.mjs --record
node production/forge/deck/tests/scope.mjs --record
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node production/forge/deck/tests/visual.mjs --record
node production/forge/deck/tests/touch.mjs --record
```
