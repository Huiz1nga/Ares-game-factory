# AH 内测 · 松手地点决定能否取货

**给制作单的建议**　冲刺改版后，同时验收同一路线的速度、最终停点和取货资格。手动跑动可在该松手时给提示，保留玩家自己冲过站点的选择。俯视躲避场景里经过交互区仍可继续移动。

## 先玩一分钟

打开 [lab.html](lab.html)，选择提前量，再点「看两人试跑」。页面独立离线。下表采用原创一维直道，步行与冲刺分别限速 3、6 米/秒，从静止出发，加速和减速大小均为 6 米/秒²。目标 18 米，停在 17.60–18.40 米内含边界才可取货。以上都是内测自拟数值。

| 提前松手 | 步行停点 | 冲刺停点 | 取货 |
|---|---:|---:|---|
| 0.75 米 | 18.00 米 | 20.25 米 | 仅步行 |
| 2.00 米 | 16.75 米 | 19.00 米 | 两者均失败 |
| 3.00 米 | 15.75 米 | 18.00 米 | 仅冲刺 |
| 3.50 米 | 15.25 米 | 17.50 米 | 连续模型均失败 |

在两人都已达到速度上限时，滑行距离为 `v² / (2a)`。速度翻倍，停距变为四倍。同一松手点无法同时覆盖两个合格区间。若只用“曾进过圈”判定，提前 0.75 米的冲刺也会误交单。旧动作失败，换成提前 3 米仍能成功。

**采样反例**　只把松手延后到下一个有效采样点，起始相位统一为 0。提前 3.5 米冲刺时，松手线在 14.5 米，理想时刻为 35/12 秒。30 Hz 在第 88 个间隔末采到，晚 1/60 秒，停在 17.60 米，刚好合格。60 和 120 Hz 都能准时采到，停在 17.50 米。这是相位造成的边界差异。实际项目还需记录输入到达时刻、地形和碰撞，不能据此推荐降低帧率。

## 四份可追溯实现

### 到站减速 · 进圈以后还可能滑出

[Mugen87/yuka · 105913048](https://github.com/Mugen87/yuka/commit/10591304811222d6856020d5de129b39ef43b58d)　Yuka authors　[MIT](https://github.com/Mugen87/yuka/blob/10591304811222d6856020d5de129b39ef43b58d/LICENSE#L1-L21)

ArriveBehavior 默认 deceleration=3，tolerance=0 世界单位。示例传 2.5 与 0.1。容差外以距离除以前项并受 maxSpeed 封顶，容差内期望速度为 0。基础 maxSpeed=1 世界单位/秒，Time.getDelta() 以秒计。deceleration 按距离除以速度推得为时间尺度，示例中相当于 2.5 秒。名称不能按减速度读。tolerance 为世界单位，未指定米。

**怎么验**　固定相同目标，分别看第一次进圈与最终停下的位置。只在速度足够低且人还在圈内时亮交互。这是自动转向。期望速度与当前速度的差用于转向，之后还要积分，进入半径不能直接算停稳。手动移动持续给方向时不要强制吸附。

只核 Yuka 转向逻辑及参数。演示依赖、渲染资源与第三方内容另核，素材不移植。

- `ArriveBehavior.js`　[L19-L23](https://github.com/Mugen87/yuka/blob/10591304811222d6856020d5de129b39ef43b58d/src/steering/behaviors/ArriveBehavior.js#L19-L23) · [L60-L88](https://github.com/Mugen87/yuka/blob/10591304811222d6856020d5de129b39ef43b58d/src/steering/behaviors/ArriveBehavior.js#L60-L88)
- `Vehicle.js`　[L31-L42](https://github.com/Mugen87/yuka/blob/10591304811222d6856020d5de129b39ef43b58d/src/steering/Vehicle.js#L31-L42) · [L66-L92](https://github.com/Mugen87/yuka/blob/10591304811222d6856020d5de129b39ef43b58d/src/steering/Vehicle.js#L66-L92)
- `MovingEntity.js`　[L29-L33](https://github.com/Mugen87/yuka/blob/10591304811222d6856020d5de129b39ef43b58d/src/core/MovingEntity.js#L29-L33) · [L52-L63](https://github.com/Mugen87/yuka/blob/10591304811222d6856020d5de129b39ef43b58d/src/core/MovingEntity.js#L52-L63)
- `Time.js`　[L82-L90](https://github.com/Mugen87/yuka/blob/10591304811222d6856020d5de129b39ef43b58d/src/core/Time.js#L82-L90)
- `index.html`　[L76-L85](https://github.com/Mugen87/yuka/blob/10591304811222d6856020d5de129b39ef43b58d/examples/steering/arrive/index.html#L76-L85) · [L107-L109](https://github.com/Mugen87/yuka/blob/10591304811222d6856020d5de129b39ef43b58d/examples/steering/arrive/index.html#L107-L109)

### 第三人称 · 按键已读到，处理器却没用倍率

[Unity-Technologies/CharacterControllerSamples · 08b0dc928](https://github.com/Unity-Technologies/CharacterControllerSamples/commit/08b0dc9289faf7456c042b39efbf2a9087295411)　Unity Technologies ApS　[Unity Companion License](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/LICENSE.md#L1-L5)

GetDefault 给 GroundMaxSpeed=10，地面以长度上限 1 的 MoveVector 乘该值生成目标速度。输入系统读取左 Shift 并写入 Sprint。这个提交的 ThirdPersonCharacterProcessor.cs 未读取 Sprint。教程另建议 SprintSpeedMultiplier=2。地面目标上限按场景单位/秒理解，满输入为 10。2 是无量纲教学倍率，未在这条处理路径实装，不能宣称实测速度为 20。

**怎么验**　同一起点、方向、地面与帧数，记录冲刺标志、目标水平速度和实际停点。标志变、其余都不变时回查输入到速度的连接。只核 Tutorial 地面路径。可序列化参数会改写初值，空中、其他场景和其他系统未覆盖。该样例有许可范围限制。

根许可指定 Unity 依赖项目。只作位置、条件和反例核对，不移植实现、预制体、引擎包或资产到网页。

- `ThirdPersonCharacterProcessor.cs`　[L138-L142](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/Tutorial/Assets/Scripts/StandardCharacter/ThirdPerson/Scripts/ThirdPersonCharacterProcessor.cs#L138-L142)
- `ThirdPersonCharacterComponent.cs`　[L13-L16](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/Tutorial/Assets/Scripts/StandardCharacter/ThirdPerson/Scripts/ThirdPersonCharacterComponent.cs#L13-L16) · [L30-L37](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/Tutorial/Assets/Scripts/StandardCharacter/ThirdPerson/Scripts/ThirdPersonCharacterComponent.cs#L30-L37) · [L53](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/Tutorial/Assets/Scripts/StandardCharacter/ThirdPerson/Scripts/ThirdPersonCharacterComponent.cs#L53)
- `ThirdPersonCharacterAuthoring.cs`　[L12-L13](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/Tutorial/Assets/Scripts/StandardCharacter/ThirdPerson/Scripts/ThirdPersonCharacterAuthoring.cs#L12-L13)
- `ThirdPersonPlayerSystems.cs`　[L42](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/Tutorial/Assets/Scripts/StandardCharacter/ThirdPerson/Scripts/ThirdPersonPlayerSystems.cs#L42) · [L121-L126](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/Tutorial/Assets/Scripts/StandardCharacter/ThirdPerson/Scripts/ThirdPersonPlayerSystems.cs#L121-L126) · [L133-L134](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/Tutorial/Assets/Scripts/StandardCharacter/ThirdPerson/Scripts/ThirdPersonPlayerSystems.cs#L133-L134)
- `tutorial-sprint.md`　[L86-L92](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/_Documentation/Tutorial/tutorial-sprint.md#L86-L92) · [L106-L112](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/_Documentation/Tutorial/tutorial-sprint.md#L106-L112) · [L126](https://github.com/Unity-Technologies/CharacterControllerSamples/blob/08b0dc9289faf7456c042b39efbf2a9087295411/_Documentation/Tutorial/tutorial-sprint.md#L126)

### 俯视移动 · 斜走与单轴要分测

[paul-mcnamee/2DTopDownCharacterController · a4189010b](https://github.com/paul-mcnamee/2DTopDownCharacterController/commit/a4189010b8d428e634f90706a1ee9cfd58a04e46)　Paul McNamee　[MIT](https://github.com/paul-mcnamee/2DTopDownCharacterController/blob/a4189010b8d428e634f90706a1ee9cfd58a04e46/LICENSE#L1-L21)

MAX_WALK_SPEED=100、MAX_SPRINT_SPEED=200 px/s。ACCELERATION=300、FRICTION=100，按轴随 delta 改变速度。ENABLE_SPRINT 默认 false。开启且触发时 SPRINT_MULTIPLIER=1.5 用于加速项。JOYSTICK_MOVEMENT 默认 false，键盘方向按轴取符号。速度为 px/s。脚本注释笼统标为 px/sec，实际把数值乘秒后加减速度，故两个变化率按 px/s² 解释。倍率无量纲。

**怎么验**　同持续时间比较向右、右上位移，放开后比较滑行。若设计要求各向等速，先把输入长度限制到 1，再测合速度与停距。有方向时也会扣摩擦。无冲刺、无碰撞、零重力下，两轴等幅的斜向速度模可为单轴的 √2 倍。上限并非实测巡航速度。

只核控制器脚本。引擎、示例场景、字体、动画和其他内容不取用。

- `2d_top_down_character_controller.gd`　[L44-L52](https://github.com/paul-mcnamee/2DTopDownCharacterController/blob/a4189010b8d428e634f90706a1ee9cfd58a04e46/addons/2d_top_down_character_controller/2d_top_down_character_controller.gd#L44-L52) · [L61-L66](https://github.com/paul-mcnamee/2DTopDownCharacterController/blob/a4189010b8d428e634f90706a1ee9cfd58a04e46/addons/2d_top_down_character_controller/2d_top_down_character_controller.gd#L61-L66) · [L81-L95](https://github.com/paul-mcnamee/2DTopDownCharacterController/blob/a4189010b8d428e634f90706a1ee9cfd58a04e46/addons/2d_top_down_character_controller/2d_top_down_character_controller.gd#L81-L95) · [L130-L152](https://github.com/paul-mcnamee/2DTopDownCharacterController/blob/a4189010b8d428e634f90706a1ee9cfd58a04e46/addons/2d_top_down_character_controller/2d_top_down_character_controller.gd#L130-L152) · [L155-L161](https://github.com/paul-mcnamee/2DTopDownCharacterController/blob/a4189010b8d428e634f90706a1ee9cfd58a04e46/addons/2d_top_down_character_controller/2d_top_down_character_controller.gd#L155-L161) · [L170-L187](https://github.com/paul-mcnamee/2DTopDownCharacterController/blob/a4189010b8d428e634f90706a1ee9cfd58a04e46/addons/2d_top_down_character_controller/2d_top_down_character_controller.gd#L170-L187) · [L190-L196](https://github.com/paul-mcnamee/2DTopDownCharacterController/blob/a4189010b8d428e634f90706a1ee9cfd58a04e46/addons/2d_top_down_character_controller/2d_top_down_character_controller.gd#L190-L196)

### 采收 · 留根和补水改变下次交货日

[misbah2121/godot-farming-kit · d295f0e79](https://github.com/misbah2121/godot-farming-kit/commit/d295f0e7954318321c3b9652fd28c2d4c90cbb83)　Misbah Hunnasik　[MIT](https://github.com/misbah2121/godot-farming-kit/blob/d295f0e7954318321c3b9652fd28c2d4c90cbb83/LICENSE#L1-L21)

番茄示例 grow_days=6、regrow_days=3、yield_min=2、yield_max=3。needs_water 默认 true。收获后生长进度回到 6−3=3。advance_day 先检查季节与浇水再结算，清除水分后才处理 rain。前两项为有效生长日，产量为每次采收 2–3 份。sell_price=25 是元数据，未核到成交单位，不折作收入。

**怎么验**　同样刚采收的田块，后续结算日按湿湿湿和湿干湿对照。第一组可再收，第二组仍缺 1 个有效日，不能预支产量。限定季节适合、无额外催熟、采收后水分按日重新安排。advance_day(true) 最后补水，不能把这次雨追算进正在结算的干日。

只核田块状态、作物配置字段及取值。独立资源的纹理、图标、场景与展示媒体不取用。

- `farm_field.gd`　[L302-L318](https://github.com/misbah2121/godot-farming-kit/blob/d295f0e7954318321c3b9652fd28c2d4c90cbb83/addons/farming_kit/core/farm_field.gd#L302-L318) · [L355-L375](https://github.com/misbah2121/godot-farming-kit/blob/d295f0e7954318321c3b9652fd28c2d4c90cbb83/addons/farming_kit/core/farm_field.gd#L355-L375) · [L384-L395](https://github.com/misbah2121/godot-farming-kit/blob/d295f0e7954318321c3b9652fd28c2d4c90cbb83/addons/farming_kit/core/farm_field.gd#L384-L395)
- `farm_crop.gd`　[L18-L28](https://github.com/misbah2121/godot-farming-kit/blob/d295f0e7954318321c3b9652fd28c2d4c90cbb83/addons/farming_kit/core/farm_crop.gd#L18-L28) · [L32-L39](https://github.com/misbah2121/godot-farming-kit/blob/d295f0e7954318321c3b9652fd28c2d4c90cbb83/addons/farming_kit/core/farm_crop.gd#L32-L39) · [L56-L61](https://github.com/misbah2121/godot-farming-kit/blob/d295f0e7954318321c3b9652fd28c2d4c90cbb83/addons/farming_kit/core/farm_crop.gd#L56-L61) · [L76-L80](https://github.com/misbah2121/godot-farming-kit/blob/d295f0e7954318321c3b9652fd28c2d4c90cbb83/addons/farming_kit/core/farm_crop.gd#L76-L80)
- `tomato.tres`　[L16-L23](https://github.com/misbah2121/godot-farming-kit/blob/d295f0e7954318321c3b9652fd28c2d4c90cbb83/addons/farming_kit/examples/crops/tomato.tres#L16-L23)

## 跨引擎约束

- [Unity 6 MoveTowards](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Vector3.MoveTowards.html) 的单步上限作用于传入向量。正步长向目标趋近不会越过该目标。[Time.deltaTime](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Time-deltaTime.html) 以秒计。若用它收敛速度，约束的是速度变化，角色位置仍可能经过目标。这里只用于核对量纲与边界，Unity 上述处理器走另一个地面插值接口。
- [UE 5.5 CalcVelocity](https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/GameFramework/UCharacterMovementComponent/CalcVelocity?application_version=5.5) 区分摩擦和制动减速度，后者用于无加速或超速。[GroundFriction](https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/GameFramework/UCharacterMovementComponent/GroundFriction?application_version=5.5) 指出，未独立设置制动摩擦时，地面摩擦也参与制动，作用随速度变化。演练中的恒定减速不能直接填作 UE 摩擦系数。未新增 UE 源码仓。
- [Godot 4.1 CharacterBody2D](https://docs.godotengine.org/en/4.1/classes/class_characterbody2d.html#class-characterbody2d-property-velocity) 的 velocity 以像素/秒计，滑动碰撞会修改速度。俯视脚本的按轴数值不能直接当成三维世界米数。

## 证据和接入边界

2026-12-15 仅内部研究。两轮公开检索包含 `site:x.com`、`inurl:status` 与中英文第三人称、冲刺、俯视移动、耕种、GitHub 等组合，能看到部分相关性不足的帖子及个人页，未核实所选项目的作者原帖。**X 归因 0**。GitHub 匿名检索及目录接口遇到限流后停止使用该接口。正文与提交作者使用公开 GitHub 页面和固定修订文本核对。部分 Unity 包接口页面未能访问，未据此推断插值公式或还原运行时。

[records.json](records.json) 保留 4 项设计观察、建议、边界、许可和行链接。author 取许可证署名，by 取公开提交页的作者列表，二者用途不同。具体 SHA、日期和链接见 [proof.json](proof.json)。4 份许可、11 份实现、1 份演示、1 份教程和 1 份配置，共 18 份文本、39 个行定位。摘要按 HTTP 正文原字节计算 SHA-256，blob 以 Git 文件对象格式本地推算。正文仅作静态核验，没有运行或存入交付物。三项 MIT，一项 Unity Companion License 需单独核对范围。

以 [AG 快照](../verified-search/complete/catalog.json) 的 465 个 GitHub 仓主/仓名忽略大小写排重，新增四个键。通过 AG 的 `createSearch(patch)` 在内存中预览为 469 仓、504 张卡，原固定实现仍 450 仓，新增项按外部声明单列。未修改旧库，未做跨仓代码血缘鉴定。四项均为库、示例或工具，不能算作四款游戏。没有获取游戏素材或引入第三方实现。

## 复验

在本目录执行。前一条只读，第二条用隔离的 Edge 生成本目录截图，最后一条可选联网只读，不使用账户。

```powershell
node verify.mjs
python -B -X utf8 edge.py
python -B -X utf8 recheck.py --check
```

[模型](model.mjs) 与单文件页内嵌计算一致。[验证快照](verification.json) 覆盖 0–6 米、每 0.25 米一档，两种速度共 50 个连续结果。以独立分步积分核对 30、60、120 Hz 共 150 个停点，只有前述一组改变资格。Edge 159.0.4402.55 [桌面](desktop.png) 和 [390 像素窄屏](mobile.png) 各检查 25 档、正反例、回放起步、无横向溢出和无外部子资源。未在实体手机或目标产品运行，未测真人手感。
