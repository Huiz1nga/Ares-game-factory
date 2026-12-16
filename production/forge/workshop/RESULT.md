# 风车集 · 生产、经营与扩建

第 11 轮 04 组，基线 `1f2755b`。只新增 `production/forge/workshop/`。站在四座工位前经营一家小作坊，按收市倒计时交完 3、5 或 7 张订单。拿到钱后可以直接接下一单，也可以把钱和原料投回工坊。得分按完成的订单数计算，大单交两件仍只计一单。

## 总控接入

仅需 [index.mjs](index.mjs)。单文件单导出，纯 JavaScript，无资源加载或事件监听。首次绘制可以不调用 `step`。调用方管理键盘、触控、暂停、计分、结算和重开。建议将 `action` 命名为「确认」，同时提供上下键，操作提示为「左右换工位，上下选订单或报价，空格确认」。

```js
import { createScene } from '/production/forge/workshop/index.mjs'

const config = {engine:'workshop', pattern:'pulse', world:'alpine',
  feel:'flow', difficulty:'normal', target:5, seed:73}
const scene = createScene(config)
scene.draw(ctx)                            // Canvas 2D，960 × 540
scene.step(1/60, {action:true})            // 采果
scene.step(1/60, {})                       // 松手
const first = scene.snapshot()
scene.reset()
```

- 左右切换工位，两端循环。按住方向可以连续换位。按一下确认只执行一次，移动中确认会在到达时执行。到达前再次换向会取消待执行操作。
- `up` 选大单或高报价，`down` 选小单或平价。成交或顾客离开后恢复默认。只用左右和确认也可完成三类目标。黄牌表示当前位置，绿色小勾给出建议工位，最下方依次是剩余秒数、现金、原料、成品。首单可按「确认、右、确认、右、确认」完成，每次先松键。
- 已在隔离 Chrome 直接加载本地共用播放器，当前版本给工坊显示「←、→、加速」。三条路线均用这三个触控按钮成交 3 单并重开。上下键的触屏入口及确认键文案待总控接入。尚未验证站内选款、配方保存、成片接手或最终下载流程。

## 三种决策

| pattern | 可执行的选择 | 投资与约束 |
|---|---|---|
| `pulse` 采收制作 | 采苹果，2 果榨 1 瓶。树每次采收后需 1.95 秒再生。小单交 1 瓶得 4 或 5 币，大单交 2 瓶得两倍小单价再加 1 或 2 币。 | 6 币精酿，每次最多做 2 瓶，每瓶多收 2 币。存货接大单可提早回本，也会耗掉下一单的货。 |
| `switch` 商店运营 | 3 至 5 币整批进 2 袋面粉，1 袋烤 1 块蛋糕。顾客预算在 4 与 7 币间交替。按上报 7，下报 4。报高了顾客离开，扣 4 秒，货仍在。 | 6 币添炉，每次最多烤 2 块，每块另奖 2 币，另奖不计入顾客报价。无库存时需留足进货钱。剩 1 格时不能买整批。 |
| `sweep` 基地扩建 | 伐木，2 木锯 1 板。可以先攒木发货或先拿木材扩建。第 3 单前须建仓，第 5 单前须建厂。小单和大单按 1 或 2 板交货。 | 每级花 5 币及 2 木，每板多收 2 币。每次伐木产量为 2、3、4，木仓容量为 4、6、8，板仓为 2、3、4。建厂后一次最多锯 2 板。 |

开局 5 币。原料不足、卖空、满仓、重复购买满级设施均不扣款。所有经济变化都需要确认。空等只会让倒计时、树木再生和动画推进。收市未完成即失败，终态冻结。

**回本口径**为升级后每件的额外收入合计减去累计升级现金投入。未将建仓用木、等待时间或机会成本折成货币。总利润另按当前现金减 5 币。基于种子 73 的果园同单对照，首单后升级的 3 单局比不升级少 2 币，5 单局多 2 币。基地 7 单回放在第 5 单收回两次升级的现金成本，第 7 单升级净增收 10 币。

## 可观察差异

- `snapshot()` 返回 `status / score / target / hint`。`selected` 为 0 至 3 工位编号，`move` 为到达前剩余帧，`pending` 为确认缓冲。`available` 为四工位可操作状态，`order` 列出需求、报价、预算、是否超额、锁定及本次可得的额外收入。超预算允许尝试，实际会拒单。
- `raw / goods / rawLimit / goodLimit / recipe / crop / regrow / batch` 描述库存、容量、单件原料用量、下一批产量、再生余秒和单次加工上限。`picked / produced / shipped / spent / revenue / coins / profit` 支持复算账本。`upgrade` 包括价格、所需木料、累计现金投入、额外收入、回本余额和回本标记。`serial / event / amount / error` 对应最近一次操作，`time / remaining / penalty` 单位为秒。快照为独立副本。
- 换位到达时间为灵敏 5 帧、平顺 11 帧、厚重 18 帧。持续按方向第一次重发分别在第 16、24、33 帧，此后间隔 9、15、24 帧。难度只改变营业时长。轻松为 35 加每单 20 秒，普通为 24 加每单 13 秒，挑战为 8 加每单 8 秒。种子决定果树批次、订单价格、进货成本和顾客起始预算。
- `alpine` 雪山林线和缆车，`dusk` 峡谷、沙丘和棕榈河岸，`neon` 夜城楼群与轨道车，`ink` 层叠山峰、水桥、竹叶与塔。地貌、光照、轮廓和动景各自绘制，经营账本不随世界改变。全部形象由本地 Canvas 几何图元绘制。

## 内容适配边界

[全库公开玩法标签计数](evidence/scope.json)读取 `library/live-catalog.mjs` 的 3,341 条记录。三组明确标签分别命中 60、34、152 条，去重 239 条，仅用于核对需求分布。本组未自动分配任何参考，未计入新增覆盖数。建议逐条检查原玩法是否有下表中的动作。

| 可保留的核心动作 | 需另行实现或明确排除 |
|---|---|
| 采收、加工、交单与设备复投 | 季节播种、生活关系、开放世界、离线挂机 |
| 进货、备货、报价、成交和留周转金 | 多店雇员、完整供需市场、服务动线、餐桌排队 |
| 原料分配、固定阶段扩建、增产和仓容 | 自由摆放、传送带网络、城市规划、塔防、即时战略、殖民人口 |

例如含基地相关标签的 152 条中还分别有 33 条城市营造、22 条即时战略、18 条塔防。仅出现「基地建设」「大亨」「模拟」「管理」或「建造」不足以判为可直接实现。经营只是部分体验时应明确说明可借鉴的一环。

## 复验

在项目根目录执行。逻辑、扫描和回放只用 Node 内置模块。视觉和触屏脚本使用本机已有 Playwright 与 Chrome，通过隔离空白页面内的数据模块加载，无需端口。可用 `GAME_CHROME` 覆盖浏览器路径。省略 `--record` 只核验，不覆盖证据。

```powershell
node --check production/forge/workshop/index.mjs
node --test production/forge/workshop/tests/workshop.test.mjs
node production/forge/workshop/tests/matrix.mjs --record
node production/forge/workshop/tests/seedscan.mjs --record
node production/forge/workshop/tests/scope.mjs --record
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node production/forge/workshop/tests/visual.mjs --record
node production/forge/workshop/tests/touch.mjs --record
```

- [10 项测试](tests/workshop.test.mjs)通过，含超额报价、重复升级、存货上限、收市失败后重玩和现金守恒。[makeDriver(config)](tests/replay.mjs) 只读取公开快照及帧号，返回五个布尔输入。用法为 `scene.step(1/60, drive(scene.snapshot(), tick))`，首帧 `tick=0`。
- [组合矩阵](evidence/matrix.json)覆盖 3 路线 × 3 手感 × 3 难度 × 3 目标 × 3 种子。243 条按键轨迹各在四世界重放，972 局通关，逐笔账目相同。243 次空等零分收市，均验证重置。
- [全种子扫描](evidence/seedscan.json)固定水墨、挑战、厚重、7 单，逐一跑 1 至 9,999。三路共 29,997 局通过，最长一局 1,631 帧，约 27.18 秒。此项只证明这套策略在该配置可达。
- [桌面与窄屏](evidence/visual.json)比对 Node 和浏览器快照，实测键盘、移动中确认和重置后像素一致。[触控](evidence/touch.json)使用共享播放器原文件、352 像素宽、原生帧时钟，三条路线分别点击 16、16、23 次。所有结果均为内部合成，尚无真人、实体手机或独立美术验收结论。

| 实绘状态 | 960 × 540 | 352 × 198 |
|---|---|---|
| 雪岭采果 | [桌面](evidence/alpine-pulse-0-960.png) | [手机](evidence/alpine-pulse-0-352.png) |
| 沙海榨汁 | [桌面](evidence/dusk-pulse-0-960.png) | [手机](evidence/dusk-pulse-0-352.png) |
| 水墨建仓 | [桌面](evidence/ink-sweep-1-960.png) | [手机](evidence/ink-sweep-1-352.png) |
| 夜城成交 | [桌面](evidence/neon-switch-1-960.png) | [手机](evidence/neon-switch-1-352.png) |
| 沙海建厂 | [桌面](evidence/dusk-sweep-2-960.png) | [手机](evidence/dusk-sweep-2-352.png) |

