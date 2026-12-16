# 六个可组合的决策 · G 批

2026-12-15，基线 `1f2755b`。供内部做机制选择与小参数验收。未改现有 21 个引擎、生成器或产品入口。

## 建议优先试什么

1. **调度接物流。** 多线指挥有一个能被看见的代价，先腾月台还是先抢急件，会改变货车能否赶上截止时间。这比让玩家仅按提示切换线路多了一项真实取舍。
2. **同一组日程换顺序。** 把“有空”和“有体力”分别作为会面条件。在同样的四个时段内，可以完工却错过约会。适合给故事分支或队伍休整加后果。
3. **把侧滑奖励留到出弯。** 以转角、剩余能量和主动松开三项共同结算，避免一直按住就能累积分数。先在单弯验证，再测试多弯是否仍有合理路线。

直接打开 `lab.html`，无需联网、音频或服务。第 1 组改选“先清场，再接急件”，看第 2 组的立即发车收益从 −1 变为 4。接着把货车急件期限由 3 改到 5，等满反而有利。其余四组分别把旋转调到 +1、日程选第二项、漂移按住 1 秒、松开长音改为 1110 毫秒。数值随操作更新，支持一键复原。

## 证据口径

历史八处按仓库 owner/repo 忽略大小写排重，并拦截已知别名。历史 196 个唯一仓，本批 29 个新增主仓，累计 **225 个主仓**。合计数含以往的工具和线索，不能解读为游戏数量。分组按主要启发，单个项目只计一次。

| 本批类别 | 数量 | 如何认定 |
|---|---:|---|
| 游戏 | 26 | 固定公开修订中有可操作的游戏机制与许可证据。含模拟、文字、终端、节奏等形态。没有亲自试玩上游。 |
| 原型 | 2 | Zout 仅以练习场和判定脚本为据，Heimstrecke 作者明确标为原型。 |
| 演示 | 1 | pmndrs 赛车共创演示，有公开操作和物理更新路径。 |
| 独立工具与待查线索 | 0 | 未收入本批正式库。纯依赖、缺许可、仅非商业或保留全部权利的检索结果不计入。 |
| X 公开消息 | 2 | 与上面项目交叉，不增加主仓数。一个移植作者、一个演示作者。 |

- [移植作者 PSAM 的公开消息](https://x.com/p__sam/status/1166417328046792706) 于 2019-08-27 指向移植仓发行列表。核验 [v5.1-nx1](https://github.com/retronx-team/stepmania-nx/releases/tag/v5.1-nx1) 和 [上游修订记录](https://github.com/retronx-team/stepmania-nx/blob/7142d8caaa0939b03a10a8f5c6b846fc437d8a0d/stepmania/.gitrepo#L6-L9)，移植与上游的判定文件 SHA-256 相同。移植不额外算游戏，PSAM 只标为移植作者。
- [赛车演示作者的共创消息](https://x.com/0xca0a/status/1399292087439405064) 于 2021-05-31 直达 [pmndrs/racing-game](https://github.com/pmndrs/racing-game)。本文数值以固定新版为准，不能追认为发帖当天配置。另合并了 Loop Courier 的派生副本、Ball2Box 的镜像和仓库改名。没有按社交热度排序。

公开复核覆盖 111 份固定文本、2 个 X 官方嵌入和 2 个短链首跳，共 115/115。另验证移植发行版指向的提交与上游引用。各条 `files[].links` 提供具体行号及固定修订，`license.evidence` 指向许可记录，`limit` 标记条件与素材例外。以上强度只说明来源可复查。上游程序未运行，源码、模型、角色、图形、音乐、歌词、谱面和第三方资产均未并入。研究记录不授予使用这些内容的权利。

## 六项参数实验

所有实验条件均为本地原创试验值。下方编号对应 `records.json` 的 `loop-编号`。公开项目支持机制方向，具体参数与输出可在本地重跑。每组操作互为对照。场景用途是建议，尚未集成。

| 决策和参考 | 实验公式与输入 | 对照结果以及边界 |
|---|---|---|
| 分配同一空位 `dispatch` · 274、276、286 | 一次指令消耗 1 分钟。月台开局满，急件与常件分别在第 2、4 分钟截止，等号有效。 | 急件、清场、急件、常件只接到 1 件。清场、急件、清场、常件接到 2 件，首次空位提前 1 分钟。最多 24 项指令。这是离散指挥模型，接入实时场景还须决定切换冷却和并发规则。 |
| 等满还是先发 `freight` · 261、281、311 | 两格货厢，急件 5 币、常件 2 币。第 3 分钟常件到，期限 7。快线耗时 2、费用 1。免费线耗时为 2 除以剩余速度比再向上取整。 | 第 1 分钟可用，急件期限 3 时，快线先发净得 4，等满得 1。期限放宽至 5 后等满得 6。免费线拥堵率从 50% 降到 0，先发从 0 变为 5。实验限一趟，无回程成本。 |
| 转动改变落点 `bounce` · 266、287、291、302 | 旋转 s 在 −1 至 1。恢复系数 0.64+0.12s，飞行秒数为两倍入射竖速乘系数再除重力。横速 8 格/秒，竖速 6 格/秒，重力 12 格/秒²。 | 旋转为 −1、0、1 时下一落点分别 4.16、5.12、6.08 格。目标 6±0.30 格只有 +1 命中。改为近点可反转。单次平地反弹，忽略阻力、斜面和持续旋转。 |
| 四时段赴约 `calendar` · 299、300、304、305、309、310 | 初始体力 4，上限 5。工作或见面扣 2，休息回 3。会面只在第 2 段有效，错过仍消耗时段。 | 见面、工作、休息、工作只能完工。把前两项对调即可两者兼得。初始体力降到 2 时第二段体力不足。最多 4 段，不把月步、年步或现实秒直接混为同一时钟。 |
| 提早或延迟离漂 `drift` · 283、296、297、298、303、306、307、308 | 弯长 2 秒，滑行 t 秒。累计转角 1+0.5t 弧度，所需能量 1+2t。目标 1.50±0.06，能量 3.8。持续 0.4、0.8、1.2 秒可分档，仅松开时结算。 | 按 0.5 秒欠转，1 秒正好得 2 分，2 秒既超支也未松开。目标改到 1.6 后，按 1.2 秒可得 3 分。30–240 Hz 使用模拟步换秒，分数基于整弯结果，不模拟轮胎或实际车辆。 |
| 抢拍与长音释放 `perform` · 269、270、271、272、273 | 首拍 400、长音 800 至 1200、末拍 1600 毫秒。默认半窗 90 毫秒。三次按住区间不得重叠，一次按下最多结算一个目标。 | 1109 毫秒松手会断连，末拍仍能恢复到 1 连。1110 毫秒刚好 3 连，1290 也有效。半窗可调 10–120 毫秒，拍距 250–1200 毫秒。仅做动作时序，无音频设备延迟或实际音高输入。 |

`dispatch.firstFree` 可直接传给 `freight`，空值表示整局没有可用位置。两组共享首次清场时间，后续到货和车上货物是各自独立的实验对象。其余四组也能独立调用。参数边界见 `index.mjs`，越界值抛错。所有触发均按模拟时钟或显式输入计算。

## 复验

```powershell
Set-Location -LiteralPath './research/opensource/loops'
node --test loops.test.mjs
node demo.mjs
python -B -X utf8 audit.py
```

`demo.mjs` 输出与 `comparisons.json` 一致。可选 `python -B -X utf8 audit.py --online` 复查上述公开来源，仅取文本和首跳。Python 脚本依赖同仓研究工具及历史索引，独立使用实验页只需 `lab.html`。界面证据在 `.local/loops/desktop.png`、`narrow.png` 和 `interaction.png`。本地 Edge 无头浏览器使用独立配置，窄屏通过宽 360 CSS 像素的嵌入窗口复测，内容宽同为 360。触发合成输入并复位后，六组标题均恢复。未做真人、实机触屏或线上测试。

## 逐项来源

| 编号 | 固定实现 | 分类 | 许可记录 | 可组合选择 |
|---|---|---|---|---|
| 274 | [Tiny Tarmac](https://github.com/manimohans/tiny-tarmac/blob/5bc3335bc6b15e6e02e4977dbf0b3cafa9eaff17/src/sim/Simulation.ts#L114-L136) | 游戏 · Web | [MIT](https://github.com/manimohans/tiny-tarmac/blob/5bc3335bc6b15e6e02e4977dbf0b3cafa9eaff17/LICENSE) | 先放走已完成任务，还是把位置留给高价值到达者。 |
| 276 | [TS2](https://github.com/ts2/ts2/blob/ffc0f50b3011f01265e3dc70a1c955adaff1d45e/ts2/routing/route.py#L196-L211) | 游戏 · Python / Qt | [GPL-2.0-or-later](https://github.com/ts2/ts2/blob/ffc0f50b3011f01265e3dc70a1c955adaff1d45e/COPYING) | 临时让一条支线通行还是保留持续指令。 |
| 286 | [Globulation 2](https://github.com/globulation2/glob2/blob/dce91b7bff7739c96ade9c8c0e043a23396faf9d/src/game/Game_orders.cpp#L570-L581) | 游戏 · C++ | [GPL-3.0-or-later](https://github.com/globulation2/glob2/blob/dce91b7bff7739c96ade9c8c0e043a23396faf9d/COPYING) | 把工人需求调到前面，是否值得打断既有分工。 |
| 261 | [Factory Farming](https://github.com/timboe/FactoryFarming/blob/777e2aca41f430275f35ce22ac2991881dd34e01/src/buildings/conveyor.c#L213-L235) | 游戏 · C / Playdate | [MIT](https://github.com/timboe/FactoryFarming/blob/777e2aca41f430275f35ce22ac2991881dd34e01/LICENSE) | 宁愿排队还是为堵塞留旁路。 |
| 281 | [FreeRails](https://github.com/Trilarion/freerails/blob/52fafa9f5b1ae41e6ff4907a6383955ae69e8e26/core/src/main/java/freerails/model/operations/TrainLoading.java#L117-L125) | 游戏 · Java | [GPL-3.0-or-later](https://github.com/Trilarion/freerails/blob/52fafa9f5b1ae41e6ff4907a6383955ae69e8e26/LICENSE.txt) | 剩少量空位就发车，还是等对应货类补齐。 |
| 311 | [Loop Courier](https://github.com/FortuneXBT/loop-courier/blob/ed63fc53ad54111e15445f6a43465252ba9bc172/main.js#L862-L873) | 游戏 · Web | [MIT](https://github.com/FortuneXBT/loop-courier/blob/ed63fc53ad54111e15445f6a43465252ba9bc172/LICENSE) | 比较短而拥堵的路和更长的收费路。 |
| 266 | [Zout](https://github.com/sakialabs/zout/blob/ed2f62bca4a7949eabdc0b932bfbf3b6d5978e84/scripts/contact_quality_calculator.gd#L21-L54) | 原型 · Godot | [MIT](https://github.com/sakialabs/zout/blob/ed2f62bca4a7949eabdc0b932bfbf3b6d5978e84/LICENSE) | 先对准时机，还是再多蓄一点力度。 |
| 287 | [Open Golf](https://github.com/mgerdes/Open-Golf/blob/b9029f1e80c3110ae3d4fc9300854bdaeef96508/src/golf/game.c#L389-L411) | 游戏 · C | [MIT](https://github.com/mgerdes/Open-Golf/blob/b9029f1e80c3110ae3d4fc9300854bdaeef96508/LICENSE) | 用擦边减速还是正面反弹。 |
| 291 | [Tennis](https://github.com/lumixed/tennis/blob/9e510e8ef439618f146618a3a60cf9251ccb83f8/src/engine/ball.ts#L58-L91) | 游戏 · Web | [MIT](https://github.com/lumixed/tennis/blob/9e510e8ef439618f146618a3a60cf9251ccb83f8/LICENSE) | 同样挥动速度，用正反旋转改变第二落点。 |
| 302 | [Ball2Box](https://github.com/dulvui/ball2box/blob/cb98f9647726a21e59223ce315326847366eb2fc/game/src/actors/ball/base-ball/Ball.gd#L52-L81) | 游戏 · Godot | [AGPL-3.0-or-later](https://github.com/dulvui/ball2box/blob/cb98f9647726a21e59223ce315326847366eb2fc/LICENSE) | 相同方向缩短滑距能否避开过冲。 |
| 299 | [Semester Survivor Simulator](https://github.com/Nimda6720/Semester_Survivor_Simulator/blob/4ce1e09fa656bab3ab2ff781700979e988d40472/index.html#L526-L535) | 游戏 · Web | [MIT](https://github.com/Nimda6720/Semester_Survivor_Simulator/blob/4ce1e09fa656bab3ab2ff781700979e988d40472/LICENSE) | 用同一个晚间时段补状态或赴约。 |
| 300 | [Psych 101](https://github.com/remarkablegames/psych-101/blob/759c127e2e2af4893f96db259eaf9b364acb11a1/game/story/class_1.rpy#L18-L25) | 游戏 · Ren’Py | [MIT](https://github.com/remarkablegames/psych-101/blob/759c127e2e2af4893f96db259eaf9b364acb11a1/LICENSE) | 早期建立余量，还是冒险一次改变关系。 |
| 304 | [Kinstead](https://github.com/daniuluo/kinstead/blob/235f7458dd39aea9a1f1ad4d246aca2b5737d1c4/src/sim/agents.js#L196-L222) | 游戏 · Web | [MIT](https://github.com/daniuluo/kinstead/blob/235f7458dd39aea9a1f1ad4d246aca2b5737d1c4/LICENSE) | 约在共同空档，或把时间留给工作。 |
| 305 | [人生重开模拟器](https://github.com/VickScarlet/remake/blob/3308092f68d0dbbfea51f08492fba4fcd4a5df66/packages/core/src/game.ts#L51-L81) | 游戏 · TypeScript | [MIT](https://github.com/VickScarlet/remake/blob/3308092f68d0dbbfea51f08492fba4fcd4a5df66/LICENSE) | 满足先决条件才能改变下一阶段事件池。 |
| 309 | [Legacy Life Sim](https://github.com/NeoLorenzo/Legacy-Life-Sim/blob/ea2c512c12b0c79d136df33fb7e3ddd30647cfa6/life_sim/simulation/agent.py#L1516-L1536) | 游戏 · Python / Pygame | [MIT](https://github.com/NeoLorenzo/Legacy-Life-Sim/blob/ea2c512c12b0c79d136df33fb7e3ddd30647cfa6/LICENSE) | 固定任务之外还有几个时段可以交友。 |
| 310 | [Virtual Pet](https://github.com/Emmyme/virtual-pet/blob/052edd95d2e20f4a530f9d3d84b9f430bfcfc689/pet/pet.go#L50-L78) | 游戏 · Go | [MIT](https://github.com/Emmyme/virtual-pet/blob/052edd95d2e20f4a530f9d3d84b9f430bfcfc689/LICENSE) | 先陪玩再补给，还是先恢复状态。 |
| 283 | [Dust Racing 2D](https://github.com/juzzlin/DustRacing2D/blob/d36b50638685e871c688d421569ccc5384c239a6/src/game/car.cpp#L136-L151) | 游戏 · C++ | [GPL-3.0-or-later](https://github.com/juzzlin/DustRacing2D/blob/d36b50638685e871c688d421569ccc5384c239a6/COPYING) | 切弯少走距离，代价是侧向控制余量。 |
| 296 | [Wind-Up Racer](https://github.com/EdmarDev/Wind-Up-Racer/blob/33a98ec51b13d4c38d56034cd72c38da1953404a/src/vehicle/vehicle.gd#L63-L79) | 游戏 · Godot | [MIT](https://github.com/EdmarDev/Wind-Up-Racer/blob/33a98ec51b13d4c38d56034cd72c38da1953404a/LICENSE) | 尽早刹车收紧弧线，还是把能量留到终点。 |
| 297 | [Heimstrecke](https://github.com/schmunk42/godot-heimstrecke/blob/e79b4e5de902cfd2660dd6a9643c61ab45db014a/godot/scripts/car.gd#L269-L281) | 原型 · Godot | [MIT](https://github.com/schmunk42/godot-heimstrecke/blob/e79b4e5de902cfd2660dd6a9643c61ab45db014a/LICENSE) | 减速获得更大转角或保速延长转弯。 |
| 298 | [Coastline Rush](https://github.com/DeveloperWilliams/coastline-rush/blob/5017b15f6ffb1deb80e549df7c55cf1437961ce7/Assets/Scripts/Vehicles/VehicleController.cs#L150-L175) | 游戏 · Unity | [MIT](https://github.com/DeveloperWilliams/coastline-rush/blob/5017b15f6ffb1deb80e549df7c55cf1437961ce7/LICENSE) | 玩家看到轮迹后反打，还是继续保持滑行。 |
| 303 | [Racing Game](https://github.com/pmndrs/racing-game/blob/7816a5d954b75e6ad853ae4e4f0cbbd628072643/src/models/vehicle/Vehicle.tsx#L60-L80) | 演示 · Web | [MIT](https://github.com/pmndrs/racing-game/blob/7816a5d954b75e6ad853ae4e4f0cbbd628072643/LICENSE.md) | 留增压给出弯，还是提前用掉。 |
| 306 | [Neon Racer](https://github.com/pinchasVaknin/neon-racer/blob/090f15b90c24cddca58c92e3665cc4a8418ab7a2/Assets/Code/NeonRacer/Runtime/Vehicle/DriftSystem.cs#L47-L80) | 游戏 · Unity | [MIT](https://github.com/pinchasVaknin/neon-racer/blob/090f15b90c24cddca58c92e3665cc4a8418ab7a2/LICENSE) | 提前收住拿小奖励还是延迟离漂冲下一档。 |
| 307 | [vroom](https://github.com/ryouze/vroom/blob/398a387ea6827765228aa6226307de8d4e3580f0/src/game/entities.cpp#L510-L546) | 游戏 · C++ / SFML | [MIT](https://github.com/ryouze/vroom/blob/398a387ea6827765228aa6226307de8d4e3580f0/LICENSE) | 把车甩得更开来换分，还是回正保线路。 |
| 308 | [Rally Racer](https://github.com/Jorge-Barbosa1/unity-racing-game/blob/1ba783f4574d6aae7e9245bd461ea0a3fd685f03/Assets/Scripts/PlayerController.cs#L76-L117) | 游戏 · Unity | [MIT](https://github.com/Jorge-Barbosa1/unity-racing-game/blob/1ba783f4574d6aae7e9245bd461ea0a3fd685f03/LICENSE) | 是否降速再转向，避免误判倒车反向。 |
| 269 | [StepMania](https://github.com/stepmania/stepmania/blob/8ab7c7fab937acc684392b909b6b30b47d9a8c7b/src/Player.cpp#L105-L124) | 游戏 · C++ | [MIT，见许可汇编与 README](https://github.com/stepmania/stepmania/blob/8ab7c7fab937acc684392b909b6b30b47d9a8c7b/Docs/Licenses.txt) | 宁可早点保命中还是贴拍争高档。 |
| 270 | [Quaver](https://github.com/Quaver/Quaver/blob/968c1e5b24ee8e591c6d9e5709a83dadf426519b/Quaver.Shared/Screens/Gameplay/Rulesets/Keys/HitObjects/HitObjectManagerKeys.cs#L666-L707) | 游戏 · C# | [MPL-2.0](https://github.com/Quaver/Quaver/blob/968c1e5b24ee8e591c6d9e5709a83dadf426519b/LICENSE) | 同时处理邻轨起拍和本轨释放。 |
| 271 | [UltraStar Deluxe](https://github.com/UltraStar-Deluxe/USDX/blob/c79ca8ca4afe0a6b23f26215140b6f30316ed806/src/base/UMusic.pas#L77-L82) | 游戏 · Pascal | [GPL-2.0-or-later](https://github.com/UltraStar-Deluxe/USDX/blob/c79ca8ca4afe0a6b23f26215140b6f30316ed806/LICENSE) | 舍掉低权重片段争取关键拍。 |
| 272 | [Performous](https://github.com/performous/performous/blob/4944426f17289e178e3b1d70952ebc01b39f58e4/game/vocalengine.cc#L17-L44) | 游戏 · C++ | [GPL-2.0-or-later](https://github.com/performous/performous/blob/4944426f17289e178e3b1d70952ebc01b39f58e4/LICENSE.md) | 延长已有动作保住连续响应，还是切换到下一句。 |
| 273 | [YARG](https://github.com/YARC-Official/YARG/blob/f5bfbe6996b4af35722d4204a93c6cc5c8f52a45/Assets/Script/Gameplay/GameManager.cs#L968-L991) | 游戏 · Unity | [LGPL v3 文本](https://github.com/YARC-Official/YARG/blob/f5bfbe6996b4af35722d4204a93c6cc5c8f52a45/LICENSE) | 反复练习一句，或保留正式成绩资格。 |
