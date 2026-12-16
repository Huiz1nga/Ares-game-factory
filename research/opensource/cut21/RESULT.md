# 接住最后一音 · 回放接手时谁决定松键

造场第 21 轮第 7 组 · 内部合成对照 · 2026-12-16

**交接时先停表，等接手者对齐正在按住的键。** 看回放的人尚未操作时，填入“松开”会替他作出决定。一直代为按住且让时间推进，也会替他输掉。建议在交接处显示“长音还按着，先接住它”，对齐手势后才开放下一步。主线未修改。

## 先试两个相差一格的结局

双击 [index.html](index.html)，从第 712 步开始。点“接住长音”再点“下一步松手”，第 713 步松早而输。点“回到接手点”，这次接住后先“继续按住 1 步”再松开，第 714 步获胜。接住后再试“模拟切出”，观察时间是否停在原处。页面使用内置的有限分支，无外链请求，无音频和真实键盘计时。

[try.mjs](try.mjs) 直接读取保存的 [clip.json](clip.json)，在本地《星潮乐章》原场景上重演并另走一条路线，不读取网页、上游项目或预存结局。下面命令均在项目内本目录执行。

```powershell
Set-Location -LiteralPath './research/opensource/cut21'
node try.mjs 713
node try.mjs 714
node try.mjs 720
node try.mjs 725
node try.mjs 726
node --test index.test.mjs
node verify.mjs
```

## 原场景实测

按 [节拍与判定窗口](../../../production/forge/pulse/index.mjs#L10-L20)、[音符生成](../../../production/forge/pulse/index.mjs#L26-L39)、[失误与命中](../../../production/forge/pulse/index.mjs#L70-L91)、[按住和松开](../../../production/forge/pulse/index.mjs#L92-L121) 和 [公开观测](../../../production/forge/pulse/index.mjs#L123-L138) 复核。使用第 608 号自选种子、暖色沙海、平顺手感、困难、长音、整局目标 3 分。首步编号 1，固定 60 步/秒，每步约 16.67 毫秒。

[合成输入](examples.mjs) 先命中 5 音，然后漏拍至只剩 1 次机会，最后一个长音在第 660 步按下。第 712 步仍按住，已得 2 分。末音中心在第 720 步。该配置可提前 6 步或延后 5 步松开，两端均有效。头音正中时，尾音误差不超过 3 步算完美。

|实际松键步|相对第 720 步|结果|实际分数与机会|
|---:|---:|---|---|
|713|−116.7 毫秒|松早，输|2 分，0 次|
|714|−100 毫秒|命中，赢|3 分，1 次|
|720|0 毫秒|完美，赢|3 分，1 次|
|725|+83.3 毫秒|命中，赢|3 分，1 次|
|726|+100 毫秒|超时，输|2 分，0 次|

**两个错误的自动处理。** 若第 712 步交接后将无信号填为 0，就在 713 步自动输。若交接点只晚一格，713 步后同样填 0，就在 714 步自动赢。若无信号时沿用按住并继续走时，到 726 步仍会超时。实际动作从未发生。对照中 0 专指玩家主动松开，缺样本则暂停。

**短预览不等于短历史。** 展示第 683–712 步，只有半秒。直接拿这 30 步从空局重放，命中数为 0，未处于长音，剩 2 次机会。真实切点命中数为 5，正按着长音，剩 1 次机会。演练保留第 1–712 步，把连续相同输入合为 12 段，JSON 正文 527 字节，不含末尾换行。切点之后原路线的输入不写入包。新分支可以再剪，原输入不变。

## 批量对照与失败记录

[verification.json](verification.json) 的 rows 保存每组切点、松键窗口、两次错误填零结果、持续按住结果、暂停观测和五次主动决定。手感 3 种 × 难度 3 档 × 合成种子 1、608、9999 共 27 组。每局独立找最后一音的最早有效松键步 L，在 L−2、L−1 两处交接。只覆盖已知即将结算的边界情形。

- 错误补零会在前一切点自动输 27/27，后一切点自动赢 27/27。沿用按住并继续推进会超时 27/27。
- 54 个切点各重复 90 次错误电平及空样本，只有对齐才准许接手。54/54 保持原步且未结算。90 次是函数调用次数，不代表 90 个模拟步。
- 每组主动选择最早前一格、最早、中心、最晚和最晚后一格，共 135 条新路线。与从头重演到相同步数的状态、分数、命中、完美、机会、判定、偏差和按住状态逐项一致。结果顺序均为输、赢、赢、赢、输。
- 首轮单测 10/11。初版预期最早能松键时一定只有普通命中，厚重手感加困难的 3 个样本均给出完美。原因是最早松键距中心 3 步，恰好也是完美半窗。改用各手感独立的误差阈值断言，未改生产判定，最终 11/11。没有放宽胜负断言。
- 还验证了空历史、缺步、错版本、额外自报分数、过长包、非法键、重演观测不一致和结算后再剪的拒绝路径。单击模式另验一次持续按住不会重复触发按下沿。

## 可复用接口

[独立模块](index.mjs) 使用 Web Crypto SHA-256，不依赖第三方包。传入可信本地工厂和可信配置，不从回放指定代码位置。调用方需保证游戏有固定步长、可重复的公开 JSON 观测、初始 tick 0、逐步加 1、七项配置和 playing / won / lost 状态。此处只实测 pulse 的长音和单击接手，不推定全部引擎适用。

```js
import {rules, packCut, openCut} from './index.mjs'
import {createScene, base, revision, lastNote} from './examples.mjs'
const c = rules(base, revision, 16)
const text = await packCut(createScene, c, lastNote().history, {cut:712, show:30})
const branch = await openCut(createScene, c, text)
try {
  branch.arm(16)             // 对齐，不推进时间
  branch.sample(16)          // 第 713 步仍按住
  branch.sample(null)        // 信号缺失，暂停
  branch.arm(16)             // 重新对齐，仍是第 713 步
  console.log(branch.sample(0).snapshot.status) // 第 714 步松手，won
} finally { branch.close() }
```

- 只从第一步重演到切点 k。预览最后 1–300 步，第一条新输入是 k+1。新历史用 exportFrames() 获取副本。使用相同的 packCut 可再次选择仍在进行的切点。显式关闭会释放本局。
- 五键掩码为左 1、右 2、上 4、下 8、动作 16。长音仅启用 16。失焦时宿主先调用 pause() 或 sample(null)，重新对齐后再传入一个完整电平。宿主若已将缺信号改写为 0，本模块无法辨认。步内连续按放、模拟摇杆量、声画同步均未保留。
- 本次自设上限为历史切点 7199 步、总长 7200 步和输入包 65536 个 JS 字符单位。重建成本随前缀长度增长。包只作损坏检测，摘要可重算，无签名、身份或跨端一致性保证。剪短展示不构成隐私裁剪，前缀仍可读，不应外发。
- Node v24.16.0 下 [verify.mjs](verify.mjs) 对照 LF 归一化的组件摘要、公共记录、去重、所有结局与演示页。仅制作时使用 --build 写回本目录。正常复验不联网。另可运行 `python -B -X utf8 edge.py`，用本机无头 Edge 159.0.4402.55 复验按钮、中断、重试、宽度及子资源请求，重写本目录截图。见 [直接打开](direct.png)、[1080](desktop.png)、[390](mobile.png)、[320](small.png)。控件测试用相同 HTML 的 srcdoc，宽度为 CSS 像素。未断开机器网络、未测试真实掉线、手机、手柄或真人。

## 一手来源、许可与证据边界

先按固定提交核许可和 README，再查需要的实现片段。只保留文字归纳、路径、行定位、字节数和摘要，不存上游正文或媒体。未执行上游代码和测试。

### [vithushanms/HarvestChain · 74c0d164bc](https://github.com/vithushanms/HarvestChain/commit/74c0d164bcfc60122b99766f8fbef5c5ce17e628)

[MIT 许可与署名 vithushan sylvester](https://github.com/vithushanms/HarvestChain/blob/74c0d164bcfc60122b99766f8fbef5c5ce17e628/LICENSE#L1-L21)。只查阅公开项目 MIT 范围内的回放逻辑，未使用生成产物、图像、字体、关卡或依赖。原库同提交只研究运输。

提交账户 vithushanms。[作者的接管说明](https://github.com/vithushanms/HarvestChain/blob/74c0d164bcfc60122b99766f8fbef5c5ce17e628/README.md#L82-L84) 可追到 [回退与跳转](https://github.com/vithushanms/HarvestChain/blob/74c0d164bcfc60122b99766f8fbef5c5ce17e628/src/24_replay.wat#L409-L423)、[保留原局及退出](https://github.com/vithushanms/HarvestChain/blob/74c0d164bcfc60122b99766f8fbef5c5ce17e628/src/24_replay.wat#L425-L445)、[接管时从头重记到所选日](https://github.com/vithushanms/HarvestChain/blob/74c0d164bcfc60122b99766f8fbef5c5ce17e628/src/24_replay.wat#L460-L474)。单位是已完成游戏日，跳转限 0 到 N，不能按 60 Hz 换算。[运行条件](https://github.com/vithushanms/HarvestChain/blob/74c0d164bcfc60122b99766f8fbef5c5ce17e628/README.md#L125-L126) 和 [离线说明](https://github.com/vithushanms/HarvestChain/blob/74c0d164bcfc60122b99766f8fbef5c5ce17e628/README.md#L242-L243) 要求首次加载后的服务工作线程。造场此处选择本地输入文件和独立场景，没有照搬其存档替换方式。

### [EddieCameron/InputVCR · cfaf1b0035](https://github.com/EddieCameron/InputVCR/commit/cfaf1b003520d2b15772badbf1f1af2444d8ba93)

[MIT 许可与署名 Eddie Cameron](https://github.com/EddieCameron/InputVCR/blob/cfaf1b003520d2b15772badbf1f1af2444d8ba93/LICENSE.md#L1-L10)。许可明确点名 InputVCR.cs 与 Recording.cs，仅核实际同名 Recording.cs。不推定改名脚本、演示、第三方库和 Unity 运行时均获同一许可。提交元数据有作者名，没有关联 GitHub 账号。

[按时间查帧和清除尾部](https://github.com/EddieCameron/InputVCR/blob/cfaf1b003520d2b15772badbf1f1af2444d8ba93/Runtime/Scripts/Recording.cs#L105-L122) 停在末帧，清除包含所给起始帧。[追加条件](https://github.com/EddieCameron/InputVCR/blob/cfaf1b003520d2b15772badbf1f1af2444d8ba93/Runtime/Scripts/Recording.cs#L125-L137) 要求时间严格递增。[查询缺失输入](https://github.com/EddieCameron/InputVCR/blob/cfaf1b003520d2b15772badbf1f1af2444d8ba93/Runtime/Scripts/Recording.cs#L218-L227) 可返回默认值。该文件没有确认浮点时间单位或固定 Hz。此处保留 k，下一步从 k+1 开始，显式区分无样本和松键。

### [msaljuk/AutoReplay · 739cda6c24](https://github.com/msaljuk/AutoReplay/commit/739cda6c24377996da82e952f657a8862e4b3e02)

[MIT 许可与署名 Saljuk Gondal](https://github.com/msaljuk/AutoReplay/blob/739cda6c24377996da82e952f657a8862e4b3e02/LICENSE#L1-L21)。仅限该作者插件的 MIT 文本。Unreal 引擎、其他插件、示例素材和声音等均不随此许可引入。

提交账户 msaljuk。[记录起始帧](https://github.com/msaljuk/AutoReplay/blob/739cda6c24377996da82e952f657a8862e4b3e02/Source/AutoReplay/Private/InputPlayer/JTInputPlayer.cpp#L74-L76) 后按 [相对帧相等](https://github.com/msaljuk/AutoReplay/blob/739cda6c24377996da82e952f657a8862e4b3e02/Source/AutoReplay/Private/InputPlayer/JTInputPlayer.cpp#L171-L177) 匹配时间线，[同批次依序发送输入](https://github.com/msaljuk/AutoReplay/blob/739cda6c24377996da82e952f657a8862e4b3e02/Source/AutoReplay/Private/InputPlayer/JTInputPlayer.cpp#L191-L211)。[录制停止时可导出 JSON](https://github.com/msaljuk/AutoReplay/blob/739cda6c24377996da82e952f657a8862e4b3e02/Source/AutoReplay/Private/InputRecorder/JTInputRecorder.cpp#L100-L114)。单位是引擎帧，[作者也提示确定性限制](https://github.com/msaljuk/AutoReplay/blob/739cda6c24377996da82e952f657a8862e4b3e02/README.md#L73)。造场单步只取五键最终电平，没有等价实现多事件序列。

### 官方交叉核验

[Unity Input System 1.4.3 InputAction](https://docs.unity3d.com/ja/Packages/com.unity.inputsystem%401.4/api/UnityEngine.InputSystem.InputAction.html) 区分持续按住和本次更新跨过按下阈值，更新有动态与固定之别。[InputEventTrace 1.4.3](https://docs.unity3d.com/ja/Packages/com.unity.inputsystem%401.4/api/UnityEngine.InputSystem.LowLevel.InputEventTrace.html) 的 WriteTo / LoadFrom 可保存再读事件流。[Epic UE 5.8 本地回放接口](https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/LocalFileNetworkReplayStreaming?application_version=5.8) 列出单个磁盘文件上的录制与播放能力。文档只支持相应 API 概念，未证明本实验可直接接入上述引擎，未引入 SDK。

### 去重和未证实项

[records.json](records.json) 共三条机制。以 verified-search/complete 加 transfer-controls、decision-inputs15、causal-replay16、roster17、choices18、decision19 和 relay20 为基线，仓名忽略大小写。已收网页游戏一仓重查新文件，新增 Unity 和 UE 工具两仓，内存合并 **485 → 487**。本轮新增游戏仓为 0。没有改共享索引。

[proof.json](proof.json) 为匿名只读初采，核对 3 个提交、10 份文本、28 处去重行定位。离线验证本地证据间一致性和行号范围，不代替人工复核原文。可选 `python -B -X utf8 source.py --check` 需 16 次公开 GitHub API 请求，受匿名配额和网络限制，未重复消耗配额。

[X 检索与未核实记录](sources.json) 单列。中英文接管与回放关键词及三个项目名均未找到能对应固定仓的作者原帖，采信 **0 条**。未登录、未绕过限制。所有结果限内部合成演练。
