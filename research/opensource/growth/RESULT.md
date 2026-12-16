# 造场 07 · 成长选择、第三人称镜头与采收经营

2026-12-15 · 基线 `58d10b7` · [生产助手研究数据](records.json) · 11 个公开案例，14 条机制建议，另核 4 条创作者视频原帖

**优先做三个可用同一组输入验出的改动。** 俯视生存在升级时给出三条不同的过关办法。第三人称镜头要能看见窄门边缘。采收经营要让原料余量改变升级选择。三项都能用短局比较结果，先在本地用原创画面和独立逻辑验证。

| 给制作组的最小试验 | 保持不变 | 要观察的差异 | 直接否决条件 |
|---|---|---|---|
| 从同一存档分别选加速、吸取、保护 | 地图、敌群序列、后续输入 | 通过窄口的时刻、能否吸到侧面光点、再次接触是否扣状态 | 只换图标、面板打开时世界还在推进 |
| 角色走过低梁后转身 | 角色轨迹、物理碰撞、输入 | 中心无遮挡但左上角被挡时，镜头当步收近，出梁缓慢恢复 | 穿墙、整场景透明、镜头改变得分 |
| 同价选择扩容或提速 | 机器初始等级、原料和剩余时间 | 原料 2 件提速先出货，4 件时扩容在 4 秒时领先 | 缺料先扣、在制品提前变现、升级凭空增产 |

## 俯视生存 · 成长和敌群共用一条模拟时钟

**升级选择。** [Nightfall 的经验计算](https://github.com/nykadamec/nightfall/blob/c6e36509885cfcbf054cfa1c7a48ab28f83f1a90/scripts/autoload/run_state.gd#L73-L86) 从 1 级开始，门槛为当前等级乘 10 XP，循环扣除并保留余量。[弹窗](https://github.com/nykadamec/nightfall/blob/c6e36509885cfcbf054cfa1c7a48ab28f83f1a90/scripts/ui/level_up_screen.gd#L88-L103) 会暂停场景，洗牌后最多显示三项。这两处只能证明发出升级事件和显示面板，不能证明连续跨级时每个选项都会保留。[Seagull Storm](https://github.com/ProjectMakersDE/horizOn-Example-Godot/blob/185512e030fb6e63355ddf7a9e2d85f3f423267d/scenes/run/survival_run.gd#L238-L253) 则按权重无放回抽取候选条目。[经验路径](https://github.com/ProjectMakersDE/horizOn-Example-Godot/blob/185512e030fb6e63355ddf7a9e2d85f3f423267d/scripts/entities/player.gd#L125-L145) 一次加经验只判断一次，配置缺省为 50 XP 起、倍率 1.4。两种处理的跨级表现不能混用。

**网页试验。** 用 4、6 XP 两个门槛，一次收到 11 XP 应排两次选择、余 1 XP。打开选择时暂停关卡、预警和刷新，只让面板响应一次新的按下。先按效果 ID 去重、移除满级项。第一组选项固定，之后可按权重抽。候选不足就少显示，不重复凑数。重抽使用独立随机序列，不消耗关卡随机数。

| 选择 | 建议参数 | 同输入对照 |
|---|---|---|
| 加速 | 240 → 288 逻辑 px/s | 连续移动半秒多走 24 px，拾取半径不变 |
| 吸取 | 24 → 42 px | 身旁 36 px 的光点仅吸取分支入账 |
| 保护 | 24 → 48 步 | 再次接触发生在第 36 步，只有保护分支仍有效 |

**波次。** [Nightfall 的波次表](https://github.com/nykadamec/nightfall/blob/c6e36509885cfcbf054cfa1c7a48ab28f83f1a90/scripts/resources/wave_table.gd#L16-L26) 将间隔从 1.6 s 开始按每分钟 0.35 s 缩短，最低 0.45 s，45 s 与 120 s 批量分别升至 2、3，普通刷新上限 35。[入场点](https://github.com/nykadamec/nightfall/blob/c6e36509885cfcbf054cfa1c7a48ab28f83f1a90/scripts/systems/spawner.gd#L88-L96) 纵向先乘 0.65，再裁剪到地图内，所以不能把原始半径当作安全距离。[DodgeGame](https://github.com/MauriceBoendermaker/DodgeGame/blob/1f6987e8abf001154bca0dd5f53a34b1272726fa/src/SpawnTelegraph.java#L25-L40) 将 60 个逻辑 tick 的预警与实体出现分开。它的[局外一级经验](https://github.com/MauriceBoendermaker/DodgeGame/blob/1f6987e8abf001154bca0dd5f53a34b1272726fa/src/Profile.java#L84-L110) 注释写 780，代入计算是 750，不能据注释配表。

建议按 60 Hz 做 30 秒小局。每 10 秒一段，间隔分别 90、72、54 步，每批 1、2、2 个，段首等满一个间隔才预警。第 90、672、1254 步分别为各段第一次预警。在场加待出现总数不超过 12。满额跳过，不欠下一波。候选点裁剪后和显形前各检查一次 120 px 安全距离。第 35 步无碰撞，第 36 步若玩家已靠近到 80 px，取消且释放名额。最多试 8 个点。

**官方开场基准。** [Godot 场景](https://github.com/godotengine/godot-demo-projects/blob/64e8cd6dd1495acf1dfa1461d632b9b18abeab0e/2d/dodge_the_creeps/main.tscn#L30-L40) 在新局就启动玩家，StartTimer 等 2 秒才[启动敌群计时器](https://github.com/godotengine/godot-demo-projects/blob/64e8cd6dd1495acf1dfa1461d632b9b18abeab0e/2d/dodge_the_creeps/main.gd#L50-L57)，后者间隔 0.5 秒。由此推算第一批常规入场约在 2.5 秒，前 2 秒可先练方向。网页可在首次移动后安排 96 px 外的目标，按 240 px/s 到中心只需 0.4 秒。实际重叠可能更早，未碰到目标就不计分。这个时间推断来自代码，与下文原帖的视频内容分开。

## 第三人称 · 角色走向、镜头跟随和遮挡分开处理

1. [GDQuest 的移动状态](https://github.com/gdquest-demos/godot-3d-mannequin/blob/d48a4fdb49a3930f38cdbeb854cf5be3ae4b6b2a/godot/src/Player/States/Move.gd#L23-L42) 用相机基向量组合输入，超长才归一，再清掉竖直分量。move_speed 为 10，max_speed 为 12 场景单位/s。网页建议仅取偏航构造水平前向，消除俯仰对移动速度的影响。速度定 4 格/s，初始向前按半秒沿负 Z 走 2 格，右转 90° 后沿正 X 走 2 格。斜向仍走 2 格。
2. [Three.js 跟随示例](https://github.com/m2-md/third-person-camera-rig-threejs/blob/344746e2ccbf7c698e66b5c99f38e943c701fed8/src/occlusion.ts#L37-L45) 把期望镜距和真实镜距分开。初始 5 场景单位，最小 1.2，墙面余量 0.25，向外恢复系数 returnLambda 为 2.5。遮挡当步收近，解除后缓回。[示例初始化](https://github.com/m2-md/third-person-camera-rig-threejs/blob/344746e2ccbf7c698e66b5c99f38e943c701fed8/src/main.ts#L52-L60) 启用了探测。网页建议期望 4 格、余量 0.2 格，墙在 2.2 格时立即收至 2 格，解除遮挡 12、24 步后分别恢复到 3、3.5 格。
3. [camera-controls](https://github.com/yomotsu/camera-controls/blob/c51601107e266097edf6a9caa57bfa9eaa77427c/src/CameraControls.ts#L3266-L3296) 对透视相机近裁面四角取最近遮挡。空碰撞列表或正交相机不执行此检查。网页可加中心点。低梁只挡左上角、最近距 1.7 格时，单中心仍为 4 格，五点应缩到 1.5 格。极窄处改近景并只淡化局部前景，保留实体碰撞。2D 投影采用遮挡相交测试，不能直接套用透视相机参数。

## 采收经营 · 升级改变下一次决定

**订单和经验。** [FarmOnline](https://github.com/MrGreenCheezz/FarmOnline/blob/fe927557ab6af6b303e6f0f8f8fa9bc0f8149491/Assets/Scripts/Farming/Runtime/Economy/FarmOrders.cs#L497-L533) 的窗口为 21,600 秒，期限从窗口起点算，取窗口与最慢生长周期两倍的较长值。每行价格乘 1.75 再取整。订单给 20 XP，[经验门槛](https://github.com/MrGreenCheezz/FarmOnline/blob/fe927557ab6af6b303e6f0f8f8fa9bc0f8149491/Assets/Scripts/Farming/Runtime/Economy/FarmExperience.cs#L62-L73) 的前三档为 40、110、210 XP。列表更新会剔除过期项，[提交函数](https://github.com/MrGreenCheezz/FarmOnline/blob/fe927557ab6af6b303e6f0f8f8fa9bc0f8149491/Assets/Scripts/Farming/Runtime/Economy/FarmOrders.cs#L313-L350) 可见防重和库存检查，未见在该方法内复查过期。

网页提议每三轮发一组订单。第 0 轮起、需 4 轮生长的货物在第 8 轮开始时过期。两件现售得 8 币，第 7 轮交单得 12 币。少一件、重复提交或过期均不得扣库存。井容量从 3 桶升到 5 桶时只提高上限，不能自动补满。6 XP 升级时收到 8 XP，余 2 XP 留到下一级。

**加工和收款。** [Mini Market 的整批模式](https://github.com/barezbaban/mini-market-game/blob/4fc4d96e8c8a0750e31fa6d031a058832c170963/src/game/systems/MachineSystem.ts#L55-L90) 每批为等级乘 2 件，原料、出货空间都够才开工。一个实例为 6,000 ms、24 个缓存位。[速度](https://github.com/barezbaban/mini-market-game/blob/4fc4d96e8c8a0750e31fa6d031a058832c170963/src/game/data/machines.ts#L2-L18) 前四级每级乘 1.2，之后乘 1.06。[价格](https://github.com/barezbaban/mini-market-game/blob/4fc4d96e8c8a0750e31fa6d031a058832c170963/src/game/data/upgrades.ts#L495-L502) 从 180 币起，前段倍率 1.8，后段 1.12。下表使用独立网页建议，起始原料一次给足，期间没有补货。

| 同一输入 | 扩容到 4 件 / 4 s | 提速到 2 件 / 3 s |
|---|---|---|
| 给 2 件，等 3 s | 2 件待料，成品 0 | 成品 2 |
| 给 4 件，等 4 s | 成品 4 | 成品 2，另 2 件在制 |
| 只有 1 个成品空位 | 不开工，不扣料 | 不开工，不扣料 |

[收款点](https://github.com/barezbaban/mini-market-game/blob/4fc4d96e8c8a0750e31fa6d031a058832c170963/src/game/systems/CashCollectionSystem.ts#L34-L51) 用 42 和 67 场景单位分隔进入与重新触发。[销售函数](https://github.com/barezbaban/mini-market-game/blob/4fc4d96e8c8a0750e31fa6d031a058832c170963/src/game/systems/EconomySystem.ts#L40-L57) 把销售总额和可用现金分开。网页建议入圈 ≤1 格，重新触发需离开 >1.5 格。先领 6 币，再原地售 4 币，余额仍为 6，买不起 8 币升级。退至 1.5 格再回来仍为 6，退至 1.51 格再回来才为 10。

**产能上限。** [shapez.io](https://github.com/tobspr-games/shapez.io/blob/8a79de5255fb6756f3a1d26579b1e9bc36e0c811/src/js/game/hub_goals.js#L487-L492) 在普通吞吐规则下基础带速 2 件/s，前两次升级各加 0.5 倍基础速度。网页用多原料升级前先验齐，缺一份则不扣任何材料。8 秒满供时理论上限 16、24、32 件，若无库存且每秒只来 1 件，三档最多都是 8 件。界面应提示缺料，不能把机器额定速度显示成实际收入。

## 视频原帖与前两秒创作引导

[二手索引](https://github.com/theolundqvist/frontier-games/blob/main/data/games.yaml) 只用来发现帖子。逐条核对作者、X 官方公开段落和媒体短链首次跳转，四条均指向同账号同帖号的 /video/1。前两条作品站与仓库介绍吻合，但仓库根目录未见许可证。后两条未核实源码。四条都未播放、下载或复制视频，未采信热度。下方时间段全部是**本地原创分镜建议**，以用户第一次有效操作为起点。没有发生动作就不代玩家完成。

### 俯视穿隙 · [Gorden Sun](https://x.com/Gorden_Sun/status/2102941966556434610)

Gorden Sun 自述用 AI 制作弹幕生存作品。独立 README 提到了手机拖动和确认保护期，不能据此推断视频剪辑。 [官方可见段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2FGorden_Sun%2Fstatus%2F2102941966556434610) · [同站点仓库说明](https://github.com/gordensun/last-firewall/blob/a65922cddc8b8ce4d0712e6aea3aa6d14f70ae47/README.md#L18-L22)

**原创开场**　0–0.5 s 玩家正前方的两道预警留出一条通路，光点在缺口后方。 0.5–1.4 s 按方向穿隙，预警从细线收拢为边缘脉冲。 1.4–2 s 碰到光点才亮起第一次计数，显示下次升级进度。

**创作入口**　「改预警长短」，36 → 48 步。只改预警持续步数。相同 seed 下显形晚 12 步，未移动者不得凭时间加分。

### 单次转向 · [ishtian revee](https://x.com/ishtianrev/status/2104034700771959210)

ishtian revee 自述发布单指操作的浏览器作品和宣传视频。README 确认点按改变方向。 [官方可见段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Fishtianrev%2Fstatus%2F2104034700771959210) · [同站点仓库说明](https://github.com/ishtian-revee/zig-zag-dash/blob/5ab0ab0f7dad990178c7ca7c342b8d96a1cc8790/README.md#L19-L25)

**原创开场**　0–0.5 s 展示偏离当前路线的下一目标和一小段折线预览。 0.5–1.4 s 点按一次改变走向，实际运动轨迹出现在角色身后。 1.4–2 s 穿过标记才给出短音效的视觉替代信号并留存路线。

**创作入口**　「改第一个弯」，96 → 144 px。固定速度后第一弯晚 12 步。未转向的对照应错过标记，不主动弹出编辑器。

### 顺风滑行 · [AI老黄](https://x.com/xiaowo1800/status/2131716963684765983)

AI老黄自述 3D 骑行作品受另一作者启发，每次拾取触发 2.8 s 顺风。未确认作者代码许可或实际持续时间。 [官方可见段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Fxiaowo1800%2Fstatus%2F2131716963684765983)

**原创开场**　0–0.5 s 画面前方偏右出现一股弯曲的风带，起点保持可见。 0.5–1.4 s 向右进入风带时地表掠过更快，掠过边缘则不触发。 1.4–2 s 镜头随速度轻微拉远，显示剩余顺风时间。

**创作入口**　「改顺风时长」，72 → 108 步。同一入口使用 60 Hz 计时，第二版多 36 步。只拉镜头而位移不变应判失败。

### 收获后立即看见用途 · [Shikhar](https://x.com/xikhar/status/2123124656316219725)

Shikhar 自述荒野探索项目可采木生火。没有源码链可确认具体扣料与时长。 [官方可见段落](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Fxikhar%2Fstatus%2F2123124656316219725)

**原创开场**　0–0.5 s 营地亮度下降，需求标记清楚显示只缺一份燃料。 0.5–1.4 s 走过一根枯枝，拾取后背包增加 1。 1.4–2 s 到达营地才消耗 1 份，灯光半径扩大并显示新需求。

**创作入口**　「改补给需求」，1 → 2 份。同样只带 1 份，需求为 2 时明确显示缺 1，先不扣料。补齐后一次入账。

### 把试玩接到创作

[MakeCode Arcade 官方教程](https://github.com/microsoft/pxt-arcade/blob/1a039b58b3214e81e8ef7c4bb678722860fa17f1/docs/tutorials/chase-the-pizza.md#L675-L678) 让每次真实重叠加 1 分，换目标并重设 3 秒倒计时。[分享说明](https://arcade.makecode.com/share) 把试玩与复制编辑放在相邻入口。造场可在第一次成功后显示不抢焦点的「改这一处」，由作者主动打开副本。继承原始三参考及次序、seed 与其他选项，突出一个能改变操作结果的变量，预览改前与改后，保留返回原局入口。若目标参数尚未实现，只展示建议。没有网络发布、真实转化率或玩家喜好数据。

## 案例与证据

| 固定项目 | 机制及实现行 | 许可范围 |
|---|---|---|
| [Nightfall](https://github.com/nykadamec/nightfall/tree/c6e36509885cfcbf054cfa1c7a48ab28f83f1a90) · Godot 4 | [queue](https://github.com/nykadamec/nightfall/blob/c6e36509885cfcbf054cfa1c7a48ab28f83f1a90/scripts/autoload/run_state.gd#L73-L86)、[crowd](https://github.com/nykadamec/nightfall/blob/c6e36509885cfcbf054cfa1c7a48ab28f83f1a90/scripts/resources/wave_table.gd#L16-L26) | [MIT](https://github.com/nykadamec/nightfall/blob/c6e36509885cfcbf054cfa1c7a48ab28f83f1a90/LICENSE)。assets/LICENSE 明示原始视觉为 CC0，插件等另核。只引用机制。 |
| [Seagull Storm](https://github.com/ProjectMakersDE/horizOn-Example-Godot/tree/185512e030fb6e63355ddf7a9e2d85f3f423267d) · Godot 4 | [draft](https://github.com/ProjectMakersDE/horizOn-Example-Godot/blob/185512e030fb6e63355ddf7a9e2d85f3f423267d/scenes/run/survival_run.gd#L158-L175) | [MIT](https://github.com/ProjectMakersDE/horizOn-Example-Godot/blob/185512e030fb6e63355ddf7a9e2d85f3f423267d/LICENSE)。THIRD-PARTY-NOTICES 单列 OFL 1.1 字体与生成图来源，SDK、品牌和图像不引入。 |
| [DodgeGame](https://github.com/MauriceBoendermaker/DodgeGame/tree/1f6987e8abf001154bca0dd5f53a34b1272726fa) · Java | [warning](https://github.com/MauriceBoendermaker/DodgeGame/blob/1f6987e8abf001154bca0dd5f53a34b1272726fa/src/SpawnTelegraph.java#L7-L13) | [MIT](https://github.com/MauriceBoendermaker/DodgeGame/blob/1f6987e8abf001154bca0dd5f53a34b1272726fa/LICENSE)。README 列出六首音乐，许可未逐首核实，全部排除。 |
| [Dodge the Creeps](https://github.com/godotengine/godot-demo-projects/tree/64e8cd6dd1495acf1dfa1461d632b9b18abeab0e) · Godot 官方 | [perimeter](https://github.com/godotengine/godot-demo-projects/blob/64e8cd6dd1495acf1dfa1461d632b9b18abeab0e/2d/dodge_the_creeps/main.tscn#L30-L40) | [MIT](https://github.com/godotengine/godot-demo-projects/blob/64e8cd6dd1495acf1dfa1461d632b9b18abeab0e/2d/dodge_the_creeps/LICENSE)。以 2d/dodge_the_creeps 子目录 LICENSE 为准。README 列明图片 CC0、配乐 CC BY 3.0、字体 OFL 1.1，其他音效待核。 |
| [3D Mannequin](https://github.com/gdquest-demos/godot-3d-mannequin/tree/d48a4fdb49a3930f38cdbeb854cf5be3ae4b6b2a) · Godot | [camera-move](https://github.com/gdquest-demos/godot-3d-mannequin/blob/d48a4fdb49a3930f38cdbeb854cf5be3ae4b6b2a/godot/src/Player/States/Move.gd#L23-L42) | [MIT](https://github.com/gdquest-demos/godot-3d-mannequin/blob/d48a4fdb49a3930f38cdbeb854cf5be3ae4b6b2a/LICENSE)。根许可将画面与声音单列 CC BY 4.0，未引用人物模型或动画。 |
| [Third-Person Camera Rig](https://github.com/m2-md/third-person-camera-rig-threejs/tree/344746e2ccbf7c698e66b5c99f38e943c701fed8) · Three.js | [boom](https://github.com/m2-md/third-person-camera-rig-threejs/blob/344746e2ccbf7c698e66b5c99f38e943c701fed8/src/occlusion.ts#L37-L45) | [MIT](https://github.com/m2-md/third-person-camera-rig-threejs/blob/344746e2ccbf7c698e66b5c99f38e943c701fed8/LICENSE)。仅作者控制器代码。依赖、示例场景和演示内容另核。 |
| [camera-controls](https://github.com/yomotsu/camera-controls/tree/c51601107e266097edf6a9caa57bfa9eaa77427c) · Three.js | [corners](https://github.com/yomotsu/camera-controls/blob/c51601107e266097edf6a9caa57bfa9eaa77427c/src/CameraControls.ts#L3266-L3296) | [MIT](https://github.com/yomotsu/camera-controls/blob/c51601107e266097edf6a9caa57bfa9eaa77427c/LICENSE)。库代码许可，示例内容和 Three.js 依赖独立，不引入包。 |
| [FarmOnline](https://github.com/MrGreenCheezz/FarmOnline/tree/fe927557ab6af6b303e6f0f8f8fa9bc0f8149491) · Unity | [orders](https://github.com/MrGreenCheezz/FarmOnline/blob/fe927557ab6af6b303e6f0f8f8fa9bc0f8149491/Assets/Scripts/Farming/Runtime/Economy/FarmOrders.cs#L497-L533)、[well](https://github.com/MrGreenCheezz/FarmOnline/blob/fe927557ab6af6b303e6f0f8f8fa9bc0f8149491/Assets/Scripts/Farming/Runtime/Economy/FarmWater.cs#L35-L47) | [MIT](https://github.com/MrGreenCheezz/FarmOnline/blob/fe927557ab6af6b303e6f0f8f8fa9bc0f8149491/LICENSE)。CREDITS 将代码、模型和字体分列。部分 CC0 是项目转述，Inter 为 OFL 1.1，Unity 另许可。 |
| [Mini Market Manager](https://github.com/barezbaban/mini-market-game/tree/4fc4d96e8c8a0750e31fa6d031a058832c170963) · TypeScript / Three.js | [batch](https://github.com/barezbaban/mini-market-game/blob/4fc4d96e8c8a0750e31fa6d031a058832c170963/src/game/systems/MachineSystem.ts#L55-L90)、[till](https://github.com/barezbaban/mini-market-game/blob/4fc4d96e8c8a0750e31fa6d031a058832c170963/src/game/systems/EconomySystem.ts#L40-L57) | [MIT](https://github.com/barezbaban/mini-market-game/blob/4fc4d96e8c8a0750e31fa6d031a058832c170963/LICENSE)。项目 credits 指明自制部分及字体、依赖分别处理。未使用模型、字体、服务或第三方包。 |
| [shapez.io](https://github.com/tobspr-games/shapez.io/tree/8a79de5255fb6756f3a1d26579b1e9bc36e0c811) · JavaScript | [throughput](https://github.com/tobspr-games/shapez.io/blob/8a79de5255fb6756f3a1d26579b1e9bc36e0c811/src/js/game/hub_goals.js#L289-L311) | [GPL-3.0](https://github.com/tobspr-games/shapez.io/blob/8a79de5255fb6756f3a1d26579b1e9bc36e0c811/LICENSE)。仅抽象计价和瓶颈。项目 README 表明维护已转移，美术另库未确认，不使用其图形和界面。 |
| [Chase the Pizza / MakeCode Arcade](https://github.com/microsoft/pxt-arcade/tree/1a039b58b3214e81e8ef7c4bb678722860fa17f1) · Microsoft 官方 | [edit-copy](https://github.com/microsoft/pxt-arcade/blob/1a039b58b3214e81e8ef7c4bb678722860fa17f1/docs/tutorials/chase-the-pizza.md#L675-L678) | [MIT（仓库根）](https://github.com/microsoft/pxt-arcade/blob/1a039b58b3214e81e8ef7c4bb678722860fa17f1/LICENSE)。仅核官方教程中的事件及其文档。未将教程插画、示例角色、品牌视为可用素材。 |

## 生产助手读取与复核

[records.json](records.json) 按 `tracks` 查机制编号，再从 `recipes` 取建议，以 `source` 关联 `candidates` 的版本与许可。每条保留观察、适用条件、建议、数值、对照和失败条件。`webParams` 是研究参数，`hooks` 是入口建议，不能直接注入游戏配置。所有条目标记为 proposal、no-import。这里只交数据，未改动生产助手的读取路径。

静态重核通过 64 份去重 GitHub 文本、4 条 X 官方 oEmbed 可见段落和 7 次短链首跳。14 组本地合成算例按数值、时钟或库存边界比较，详见 `simulation`。没有执行上游代码。未验证实际镜头穿模、输入体验、关卡难度、触屏可用性及导出重玩。不得将算例通过标记为玩法已开放。

<details>
<summary>PowerShell 7 离线核对与采收卡片查询</summary>

在任意目录执行。先检查版本、条目关系和已记录的 14 组结果，再独立复算波次、镜距、加工三项关键边界。命令不需要服务、第三方包或外网。

```powershell
$dir = './research/opensource/growth'
$study = Get-Content -LiteralPath "$dir/records.json" -Raw | ConvertFrom-Json -AsHashtable -Depth 60
$cards = @{}
foreach ($card in $study.recipes) {
    $project = @($study.candidates | Where-Object { $_.source -eq $card.source })
    if ($project.Count -ne 1 -or $card.version -ne $project[0].version -or !$card.url.Contains($card.version)) { throw $card.id }
    if ($card.state -ne 'proposal' -or $card.assetScope -ne 'no-import' -or $cards.ContainsKey($card.id)) { throw $card.id }
    $test = $study.simulation[$card.id]
    if (!$test -or (ConvertTo-Json -InputObject $test.actual -Compress -Depth 8) -ne (ConvertTo-Json -InputObject $test.expected -Compress -Depth 8)) { throw $card.id }
    $cards[$card.id] = $card
}
if ($cards.Count -ne 14 -or $study.candidates.Count -ne 11 -or $study.hooks.Count -ne 4) { throw 'coverage' }
$wave = $cards.crowd.webParams
$first = foreach ($i in 0..2) { $i * $wave.phaseTicks + $wave.intervalTicks[$i] }
if (($first -join ',') -ne '90,672,1254') { throw 'crowd' }
$arm = $cards.boom.webParams
$after = $arm.preferredTiles - ($arm.preferredTiles - (2.2 - $arm.padTiles)) * [Math]::Pow(0.5,24/$arm.recoveryHalfLifeTicks)
if ($after -ne 3.5) { throw 'camera' }
$line = $cards.batch.webParams
foreach ($plan in $line.capacity,$line.speed) {
    $batches = [Math]::Min([Math]::Floor(240/$plan.ticks),[Math]::Floor(4/$plan.units))
    $completed = $batches * $plan.units
    if ($completed -ne $plan.units) { throw 'batch' }
}
'11 个案例，14 组记录，4 个开场，3 个关键算例复算通过'
$study.tracks.harvest | ForEach-Object { $cards[$_].title }
```

</details>
