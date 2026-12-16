# 造场 07 · UE5 与 Unity 的六组玩法数值

2026-12-14 · 基线 `6c57f04` · 内部研究 · [六条结构化记录](notes.json)

**优先试跳跃和滑翔。** 跳跃可以用同一次按键检验宽限，用同一条平地检验惯性。滑翔可以用一次耗尽再恢复检验加速是否有代价。驾驶先把速度和镜头分开调。经济成长留给后续原型，三款现有计分、胜负及输入均不改动。

主样本为 UE5 和 Unity 各三项，另用一个 UE5 项目辨别镜头滞后。下文“来源”指固定提交中读取的声明、条件或场景覆盖。“网页”均为本组换算与提议。源项目没有运行，尚未修改或试玩 Forge。

## 1　移动 · UE5

**来源**　[ALS Refactored 4.18，UE 5.8](https://github.com/Sixze/ALS-Refactored/blob/25201895ab2e65ee775762244fdd64e4a4838626/ALS.uplugin#L4) 的 [步态设置](https://github.com/Sixze/ALS-Refactored/blob/25201895ab2e65ee775762244fdd64e4a4838626/Source/ALS/Public/Settings/AlsMovementSettings.h#L16-L38) 声明 WalkForwardSpeed、RunForwardSpeed、SprintSpeed 分别为 **175、375、650 cm/s**。[角色组件](https://github.com/Sixze/ALS-Refactored/blob/25201895ab2e65ee775762244fdd64e4a4838626/Source/ALS/Private/AlsCharacterMovementComponent.cpp#L975-L1004) 根据水平实速分段计算步态，再根据允许的步态限速。制动强度另取曲线，本次未读取曲线资产。

**网页**　暂按 1 m 对应 80 逻辑 px，三档参照速度为 140、300、520 px/s。jump 统一用 300 px/s 满速。左右对按视作松手，反向先刹至零再换向。每步位移用步首和步末速度均值乘 1/60 秒。手感差异来自达速、刹停和容错，下表最后两列用于第 3 项。

| feel | 达到满速 | 按右 6 步的速度 | 满速松手后停止 | 离沿宽限 | 落地预按 |
|---|---:|---:|---:|---:|---:|
| flow | 12 步 | 150 px/s | 8 步，20 px | 8 步 | 9 步 |
| snap | 6 步 | 300 px/s | 4 步，10 px | 5 步 | 6 步 |
| weight | 20 步 | 90 px/s | 16 步，40 px | 6 步 | 7 步 |

## 2　弹簧臂跟随 · UE5

**来源**　[Ultimate Starter Kit 的角色设置](https://github.com/hfjooste/UltimateStarterKit/blob/f8ba35499f4f9a0053abad502ff808d7a8c898ec/Plugins/USK/Source/USK/Character/USKCharacter.h#L201-L216) 及 [第三人称追距](https://github.com/hfjooste/UltimateStarterKit/blob/f8ba35499f4f9a0053abad502ff808d7a8c898ec/Plugins/USK/Source/USK/Character/USKCharacter.cpp#L846-L857)。TargetArmLength 为 **350 cm**，ArmLengthMultiplier 为 **0.4**，CameraAdjustmentSpeed 为 **3**。后两项根据水平速度乘系数得到长度、帧间隔乘系数得到插值权重，分别推导为 s 和 s⁻¹。以水平速度 300 cm/s 为例，目标臂长 470 cm，按 60 Hz 从 350 cm 出发首步到 356 cm。非第三人称会直接返回。

**网页**　drive、fly 的镜头保持固定视场角，满速时可见世界宽度增加 12%。每步缩短当前与目标差距的 5%。从 960 px 瞬间切到满速，首步可见 965.76 px，60 步后 1069.89 px。只动世界投影，重开回到 960 px。开关追距后必须在同一物理步过门。

**易混点**　[SharedSpaces](https://github.com/oculus-samples/Unreal-SharedSpaces/blob/f400be1cd267b25919f09fc20cd778ea66a388c6/Source/SharedSpaces/Private/SharedSpacesCharacterBase.cpp#L73-L83) 的基础臂长是 300 cm，头显初始化分支才明确开启 bEnableCameraLag，CameraLagMaxDistance 为 1000 cm，CameraLagSpeed 为 1.0。[项目说明](https://github.com/oculus-samples/Unreal-SharedSpaces/blob/f400be1cd267b25919f09fc20cd778ea66a388c6/Documentation/SharedSpaces.md#L493) 提到运行中还会调这个值。[Epic 文档](https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/GameFramework/USpringArmComponent/CameraLagSpeed?application_version=5.5) 将它定义为跟随快慢的参数，精确为 0 时立即跟随。不能把 1.0 当作 1 秒，也不能把这组参数叠到上面的追距公式。

## 3　操作缓冲 · Unity

**来源**　[Ultimate 2D Controller](https://github.com/Matthew-J-Spencer/Ultimate-2D-Controller/blob/31b4ee189ed3e0e7ff85ce09db276bda96903d3e/Scripts/ScriptableStats.cs#L47-L54) 的 CoyoteTime 为 **0.15 s**，JumpBuffer 为 **0.20 s**。[输入与消耗路径](https://github.com/Matthew-J-Spencer/Ultimate-2D-Controller/blob/31b4ee189ed3e0e7ff85ce09db276bda96903d3e/Scripts/PlayerController.cs#L127-L148) 按严格小于比较，起跳后清掉两项资格。[计时](https://github.com/Matthew-J-Spencer/Ultimate-2D-Controller/blob/31b4ee189ed3e0e7ff85ce09db276bda96903d3e/Scripts/PlayerController.cs#L41-L44) 采用秒数，未确认上游固定步长和编辑器版本。折到理想 60 Hz 为 9、12 步时长。

**网页**　按下时间只记录一次。先合并 action 与 up，再取合并结果的上升沿。窗口年龄从 0 开始，年龄等于窗口就已失效。按第 1 项的表，离沿第 6 步按跳，仅 flow 成功。落地前第 6 步按跳，flow、weight 成功。按住 action 再叠按 up，三档都只起跳一次。主动起跳不能再次获得离沿资格。

仅有每步布尔输入，两次采样间完成的按下和抬起无法恢复。第一批建议的 95/115 ms 在 60 Hz 整步比较下分别覆盖年龄 0–5、0–6，与这里 weight 一致。重开时无待消费事件。

## 4　地形 · Unity

**来源**　[生成脚本](https://github.com/lavinia-lehaci/Procedural-Terrain-Generator/blob/9859a861ee5dfd3eb0deddc79c00ed7c12f8a379/Assets/Scripts/TerrainGenerator.cs#L8-L25) 默认 Frequency 为 0.01 噪声坐标/格，Octaves 为 2 层，ElevationExponent 为 3。[样例场景](https://github.com/lavinia-lehaci/Procedural-Terrain-Generator/blob/9859a861ee5dfd3eb0deddc79c00ed7c12f8a379/Assets/Scenes/SampleScene.unity#L457-L467) 覆盖成 **0.02、1、1.85**，Type 为 0，启用连续地形。[高度计算](https://github.com/lavinia-lehaci/Procedural-Terrain-Generator/blob/9859a861ee5dfd3eb0deddc79c00ed7c12f8a379/Assets/Scripts/TerrainGenerator.cs#L120-L144) 把归一输入 0.5 映射到约 35.51 局部单位。只有切到台地分支才用 TerraceCount 的 20 等分，0–128 范围下每级相差 6.4 局部单位。

**网页**　从 seed 独立派生轮廓采样序列，把 n 限到 0–1。表内是本组建议的轮廓高度。近景避开可通行带，远景不参与碰撞。pattern 仍由长弧、折返或疏密决定，不能让装饰随机数改变门序。

| world | 水平采样间距 | 高度（逻辑 px） | n=0.5 | 画面结构 |
|---|---:|---|---:|---|
| alpine | 56 px | 144 × n² | 36 | 折线雪脊，亮顶与背光坡面 |
| dusk | 176 px | 80 × n² × (3−2n) | 40 | 宽缓沙丘，低角度长阴影 |
| neon | 48 px | 18 × floor(6n) | 54 | 街段恒高，楼顶直角转折与灯带 |
| ink | 108 px | 96 × (1−abs(2n−1)) | 96 | 峰谷折返，近实远虚的山层 |

验收时固定同一 seed、pattern 和 target，比较四版轮廓。反复 draw 与 reset 后门序应一致。表中只算了单点，关卡净空和可达性还需在真实场景中验证。

## 5　经济成长 · Unity

**来源**　[升级类](https://github.com/Sibefax/Mushroom-Clicker/blob/549bef76a060a7e1dcde049080689aa5cbb3b28b/Assets/Scripts/Upgrade.cs#L6-L9) 的 baseCost、multiplier、baseIncome 默认是 1、1.15、1。[场景中的一个被动升级实例](https://github.com/Sibefax/Mushroom-Clicker/blob/549bef76a060a7e1dcde049080689aa5cbb3b28b/Assets/Scenes/SampleScene.unity#L1795-L1809) 用 **100 积分、1.14 倍、4 积分/秒/级** 覆盖。已购等级 L 为 0、1、2 时，下次价格为 100、114、130。[另一项点击强化](https://github.com/Sibefax/Mushroom-Clicker/blob/549bef76a060a7e1dcde049080689aa5cbb3b28b/Assets/Scenes/SampleScene.unity#L2957-L2967) 花 15 积分，每次增加 1。[商店](https://github.com/Sibefax/Mushroom-Clicker/blob/549bef76a060a7e1dcde049080689aa5cbb3b28b/Assets/Scripts/StoreManager.cs#L33-L49) 会禁用已购强化。[Unity 的取整规则](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Mathf.RoundToInt.html) 在恰好一半时取偶数。

**网页**　仅作为后续经营选型。初始 12 币，自动摊位首价 12、下级 18，每级加 2 币/s。一次性工具同价，每次有效操作加 1 币。各自购买后观察 4 秒，操作 5 次时额外收益 8 对 5，8 次持平，10 次时 8 对 10。余额仅够一项时双击也只扣一次。收益按模拟时间累计，不挂钩真实时钟。

## 6　能量消耗和恢复 · UE5

**来源**　[VSlices UE 5.7 的 SprintComponent](https://github.com/Afterlife1707/VSlices/blob/0a3bba35feb58d10c34a3a52516baafa712c1a93/Source/VSlices/Public/Characters/Components/SprintComponent.h#L36-L48) 设 MaxStamina **100 点**，StaminaDrainRate **10 点/s**，StaminaRegenRate **15 点/s**，StaminaRegenDelay **2 s**，StaminaRegenThreshold **30 点**。[有效消耗条件](https://github.com/Afterlife1707/VSlices/blob/0a3bba35feb58d10c34a3a52516baafa712c1a93/Source/VSlices/Private/Characters/Components/SprintComponent.cpp#L46-L71) 是正在冲刺且三维速度模超过慢跑上限。理想连续时间约 10 秒耗尽，停耗等待 2 秒，再回充 2 秒解除疲劳。实际等待分支跨零那步直接返回。[冲刺中断冷却](https://github.com/Afterlife1707/VSlices/blob/0a3bba35feb58d10c34a3a52516baafa712c1a93/Source/VSlices/Private/Characters/Components/SprintComponent.cpp#L143-L149) 的 0.2 秒另算。

**网页**　fly 的 action 只在产生有效加速时消耗。保留四向转向。上限 60 点，消耗 15 点/s，恢复 20 点/s。每点分 12 份，每步扣 3 份或回 4 份，避免浮点误差造成提前解锁。

| 合成输入 | 预期状态 |
|---|---|
| 满能量连续有效加速 240 步 | 归零，锁定加速 |
| 从停耗算起 36 步 | 仍为 0，等待结束 |
| 停耗 95 / 96 步 | 236/12 点仍锁定，240/12 点解锁 |
| 停耗 216 步 | 回满 60 点 |

耗尽后必须释放过按键，再次按下才能启动。只画画面不会回充。reset 恢复满值并清空延时。

## 来源、许可与复核

[UE 长度与时间单位](https://dev.epicgames.com/documentation/en-us/unreal-engine/units-of-measurement-in-unreal-engine) 和 [Unity 帧间隔](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Time-deltaTime.html) 用于核对量纲。链接均指向具体文件或固定提交，未导入代码、媒体或二进制。结构化记录保留完整 SHA、定位行、原始文件 SHA-256 和适用条件。

| 公开项目 | 提交 | 许可证据 | 范围 |
|---|---|---|---|
| [Sixze/ALS-Refactored](https://github.com/Sixze/ALS-Refactored/blob/25201895ab2e65ee775762244fdd64e4a4838626/Source/ALS/Public/Settings/AlsMovementSettings.h#L16-L38) | [`25201895ab`](https://github.com/Sixze/ALS-Refactored/tree/25201895ab2e65ee775762244fdd64e4a4838626) | [MIT](https://github.com/Sixze/ALS-Refactored/blob/25201895ab2e65ee775762244fdd64e4a4838626/LICENSE.md) | 项目根 MIT，限此处核对的移动代码。原 ALS V4 的 Fab 内容、动画、曲线资产及 UE 引擎不据此授权。 |
| [hfjooste/UltimateStarterKit](https://github.com/hfjooste/UltimateStarterKit/blob/f8ba35499f4f9a0053abad502ff808d7a8c898ec/Plugins/USK/Source/USK/Character/USKCharacter.cpp#L846-L857) | [`f8ba35499f`](https://github.com/hfjooste/UltimateStarterKit/tree/f8ba35499f4f9a0053abad502ff808d7a8c898ec) | [MIT](https://github.com/hfjooste/UltimateStarterKit/blob/f8ba35499f4f9a0053abad502ff808d7a8c898ec/LICENSE) | 插件作者源码按根 MIT 记录。未涉及 UE 引擎实现、Content、其他插件或资产。 |
| [Matthew-J-Spencer/Ultimate-2D-Controller](https://github.com/Matthew-J-Spencer/Ultimate-2D-Controller/blob/31b4ee189ed3e0e7ff85ce09db276bda96903d3e/Scripts/ScriptableStats.cs#L47-L54) | [`31b4ee189e`](https://github.com/Matthew-J-Spencer/Ultimate-2D-Controller/tree/31b4ee189ed3e0e7ff85ce09db276bda96903d3e) | [MIT](https://github.com/Matthew-J-Spencer/Ultimate-2D-Controller/blob/31b4ee189ed3e0e7ff85ce09db276bda96903d3e/LICENSE) | 根 MIT 覆盖所读公开脚本。未获取作者另行发布的版本、Unity 包或示例素材。 |
| [lavinia-lehaci/Procedural-Terrain-Generator](https://github.com/lavinia-lehaci/Procedural-Terrain-Generator/blob/9859a861ee5dfd3eb0deddc79c00ed7c12f8a379/Assets/Scripts/TerrainGenerator.cs#L120-L144) | [`9859a861ee`](https://github.com/lavinia-lehaci/Procedural-Terrain-Generator/tree/9859a861ee5dfd3eb0deddc79c00ed7c12f8a379) | [MIT](https://github.com/lavinia-lehaci/Procedural-Terrain-Generator/blob/9859a861ee5dfd3eb0deddc79c00ed7c12f8a379/LICENSE) | 根 MIT 用于作者地形生成脚本。README 另列 Nature Kit 和 Starter Assets，不取模型、贴图、场景或包。 |
| [Sibefax/Mushroom-Clicker](https://github.com/Sibefax/Mushroom-Clicker/blob/549bef76a060a7e1dcde049080689aa5cbb3b28b/Assets/Scenes/SampleScene.unity#L1795-L1809) | [`549bef76a0`](https://github.com/Sibefax/Mushroom-Clicker/tree/549bef76a060a7e1dcde049080689aa5cbb3b28b) | [MIT](https://github.com/Sibefax/Mushroom-Clicker/blob/549bef76a060a7e1dcde049080689aa5cbb3b28b/LICENSE) | 作者脚本按根 MIT 记录，场景文本仅核对字段。README 所列 UI 为 CC BY 4.0，背景与图像另有出处，未逐项授权。 |
| [Afterlife1707/VSlices](https://github.com/Afterlife1707/VSlices/blob/0a3bba35feb58d10c34a3a52516baafa712c1a93/Source/VSlices/Private/Characters/Components/SprintComponent.cpp#L46-L71) | [`0a3bba35fe`](https://github.com/Afterlife1707/VSlices/tree/0a3bba35feb58d10c34a3a52516baafa712c1a93) | [MIT](https://github.com/Afterlife1707/VSlices/blob/0a3bba35feb58d10c34a3a52516baafa712c1a93/LICENSE) | 项目根 MIT，仅研究自定义 SprintComponent。UE 本体、蓝图默认覆盖、声音及其他内容未纳入。 |
| [oculus-samples/Unreal-SharedSpaces](https://github.com/oculus-samples/Unreal-SharedSpaces/blob/f400be1cd267b25919f09fc20cd778ea66a388c6/Source/SharedSpaces/Private/SharedSpacesCharacterBase.cpp#L73-L83) | [`f400be1cd2`](https://github.com/oculus-samples/Unreal-SharedSpaces/tree/f400be1cd267b25919f09fc20cd778ea66a388c6) | [MIT（仅标记的文件）](https://github.com/oculus-samples/Unreal-SharedSpaces/blob/f400be1cd267b25919f09fc20cd778ea66a388c6/Source/LICENSE) | 仅所指角色文件头明确指向 Source/LICENSE 的 MIT。根 LICENSE 为 Oculus SDK 条款，README 第 48 行限制适用文件。未使用 SDK 或资源。 |

静态复核覆盖 34 份去重文本和 38 组符号值，含头显对照。网页建议的六组合成计算结果写在 `synthetic`，只验证表中数值或边界，未覆盖全部交互。未使用平台运行时、真实设备或线上服务。

以下 PowerShell 7 命令可从任意目录离线复算每个主题的关键边界。地形按上表的四个显式公式核算，脚本不执行 JSON 内的表达式。前一批的 records.json 与 recipes.json 已在本次工作前后核对哈希，内容保持原样。

```powershell
$dir = './research/opensource/engine-notes'
$rows = Get-Content -Raw -LiteralPath "$dir/notes.json" | ConvertFrom-Json -AsHashtable
$index = @{}
foreach ($row in $rows) { $index[$row.id] = $row }
if ($index.Count -ne 6 -or @($rows | Where-Object { $_.upstreamEngine -eq 'UE5' }).Count -lt 3) { throw 'coverage' }
$m = $index.gait.web
$b = $index.buffer.web
foreach ($mode in 'flow','snap','weight') {
    $speed = $m.capPxS * [Math]::Min(1.0, 6.0/$m.rampTicks[$mode])
    $slide = $m.capPxS * $m.stopTicks[$mode] / (2*$m.hz)
    $expected = $index.gait.synthetic.result.samples[$mode]
    if ($speed -ne $expected[0] -or $slide -ne $expected[1]) { throw "move $mode" }
    $jumps = $index.buffer.synthetic.result.jumps[$mode]
    if ((6 -lt $b.coyoteTicks[$mode]) -ne [bool]$jumps[0] -or (6 -lt $b.bufferTicks[$mode]) -ne [bool]$jumps[1]) { throw "jump $mode" }
}
$a = $index.arm.web
$end = $a.baseVisiblePx * (1 + $a.extension * (1 - [Math]::Pow(1-$a.alphaPerTick,60)))
if ([Math]::Round($end,2) -ne $index.arm.synthetic.result.widthAt60) { throw 'camera' }
$n = $index.landform.synthetic.result.n
$heights = @(144*$n*$n; 80*$n*$n*(3-2*$n); 18*[Math]::Floor(6*$n); 96*(1-[Math]::Abs(2*$n-1)))
if (($heights -join ',') -ne '36,40,54,96') { throw 'landform' }
$g = $index.growth.web
if ((4*$g.passiveCoinsPerSecPerLevel) -ne (8*$g.toolBonus) -or $g.initial -ne $g.toolCost -or $g.initial -ne $g.passiveFirstCost) { throw 'growth' }
$s = $index.energy.web
$empty = $s.max*$s.hz/$s.drainPerSec
$unlock = $s.delayTicks + $s.unlock*$s.hz/$s.recoverPerSec
if ($empty -ne 240 -or $unlock -ne 96) { throw 'energy' }
'6/6 个主题的关键算例通过'
```
