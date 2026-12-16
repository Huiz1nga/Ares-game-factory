# AB 批固定文本来源

按主仓账号和仓名忽略大小写，排除历史 427 个已知名称，不另计别名。仅静读固定提交，未执行上游。对照是建议输入，实测仅见同目录原创实验。 所列 27 项均有具体游戏逻辑，包括同时提供编辑器的游戏和 1 个标为原型的赛车工程。许可标签只描述根文本。素材与第三方限制单列，不据此授权复刻。

### spring · Lolo23450/systematic

同一按键遇到弹力地面　游戏 / Web / 跳跃与平台　[MIT](https://github.com/Lolo23450/systematic/blob/e43af78979e2bfe4133eda8f385cf462660bf5b0/LICENSE)　[e43af78979e2](https://github.com/Lolo23450/systematic/tree/e43af78979e2bfe4133eda8f385cf462660bf5b0)

- `core.js`　[L7-14](https://github.com/Lolo23450/systematic/blob/e43af78979e2bfe4133eda8f385cf462660bf5b0/core.js#L7-L14) · [L859](https://github.com/Lolo23450/systematic/blob/e43af78979e2bfe4133eda8f385cf462660bf5b0/core.js#L859) · [L924-940](https://github.com/Lolo23450/systematic/blob/e43af78979e2bfe4133eda8f385cf462660bf5b0/core.js#L924-L940)

**源码所见**　普通起跳竖速设为每步 −0.20 个砖高。后续脚底中央若落在弹力砖上，竖速重新写成 1.2 倍。

**建议对照**　同一脚位和按键只换地砖，比较 −0.20 和 −0.24 个砖高。

**限制**　计算依据是更新步，不能将其直接解释为每秒速度。

### jump-test · pauliquib/HardCoreMode

先检验平台之间能否过渡　游戏 / Web / 创作工具　[MIT](https://github.com/pauliquib/HardCoreMode/blob/5aa4a1e80a7ef73e6d9a772d92264c286f63eaa6/LICENSE)　[5aa4a1e80a7e](https://github.com/pauliquib/HardCoreMode/tree/5aa4a1e80a7ef73e6d9a772d92264c286f63eaa6)

- `jumpPhysics.js`　[L4-11](https://github.com/pauliquib/HardCoreMode/blob/5aa4a1e80a7ef73e6d9a772d92264c286f63eaa6/jumpPhysics.js#L4-L11) · [L23-47](https://github.com/pauliquib/HardCoreMode/blob/5aa4a1e80a7ef73e6d9a772d92264c286f63eaa6/jumpPhysics.js#L23-L47) · [L121-142](https://github.com/pauliquib/HardCoreMode/blob/5aa4a1e80a7ef73e6d9a772d92264c286f63eaa6/jumpPhysics.js#L121-L142)
- `PUBLIC_LEGAL.md`　[L3-11](https://github.com/pauliquib/HardCoreMode/blob/5aa4a1e80a7ef73e6d9a772d92264c286f63eaa6/PUBLIC_LEGAL.md#L3-L11)

**源码所见**　可达性试算步长 1/240 秒。起跳竖速 −565，试算在 0.2 秒后用一次 −505 的二段跳。逐段检查按横坐标排序的易碎平台，报告首个不可达步骤，最后检查终点。

**建议对照**　移动第二个平台，把第一处失败位置和失败步号同时记下。

**限制**　速度为每秒逻辑单位。特定策略的试算失败不等于无人可过。

### practice · itsdannyt/crab-dash

练习重试时恢复镜头　游戏 / Web / 跳跃与平台　[MIT](https://github.com/itsdannyt/crab-dash/blob/f60dc600f2f733f95521820e2a2a3c1d2afe5418/LICENSE)　[f60dc600f2f7](https://github.com/itsdannyt/crab-dash/tree/f60dc600f2f733f95521820e2a2a3c1d2afe5418)

- `js/game.js`　[L161-182](https://github.com/itsdannyt/crab-dash/blob/f60dc600f2f733f95521820e2a2a3c1d2afe5418/js/game.js#L161-L182) · [L188-196](https://github.com/itsdannyt/crab-dash/blob/f60dc600f2f733f95521820e2a2a3c1d2afe5418/js/game.js#L188-L196)
- `README.md`　[L58-60](https://github.com/itsdannyt/crab-dash/blob/f60dc600f2f733f95521820e2a2a3c1d2afe5418/README.md#L58-L60)

**源码所见**　练习中才可在跑动时存点。非全新重开且有记录时，重建模拟并恢复最近的角色、相机、色彩和轨迹。移除时弹出最后一个。

**建议对照**　存两点，删除第二点再重试，检查视口是否也回到第一点。

**限制**　不据此认定任意实体都已持久化，正式计分另测。

### tension · jamesdam/tied-together

两人拉开时如何分摊拖拽　游戏 / Web / 多人协作　[MIT](https://github.com/jamesdam/tied-together/blob/b1985a73ae44d7c9b5b06fa75da82ee4a159101a/LICENSE)　[b1985a73ae44](https://github.com/jamesdam/tied-together/tree/b1985a73ae44d7c9b5b06fa75da82ee4a159101a)

- `src/rope.js`　[L20-28](https://github.com/jamesdam/tied-together/blob/b1985a73ae44d7c9b5b06fa75da82ee4a159101a/src/rope.js#L20-L28) · [L107-132](https://github.com/jamesdam/tied-together/blob/b1985a73ae44d7c9b5b06fa75da82ee4a159101a/src/rope.js#L107-L132)
- `README.md`　[L120](https://github.com/jamesdam/tied-together/blob/b1985a73ae44d7c9b5b06fa75da82ee4a159101a/README.md#L120)

**源码所见**　距离达到绳长减 2 像素时进入拉紧判断。按剩余长度除本步秒数限制分开速度。超长大于 6 像素后改用质量分配修正量。

**建议对照**　固定两人相对速度，超长 6 与 7 像素，对比修正分摊分支。

**限制**　前置判断实际包含恰差 2 像素。创作者关卡需另行取得授权，美术出处另列。

### pads · cesar-pz/rift-pair

机关开启与全员抵达分开判　游戏 / Web / 多人协作　[MIT](https://github.com/cesar-pz/rift-pair/blob/15b2f6ff24820a6fa9fa7ba536d24072cd999fec/LICENSE)　[15b2f6ff2482](https://github.com/cesar-pz/rift-pair/tree/15b2f6ff24820a6fa9fa7ba536d24072cd999fec)

- `src/sim.js`　[L277-289](https://github.com/cesar-pz/rift-pair/blob/15b2f6ff24820a6fa9fa7ba536d24072cd999fec/src/sim.js#L277-L289)
- `README.md`　[L79-81](https://github.com/cesar-pz/rift-pair/blob/15b2f6ff24820a6fa9fa7ba536d24072cd999fec/README.md#L79-L81)

**源码所见**　无踏板或所有踏板同时有物体覆盖才开门。关门时把重叠物体推出。所有玩家都位于出口才结算。

**建议对照**　一人踩板、另一人到出口，再让两人都进入出口，比较开门与完成状态。

**限制**　机关检测物体，出口检测玩家。开门不是完成条件的替代。

### rise · Miiyamoto255/rad-ish

长按只改变上升阶段　游戏 / Web / 跳跃与平台　[MIT](https://github.com/Miiyamoto255/rad-ish/blob/f2a3f956eba51dae6ed8d3a89aa98e56e2f49c0d/LICENSE)　[f2a3f956eba5](https://github.com/Miiyamoto255/rad-ish/tree/f2a3f956eba51dae6ed8d3a89aa98e56e2f49c0d)

- `js/player.js`　[L111-122](https://github.com/Miiyamoto255/rad-ish/blob/f2a3f956eba51dae6ed8d3a89aa98e56e2f49c0d/js/player.js#L111-L122)
- `README.md`　[L5](https://github.com/Miiyamoto255/rad-ish/blob/f2a3f956eba51dae6ed8d3a89aa98e56e2f49c0d/README.md#L5) · [L33](https://github.com/Miiyamoto255/rad-ish/blob/f2a3f956eba51dae6ed8d3a89aa98e56e2f49c0d/README.md#L33)

**源码所见**　竖速负值、持续按住且没有截断跳跃时，重力系数乘 0.55。按下时先写缓冲，再扣本帧时长，剩余严格大于 0 才判断起跳。

**建议对照**　同一高度分别上升和下落，保持按住，对比重力倍率。

**限制**　不从倍率推断跳高。README 自述 AI 编写，人工素材另核。

### split · SeanPlumridge/OneMoreRun

只认按顺序经过的计时点　游戏 / Unreal / 驾驶与飞行　[MIT](https://github.com/SeanPlumridge/OneMoreRun/blob/50fbe80b0558b7ef7aa1b61794165b4e16830916/LICENSE)　[50fbe80b0558](https://github.com/SeanPlumridge/OneMoreRun/tree/50fbe80b0558b7ef7aa1b61794165b4e16830916)

- `Source/OneMoreRun/Game/OMRTimeTrialGameState.cpp`　[L42-70](https://github.com/SeanPlumridge/OneMoreRun/blob/50fbe80b0558b7ef7aa1b61794165b4e16830916/Source/OneMoreRun/Game/OMRTimeTrialGameState.cpp#L42-L70) · [L145-187](https://github.com/SeanPlumridge/OneMoreRun/blob/50fbe80b0558b7ef7aa1b61794165b4e16830916/Source/OneMoreRun/Game/OMRTimeTrialGameState.cpp#L145-L187)
- `README.md`　[L6-14](https://github.com/SeanPlumridge/OneMoreRun/blob/50fbe80b0558b7ef7aa1b61794165b4e16830916/README.md#L6-L14)

**源码所见**　计圈中仅接受预期序号，记录从圈起点起算的秒数，和最佳圈同点比较。整圈用时严格缩短时，最佳分段记录整体替换。

**建议对照**　以同样总用时先过 0 再过 1，对照跳过 0 直接过 1。检查分段数及下一预期序号。

**限制**　分段是累计秒数。引擎与工程资源不随根代码许可推定。

### cross · offyotto/overdrive

同一帧冲线也能区分先后　游戏 / Web / 驾驶与飞行　[MIT](https://github.com/offyotto/overdrive/blob/3a78e14fb7bbbb4cd433972ca897a7949c47d805/LICENSE)　[3a78e14fb7bb](https://github.com/offyotto/overdrive/tree/3a78e14fb7bbbb4cd433972ca897a7949c47d805)

- `src/game/race.ts`　[L136-147](https://github.com/offyotto/overdrive/blob/3a78e14fb7bbbb4cd433972ca897a7949c47d805/src/game/race.ts#L136-L147)
- `NOTICE`　[L3-11](https://github.com/offyotto/overdrive/blob/3a78e14fb7bbbb4cd433972ca897a7949c47d805/NOTICE#L3-L11)

**源码所见**　圈时使用本步累计时间减圈起时刻，终点另按越线距离除当前速度回推完赛时间。记录后把里程截到总长。

**建议对照**　同一时刻、速度每秒 20 单位，越线 1 和 3 单位，完赛时差应为 0.1 秒。

**限制**　依赖非零速度并假设步内匀速。外部工具、引擎资源及字体服务不适用本项目 MIT。

### bank · denverEs/HookLine

连续动作的分值何时入账　原型 / Unreal / 驾驶与飞行　[MIT](https://github.com/denverEs/HookLine/blob/213dfd24b055cafc4760c95e78789003c0ad558a/LICENSE)　[213dfd24b055](https://github.com/denverEs/HookLine/tree/213dfd24b055cafc4760c95e78789003c0ad558a)

- `Source/TP_VehicleAdv/Components/FlowScoreComponent.cpp`　[L51-85](https://github.com/denverEs/HookLine/blob/213dfd24b055cafc4760c95e78789003c0ad558a/Source/TP_VehicleAdv/Components/FlowScoreComponent.cpp#L51-L85)
- `README.md`　[L5-11](https://github.com/denverEs/HookLine/blob/213dfd24b055cafc4760c95e78789003c0ad558a/README.md#L5-L11) · [L115-117](https://github.com/denverEs/HookLine/blob/213dfd24b055cafc4760c95e78789003c0ad558a/README.md#L115-L117)

**源码所见**　每次动作将基础分乘当前倍率取整后记在待结算项，倍率再递增。提交时干净完成收全额，否则收一半取整。

**建议对照**　待结算为 120 分，只换完成标志，比较 120 和 60。

**限制**　单看提交函数，不推断每次跌落都提交。UE 模板与引擎内容另核。

### lift · gtrnismo22/splitloop

两人一起到站再停车　游戏 / Unity / 多人协作　[MIT](https://github.com/gtrnismo22/splitloop/blob/e53357f483b6df03ab18eb59e8b114546c90084f/LICENSE)　[e53357f483b6](https://github.com/gtrnismo22/splitloop/tree/e53357f483b6df03ab18eb59e8b114546c90084f)

- `Assets/Scripts/MovingPlatform2PlayersOnController.cs`　[L7-31](https://github.com/gtrnismo22/splitloop/blob/e53357f483b6df03ab18eb59e8b114546c90084f/Assets/Scripts/MovingPlatform2PlayersOnController.cs#L7-L31)
- `Assets/Scripts/MovingPlatform.cs`　[L20-43](https://github.com/gtrnismo22/splitloop/blob/e53357f483b6df03ab18eb59e8b114546c90084f/Assets/Scripts/MovingPlatform.cs#L20-L43)
- `README.md`　[L8-10](https://github.com/gtrnismo22/splitloop/blob/e53357f483b6df03ab18eb59e8b114546c90084f/README.md#L8-L10)

**源码所见**　碰撞进入计数加一、离开减一。仅等于目标数才尝试停车，默认 2。还要目标为末路点且距离小于 0.02 世界单位。

**建议对照**　同样在末点剩 0.01，仅一人有两个接触，比较接触数与去重人数。

**限制**　碰撞事件未保证不同玩家。旧名 savagegod22/splitloop 不另计。

### prefit · Selina2424/RhythmJumper

用开场反应时间选择难度　游戏 / Unity / 运动与节奏　[MIT](https://github.com/Selina2424/RhythmJumper/blob/9eb7b362ce7c471dd43281a0443fd1e48e57350a/LICENSE)　[9eb7b362ce7c](https://github.com/Selina2424/RhythmJumper/tree/9eb7b362ce7c471dd43281a0443fd1e48e57350a)

- `Assets/Scripts/ReactionTest.cs`　[L18-56](https://github.com/Selina2424/RhythmJumper/blob/9eb7b362ce7c471dd43281a0443fd1e48e57350a/Assets/Scripts/ReactionTest.cs#L18-L56)
- `Assets/Scripts/DifficultyManager.cs`　[L5-24](https://github.com/Selina2424/RhythmJumper/blob/9eb7b362ce7c471dd43281a0443fd1e48e57350a/Assets/Scripts/DifficultyManager.cs#L5-L24)

**源码所见**　提示前等待 2 至 5 秒，空格响应时间按秒计算。前测中小于 250 毫秒写速度配置 7，250 至不足 400 毫秒写 5，其余写 3.5。

**建议对照**　比较 249、250、399、400 毫秒，查看写入档位。

**限制**　核实配置写入，未确认后续图案生成器实际使用每个字段。

### edge · C0de-N1nja/Ball-Rolling-3D

按住侧移时怎么判越线　游戏 / Unity / 通用操控　[MIT](https://github.com/C0de-N1nja/Ball-Rolling-3D/blob/c9e4b053411f25b0afbe932df12b01334874ba6e/LICENSE)　[c9e4b053411f](https://github.com/C0de-N1nja/Ball-Rolling-3D/tree/c9e4b053411f25b0afbe932df12b01334874ba6e)

- `Assets/Scripts/PressHandler.cs`　[L9-30](https://github.com/C0de-N1nja/Ball-Rolling-3D/blob/c9e4b053411f25b0afbe932df12b01334874ba6e/Assets/Scripts/PressHandler.cs#L9-L30)
- `Assets/Scripts/Movement.cs`　[L11-15](https://github.com/C0de-N1nja/Ball-Rolling-3D/blob/c9e4b053411f25b0afbe932df12b01334874ba6e/Assets/Scripts/Movement.cs#L11-L15) · [L51-94](https://github.com/C0de-N1nja/Ball-Rolling-3D/blob/c9e4b053411f25b0afbe932df12b01334874ba6e/Assets/Scripts/Movement.cs#L51-L94)

**源码所见**　指针按下至抬起期间逐次施力。横坐标超出正负 5 世界单位时结束。分数取纵深坐标减 2252。

**建议对照**　侧移到 5.00 和 5.01，对比刚好压线与越线。

**限制**　横向施力还受更新率影响。显示使用角速度，不作线速度证据。

### swing · kuehn-lars/CouchCourt

一次挥动里的多峰怎么归组　游戏 / Web / 运动与节奏　[MIT](https://github.com/kuehn-lars/CouchCourt/blob/5c086724ba213117d37f032e9209c0eaa88e380b/LICENSE)　[5c086724ba21](https://github.com/kuehn-lars/CouchCourt/tree/5c086724ba213117d37f032e9209c0eaa88e380b)

- `src/shared/swing/gate.ts`　[L32-33](https://github.com/kuehn-lars/CouchCourt/blob/5c086724ba213117d37f032e9209c0eaa88e380b/src/shared/swing/gate.ts#L32-L33) · [L47-78](https://github.com/kuehn-lars/CouchCourt/blob/5c086724ba213117d37f032e9209c0eaa88e380b/src/shared/swing/gate.ts#L47-L78)
- `src/controller/main.ts`　[L253-256](https://github.com/kuehn-lars/CouchCourt/blob/5c086724ba213117d37f032e9209c0eaa88e380b/src/controller/main.ts#L253-L256) · [L265-300](https://github.com/kuehn-lars/CouchCourt/blob/5c086724ba213117d37f032e9209c0eaa88e380b/src/controller/main.ts#L265-L300)
- `README.md`　[L7](https://github.com/kuehn-lars/CouchCourt/blob/5c086724ba213117d37f032e9209c0eaa88e380b/README.md#L7) · [L33-37](https://github.com/kuehn-lars/CouchCourt/blob/5c086724ba213117d37f032e9209c0eaa88e380b/README.md#L33-L37) · [L75-79](https://github.com/kuehn-lars/CouchCourt/blob/5c086724ba213117d37f032e9209c0eaa88e380b/README.md#L75-L79) · [L261-273](https://github.com/kuehn-lars/CouchCourt/blob/5c086724ba213117d37f032e9209c0eaa88e380b/README.md#L261-L273)

**源码所见**　手机端同组峰距起点至多 600 毫秒。之后到 1200 毫秒前，只准一次更强的峰移动起点。达到 1200 毫秒重开。

**建议对照**　同强度第二峰在 600 与 601 毫秒，比较通过与拒绝。

**限制**　放行不等于得分。未实测传感器。第三方图标和依赖另核。

### drill · winchxyz/moon-rover

开工门槛与中断门槛分开　游戏 / Web / 采收经营　[MIT](https://github.com/winchxyz/moon-rover/blob/f5f25ba6bf7477c612b408b265c9275a4fd1200d/LICENSE)　[f5f25ba6bf74](https://github.com/winchxyz/moon-rover/tree/f5f25ba6bf7477c612b408b265c9275a4fd1200d)

- `src/game/gameplay.js`　[L40-41](https://github.com/winchxyz/moon-rover/blob/f5f25ba6bf7477c612b408b265c9275a4fd1200d/src/game/gameplay.js#L40-L41) · [L259-289](https://github.com/winchxyz/moon-rover/blob/f5f25ba6bf7477c612b408b265c9275a4fd1200d/src/game/gameplay.js#L259-L289) · [L353-369](https://github.com/winchxyz/moon-rover/blob/f5f25ba6bf7477c612b408b265c9275a4fd1200d/src/game/gameplay.js#L353-L369) · [L388-396](https://github.com/winchxyz/moon-rover/blob/f5f25ba6bf7477c612b408b265c9275a4fd1200d/src/game/gameplay.js#L388-L396)
- `src/main.js`　[L421-424](https://github.com/winchxyz/moon-rover/blob/f5f25ba6bf7477c612b408b265c9275a4fd1200d/src/main.js#L421-L424)
- `README.md`　[L7-11](https://github.com/winchxyz/moon-rover/blob/f5f25ba6bf7477c612b408b265c9275a4fd1200d/README.md#L7-L11) · [L44](https://github.com/winchxyz/moon-rover/blob/f5f25ba6bf7477c612b408b265c9275a4fd1200d/README.md#L44) · [L137-149](https://github.com/winchxyz/moon-rover/blob/f5f25ba6bf7477c612b408b265c9275a4fd1200d/README.md#L137-L149) · [L521-528](https://github.com/winchxyz/moon-rover/blob/f5f25ba6bf7477c612b408b265c9275a4fd1200d/README.md#L521-L528)

**源码所见**　采样需舱位、电量至少 9 且速度不高于 1.1。进行中速度大于 1.2 才中断。更新时先按时长比例扣电。普通和拟真时长 4.2、45 秒。

**建议对照**　同速 1.15，比较新发起与已开始。速度单位为场景单位每秒。

**限制**　拟真档还改速度与功耗，不能拿两个模式做单变量实验。Three.js 另有 MIT。

### grade · AhmetSah13/JewelForge

关卡试跑不足时不建议星级　游戏与编辑 / Unity / 创作工具　[MIT](https://github.com/AhmetSah13/JewelForge/blob/9a3a0cb1406d0c207ecf984d222ef4f239081a98/LICENSE)　[9a3a0cb1406d](https://github.com/AhmetSah13/JewelForge/tree/9a3a0cb1406d0c207ecf984d222ef4f239081a98)

- `Assets/_Project/Scripts/Editor/LevelEditorWindow.cs`　[L36-37](https://github.com/AhmetSah13/JewelForge/blob/9a3a0cb1406d0c207ecf984d222ef4f239081a98/Assets/_Project/Scripts/Editor/LevelEditorWindow.cs#L36-L37) · [L554-587](https://github.com/AhmetSah13/JewelForge/blob/9a3a0cb1406d0c207ecf984d222ef4f239081a98/Assets/_Project/Scripts/Editor/LevelEditorWindow.cs#L554-L587) · [L620-627](https://github.com/AhmetSah13/JewelForge/blob/9a3a0cb1406d0c207ecf984d222ef4f239081a98/Assets/_Project/Scripts/Editor/LevelEditorWindow.cs#L620-L627)
- `Assets/_Project/Scripts/Core/Levels/LevelSimulator.cs`　[L49-70](https://github.com/AhmetSah13/JewelForge/blob/9a3a0cb1406d0c207ecf984d222ef4f239081a98/Assets/_Project/Scripts/Core/Levels/LevelSimulator.cs#L49-L70) · [L81-92](https://github.com/AhmetSah13/JewelForge/blob/9a3a0cb1406d0c207ecf984d222ef4f239081a98/Assets/_Project/Scripts/Core/Levels/LevelSimulator.cs#L81-L92) · [L120-142](https://github.com/AhmetSah13/JewelForge/blob/9a3a0cb1406d0c207ecf984d222ef4f239081a98/Assets/_Project/Scripts/Core/Levels/LevelSimulator.cs#L120-L142) · [L145-172](https://github.com/AhmetSah13/JewelForge/blob/9a3a0cb1406d0c207ecf984d222ef4f239081a98/Assets/_Project/Scripts/Core/Levels/LevelSimulator.cs#L145-L172) · [L197](https://github.com/AhmetSah13/JewelForge/blob/9a3a0cb1406d0c207ecf984d222ef4f239081a98/Assets/_Project/Scripts/Core/Levels/LevelSimulator.cs#L197)
- `README.md`　[L177-183](https://github.com/AhmetSah13/JewelForge/blob/9a3a0cb1406d0c207ecf984d222ef4f239081a98/README.md#L177-L183)

**源码所见**　按提示策略胜率 80%、60%、40% 分档。胜局不足 5 不给星级建议。两星与三星参考胜局分数第 50 与 85 百分位。

**建议对照**　4 局全胜与 5 局全胜，难度标签相同，星级建议可用性不同。

**限制**　模拟不是玩家实测。LiberationSans 字体 OFL，文本资源和 Unity 包另核。

### round · BrunoAOR/React

把操作数量与反应时间分开调　游戏 / Unity / 通用操控　[MIT](https://github.com/BrunoAOR/React/blob/e03ec3456cc3dd81f4c74768a63bc2e12b5475f6/LICENSE)　[e03ec3456cc3](https://github.com/BrunoAOR/React/tree/e03ec3456cc3dd81f4c74768a63bc2e12b5475f6)

- `Assets/Scripts/SO/DifficultySettings/GameDifficulty.cs`　[L12-52](https://github.com/BrunoAOR/React/blob/e03ec3456cc3dd81f4c74768a63bc2e12b5475f6/Assets/Scripts/SO/DifficultySettings/GameDifficulty.cs#L12-L52)
- `Assets/Scripts/Managers/RoundManager.cs`　[L279-303](https://github.com/BrunoAOR/React/blob/e03ec3456cc3dd81f4c74768a63bc2e12b5475f6/Assets/Scripts/Managers/RoundManager.cs#L279-L303) · [L467-470](https://github.com/BrunoAOR/React/blob/e03ec3456cc3dd81f4c74768a63bc2e12b5475f6/Assets/Scripts/Managers/RoundManager.cs#L467-L470)
- `Assets/Credits.txt`　[L1-10](https://github.com/BrunoAOR/React/blob/e03ec3456cc3dd81f4c74768a63bc2e12b5475f6/Assets/Credits.txt#L1-L10)

**源码所见**　初始请求点 2 个按钮，每 5 轮增 1 至 4。前 10 轮随机等 1 到 2 秒，之后到第 20 轮线性缩到零。

**建议对照**　第 6 轮把间隔从 5 改为 6，请求数从 3 变 2，等待范围不动。

**限制**　模式可再限制数量。音乐与音效注明第三方作者，未沿用。

### sync · 3SENN/highgames

双人交替时防止抢步　游戏 / Web / 多人协作　[MIT](https://github.com/3SENN/highgames/blob/0cfe44e3d3bb7393f3508cb6c5e13b6705bf88ab/LICENSE)　[0cfe44e3d3bb](https://github.com/3SENN/highgames/tree/0cfe44e3d3bb7393f3508cb6c5e13b6705bf88ab)

- `src/game/minigames/threelegged.ts`　[L8-13](https://github.com/3SENN/highgames/blob/0cfe44e3d3bb7393f3508cb6c5e13b6705bf88ab/src/game/minigames/threelegged.ts#L8-L13) · [L53-78](https://github.com/3SENN/highgames/blob/0cfe44e3d3bb7393f3508cb6c5e13b6705bf88ab/src/game/minigames/threelegged.ts#L53-L78)
- `README.md`　[L3-4](https://github.com/3SENN/highgames/blob/0cfe44e3d3bb7393f3508cb6c5e13b6705bf88ab/README.md#L3-L4) · [L129](https://github.com/3SENN/highgames/blob/0cfe44e3d3bb7393f3508cb6c5e13b6705bf88ab/README.md#L129) · [L271-280](https://github.com/3SENN/highgames/blob/0cfe44e3d3bb7393f3508cb6c5e13b6705bf88ab/README.md#L271-L280)

**源码所见**　两人三足限 40 秒、56 步。重复踩、异人步差小于 0.12 秒、抢步差小于 0.20 秒均可跌倒 1 秒。时间差取绝对值。

**建议对照**　首次 A 踩，B 在 0.19 或 0.20 秒跟进，比较倒地与加步。

**限制**　单人规则不同。未联机。vendor 部分 MPL，字体 OFL，纹理 CC0，角色另有许可和商标。

### search · vovaddk/lumen

预算耗尽时保留未知　游戏与编辑 / Web / 创作工具　[MIT](https://github.com/vovaddk/lumen/blob/135499feddc20d39e5b0a5f7a5bb608988073052/LICENSE)　[135499feddc2](https://github.com/vovaddk/lumen/tree/135499feddc20d39e5b0a5f7a5bb608988073052)

- `src/engine/solver.ts`　[L28-32](https://github.com/vovaddk/lumen/blob/135499feddc20d39e5b0a5f7a5bb608988073052/src/engine/solver.ts#L28-L32) · [L86-134](https://github.com/vovaddk/lumen/blob/135499feddc20d39e5b0a5f7a5bb608988073052/src/engine/solver.ts#L86-L134)
- `src/ui/editor.ts`　[L414-438](https://github.com/vovaddk/lumen/blob/135499feddc20d39e5b0a5f7a5bb608988073052/src/ui/editor.ts#L414-L438)
- `README.md`　[L9](https://github.com/vovaddk/lumen/blob/135499feddc20d39e5b0a5f7a5bb608988073052/README.md#L9) · [L19](https://github.com/vovaddk/lumen/blob/135499feddc20d39e5b0a5f7a5bb608988073052/README.md#L19) · [L25](https://github.com/vovaddk/lumen/blob/135499feddc20d39e5b0a5f7a5bb608988073052/README.md#L25) · [L110-118](https://github.com/vovaddk/lumen/blob/135499feddc20d39e5b0a5f7a5bb608988073052/README.md#L110-L118) · [L198](https://github.com/vovaddk/lumen/blob/135499feddc20d39e5b0a5f7a5bb608988073052/README.md#L198) · [L243-245](https://github.com/vovaddk/lumen/blob/135499feddc20d39e5b0a5f7a5bb608988073052/README.md#L243-L245)

**源码所见**　按放件数量分层搜索，对配置去重。起点记 1 节点。超额返回到达上限，穷尽候选才报无解。编辑预算 10 万，外来关卡 2.5 万，内置 15 万。

**建议对照**　构造首个新增配置即解的题。预算 1 与 2 分别应为到限和找到解。

**限制**　这里的搜索只适用于该离散状态和扩展规则。未确认分享入口要求解成功。

### witness · mustafaobaidd1/lensing-game

移动目标后旧解是否还能用　游戏与编辑 / Web / 创作工具　[MIT](https://github.com/mustafaobaidd1/lensing-game/blob/8098ce85c79ffa86ab09f0cc9b27bde5a951e5d2/LICENSE)　[8098ce85c79f](https://github.com/mustafaobaidd1/lensing-game/tree/8098ce85c79ffa86ab09f0cc9b27bde5a951e5d2)

- `src/ui/editor.ts`　[L115-125](https://github.com/mustafaobaidd1/lensing-game/blob/8098ce85c79ffa86ab09f0cc9b27bde5a951e5d2/src/ui/editor.ts#L115-L125) · [L984-998](https://github.com/mustafaobaidd1/lensing-game/blob/8098ce85c79ffa86ab09f0cc9b27bde5a951e5d2/src/ui/editor.ts#L984-L998)
- `src/core/sharecode.ts`　[L107-123](https://github.com/mustafaobaidd1/lensing-game/blob/8098ce85c79ffa86ab09f0cc9b27bde5a951e5d2/src/core/sharecode.ts#L107-L123) · [L254-275](https://github.com/mustafaobaidd1/lensing-game/blob/8098ce85c79ffa86ab09f0cc9b27bde5a951e5d2/src/core/sharecode.ts#L254-L275)
- `README.md`　[L16](https://github.com/mustafaobaidd1/lensing-game/blob/8098ce85c79ffa86ab09f0cc9b27bde5a951e5d2/README.md#L16) · [L26](https://github.com/mustafaobaidd1/lensing-game/blob/8098ce85c79ffa86ab09f0cc9b27bde5a951e5d2/README.md#L26) · [L147](https://github.com/mustafaobaidd1/lensing-game/blob/8098ce85c79ffa86ab09f0cc9b27bde5a951e5d2/README.md#L147) · [L194-203](https://github.com/mustafaobaidd1/lensing-game/blob/8098ce85c79ffa86ab09f0cc9b27bde5a951e5d2/README.md#L194-L203)

**源码所见**　编辑后重放参考解，失败则清空解并将标准分归零。试玩提交还会在原关检查，按解的权重设标准。

**建议对照**　保持名称相同，只移动一个目标越过命中边界，看参考解与标准分能否一起失效。

**限制**　参考解不是最优证明。两套字体另属 OFL，外部内容另核。

### offset · naltinbas/VirtuosoCircuit

用多拍估计偏移再判音　游戏 / Web / 运动与节奏　[MIT](https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/LICENSE)　[9770fa940581](https://github.com/naltinbas/VirtuosoCircuit/tree/9770fa94058175cc8b986f25e294cbf0279ea185)

- `src/app/Config.ts`　[L9-13](https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/src/app/Config.ts#L9-L13) · [L95-109](https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/src/app/Config.ts#L95-L109)
- `src/audio/CalibrationManager.ts`　[L43-70](https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/src/audio/CalibrationManager.ts#L43-L70) · [L86-101](https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/src/audio/CalibrationManager.ts#L86-L101)
- `src/gameplay/RhythmGame.ts`　[L238-251](https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/src/gameplay/RhythmGame.ts#L238-L251)
- `src/gameplay/NoteJudge.ts`　[L26-34](https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/src/gameplay/NoteJudge.ts#L26-L34)
- `ATTRIBUTION_AND_LICENSES.md`　[L5-7](https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/ATTRIBUTION_AND_LICENSES.md#L5-L7) · [L91-102](https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/ATTRIBUTION_AND_LICENSES.md#L91-L102)

**源码所见**　校准 100 BPM，排除偏差绝对值超过 180 毫秒的点，至少 12 点。按键判定档用净误差绝对值 35、75、120、165、200 毫秒。

**建议对照**　同一音符晚 40 毫秒，只把偏移从 0 调到 5 毫秒，看是否跨进首档。

**限制**　建议值与设备实测分开。作者关于公有领域乐曲的说明不授权外部录音。

### lob · markclausing/websoccer

触屏方向与抬球高度分别判　游戏 / Web / 运动与节奏　[MIT](https://github.com/markclausing/websoccer/blob/e3628948208c4c89c781e86068d20320169f9fe5/LICENSE)　[e3628948208c](https://github.com/markclausing/websoccer/tree/e3628948208c4c89c781e86068d20320169f9fe5)

- `src/touch.js`　[L16-17](https://github.com/markclausing/websoccer/blob/e3628948208c4c89c781e86068d20320169f9fe5/src/touch.js#L16-L17) · [L33-53](https://github.com/markclausing/websoccer/blob/e3628948208c4c89c781e86068d20320169f9fe5/src/touch.js#L33-L53) · [L76-104](https://github.com/markclausing/websoccer/blob/e3628948208c4c89c781e86068d20320169f9fe5/src/touch.js#L76-L104)
- `src/constants.js`　[L4-7](https://github.com/markclausing/websoccer/blob/e3628948208c4c89c781e86068d20320169f9fe5/src/constants.js#L4-L7) · [L106-110](https://github.com/markclausing/websoccer/blob/e3628948208c4c89c781e86068d20320169f9fe5/src/constants.js#L106-L110)
- `src/game/sim.js`　[L383-409](https://github.com/markclausing/websoccer/blob/e3628948208c4c89c781e86068d20320169f9fe5/src/game/sim.js#L383-L409)
- `src/game/kick.js`　[L49-56](https://github.com/markclausing/websoccer/blob/e3628948208c4c89c781e86068d20320169f9fe5/src/game/kick.js#L49-L56)
- `README.md`　[L224-230](https://github.com/markclausing/websoccer/blob/e3628948208c4c89c781e86068d20320169f9fe5/README.md#L224-L230)

**源码所见**　方向摇杆超过 10 CSS 像素才取八方向。模拟每秒 60 步，蓄力到 30 步，计数至多 9 时抬升为零，此后按剩余 21 步线性增到每秒 320 像素。

**建议对照**　相同传球方向和距离，计数 9 与 10，比较抬升 0 和约 15.24 像素每秒。

**限制**　计数包括释放结算步，具体情境另有限高。未取球员或球场表现。

### plate · yakshG/finding-keys-ue5

多块踏板如何联动升降台　游戏 / Unreal / 多人协作　[MIT](https://github.com/yakshG/finding-keys-ue5/blob/75fc71cbc135cc99fd9f705483ffac9a3f48dd52/LICENSE)　[75fc71cbc135](https://github.com/yakshG/finding-keys-ue5/tree/75fc71cbc135cc99fd9f705483ffac9a3f48dd52)

- `Source/FindingKeys/PressurePlate.cpp`　[L23-39](https://github.com/yakshG/finding-keys-ue5/blob/75fc71cbc135cc99fd9f705483ffac9a3f48dd52/Source/FindingKeys/PressurePlate.cpp#L23-L39) · [L43-81](https://github.com/yakshG/finding-keys-ue5/blob/75fc71cbc135cc99fd9f705483ffac9a3f48dd52/Source/FindingKeys/PressurePlate.cpp#L43-L81)
- `Source/FindingKeys/TransporterComponent.cpp`　[L15-16](https://github.com/yakshG/finding-keys-ue5/blob/75fc71cbc135cc99fd9f705483ffac9a3f48dd52/Source/FindingKeys/TransporterComponent.cpp#L15-L16) · [L25-45](https://github.com/yakshG/finding-keys-ue5/blob/75fc71cbc135cc99fd9f705483ffac9a3f48dd52/Source/FindingKeys/TransporterComponent.cpp#L25-L45) · [L55-75](https://github.com/yakshG/finding-keys-ue5/blob/75fc71cbc135cc99fd9f705483ffac9a3f48dd52/Source/FindingKeys/TransporterComponent.cpp#L55-L75) · [L92-102](https://github.com/yakshG/finding-keys-ue5/blob/75fc71cbc135cc99fd9f705483ffac9a3f48dd52/Source/FindingKeys/TransporterComponent.cpp#L92-L102)
- `README.md`　[L10](https://github.com/yakshG/finding-keys-ue5/blob/75fc71cbc135cc99fd9f705483ffac9a3f48dd52/README.md#L10)

**源码所见**　权威端按接触有无切换激活状态。非空联动列表达到总数才向终点移动，否则向起点返回，默认全程 2 秒。

**建议对照**　固定两块板被压，移除列表中第 3 块空板，观察移动方向是否反转。

**限制**　压力板双向，钥匙只绑定激活。Fab 场景与 Unreal 引擎另核。未测试网络同步。

### tile · Vanessi-K/ColorGrid

地块占领与清除的判定范围　游戏 / Unity / 探索与建造　[MIT](https://github.com/Vanessi-K/ColorGrid/blob/8debd6393bddf5bb38f754ca6f41b3694037b860/LICENCE)　[8debd6393bdd](https://github.com/Vanessi-K/ColorGrid/tree/8debd6393bddf5bb38f754ca6f41b3694037b860)

- `ColorGrid_Unity/Assets/Scripts/LightTile.cs`　[L11-25](https://github.com/Vanessi-K/ColorGrid/blob/8debd6393bddf5bb38f754ca6f41b3694037b860/ColorGrid_Unity/Assets/Scripts/LightTile.cs#L11-L25)
- `ColorGrid_Unity/Assets/Scripts/UFO/ColorRaycast.cs`　[L7-26](https://github.com/Vanessi-K/ColorGrid/blob/8debd6393bddf5bb38f754ca6f41b3694037b860/ColorGrid_Unity/Assets/Scripts/UFO/ColorRaycast.cs#L7-L26)
- `README.md`　[L58-71](https://github.com/Vanessi-K/ColorGrid/blob/8debd6393bddf5bb38f754ca6f41b3694037b860/README.md#L58-L71)

**源码所见**　玩家碰撞覆盖归属并重算统计。清除器沿局部向下球扫，半径 1、距离上限 5 世界单位，命中地块才重写。

**建议对照**　固定命中距离 4.5，把最大距离改为 4，玩家色应保留。

**限制**　调试绘线长度 90 不是判定距离。Unity Asset Store 内容、UFO 素材 CC BY 4.0 另核。

### sector · tylrpage/Galactic-HOA

区域得分随分界线旋转　游戏 / Unity / 多人协作　[MIT](https://github.com/tylrpage/Galactic-HOA/blob/eabc73b75ed5be8bde6eeb6a2005820d668da1ac/LICENSE.md)　[eabc73b75ed5](https://github.com/tylrpage/Galactic-HOA/tree/eabc73b75ed5be8bde6eeb6a2005820d668da1ac)

- `Less is More/Assets/Scripts/Game State/Landing.cs`　[L31-53](https://github.com/tylrpage/Galactic-HOA/blob/eabc73b75ed5be8bde6eeb6a2005820d668da1ac/Less%20is%20More/Assets/Scripts/Game%20State/Landing.cs#L31-L53)
- `Less is More/Assets/Scripts/LeafSpawner.cs`　[L144-166](https://github.com/tylrpage/Galactic-HOA/blob/eabc73b75ed5be8bde6eeb6a2005820d668da1ac/Less%20is%20More/Assets/Scripts/LeafSpawner.cs#L144-L166)
- `README.md`　[L7](https://github.com/tylrpage/Galactic-HOA/blob/eabc73b75ed5be8bde6eeb6a2005820d668da1ac/README.md#L7)

**源码所见**　倒计时结束后按叶片极角减第一条分界线偏移，负值补 360 度，再除以扇区角并向下取整。

**建议对照**　四区，固定叶片 95 度。偏移由 0 改 10 度，零基区域从 1 变 0。

**限制**　分区数需正，中心距离不参与该计算。音乐另有作者。

### bridge · ksdisch/constellation

队友造的桥何时开始消失　游戏 / Web / 多人协作　[MIT](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/LICENSE)　[84e9bd0b0829](https://github.com/ksdisch/constellation/tree/84e9bd0b0829a387e28ac1551f6f88c09f3efa35)

- `src/phone/components/puzzles/TapSequence.tsx`　[L20](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/src/phone/components/puzzles/TapSequence.tsx#L20) · [L29-40](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/src/phone/components/puzzles/TapSequence.tsx#L29-L40) · [L94-118](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/src/phone/components/puzzles/TapSequence.tsx#L94-L118)
- `src/phone/App.tsx`　[L205-231](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/src/phone/App.tsx#L205-L231)
- `src/game/scenes/Planet.ts`　[L18-22](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/src/game/scenes/Planet.ts#L18-L22) · [L34](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/src/game/scenes/Planet.ts#L34) · [L269-272](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/src/game/scenes/Planet.ts#L269-L272) · [L405-425](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/src/game/scenes/Planet.ts#L405-L425) · [L498-559](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/src/game/scenes/Planet.ts#L498-L559)
- `README.md`　[L3](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/README.md#L3) · [L9-13](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/README.md#L9-L13) · [L46-49](https://github.com/ksdisch/constellation/blob/84e9bd0b0829a387e28ac1551f6f88c09f3efa35/README.md#L46-L49)

**源码所见**　手机解题后生成平台。待命期不消耗寿命，碰撞且脚底不低于顶面下 2 像素时才启动。通常 5 秒、强化 8 秒，末 800 毫秒淡出。

**建议对照**　同一碰撞回调，脚底离顶面向下 2 与 3 像素，比较是否启动倒计时。

**限制**　客户端发送成功不保证同伴已收到。仅查看合成音效声明，未取媒体。

### delivery · anantamlab/singularity

冲线前再确认货物停稳　游戏 / Web / 多人协作　[MIT](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/LICENSE)　[f1ff2749e741](https://github.com/anantamlab/singularity/tree/f1ff2749e7419bda393c1c708b0d30cc41fb473a)

- `src/game/types.ts`　[L4-7](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/src/game/types.ts#L4-L7)
- `src/game/joint-input.ts`　[L93-108](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/src/game/joint-input.ts#L93-L108)
- `src/game/levels.ts`　[L241-247](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/src/game/levels.ts#L241-L247) · [L280-288](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/src/game/levels.ts#L280-L288)
- `src/game/game.ts`　[L1140](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/src/game/game.ts#L1140) · [L1222-1255](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/src/game/game.ts#L1222-L1255) · [L1808-1810](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/src/game/game.ts#L1808-L1810)
- `README.md`　[L6](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/README.md#L6) · [L18](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/README.md#L18) · [L22-27](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/README.md#L22-L27) · [L178-184](https://github.com/anantamlab/singularity/blob/f1ff2749e7419bda393c1c708b0d30cc41fb473a/README.md#L178-L184)

**源码所见**　指定分支要求放手、物件中心在目标区且速度小于每秒 0.8 世界单位。团队进终点时重新检查物件，失败提醒间隔 2.5 秒。

**建议对照**　先达标，保持物件位置不动，队伍冲线时物速从 0.79 换到 0.80。

**限制**　仅限先交货再冲线的分支，不能套入即时交货的关卡。

### grace · Mr-Caden/OpenTap-Stadium

停走切换时留多长反应期　游戏 / Web / 多人协作　[MIT](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/LICENSE.md)　[dcccd2a05e95](https://github.com/Mr-Caden/OpenTap-Stadium/tree/dcccd2a05e9571db3dd262647daccee3cb56453f)

- `src/games/RedLightGreenLight.js`　[L30-33](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/src/games/RedLightGreenLight.js#L30-L33) · [L74-82](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/src/games/RedLightGreenLight.js#L74-L82) · [L98-103](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/src/games/RedLightGreenLight.js#L98-L103) · [L125-148](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/src/games/RedLightGreenLight.js#L125-L148) · [L203-212](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/src/games/RedLightGreenLight.js#L203-L212)
- `src/core/NetworkManager.js`　[L53-63](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/src/core/NetworkManager.js#L53-L63) · [L155-163](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/src/core/NetworkManager.js#L155-L163)
- `src/core/InputManager.js`　[L41-69](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/src/core/InputManager.js#L41-L69)
- `src/games/BaseGame.js`　[L73-76](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/src/games/BaseGame.js#L73-L76) · [L445-448](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/src/games/BaseGame.js#L445-L448)
- `CREDITS.md`　[L16-52](https://github.com/Mr-Caden/OpenTap-Stadium/blob/dcccd2a05e9571db3dd262647daccee3cb56453f/CREDITS.md#L16-L52)

**源码所见**　主机按平均往返毫秒的一半向下取整延迟本地输入，远端到达即分发。停走关转红后仍跑且超过 200 毫秒才回到横坐标 200，并设 60 步恢复。

**建议对照**　保持按住，转红后 200 与 201 毫秒时分别更新，比较继续和回起点。

**限制**　回起点不是永久退出。未实测网络公平。p5.js、其他库和图标另有条款。
