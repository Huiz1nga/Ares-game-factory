# 云港生长 · 自动生产与微型聚落

第 11 轮 C 批 04 组，基线 `1f2755b`。只新增 `production/forge/idle/`。矿井自行开采，吊篮搬运，熔炉炼出晶石，风车定期收租。**只有玩家消耗库存建楼才得分。** 每建一座楼都有新的屋顶和窗口，租金也随之增长。天黑前完成 3、5 或 7 座楼即胜利。

[雪岭开局](evidence/alpine-opening-352.png) · [同视角静置 12 秒](evidence/alpine-waiting-352.png) · [同视角主动建成 6 座楼](evidence/alpine-grown-352.png)

## 接入与操作

仅打包 [index.mjs](index.mjs)。单文件零导入，命名导出 `createScene`。绘制使用 Canvas 2D 原创图元，浏览器支持时在实例内缓存静态背景。没有事件监听、联网、存储、真实时钟、现实货币或付费系统。

```js
import {createScene} from '/production/forge/idle/index.mjs'

const config = {engine:'idle',world:'alpine',pattern:'sweep',
  feel:'flow',difficulty:'normal',seed:73,target:5}
const scene = createScene(config)
const start = scene.snapshot()
scene.draw(ctx)                     // 960 × 540，无需先 step
scene.step(1/60, {action:true})     // 在升矿位置花 3 币
scene.step(1/60, {})                // 松键
scene.reset()
```

总控可直接沿用播放器的「确认」。左右循环选择，空格确认。`switch` 保留上下键，建议说明「左右选项，↑优先挖矿，↓优先熔炼，空格确认」。`sweep` 和 `pulse` 可只显示左右与确认。外壳负责暂停、计分、结算和重开。已通过共用播放器的默认五键方案测试，未改动通用运行时、档案、制作台和导出。

上栏从左到右是剩余时间、现金、已运达的矿石和晶石。吊篮内的资源已经占位，尚不能使用。矿井和熔炉下方显示当前工作进度。底部四块铭牌给出操作和价格。可先升矿、再升炉。准备好时建楼牌亮起绿勾，按确认建楼。蓄力路线先连按数次蓄力，再向右爆发，用所得热芯升仓。

## 三条路线

| 路线 | 玩家决策 | 可观察效果 |
|---|---|---|
| `sweep` 生产自动化 | 升矿、升炉、开启双产、建楼。两台设备各能升两级，按级花 3 或 5 币。双产花 8 币，一次性开启。 | 每级给该设备增加基础速率的 56% 或 58%。双产加一层机器，每批 2 矿最多炼 2 晶，最后只剩一格时只产 1 晶。设备升级或双产都扩晶仓 2 格。 |
| `switch` 产线与买卖 | 前两项仍是升级。卖出 1 晶获得当时报价的 3 至 6 币，每 4 秒变价。建楼另外耗 4 至 7 币。上下键临时改变动力分配，重复同方向恢复均分。 | 优先设备速率乘 1.65，另一台乘 0.60。可利用矿石缓冲切换，也能靠升级平衡。卖掉库存能提前买设备，也可能错过开工。 |
| `pulse` 连击爆发 | 采炼基础速度为一般路线的 64%。连续确认蓄力，间隔小于 1.05 秒会连击。至少 2 次可爆发，最多存 5 次。用 1 热芯及 3、4、5 币逐次升仓。 | 本轮最高连击加 1 为产速倍率，上限 5 倍。加速持续 1.3 秒再加每次蓄力 0.52 秒，同时影响采矿和熔炼。爆发获得 1 热芯。加速时可预先蓄力，不能叠加两次爆发。 |

- 闲置增长依靠 `step` 持续推进。开局 5 币、矿仓 8 格、晶仓 2 格。矿石运输 0.70 秒，晶石运输 0.75 秒。每次开工消耗 2 矿并产出晶石。满仓后对应设备停工，租金继续积累，使用库存后自动复工。
- 第 1 座楼耗 2 晶，以后每座多耗 1 晶。初始仓容只够第一座。每座楼令收租速率增加基础值的 14%。普通局开局 3 秒收 1 币。没有离线追时，停掉模拟不会增加资源，终态冻结。
- 难度为轻松、普通、挑战时，产速和租金分别乘 1.12、1、0.93。营业时间分别为 32 加每楼 14 秒、26 加每楼 10 秒、17 加每楼 8 秒。种子影响矿脉、炼速、起始报价与风景。
- 灵敏、平顺、厚重的切换分别为 4、10、17 帧。长按方向在第 15、23、32 帧首次重发，其后每 9、15、22 帧重发。确认只看按下沿，长按不会连买或连击。移动中确认会排队一次，移到另一个选项时取消尚未执行的确认。
- 四个世界的山体、日照、树木和动景不同。雪岭松林与气球，暖色峡谷与沙岸，水墨山塔与雁群，夜城高架列车与楼群。世界不影响经济结算。

## 快照与回放

`status / score / target / hint` 为外壳字段。`selected / actions / available / move / pending` 可查看工位及缓冲确认。`time / remaining / burst / chainLeft / nextPriceIn` 单位是秒，`move` 单位是帧。`event / amount / error / serial` 记录最近玩家操作，自动生产不增加操作序号。

- `ore / crystals / capacity / cargo` 表示已到货库存、晶仓容量和运输队列。`mineRate / forgeRate / rentRate` 为每秒矿石数、每秒熔炼批次、每秒租金，满仓与缺料会限制实际产量。
- `mined / oreArrived / refined / produced / crystalArrived / consumed / sold` 可复核每一份原料和成品。现金恒为 5 加 `passive` 租金及 `income` 售价，减 `invested` 投资及 `builtCost` 建楼费用。
- `quarry / furnace / warehouse / double / power / price` 记录等级、双产、动力和报价。`charge / chain / best / highest / boost / bursts / heat` 记录蓄力、当前连击、当前一组与全局最高连击、产速倍率、释放次数和热芯。
- [makeDriver(config)](tests/replay.mjs) 返回 `(snapshot,tick)=>input`。在每帧以 `scene.step(1/60, drive(scene.snapshot(), tick))` 驱动，`tick` 从 0 开始。只读公开信息，返回五个布尔按键。

## 内部合成验收

[12 项测试](tests/idle.test.mjs)全部通过。覆盖冷启动、逐帧库存守恒、运输途中尝试出售、满仓停产、拒绝透支、连击节奏、三种手感、失败冻结和重置再玩。

[三组经济对照](evidence/economy.json)采用种子 73、普通、目标 5。除比较动作外，同一组使用相同观察时刻。

1. 在第 600 帧分别购买双产和升矿。第 880 帧两者都产了 4 晶，双产用 3 批，升矿用 4 批，升矿多留 5 币。完全不投资时只产 2 晶。
2. 有 2 晶时直接开工，建好 1 座后余 4 币。先卖掉一晶则有 11 币，但缺 1 晶暂时无法建楼。
3. 同样蓄力 5 次，第 315 帧起爆。15 帧间隔得到 5 倍产速，72 帧间隔得到 2 倍。至第 490 帧分别炼出 4 晶和 2 晶。

[矩阵](evidence/matrix.json)包含 3 路线 × 3 难度 × 3 目标 × 3 手感 × 3 种子。243 条操作轨迹在四个世界重放，972 局通关，逐笔操作与最终账目一致。243 组各做静置、持续点确认、固定建楼、保留确认帧删方向、删确认、长按六类对照，共 1,458 局失败。固定建楼为 1 分，其余 0 分。普通、种子 73、自动化路线静置 12 秒后有 9 币、7 矿、2 晶和 0 分。

[种子扫描](evidence/observations.json)在 1 至 9,999 中采样初始速率和相邻两次报价，得到 17 组速率与 102 组速率及报价组合。挑战、厚重、目标 7 下分别重玩自动化 17、买卖 102、蓄力 17 个代表种子，136 局通过，最长 3,463 帧。没有把代表局数计作全种子通关次数。

[触控记录](evidence/touch.json)使用本地播放器原文件、隔离 Chrome、352 像素宽与原生帧时钟。三局都先闲置约 4 秒，再以模拟触控操作，逐栋核对可见分数并重开。下表耗时含开头等待。买卖路线另点 3 次方向键，依次验证矿井优先、熔炉优先和复原。

| 目标 5，普通，种子 73 | 实际经过时间 | 结果 |
|---|---:|---|
| 自动化、灵敏 | 27.40 秒 | 5 / 5，重开归零 |
| 买卖、厚重 | 34.05 秒 | 5 / 5，重开归零 |
| 蓄力、平顺 | 25.27 秒 | 5 / 5，最高 5 连击，重开归零 |

[视觉记录](evidence/visual.json)含 14 张截图、每张的输入帧号和校验值。已核对 HUD 与画布宽度、键盘输入、重开首帧像素一致和浏览器与 Node 快照一致。

| 实绘状态 | 960 × 540 | 352 × 198 |
|---|---|---|
| 雪岭开局 | [桌面](evidence/alpine-opening-960.png) | [窄屏](evidence/alpine-opening-352.png) |
| 闲置 12 秒 | [桌面](evidence/alpine-waiting-960.png) | [窄屏](evidence/alpine-waiting-352.png) |
| 同地扩建 | [桌面](evidence/alpine-grown-960.png) | [窄屏](evidence/alpine-grown-352.png) |
| 水墨运输 | [桌面](evidence/ink-cargo-960.png) | [窄屏](evidence/ink-cargo-352.png) |
| 沙海小镇 | [桌面](evidence/dusk-town-960.png) | [窄屏](evidence/dusk-town-352.png) |
| 夜城爆发 | [桌面](evidence/neon-burst-960.png) | [窄屏](evidence/neon-burst-352.png) |
| 卖晶成交 | [桌面](evidence/alpine-sale-960.png) | [窄屏](evidence/alpine-sale-352.png) |

## 支持边界

公开目录 3,341 条里，增量、挂机游戏、放置与增量、自动化、工厂与自动化五项标签去重后为 199 条，只作为内容复核候选。本组新分配条目为 0。可保留自动生产、被动收入、增产复投、原料与产能平衡、短周期点击倍率。手动采收、配方和交单可分流至 `workshop`。没有跨日放置、长期转生、开放布局、复杂物流编程或多人交易，指向点击和泛资源管理不直接等同于放置。

全部为内部合成。未做实体手机、真人首玩、公共站点、最终配方映射和下载件验收。

## 复验

在项目根目录执行。逻辑测试仅用 Node 自带模块。视觉与触控使用本机已有 Playwright 和 Chrome，通过隔离空白页加载本地数据模块，无需服务或监听端口。`GAME_CHROME` 可指定浏览器路径，去掉 `--record` 只核验。

```powershell
node --check production/forge/idle/index.mjs
node --test production/forge/idle/tests/idle.test.mjs
node production/forge/idle/tests/matrix.mjs --record
node production/forge/idle/tests/economy.mjs --record
node production/forge/idle/tests/observations.mjs --record
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node production/forge/idle/tests/visual.mjs --record
node production/forge/idle/tests/touch.mjs --record
```
