# 采收与制作共用逻辑

[入口](index.mjs)只导出 `createHarvest(config)`。纯 JavaScript，无导入、计时器、网络或外部素材。按第七组[配方](../../../research/opensource/recipes.json)中的建议与验收条件独立编写，未执行或移植上游源码。只提供状态与输入处理，未增加界面，也未注册第四个场景。

## 接入

```js
import {createHarvest} from './production/forge/harvest/index.mjs'

const farm = createHarvest({difficulty:'normal', target:5})
const dt = 1/60
farm.step(dt, {action:true})  // 在第 0 枝按下，后续每帧继续传当前按键
farm.step(dt, {})             // 松手卸力
const state = farm.snapshot()
farm.reset()
```

- `step(dt, input={})` 的时间单位是秒。建议固定 60 Hz。每步返回一次事件名或 `null`。`snapshot()` 返回独立 JSON 副本，`last.seq` 只在产生事件时递增。`reset()` 清空输入、库存、地块变化和未完成反馈，恢复创建时配置。
- 仅用五个布尔键即可完成交付。上下按下沿循环选择 `modes` 中的上一个或下一个操作，左右按下沿切换果枝或地块。`action` 在拉枝时持续生效，其他操作仅响应按下沿。换枝、换工具会放弃当前拉力进度。一直按住换枝或换工具不会自动执行。
- 宿主也可在同一次 `step` 指定 `mode` 和从 0 开始的 `index`，选择会保留。比如给第 1 格浇水可传 `{mode:'water', index:0, action:true}`，再传一帧 `{}` 松手。可选 `id` 用于精确回售或交付，过期编号不入账。操作使用同一套按键沿，不能绕过库存或生长检查。
- 失焦或暂停时传一次 `{blur:true}` 或 `{paused:true}`，随后停止推进。恢复时先传一帧所有按键均松开的输入。`needsRelease` 为真期间冻结状态，不会把旧按键当新动作。
- `status` 为 `playing / won / lost`。`score` 只计交付瓶数，`target` 为 3、5、7 中的一个，默认 5。达到目标或耗尽连续过载机会后停止结算，重开使用 `reset()`。`hint` 提供当前操作提示。`round` 仅随手动换轮变化。

## 已接入

| 配方 | 可操作规则 | 合成验证 |
|---|---|---|
| `tension` | `pull` 按住每秒加力 0.8，松手每秒卸力 1.2。力度在 0.40 至 0.75 累计 900 ms 入袋。连续超过 0.95 达 250 ms 过载，清进度，果实仍在。 | 60 Hz 连按 90 帧，第 87 帧过载。松开后重试，按 51 帧、松 12 帧、按 18 帧、松 12 帧，第 84 帧入袋一次。 |
| `capacity` | 4 格起步，`sell` 缺省回售整袋，指定编号只卖一枚。每枚 3 币。`expand` 花 10 币升到 7 格。 | 第五枚保留。回售后 12 币，重售旧编号仍 12 币，扩容余 2 币，原第五枚可重新采下。 |
| `water` | `water` 每格每轮最多一次。`advance` 时浇过才长一阶，两阶成熟。`harvest` 手动入袋。连续两轮干旱或成熟后两轮未采枯萎。`plant` 可补种。 | 未熟、重复点击、满袋均不扣果。两种枯萎由 `plots[].reason` 区分。 |
| `process` | `process` 先合并两行各一枚的原料，再检查可复用压榨器与独立成品位。全部满足才扣两枚最早入袋的果实并产一瓶。 | 缺料、缺工具、满架均不扣料。快速重复制作不多产，工具保留。 |
| `dry-soil` | 空地预浇当轮及下一轮有效，`moistureRounds` 表示还剩几轮。播种后转为已浇水幼苗。 | 第 0、1 轮播种后能长，第 2 轮才播种需重浇，已种苗不会按空地计时消失。 |
| `collect` | 成功入袋立即记账。`feedback` 给出 `id / ageMs / pulse / flight`。计数反馈 60 ms 达峰、180 ms 归位、280 ms 飞入结束。 | 只验证计时信号。`reducedMotion:true` 关闭信号，账本不变。中途重开无补记。 |

`branches` 中有 12 个唯一果实编号，采后位置变为 `null`。`branch` 和 `plot` 为当前索引。`tension` 包含阶段、力度、进度毫秒、过载毫秒及判定阈值。`inventory.fruit` 是果实编号数组，`inventory.juice` 是唯一成品位的编号或 `null`，`inventory.press` 表示是否持有工具。`coins`、`capacity`、`failures`、`maxFailures` 分别对应余额、袋容量、连续过载数及其上限。

## 本批取舍

为串起四个主配方，新增 3 格初始幼苗、免费补种、单瓶成品架和 `deliver` 交付。每瓶 8 币，每次交付一瓶并加 1 分。默认带压榨器，`press:false` 可从无工具开始，`buyPress` 花 6 币购入。`difficulty` 的简单、普通、困难分别允许连续过载至第 4、3、2 次时失败。成功拉枝清零连续过载数。默认普通。

`engine / world / feel / pattern / seed` 本批未参与运算，没有通过改名或生成编号模拟差异。未接质量溢价与体力、日照遮挡、货运账期。`collect` 的动画绘制、画面与输入控件、宿主打包及真人体验由后续接入处理。

## 证据与复验

在工程根目录执行，无需启动或停止服务。

```powershell
node --test production/forge/harvest/tests/*.test.mjs
node production/forge/harvest/tests/verify.mjs --evidence
```

17 项单测通过，包含卖光 12 枚枝果、三个地块全部枯萎、重新种出 14 枚果实、交付 7 瓶并以 86 币结束的恢复路径。另用五个布尔键逐一走完 3 档难度与 3 个目标组成的 9 组交付，7 瓶路径使用 12 枚枝果和 2 枚种植果实。

[验证脚本](tests/verify.mjs)仅将本目录原创模块和[合成输入](tests/scenarios.mjs)载入隔离 Chrome，比较 Node、原生 ES 模块与去掉 `export` 的本地闭包。三者账本、事件和九组交付结果一致。[证据 JSON](tests/evidence.json)含配方、输入与模块摘要。可用 `GAME_CHROME` 指定浏览器路径。省略 `--evidence` 时不刷新记录。本批未运行旧游戏、未接线上服务、未做画面或真人验证。
