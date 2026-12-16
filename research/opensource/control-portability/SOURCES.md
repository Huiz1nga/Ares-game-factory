# 输入复现、目标与预算的固定证据

按账号与仓名忽略大小写，排除之前的 442 个主仓、13 个已知别名及指定的 8 个额外仓名。仅静读固定源码，X 作者串未核实。 计数范围是本窗口 AB 加 AC 两批的累计库，指定排除清单不加入分母。上游对照均为静读后的建议，未运行工程。全部代码、媒体与引擎各保留其原有权利，本目录不转入第三方实现或素材。

### lifajin/UnityInputReplay · input

工具 / Unity　[MIT 根许可](https://github.com/lifajin/UnityInputReplay/blob/41da73ea49d8b623c5199c6c1e9a40eb4c36fef4/LICENSE)　[41da73ea49d8](https://github.com/lifajin/UnityInputReplay/tree/41da73ea49d8b623c5199c6c1e9a40eb4c36fef4)

- `LetsBuild/Managers/RecordingManager.cs`　[L471-495](https://github.com/lifajin/UnityInputReplay/blob/41da73ea49d8b623c5199c6c1e9a40eb4c36fef4/LetsBuild/Managers/RecordingManager.cs#L471-L495)
- `LetsBuild/Managers/PlaybackManager.cs`　[L339-361](https://github.com/lifajin/UnityInputReplay/blob/41da73ea49d8b623c5199c6c1e9a40eb4c36fef4/LetsBuild/Managers/PlaybackManager.cs#L339-L361)
- `README.md`　[L1-4](https://github.com/lifajin/UnityInputReplay/blob/41da73ea49d8b623c5199c6c1e9a40eb4c36fef4/README.md#L1-L4)

**源码所见**　同一帧按事件类型和键去重。回放没有相应条目时，布尔量为假、浮点量为零，有条目则找最后一个。

**建议复测**　同帧查同一个键按下与持续两种事件，下一帧不写该键。

**适用范围**　五键逐帧重建，空白帧也保留。没有检查全部设备轴和时间系统。

### yassinsolim/nordschleife-racer · ghost

游戏 / Web　[MIT 根许可](https://github.com/yassinsolim/nordschleife-racer/blob/56fd76cc70b5da339c4d630ec66b8ca9102506c8/LICENSE)　[56fd76cc70b5](https://github.com/yassinsolim/nordschleife-racer/tree/56fd76cc70b5da339c4d630ec66b8ca9102506c8)

- `src/Application/Racing/Ghost/GhostReplay.ts`　[L6-15](https://github.com/yassinsolim/nordschleife-racer/blob/56fd76cc70b5da339c4d630ec66b8ca9102506c8/src/Application/Racing/Ghost/GhostReplay.ts#L6-L15) · [L122-140](https://github.com/yassinsolim/nordschleife-racer/blob/56fd76cc70b5da339c4d630ec66b8ca9102506c8/src/Application/Racing/Ghost/GhostReplay.ts#L122-L140)
- `CREDITS.md`　[L3-11](https://github.com/yassinsolim/nordschleife-racer/blob/56fd76cc70b5da339c4d630ec66b8ca9102506c8/CREDITS.md#L3-L11) · [L17-30](https://github.com/yassinsolim/nordschleife-racer/blob/56fd76cc70b5da339c4d630ec66b8ca9102506c8/CREDITS.md#L17-L30)

**源码所见**　录制开启时当前样本距上次不足 45 毫秒跳过，记录以单圈起始时刻为零点的运动遥测。

**建议复测**　间隔 44 与 45 毫秒，比较是否新增样本。

**适用范围**　运动遥测用于对照，不足以重建每帧按键。作者明确赛车逻辑原创，外部模型另有 CC 条款，未取用。

### bazimazi/GhostBounce · diverge

游戏 / Web　[MIT 根许可](https://github.com/bazimazi/GhostBounce/blob/ce122bafc095d65981075346a6a0f22e111fbb73/LICENSE)　[ce122bafc095](https://github.com/bazimazi/GhostBounce/tree/ce122bafc095d65981075346a6a0f22e111fbb73)

- `src/core/constants.ts`　[L5-8](https://github.com/bazimazi/GhostBounce/blob/ce122bafc095d65981075346a6a0f22e111fbb73/src/core/constants.ts#L5-L8) · [L72-73](https://github.com/bazimazi/GhostBounce/blob/ce122bafc095d65981075346a6a0f22e111fbb73/src/core/constants.ts#L72-L73)
- `src/core/session.ts`　[L29-33](https://github.com/bazimazi/GhostBounce/blob/ce122bafc095d65981075346a6a0f22e111fbb73/src/core/session.ts#L29-L33) · [L89-98](https://github.com/bazimazi/GhostBounce/blob/ce122bafc095d65981075346a6a0f22e111fbb73/src/core/session.ts#L89-L98) · [L116-130](https://github.com/bazimazi/GhostBounce/blob/ce122bafc095d65981075346a6a0f22e111fbb73/src/core/session.ts#L116-L130)
- `README.md`　[L49-51](https://github.com/bazimazi/GhostBounce/blob/ce122bafc095d65981075346a6a0f22e111fbb73/README.md#L49-L51) · [L87-89](https://github.com/bazimazi/GhostBounce/blob/ce122bafc095d65981075346a6a0f22e111fbb73/README.md#L87-L89)

**源码所见**　模拟 60 Hz，每步 4 子步。逐步保留输入掩码，每 30 步存快照。重放中单轴误差严格大于 1.5 像素时只写首次偏离时刻。

**建议复测**　两轴各差 1.4 像素时与仅横向差 1.6 像素对比。

**适用范围**　不是欧氏误差。本项目不存内部状态，只记公开指标首次差异。

### ahmedallam222/moth-game · best

游戏 / Web　[MIT 根许可](https://github.com/ahmedallam222/moth-game/blob/f8364bcd4a219cf3b39558588aa39c4ebd310708/LICENSE)　[f8364bcd4a21](https://github.com/ahmedallam222/moth-game/tree/f8364bcd4a219cf3b39558588aa39c4ebd310708)

- `src/game/ghost.ts`　[L37-47](https://github.com/ahmedallam222/moth-game/blob/f8364bcd4a219cf3b39558588aa39c4ebd310708/src/game/ghost.ts#L37-L47) · [L50-76](https://github.com/ahmedallam222/moth-game/blob/f8364bcd4a219cf3b39558588aa39c4ebd310708/src/game/ghost.ts#L50-L76)
- `README.md`　[L1-4](https://github.com/ahmedallam222/moth-game/blob/f8364bcd4a219cf3b39558588aa39c4ebd310708/README.md#L1-L4)

**源码所见**　录制长度不足 8 个数字、用时非正、旧成绩更快或相同都不更新。有效用时按百分之一秒取整保存，位置取整。

**建议复测**　旧记录 10 秒，对照 10.000 与 9.999 秒。后者可能写回同样的显示成绩。

**适用范围**　榜单与插值轨迹会丢细节，验收必须比较原按键和实际结算帧，不能只比较显示时间。

### TheRealAlexxx/slipway · objective

游戏 / Web　[MIT 根许可](https://github.com/TheRealAlexxx/slipway/blob/00406dd6d5513db74c87264c34b15d3eaeb533f1/LICENSE)　[00406dd6d551](https://github.com/TheRealAlexxx/slipway/tree/00406dd6d5513db74c87264c34b15d3eaeb533f1)

- `sim.js`　[L38-55](https://github.com/TheRealAlexxx/slipway/blob/00406dd6d5513db74c87264c34b15d3eaeb533f1/sim.js#L38-L55) · [L60-82](https://github.com/TheRealAlexxx/slipway/blob/00406dd6d5513db74c87264c34b15d3eaeb533f1/sim.js#L60-L82)

**源码所见**　按放置阻挡物数量递增枚举，每套布置用广度优先求最少滑动数。首个有解的数量层收齐该层方案才返回。

**建议复测**　设两种同用一块阻挡物的可行布置，分别 3 与 5 次滑动。应区分布置数与最少滑动数。

**适用范围**　达到阻挡物上限仍未找到只覆盖所枚举范围。这里区分通关、保留旧决策与新选择，不承诺最优。

### chapi1420/depot-dash · cutoff

游戏 / Web　[MIT 根许可](https://github.com/chapi1420/depot-dash/blob/9d832c0e459a53b527be4675c223a6e0c2b1adbe/LICENSE)　[9d832c0e459a](https://github.com/chapi1420/depot-dash/tree/9d832c0e459a53b527be4675c223a6e0c2b1adbe)

- `src/solver.js`　[L21-61](https://github.com/chapi1420/depot-dash/blob/9d832c0e459a53b527be4675c223a6e0c2b1adbe/src/solver.js#L21-L61)
- `README.md`　[L53-57](https://github.com/chapi1420/depot-dash/blob/9d832c0e459a53b527be4675c223a6e0c2b1adbe/README.md#L53-L57)

**源码所见**　默认搜索预算 20 万节点，先判成功和死局。超过预算传播耗尽标志，返回未知。提示默认预算 6 万，没有下一步时可能是搜索超限。

**建议复测**　选一个一步可达的非终局，预算从 0 增至 1。检查能否从未知变有解。

**适用范围**　上游按节点，本演示按完整尝试计费。字体 Fredoka 另属 OFL。

### jimmyburrow48/lantern-drift · routes

游戏 / Web　[MIT 根许可](https://github.com/jimmyburrow48/lantern-drift/blob/8f8b084253e5173039323e58c3413811e8906b7d/LICENSE)　[8f8b084253e5](https://github.com/jimmyburrow48/lantern-drift/tree/8f8b084253e5173039323e58c3413811e8906b7d)

- `src/solve.js`　[L12-20](https://github.com/jimmyburrow48/lantern-drift/blob/8f8b084253e5173039323e58c3413811e8906b7d/src/solve.js#L12-L20) · [L37-51](https://github.com/jimmyburrow48/lantern-drift/blob/8f8b084253e5173039323e58c3413811e8906b7d/src/solve.js#L37-L51) · [L68-81](https://github.com/jimmyburrow48/lantern-drift/blob/8f8b084253e5173039323e58c3413811e8906b7d/src/solve.js#L68-L81)

**源码所见**　搜索超过 maxNodes 默认 20 万分支返回空值。达到 maxRoutes 会提前停，所得数是下界。检测环路时同时记坐标和射入方向。

**建议复测**　同一点同方向重访与反方向重访分开，限制只找一解后不能声称唯一。

**适用范围**　仅处理光路。工作台的可选策略数不是关卡解总数。
