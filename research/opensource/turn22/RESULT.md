# 多派一艇？ · 在可玩时刻改一步

造场第 22 轮第 7 组 · 2026-12-16 · 仅内部合成对照

**建议在复盘中分开标出“已排队”“已占艇”“已到港”和“班次结算”。** 一次确认可能先占用最后一艘闲艇，却要过约一秒才知道有没有赶上。显示“已派出”时就预判胜负会误导作者。原工作台、游戏和共享入口均未改动。

## 先试一件事

双击 [index.html](index.html)，默认选末班要两艇的路线。第 1201 步补确认能把失败变成胜利。点“再晚一步”，闲艇照样被占用，开航时却还差一步。切到“末班只要 1 艘”，同样补确认反而会输。拖动滑杆或点加减，可改两局内每个可输入的步号，包括首步和最后结算步。

页面内置 [原组件](../../../production/forge/dispatch/index.mjs) 复算的 2,470 个分支，单文件、无外部请求。页面没有启动原游戏，不接收任意录像。要复算真实引擎或换输入，用 [命令行](try.mjs) 与 [JS 接口](index.mjs)。

```powershell
Set-Location -LiteralPath './research/opensource/turn22'
node try.mjs 1201 4
node try.mjs 1202 4
node try.mjs 1159 1
node try.mjs 1194 4 排队
node try.mjs 13 4
node --test index.test.mjs
node verify.mjs
```

## 相同前缀，改一次确认

两路均从第 0 步独立新建。只在第 t 步翻转一次确认键的电平。其他键、第 1 至 t−1 步和 t 之后的输入逐步一致。即便同时按方向也不删除方向。两局之间的比较只解释条件差异，不能把两局拼成一个同起点试验。

自造输入选《云集日》顺风模式，水墨、平顺、普通、目标 3 分，每秒 60 步。先完成两班，再故意错过一班，最后一班只派一艇。末班前 2 分，余 1 次机会。[例子生成器](examples.mjs) 只读取公开观测并提交五键，不直接写状态。

|场景|只改的步|提示变化|用艇变化|到站或结算差异|原路 → 新路|
|---|---:|---:|---:|---|---|
|种子 4，末班要两艇|1201|1201|1201|1256，1 → 2 艘|失败 → 完成|
|同一局晚一步补确认|1202|1202|1202|无，开航时第二艇仍需 1 步|失败 → 失败|
|种子 1，末班只要一艇|1159|1159|1159|1214，1 → 2 艘，拥堵|完成 → 失败|
|种子 4，另造切岛后排队的同局对照|1194|1194|1201|1256，1 → 2 艘|失败 → 完成|
|种子 4，早期改派|13|13|20|第 75 步到站数不同，381 步首次出现结算差异|两路均输，原路第 1256 步停，新路第 671 步停|

- 平顺手感在第 1194 步确认后先排队 7 个步间隔，约 117 毫秒。第 1201 步占艇，距首次结算差异再过 55 个间隔，约 917 毫秒。合计 62 个间隔，约 1.033 秒。全部是模拟时间，不代表设备、网络或眼睛看到的延迟。
- 原场景 [移动与飞行参数](../../../production/forge/dispatch/index.mjs#L11-L14) 对灵敏、平顺、厚重分别设切换 4 / 8 / 13 步，派出 41 / 56 / 72 步。[确认锁定目标与入队](../../../production/forge/dispatch/index.mjs#L126-L141) 后，[派出当步就推进旅程](../../../production/forge/dispatch/index.mjs#L142-L148)，[同一步先抵达再判数](../../../production/forge/dispatch/index.mjs#L195-L214)。无排队且有闲艇时，最迟执行步为开航步减去飞行步数再加 1。排队案例在切岛后一步确认，等待为切换步数减 1。公式不涵盖排在别的指令之后、缺闲艇或其他模式。
- 连续按住不等于两次点按。第 1191 步已有确认，第 1192 步继续按不会再次触发。若改在 1190 步先按，原本第 1191 步的上升沿就消失。虽然只改一位，也应检查下一步的按下沿。
- **否决把撤销合并间隔直接套给游戏输入。** 第 1191 和 1201 步两次分开的确认相隔约 167 毫秒，同时保留会赢。若假设窗口内只留最后一次，删掉第 1191 步就会输。见 [实测记录](verification.json) 的 examples.onlyLast。这是独立反例，没有声称上游编辑器会丢弃玩家输入。

## 整局逐步扫描

[map.mjs](map.mjs) 逐一修改每个原路仍可输入的位置，每次重新开两局。颜色只标记分数、剩余机会或胜负的差异。灰色也可能改变提示、占艇和到港时刻。

|固定原路|可改步|胜负改变|过程结算有差异但胜负相同|未观察到结算差异|
|---|---:|---:|---:|---:|
|种子 4|1256|424|391|441|
|种子 1|1214|405|0|809|
|合计|2470|829|391|1250|

两局在预算内均已结束。另对三手感 × 三难度 × 三个种子（1、4、9999）× 直接或排队，各做一次及时派艇与一次晚派，共 54 对。及时加派使 24 组由输变赢、30 组由赢变输。晚一格执行仍会占艇，0/54 改变胜负。把预算截在开航前一步时结果为 incomplete，不能推断没影响。以上是刻意构造的边界与两条轨迹的敏感位置，不是玩家胜率、玩法好评或所有种子的分布。

## 可接入的边界

```js
import {compareTurn} from './index.mjs'
import {sample, createScene} from './examples.mjs'
const {config,frames} = sample()
const r = compareTurn(createScene, config, frames, {at:1201,toggle:16,until:1256})
console.log(r.delta.cost, r.delta.payoff, r.verdict)
```

- 只适用固定版本 dispatch/pulse。使用可信本地工厂，输入为数组或 Uint8Array，索引 0 对应第 1 步。每步整数 0–31，左、右、上、下、确认分别为 1、2、4、8、16。toggle 只取其中一个，until 包含该步。上限 14,400 步为演练预算。
- 校验七项配置、同一初始观测和改键前完整公开快照。四个首差分别观察操作提示或队列，闲艇、去向或累计派遣，三岛真实停泊数，以及分数、剩余机会或胜负。[公开字段](../../../production/forge/dispatch/index.mjs#L289-L306) 不含真实按键时间戳或像素可见性。先结束的一路不再补步，两路只在共同运行区间比较首差。
- 结果 reversed 表示胜负不同，same-outcome 表示过程结算有变但胜负相同，same-payoff 表示没观察到结算差异，incomplete 表示仍有一路未结算。拒绝非本模式、非法掩码、缺帧、预算越界、同时改多个键及结算后编辑。没有实现撤销栈存储、跨版本读档、玩家接手新策略、真实输入采集或通用游戏兼容。
- Node v24.16.0 下 [12 项测试](index.test.mjs) 通过。[verify.mjs](verify.mjs) 离线核对 LF 归一化组件摘要、全量输入、统计、来源定位、页面与 [verification.json](verification.json)。制作时才用 --build。页面只查已算结果，整局扫描从头复算的开销随长度约为平方增长，不建议直接放在滑杆事件里执行。
- 可选 `python -B -X utf8 edge.py` 在 Windows 已安装的无头 Edge 159.0.4402.55 下重做截图和交互检查。已查 [直接打开](direct.png)、[桌面 1080](desktop.png)、[390](mobile.png) 和 [320](small.png) CSS 像素宽度，按钮、滑杆、窄屏溢出和子资源请求均通过。控件检查使用相同 HTML 的 srcdoc。未做真人、实体手机、手柄或硬件延迟验收。

## 原始出处与许可

先核公开许可、署名和包信息，再查指定实现。只保留定位、摘要和自写对照。没有引入第三方实现、棋谱或资产。包版本来自各自固定提交的 package.json，并非对发布标签或全量作者身份的认定。

### [SabakiHQ/Sabaki · 0.60.3 · 2ef569298b](https://github.com/SabakiHQ/Sabaki/commit/2ef569298baa99710d83dea517bc9690376abf48)

[MIT · Yichuan Shen](https://github.com/SabakiHQ/Sabaki/blob/2ef569298baa99710d83dea517bc9690376abf48/LICENSE.md#L1-L20)。[包信息](https://github.com/SabakiHQ/Sabaki/blob/2ef569298baa99710d83dea517bc9690376abf48/package.json#L4-L8)。本提交作者 Adrian Petrescu（apetresc）。只核编辑器 MIT 许可与历史、分支逻辑，不引入引擎、插件、字体、声音、截图或棋谱。

[编辑历史第 440–466 行](https://github.com/SabakiHQ/Sabaki/blob/2ef569298baa99710d83dea517bc9690376abf48/src/modules/sabaki.js#L440-L466) 用时间戳区分历史项，相邻修改间隔严格小于设置值时覆盖当前历史项。[默认设置第 116–117 行](https://github.com/SabakiHQ/Sabaki/blob/2ef569298baa99710d83dea517bc9690376abf48/src/setting.js#L116-L117) 给出 500 毫秒、最大历史项设置 1000。另有 [同层变化分支导航](https://github.com/SabakiHQ/Sabaki/blob/2ef569298baa99710d83dea517bc9690376abf48/src/modules/sabaki.js#L1701-L1710)。可向作者展示同一阶段的不同路线，但不要把编辑操作的撤销分组当成游戏按键删减规则。

### [SabakiHQ/immutable-gametree · 1.10.0 · bbe386302f](https://github.com/SabakiHQ/immutable-gametree/commit/bbe386302f910ddac502a404f0f9e6d962769102)

[MIT · Yichuan Shen](https://github.com/SabakiHQ/immutable-gametree/blob/bbe386302f910ddac502a404f0f9e6d962769102/LICENSE#L1-L21)。[包信息](https://github.com/SabakiHQ/immutable-gametree/blob/bbe386302f910ddac502a404f0f9e6d962769102/package.json#L2-L3)。本提交作者 Adrian Petrescu（apetresc）。只核本库 MIT 许可与分支模型，不涵盖其他包或棋谱。

[草稿与新树](https://github.com/SabakiHQ/immutable-gametree/blob/bbe386302f910ddac502a404f0f9e6d962769102/src/GameTree.js#L103-L122) 和 [按节点前进或后退](https://github.com/SabakiHQ/immutable-gametree/blob/bbe386302f910ddac502a404f0f9e6d962769102/src/GameTree.js#L124-L138) 表明原线可以与变体分开。步数为节点数，无法换算秒。该库是 [Sabaki 的直接依赖](https://github.com/SabakiHQ/Sabaki/blob/2ef569298baa99710d83dea517bc9690376abf48/package.json#L125)，不能算第二份独立游戏效果证据。

### [jhlywa/chess.js · 1.4.0 · d43e6683ef](https://github.com/jhlywa/chess.js/commit/d43e6683efeefbd07f8c53e8e7a47c62cf612439)

[BSD-2-Clause · Jeff Hlywa](https://github.com/jhlywa/chess.js/blob/d43e6683efeefbd07f8c53e8e7a47c62cf612439/LICENSE#L1-L23)。[包信息](https://github.com/jhlywa/chess.js/blob/d43e6683efeefbd07f8c53e8e7a47c62cf612439/package.json#L4-L5)。本提交作者 Mohamed Sayed Ali（MohamedSayed0573）。只核本库 BSD-2-Clause 与走子历史，不推定标识、网站、棋谱或依赖可用。

[撤回一着](https://github.com/jhlywa/chess.js/blob/d43e6683efeefbd07f8c53e8e7a47c62cf612439/src/chess.ts#L1946-L1974) 同时处理行动方、计数与规则状态。[历史重建](https://github.com/jhlywa/chess.js/blob/d43e6683efeefbd07f8c53e8e7a47c62cf612439/src/chess.ts#L2627-L2650) 顺序重走历史。这里只借鉴“还原条件再比较”的做法。造场重演完整输入前缀，以涵盖当前选择、按住状态、待发命令和在途艇。

### 官方资料与缺口

[Unity Input System 1.4.3 的 CallbackContext.time](https://docs.unity3d.com/ja/Packages/com.unity.inputsystem%401.4/api/UnityEngine.InputSystem.InputAction.CallbackContext.html) 通常对应输入事件时间，与回调执行时刻可能不同。[Unity 6.0 的 fixedUnscaledTimeAsDouble](https://docs.unity3d.com/cn/6000.0/ScriptReference/Time-fixedUnscaledTimeAsDouble.html) 描述固定更新起点、单位秒以及同帧读数。[Epic UE 5.8 FInputActionInstance](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/EnhancedInput/FInputActionInstance?application_version=5.8) 区分动作评估期间和实际触发期间。官方说明仅支持计时概念，未接入引擎或假定其与造场计时完全等价。

按 verified-search/complete 加 transfer-controls、decision-inputs15、causal-replay16、roster17、choices18、decision19、relay20、cut21 去重。旧库 487 仓，内存合并后 490 仓。新增 1 个编辑器与 2 个库，新增游戏仓 0。未写入共享索引。[records.json](records.json) 与 [proof.json](proof.json) 留 3 个提交、12 份文本摘要、22 处去重行定位。

[X 与网络缺口](sources.json) 单列。中英文公开检索和项目、作者关键词未核到对应原帖，计入 0 条。GitHub 匿名 API 初采 11 份文本成功，已见设置文件树与对应行。补充复核时出现 403，匿名额度为 0，停止该渠道。[同提交设置原文](https://raw.githubusercontent.com/SabakiHQ/Sabaki/2ef569298baa99710d83dea517bc9690376abf48/src/setting.js) 按 8701 字节和对应值核对，另算 Git blob 与 SHA-256。完整 12 份资料未再次通过 API 全量复核。可选 `python -B -X utf8 source.py --check` 需 18 次匿名读取，受配额影响。离线复验只检查本地证据一致性和行号范围，不能代替上游语义核查。
