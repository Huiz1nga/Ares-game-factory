# 造场第五阶段 · 开源玩法研究 07

2026-12-14 · 基线 `6c57f04` · 仅供内部选型

**建议先做三个能被相同输入区分的改版。** 跳台让提前按跳有用，赛车让反向刹车和漂移改变轨迹，果园让松手和回售决定能否继续采集。每个都有失败样例，可独立接入。未修改平台，未执行上游代码或引入其素材，也未做玩家、设备或画面验收。

[研究库](records.json) 收录 **46 个不重复候选**。其中 44 个 GitHub 仓库固定到完整提交，42 个有代码许可文本，另有 2 份 Epic 官方文档。24 个仓库追到实现，形成 [26 条网页配方](recipes.json)。其余 22 项只作线索。12 条 X 帖按原作者、团队、第三方转述和未确认关系分别记录，未重复计入候选数量。

## 给总控的接入次序

| 优先 | 操作及代价 | 建议起点与可见差异 | 失败与恢复检查 |
|---|---|---|---|
| 1 跳台 | 低。需要接地跃迁、按键边沿和竖直速度 | [边缘宽限](https://github.com/Matthew-J-Spencer/Ultimate-2D-Controller/blob/31b4ee189ed3e0e7ff85ce09db276bda96903d3e/Scripts/ScriptableStats.cs#L38-L54) 95 ms + 落地预按 115 ms，配 [松手短跳](https://github.com/godotengine/godot-demo-projects/blob/64e8cd6dd1495acf1dfa1461d632b9b18abeab0e/2d/platformer/player/player.gd#L27-L48)。连续计算中长按高 104 px，80 ms 松手高 52.8 px。用 72 px 台阶分出两种结果。 | 刚离沿仍能跳，主动起跳后再按不能连跳。摔落后清缓存，重试同一位置。若平台允许二段跳，单独管理资格。 |
| 2 弯道 | 中。需要纵向速度、横向速度和路面接触 | [反向制动](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Physics/PhysicsVehicle.js#L460-L494) 从 3 格/s 输入半秒后停住，松油还剩 2.25 格/s。[漂移](https://github.com/eviltwo/UniKart/blob/619b3ec92cfe0b77c4571b0f70bf133c5af1b399/UniKart/Assets/UniKart/Scripts/Runtime/Kart.cs#L147-L166) 同侧速滑 250 ms，普通残留 13.5%，漂移残留 54.9%。 | 长按反向先停再倒。漂出路肩丢速，回到赛道后才能加回。只有车道索引的模式先补横向速度，不能仅倾斜车图。 |
| 3 果园 | 中。需要目标唯一 ID、力度计、仓库和交易 | [长按拉枝](https://github.com/dgreenheck/tidewater/blob/4811ba48d795197de5621985f404e765c0b7c0ef/src/game/CatchMinigame.js#L58-L80)，松手卸力。4 枚满袋，重复点不多收。[回售扩容](https://github.com/dgreenheck/tidewater/blob/4811ba48d795197de5621985f404e765c0b7c0ef/src/game/Gear.js#L25-L29) 后余额 2 币、容量 7 枚。成功才触发 [计数反馈](https://github.com/patch-gg/pixelfx/blob/5294518ce7c72e48b6100a744596e0acf57f2826/src/fx/pickups/collect-burst.js#L1-L16)。 | 一直按住过载。松手后重试，满袋保留地上果实。连点售出、动画中重开都不能重复入账。 |
| 4 经营延伸 | 中。先选一种时间制 | 回合制选 [浇水手收](https://github.com/dongyu-games/godot-farming/blob/3d4e81df40e7c21468b0b89f65d2f3964edf5384/prefabs/crop/crop.gd#L73-L102) 和 [加工](https://github.com/UnityTechnologies/open-project-1/blob/608eac98df29cd97821a6115cd52dfb9027345b1/UOP1_Project/Assets/Scripts/Inventory/InventoryManager.cs#L80-L95)。现金挑战加 [远运延迟](https://github.com/vithushanms/HarvestChain/blob/74c0d164bcfc60122b99766f8fbef5c5ce17e628/src/03_balance.wat#L179-L184)。一箱现售得 6 币，远运两轮得 10 币。 | 有首轮还款 5 币时现售可继续，外送会违约。无还款时反而外送更值。即时黄金期和按轮枯萎宜分两个模式。 |
| 5 地图与观察 | 中。需要固定种子和真实碰撞网格 | [主路和捷径](https://github.com/majidmanzarpour/threejs-procedural-dungeon/blob/0a2aa0980028cbbc77af6642b4232b45713dc5de/src/main.js#L237-L264) 先保六房可达再增一条边。高速拉远只改取景。 | 封住独路必须被发现。画面随机序列与地图分离。低动态模式关闭镜头位移，保留结算文字。 |

表中参数均为本组建议。成本按所需状态估计，未核对平台现有模板接口。优先接入输入、碰撞和结算，再做镜头。触屏用按下、抬起与取消对应键盘边沿，失焦暂停并清输入。重开统一清计时、交易去重、临时镜头和旧回调。边界判定采用同一逻辑时钟下的单调事件时间。94/95 ms 等用事件注入验算，60 Hz 帧采样本身分不出 1 ms。

## 哪些细节会改变设计

- [作物说明第 27 行](https://github.com/dongyu-games/godot-farming/blob/3d4e81df40e7c21468b0b89f65d2f3964edf5384/README.md#L27) 写自动收获。[输入路径](https://github.com/dongyu-games/godot-farming/blob/3d4e81df40e7c21468b0b89f65d2f3964edf5384/autoloads/game/game.gd#L636-L645) 存在成熟后点击收获，[库存与动画](https://github.com/dongyu-games/godot-farming/blob/3d4e81df40e7c21468b0b89f65d2f3964edf5384/prefabs/crop/crop.gd#L152-L185) 分开。这里选择手收，未断言运行时只有一条路径。
- [赛车样例](https://github.com/jakesgordon/javascript-racer/blob/3e8a060b5900755db27f899612a74a77427c853e/v4.final.html#L127-L132) 的路肩减速变量前后两次赋值，以生效的后值为准。[跟车作品](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/View.js#L679-L708) 改相机半径，[另一条原帖](https://x.com/levelsio/status/1894066879758508036) 描述改视场角，不能把两者当同一实现。
- [Epic 计时赛文档](https://dev.epicgames.com/documentation/unreal-engine/vehicle-template-in-unreal-engine) 确认按序过门才计圈。可做三门测试，顺序 1→3 没成绩，回补 2 后需再过 3。[Lyra](https://dev.epicgames.com/documentation/unreal-engine/lyra-sample-game-in-unreal-engine) 可参考同地图拆分输入与胜负条件。但均未查看蓝图，仅作官方设计线索。

## 固定版本索引

以下均为源码静读值，可能被场景或运行配置覆盖。点击编号进入提交对应行段。跨文件条件、许可及 SHA-256 在研究库同一来源的 `files` 和 `license` 中。网页建议与验收分别位于配方的 `proposal` 和 `check`，未将其当作上游测量。

| 实现入口 | 操作 | 源码中的参数与条件 |
|---|---|---|
| [edge-jump](https://github.com/Matthew-J-Spencer/Ultimate-2D-Controller/blob/31b4ee189ed3e0e7ff85ce09db276bda96903d3e/Scripts/ScriptableStats.cs#L38-L54) | 离沿补跳与落地预按 | CoyoteTime 0.15 s、JumpBuffer 0.20 s，均为严格小于。执行跳跃消耗两项资格，上升中早松重力系数 3 倍。 |
| [jump-cut](https://github.com/godotengine/godot-demo-projects/blob/64e8cd6dd1495acf1dfa1461d632b9b18abeab0e/2d/platformer/player/player.gd#L27-L48) | 松手压低跳高 | JUMP_VELOCITY −725 px/s，负号向上。松开且仍上升时竖速乘 0.6，TERMINAL_VELOCITY 700 px/s。 |
| [run-stop](https://github.com/jakesgordon/javascript-tiny-platformer/blob/50cbd06c410efe768b7c76f4458387a194130339/platformer.js#L53-L58) | 松开滑行与急停 | MAXDX 15 格/s，ACCEL 0.5 s 到顶，FRICTION 1/6 s 刹停。falling 时两项速率减半。 |
| [hang](https://github.com/gregorik/Foothold-Core/blob/2a8577c9b411c5a402558c5aa317b2167e5f5dca/Source/Foothold/Public/Modes/FootholdLedgeHangMode.h#L30-L52) | 挂边横移与松手脱离 | ShimmySpeed 130 cm/s（UE 默认尺度），SettleTime 0.15 s，ClimbUpHoldTime 0.35 s，RegrabDelay 0.4 s。沿边先探测再移动。 |
| [kart-slide](https://github.com/eviltwo/UniKart/blob/619b3ec92cfe0b77c4571b0f70bf133c5af1b399/UniKart/Assets/UniKart/Scripts/Runtime/Kart.cs#L147-L166) | 压弯入漂和出弯回正 | 按漂移键且转向绝对值大于 0.5 锁定方向。DriftFrictionMultiplier 0.2 倍，接地时侧向静摩擦归零。 |
| [shoulder](https://github.com/jakesgordon/javascript-racer/blob/3e8a060b5900755db27f899612a74a77427c853e/v4.final.html#L127-L132) | 路肩减速与弯道外推 | centrifugal 0.3，外推和归一化车速平方相关。后赋值的 offRoadDecel 为每秒减半个最高速度，offRoadLimit 是最高速 1/4。 |
| [brake](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/Physics/PhysicsVehicle.js#L460-L494) | 反向输入先刹停 | idleBrake 0.06、reverseBrake 0.4 均为系数。速度超过 0.5 场景单位/模拟秒且反向给油时，推进归零并加重制动。 |
| [pullback](https://github.com/brunosimon/folio-2025/blob/70764a94756cc4de564e493c8ba46c4b5fe03ed1/sources/Game/View.js#L679-L708) | 高速时看见更远的道路 | 跟随模式且 quality.level 为 0 时，speedEdge 5–40 场景单位/s 取平滑焦点 XZ 速度，speedAmplitude −0.4 改缩放比，进而调半径。 |
| [wet-drive](https://github.com/Unity-Technologies/BoatAttack/blob/6acf5f773a440030489cb5e2b3c009fb5fe1e8ce/Assets/Scripts/Boat/Engine.cs#L45-L52) | 越浪时失去推力 | _yHeight 为水位减推进器高度，大于 −0.1 场景单位才允许推进与转矩。horsePower 18 是加速度系数，油门 modifier 在 0–1。 |
| [wheel-hop](https://github.com/icurtis1/raycast-vehicle/blob/f9d2457e94c18f71a8eca5884c68d943b6f1e9e5/src/Vehicle.js#L777-L816) | 预按越过连续坡坎 | jumpBufferTime 0.18 s，jumpCooldown 0.5 s，至少一个轮子接地、缓存未过期且冷却已结束才跳。 |
| [air-control](https://github.com/mrdoob/three.js/blob/3aa5a9dd62b4f17087edbcc8a60a2477f12662d5/examples/games_fps.html#L383-L414) | 空中小幅修正落点 | speedDelta 对应地面 25、空中 8 场景单位/s²。STEPS_PER_FRAME 为 5，帧时上限 0.05 s，再等分碰撞。 |
| [fixed-step](https://github.com/liabru/matter-js/blob/b8ee71cd7f9b49f53639ddaedd6254f1929bcbe5/src/core/Runner.js#L25-L48) | 卡顿后有限补步 | Runner.delta 为 1000/60 ms，maxFrameTime 为 1000/30 ms 的计算预算。timeBuffer 累积并限幅，单帧更新次数另有限制。 |
| [room-budget](https://github.com/ondras/rot.js/blob/46782e248c2db9d379a5e4f13bb8323f18dff04b/src/map/digger.ts#L39-L43) | 房间大小与开挖预算 | roomWidth 3–9 格，roomHeight 3–5 格，corridorLength 3–10 格。dugPercentage 0.2 按扣边后的面积计算，优先墙可能让结果超出。 |
| [loop-route](https://github.com/majidmanzarpour/threejs-procedural-dungeon/blob/0a2aa0980028cbbc77af6642b4232b45713dc5de/src/main.js#L237-L264) | 主路保通，再增加捷径 | rooms 默认 42 间，loops 默认 15%。树外短边还受 mstMean 的 2.2 倍门槛限制，loopChance 是候选概率。对地板再做四邻可达检查。 |
| [tension](https://github.com/dgreenheck/tidewater/blob/4811ba48d795197de5621985f404e765c0b7c0ef/src/game/CatchMinigame.js#L58-L80) | 按住采集，松手卸力 | tension 无量纲，band 为 0.30–0.85 区间。超过 1 积累 overload，超过 0.45 s 断线，回安全区每秒抵消 2 s。 |
| [capacity](https://github.com/dgreenheck/tidewater/blob/4811ba48d795197de5621985f404e765c0b7c0ef/src/game/Gear.js#L25-L29) | 满仓回售再扩容 | holdKg 为 30/70/160 kg，cost 为 0/120/400 币。按载重判断能否装入，sell 按 ID 划出库存，buy 先查余额。 |
| [water](https://github.com/dongyu-games/godot-farming/blob/3d4e81df40e7c21468b0b89f65d2f3964edf5384/prefabs/crop/crop.gd#L73-L102) | 浇水推进与成熟手收 | DRY_DAYS_TO_DIE、RIPE_DAYS_TO_WITHER 均为 3 游戏日。实现有成熟后点击采收路径，先 add_stock 再飞入 0.5 s、淡出 0.12 s。 |
| [quality](https://github.com/msakuta/farmsim/blob/645d6d63e93512bc24bfb5af890c687f8caf4812/FarmGame.js#L183-L189) | 把握黄金采收期 | 玉米估价区间为 1≤amount<2，quality 达 0.75 时封顶 10 币，低于门槛成比例降价。workCost 采收 15、浇水 5 体力。 |
| [process](https://github.com/UnityTechnologies/open-project-1/blob/608eac98df29cd97821a6115cd52dfb9027345b1/UOP1_Project/Assets/Scripts/Inventory/InventoryManager.cs#L80-L95) | 两份原料加工一份成品 | 有配方且 hasIngredients 按 Amount 整数份比较，通过后只消耗 Use 类，添加 ResultingDish，Add 默认 1 件。 |
| [freight-trip](https://github.com/vithushanms/HarvestChain/blob/74c0d164bcfc60122b99766f8fbef5c5ce17e628/src/03_balance.wat#L179-L184) | 就地卖或外送压款 | T_MKT 的 multRawBp、multProcBp 单位为基点。城市 6000/14000，travelDays 2 游戏日。基础倍率还要经过定价，抵达计款、返程入账。 |
| [dry-soil](https://github.com/Leoocast/lofi-valley-engine/blob/b7c4e62ffece0d19661fad236ce2f0e463004ac4/src/engine/waterEvaporation.ts#L7-L39) | 先浇后种的时间成本 | updateWaterEvaporation 对已浇、无作物、有时间记录的地块检查 minutesElapsed ≥ 120 游戏分钟，清除水分。 |
| [sun](https://github.com/luanti-org/minetest_game/blob/9e895af6e9feb98332fa1a778001442f5669bc20/mods/farming/init.lua#L21-L58) | 选择日照与水源 | 小麦 steps 8 阶，minlight 13 引擎光级，4 份小麦换 1 份面粉。萌芽与后续湿土和光照检查分离。 |
| [view-shake](https://github.com/phaserjs/phaser/blob/f23171b8caf432b53c2600fe4bfdb40a608ea08e/src/cameras/2d/effects/Shake.js#L152-L165) | 震动不改变点选与得分 | Shake.start 默认 duration 100 ms，intensity 0.05 为视口比例，随机偏移再乘 zoom。结束清偏移。 |
| [land](https://github.com/andersonaddo/EZ-Camera-Shake-Unity/blob/d3189b9b347b50078b216efda6d9727cbb66e0c9/Assets/EZ%20Camera%20Shake/Scripts/CameraShakePresets.cs#L11-L18) | 落地镜头缓冲 | Bump 预设 magnitude 2.5、roughness 4 为内部尺度，fadeInTime 0.1 s、fadeOutTime 0.75 s，噪声强度有包络。 |
| [look](https://github.com/sebLague/2DPlatformer-Tutorial/blob/625ad074399d0a026f5c3f618daa39d5d1555d25/Platformer%20E13/Assets/Scripts/CameraFollow.cs#L24-L51) | 镜头预留前方落点 | lookAheadDstX 为场景长度，lookSmoothTimeX、verticalSmoothTime 为秒。焦点框横移且输入同向才充分前看，停止时取剩余距离的 1/4。 |
| [collect](https://github.com/patch-gg/pixelfx/blob/5294518ce7c72e48b6100a744596e0acf57f2826/src/fx/pickups/collect-burst.js#L1-L16) | 实际入库才亮起拾取反馈 | meta.duration 1.35 s、fps 30、loop 为假。中心闪光 t<0.07 s，十字 t<0.16 s，后续有衰减拖尾。 |

## 其余 22 个候选的阅读入口

这些项目有些仅看过说明，有些看过局部实现但尚无独立配方。许可有缺口的只保留出处，不纳入可直接接入清单。

| 可继续查的方向 | 一手入口 |
|---|---|
| 驾驶与物理 | [Sketchbook](https://github.com/swift502/Sketchbook)、[cannon-es](https://github.com/pmndrs/cannon-es)、[sat-js](https://github.com/jriecken/sat-js) |
| 移动和控制 | [Celeste](https://github.com/NoelFB/Celeste)、[ALS-Refactored](https://github.com/Sixze/ALS-Refactored)、[PredictedMovement](https://github.com/Vaei/PredictedMovement)、[UltimateStarterKit](https://github.com/hfjooste/UltimateStarterKit) |
| 种田和运价 | [Farm-Simulator-Game](https://github.com/ErenElagz/Farm-Simulator-Game)、[OpenTTD](https://github.com/OpenTTD/OpenTTD) |
| 搭图和行为 | [2d-extras](https://github.com/Unity-Technologies/2d-extras)、[godot-4-procedural-generation](https://github.com/gdquest-demos/godot-4-procedural-generation)、[godot-steering-ai-framework](https://github.com/GDQuest/godot-steering-ai-framework)、[beehave](https://github.com/bitbrain/beehave)、[Path-Creator](https://github.com/sebLague/Path-Creator) |
| 加载和循环 | [com.unity.multiplayer.samples.coop](https://github.com/Unity-Technologies/com.unity.multiplayer.samples.coop)、[kontra](https://github.com/Straker/kontra) |
| AI 辅助作品 | [vibe-jet](https://github.com/cedrickchee/vibe-jet)、[mini-games](https://github.com/DeniSpasovski/mini-games)、[claude-opus-5-5-demo](https://github.com/riba2534/claude-opus-5-5-demo)、[palmera-bay](https://github.com/vcahlik/palmera-bay) |
| 引擎文档 | [Vehicle Template · Timetrial](https://dev.epicgames.com/documentation/unreal-engine/vehicle-template-in-unreal-engine)、[Lyra Sample Game](https://dev.epicgames.com/documentation/unreal-engine/lyra-sample-game-in-unreal-engine) |

## X 作者与仓库核对

普通页未提供可核对正文。按中英文游戏、开源、vibe coding、WebGL、game feel 等检索，结合仓库反链与公开索引定位帖号，逐条读取 X 官方 oEmbed。仅依据可见文字，截断处、配图、视频和回复不作推断。可核短链接仅检查首次跳转，不执行页面脚本。查询式、发现页、发帖时间与跳转目标见 [研究库](records.json)。

| 原帖 | 对应候选 | 核对结论 |
|---|---|---|
| [Rehan Sheikh](https://x.com/rehan_shei/status/2116062680121540611) | [pixelfx](https://github.com/patch-gg/pixelfx) | 原发团队自述，短链直达仓库。帖子所述数量与仓库现状不同，按版本处理。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Frehan_shei%2Fstatus%2F2116062680121540611) |
| [硅基废话](https://x.com/DDJCXX/status/2116700727443882226) | [pixelfx](https://github.com/patch-gg/pixelfx) | 中文汇总，同仓库转述，不能算第二个项目或原作者。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2FDDJCXX%2Fstatus%2F2116700727443882226) |
| [Majid Manzarpour](https://x.com/majidmanzarpour/status/2073742439211225234) | [threejs-procedural-dungeon](https://github.com/majidmanzarpour/threejs-procedural-dungeon) | 作者展示 Three.js 程序关卡，仓库 README 第 3 行链接同一作者的 X 主页，未发现直达该帖的链接。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Fmajidmanzarpour%2Fstatus%2F2073742439211225234) |
| [Dan Greenheck](https://x.com/dangreenheck/status/2103004432786993341) | [tidewater](https://github.com/dgreenheck/tidewater) | 作者介绍钓鱼、售卖、升级。站点与 GitHub About 及 README 第 8 行一致。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Fdangreenheck%2Fstatus%2F2103004432786993341) |
| [Bruno Simon](https://x.com/bruno_simon/status/1998361646939689235) | [folio-2025](https://github.com/brunosimon/folio-2025) | 作者发布新版互动作品集。站点与 GitHub About 一致，驾驶细节据源码。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Fbruno_simon%2Fstatus%2F1998361646939689235) |
| [riba2534](https://x.com/riba2534/status/2102470079254556793) | [claude-opus-5-5-demo](https://github.com/riba2534/claude-opus-5-5-demo) | 中文原帖骑行演示，作者同名仓库 README 第 46、84 行匹配。未核到许可。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Friba2534%2Fstatus%2F2102470079254556793) |
| [cedric](https://x.com/cedric_chee/status/1905300591041282400) | [vibe-jet](https://github.com/cedrickchee/vibe-jet) | 作者说明用提示词试作飞行游戏，仓库 README 第 42 行经镜像指向同一帖号，已回查官方原帖。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Fcedric_chee%2Fstatus%2F1905300591041282400) |
| [@levelsio](https://x.com/levelsio/status/1894066879758508036) | [vibe-jet](https://github.com/cedrickchee/vibe-jet) | 随速度改变视场角。仓库 README 第 58 行列作灵感，仓库不是该发帖人的作品。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Flevelsio%2Fstatus%2F1894066879758508036) |
| [Madeline Stephanie Thorson](https://x.com/MaddyThorson/status/1238338574220546049) | [Celeste](https://github.com/NoelFB/Celeste) | 作者解释离边短时仍能跳，关联团队公开片段，仅佐证通用机制，不推定整作开源。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2FMaddyThorson%2Fstatus%2F1238338574220546049) |
| [Vojtech Cahlik](https://x.com/vojtechcahlik/status/2102859401011011953) | [palmera-bay](https://github.com/vcahlik/palmera-bay) | 作者自述 vibe-coded 海岸漫游，未确认直链和授权，只作线索。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Fvojtechcahlik%2Fstatus%2F2102859401011011953) |
| [Sac](https://x.com/Saccc_c/status/2109962425512734739) | 仅背景 | 中文原帖说明未来拟开源星球探索作品，发布及许可均待证。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2FSaccc_c%2Fstatus%2F2109962425512734739) |
| [@levelsio](https://x.com/levelsio/status/1901660771505021314) | 仅背景 | 主办方公告 2025 Vibe Coding Game Jam。仅作检索背景。 [公开段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Flevelsio%2Fstatus%2F1901660771505021314) |

## 许可与隔离

- 研究对象是公开规则和一般数值。MIT、BSD、Apache 等按所查文件记录，不自动覆盖引擎、依赖、商标、音乐、角色或贴图。GPL 项目只作规律观察。商业作品局部公开代码也只作佐证。[赛车 README](https://github.com/jakesgordon/javascript-racer/blob/3e8a060b5900755db27f899612a74a77427c853e/README.md#L99-L111) 单列受限音乐与借用图像，[像素反馈 NOTICE](https://github.com/patch-gg/pixelfx/blob/5294518ce7c72e48b6100a744596e0acf57f2826/NOTICE.md#L10-L11) 排除自有字体。
- [Unity Companion License 第 1 条](https://unity.com/legal/licenses/unity-companion-license) 与有效 Unity 引擎许可下创作或分发相关。BoatAttack、Boss Room、2D Extras 只参考规则。Chop Chop 单看其项目根 Apache-2.0 文件。[Epic EULA 第 1、5(b) 节](https://www.unrealengine.com/eula/unreal) 区分安装目录 Examples、Starter Content 与 Engine Code。Fab 的 Lyra 条目授权未确认，不外推到所有样例。
- 两个网页演示未找到可确认许可，DeniSpasovski 的集合为 PolyForm Noncommercial，均只列线索。Sac 的中文帖提到未来开源，未计作已开源。GitHub 匿名 API 限流后改查公开页面与固定提交原文，未继续消耗 API 配额。没有登录、下载项目包或接入服务。

## 复核和证据

PowerShell 7，Python 3 标准库。以下命令在任意目录执行，仅最后一条需要联网。

```powershell
$dir = './research/opensource'
python -B -X utf8 "$dir/verify.py"
python -B -X utf8 "$dir/synthetic.py"
python -B -X utf8 "$dir/verify.py" --online
```

[复核脚本](verify.py) 离线检查条目唯一性、配方关联、行号和证据版本。本轮在线 **131/131 通过**，含 114 份去重的固定 GitHub 文本哈希、12 条 X 公开段落哈希与账号、5 条 t.co 首次跳转。动态文档与权限解释仍需人工复核。

[合成结果](synthetic-results.json) 绑定配方规范化哈希。[算例](synthetic.py) 用独立简化模型验证 17 条建议的部分条件。例如力度按 1 ms 采样，持续按下在 1437 ms 失败，按 850、松 200、按 300、再松 200 ms 的过程中在 1399 ms 成功。图遍历仅测抽象连通，物理仅算理想轨迹。尚未复核平台实装、真实碰撞网格、不同帧率的画面与触摸、实际手感、性能或完整素材权属。
