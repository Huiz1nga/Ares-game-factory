# 最后一桨 · 首灯挑战何时结算

造场第 20 轮第 7 组，2026-12-16 内部演练。直接双击 [index.html](index.html)，不需要网络或账户。可以调整收键时刻、第二次按键和排名方式。页面保存本次有限对照的计算结果，任意新输入需用下方 JS 接口复算。未接入工作台或好友服务。

**建议把“收键截止”和“动作完成”分开显示。** 当挑战考的是最后一刻能否出手，截止步照常接收输入，此后只等那次已出手的动作完成，以实际亮灯时刻计时。若作者明确要求哨响前已亮灯，则立即停表是合理规则。两种目标各自建局，不要混排。上轮研究定位两段输入的首处分歧，这一轮专门验证同局成绩是否成立、何时可以比较。

## 三次可见的反转

在 [现有《双桨灯会》](../../../production/forge/relay/index.mjs) 合拍模式内，从第 0 步空局开始。每步 1/60 秒，输入从第 1 步编号。取雪岭、平顺、普通、种子 822、整局目标 3。这里只比**首灯**。第 46 步和等待 4 步是本次自选的短挑战条件，独立于原关卡的倒计时。

|试法|实际引擎结果|为什么|
|---|---|---|
|第 27、46 步各按一次动作键，立即停，改等 3 步，再改等 4 步|前两次未点亮，最后一次第 50 步点亮，耗时 0.833 秒|第 31 步第一桨命中。第 46 步已挥出第二桨，连中数 1、得分 0、还差 4 步。第 50 步输入值为 0，真实得分才变成 1|
|第二桨改为第 47 步，先等 4 步，再选“晚关 1 步”|第一次只记一桨，第二次第 51 步点亮|停收后不再启动新动作。延后收键等于改变赛制，两次都从头复算|
|点“试一条更快但少了金心的路线”，再点“只比用时”|原记录第 48 步双金心。新记录第 41 步一金心，先保留旧成绩，再刷新|两次都达标。新路线快 7 步，约 117 毫秒，但少一次金心、少一格体力。质量优先与纯竞速鼓励不同决定|

反例也留在 [verification.json](verification.json) 的 `experiment.failures`。第 27、36 步两次动作中第二桨划偏，体力剩 5，不得分。将收键设在第 36 步后给足 4 步，仍然划偏。连续按住只有一次起手。只休息、空输入、错误种子、额外一帧、附带自报分数均不能入榜。第 27、29 步连按会碰到前一桨尚未落下，只有一次起手。休息会中断连划，本次只统计亮灯那一对好桨中的金心，避免先刷金心再休息获益。

## 边界复算

[experiments.mjs](experiments.mjs) 交叉使用 3 种手感、3 档难度和 10 个自选种子，其他配置不变。每组先在公开落点预告进入目标中心附近时点按两次，阈值由本次演练选为目标半宽的 30%，预算 1200 步。以该组实际第二次按下的步号为截止，重新从第 0 步跑各政策。没有把 90 局都固定为第 46 步。只计与无额外截止的参考跑相同的首灯完成步。

|手感|原起手时间|关门即停|上限 4 步|等完已起手动作|
|---|---:|---:|---:|---:|
|灵敏|0 步|30/30|30/30|30/30|
|平顺|4 步，约 66.7 毫秒|0/30|30/30|30/30|
|厚重|9 步，150 毫秒|0/30|0/30|30/30|
|合计|90 个已知能亮灯的边界样本|30/90|60/90|90/90|

把等待减少 1 步时，有起手延迟的样本 **0/60** 完成。把收键提前 1 步后 **0/90** 完成，完全不输入也为 **0/90**。上限放宽到 12 步，真实消耗仍只有 0、4 或 9 步。只说明边界机制，不能推定普通玩家的成功率、主观公平性或手机触控延迟。

本地来源可核 [手感第 12 行](../../../production/forge/relay/index.mjs#L12)、[目标区间第 26–31 行](../../../production/forge/relay/index.mjs#L26-L31)、[判定与换手第 172–218 行](../../../production/forge/relay/index.mjs#L172-L218)、[按键沿第 220 行起](../../../production/forge/relay/index.mjs#L220) 和 [公开观测第 262 行起](../../../production/forge/relay/index.mjs#L262)。三档目标半宽为 0.187、0.157、0.135，单位是归一化位置。误差不超过对应半宽的 44% 为金心，不能把空间误差直接当毫秒。原模式的倒计时仍照常推进，过期动作不会补送成功。

## 接入与复验

[独立模块](index.mjs) 使用可信的本地场景工厂，限定 `relay/pulse`。发起方固定引擎摘要、七项配置、模拟频率、挑战类型、收键步、等待上限及排序。交给判定器的内容只有赛制标识和逐步输入。五键按左、右、上、下、动作占 1、2、4、8、16，逐步按位合并。每步必须给 0 至 31 的整数，长度恰为收键步数。[例子](examples.mjs) 中的 `keys` 在造样时丢弃窗外按键，实际 `judge` 对超长输入直接拒绝。

```js
import {tape, judge, race} from './index.mjs'
import {createScene, spec, keys} from './examples.mjs'
const c = spec({deadline:46, settle:4, order:'quality'})
const input = new Uint8Array(c.deadline)
input[26] = input[45] = 16
const entry = tape(c, input)
console.log(judge(createScene, c, entry).finish) // 50
console.log(race(createScene, c, keys(c,[27,44]), entry).verdict) // kept
```

每份输入新建两局，校验起点，比较事件与结算字段。截止后以全松开补至多 `min(等待上限, 截止时 pending)` 步，途中不会收新动作。达成要求首灯得分 1，至少两次按下沿、两次真实起手和两次划中。首灯即停止，保留实际完成步。仅达成首灯为目标，不要求整局存活或通关。默认先比最后一对命中的金心数，再比更小的完成步。任一未达成就不比较名次，完全持平保留旧记录。没有账号鉴别、防伪签名、跨机一致性证明或实际排行榜写入。版本摘要由本地复验脚本核对，调用方须保证工厂匹配。赛制标识本身不能证明输入来自真人。

在本目录执行，前两项不联网。Node v24.16.0 上 11 项测试通过。

```powershell
Set-Location -LiteralPath './research/opensource/relay20'
node --test index.test.mjs
node verify.mjs
python -B -X utf8 edge.py
```

- [verify.mjs](verify.mjs) 对比当前组件的 LF 归一化 SHA-256、证据清单、行范围、重算结果和离线页面。核对所需的旧目录只读。组件摘要变更应另做验证。仅制作阶段用 `node verify.mjs --build` 生成本目录的两个输出。
- [edge.py](edge.py) 使用 Windows 已装 Edge 159.0.4402.55 和本目录临时配置，重写四张演练截图。[直接打开](direct.png) 和三种宽度的控件复测均已完成，含保留、刷新、平局、无效成绩、空输入和横向溢出检查。检查页以同一份 HTML 作为 srcdoc，子资源请求为零。[1080](desktop.png) · [390](mobile.png) · [320](small.png) CSS 像素。窄屏由桌面浏览器模拟，未测实体手机、手柄、真人或线上好友。
- 单独复制 [index.html](index.html) 即可离线对照。页面内置 4 套截止规则 × 20 条输入 × 2 种排序，共 80 组输入记录、160 个比较结果。没有实时启动原游戏。数据由原组件复算生成，配图与演练独立编写。

## 新来源与边界

先核固定提交下许可署名和 README 范围，再核所需实现与上游测试的文本。未运行上游程序或测试，未引入源码、角色、美术、音频、字体或依赖。提交账户和许可署名分别记录，不据此声称单一作者编写全部内容。

### [drkitt/godot-input-buffer · de66828d3f](https://github.com/drkitt/godot-input-buffer/commit/de66828d3f8a2e190c8f937eb19bc564c28655cc)

[MIT，Alex Kitt](https://github.com/drkitt/godot-input-buffer/blob/de66828d3f8a2e190c8f937eb19bc564c28655cc/LICENSE#L1-L21)。提交账户 drkitt，许可署名 Alex Kitt。只参考通用的时间范围与单次消费。README 中的演示涉及别的作品，不纳入，不取演示代码、角色或图像。

[InputBuffer.cs 第 14–21 行](https://github.com/drkitt/godot-input-buffer/blob/de66828d3f8a2e190c8f937eb19bc564c28655cc/Input%20buffer/InputBuffer.cs#L14-L21) 的提前缓存为 150 毫秒。[记录按键](https://github.com/drkitt/godot-input-buffer/blob/de66828d3f8a2e190c8f937eb19bc564c28655cc/Input%20buffer/InputBuffer.cs#L46-L64) 时过滤重复事件，[时间差检查](https://github.com/drkitt/godot-input-buffer/blob/de66828d3f8a2e190c8f937eb19bc564c28655cc/Input%20buffer/InputBuffer.cs#L108-L129) 包含 150 毫秒边界，通过后[清除已消费动作](https://github.com/drkitt/godot-input-buffer/blob/de66828d3f8a2e190c8f937eb19bc564c28655cc/Input%20buffer/InputBuffer.cs#L167-L200)。[项目适用版本](https://github.com/drkitt/godot-input-buffer/blob/de66828d3f8a2e190c8f937eb19bc564c28655cc/README.md#L5) 为 Godot 3.x。提前接纳按键与截止后结算已起手动作方向不同。厚重的 9 步恰好也约 150 毫秒，数值取自造场引擎。

### [neuralsorcerer/bubble-game · 0dde2fe016](https://github.com/neuralsorcerer/bubble-game/commit/0dde2fe016036bc08662b81b933386e305768439)

[MIT，Soumyadip Sarkar](https://github.com/neuralsorcerer/bubble-game/blob/0dde2fe016036bc08662b81b933386e305768439/LICENSE#L1-L21)。提交账户 neuralsorcerer，许可署名 Soumyadip Sarkar。只查日挑战、成绩逻辑和测试，音效采样、字体、主题、外链媒体和依赖不作可用推定。

[daily.ts 第 24–38 行](https://github.com/neuralsorcerer/bubble-game/blob/0dde2fe016036bc08662b81b933386e305768439/src/game/daily.ts#L24-L38) 用日键导出种子，并决定难度及模式，可对照 [同日棋盘测试](https://github.com/neuralsorcerer/bubble-game/blob/0dde2fe016036bc08662b81b933386e305768439/src/game/daily.test.ts#L46-L64)。[ghost.ts 第 13–26 行](https://github.com/neuralsorcerer/bubble-game/blob/0dde2fe016036bc08662b81b933386e305768439/src/game/ghost.ts#L13-L26) 每整秒采成绩，最多 600 个样本，[补缺时用当前值](https://github.com/neuralsorcerer/bubble-game/blob/0dde2fe016036bc08662b81b933386e305768439/src/game/ghost.ts#L32-L40)。[空轨读零](https://github.com/neuralsorcerer/bubble-game/blob/0dde2fe016036bc08662b81b933386e305768439/src/game/ghost.ts#L44-L51)，[不以同分或低分覆盖](https://github.com/neuralsorcerer/bubble-game/blob/0dde2fe016036bc08662b81b933386e305768439/src/game/ghost.ts#L55-L62)。本局不到 1 秒，整秒轨迹无法证明第 46 步还是 47 步出手，故用逐步输入重算。

### [ffalt/mah · 1be7b78b10](https://github.com/ffalt/mah/commit/1be7b78b10de4aa02f26f2ba5b970df7c32ec711)

[MIT，ffalt](https://github.com/ffalt/mah/blob/1be7b78b10de4aa02f26f2ba5b970df7c32ec711/LICENSE#L1-L17)。提交账户 ffalt，许可亦署名 ffalt。README 154 另列美术和背景出处。字体、图像、背景、布局内容与依赖不纳入。

[本地日期键](https://github.com/ffalt/mah/blob/1be7b78b10de4aa02f26f2ba5b970df7c32ec711/src/app/model/challenge/daily.ts#L11-L20) 与 [按用途和候选 ID 取权重](https://github.com/ffalt/mah/blob/1be7b78b10de4aa02f26f2ba5b970df7c32ec711/src/app/model/challenge/daily.ts#L41-L59) 共同决定每日选局，权重相同时按 ID 分出先后。[重排测试](https://github.com/ffalt/mah/blob/1be7b78b10de4aa02f26f2ba5b970df7c32ec711/src/app/model/challenge/daily.spec.ts#L89-L115) 提示候选集合和排序需区分。[限时关系](https://github.com/ffalt/mah/blob/1be7b78b10de4aa02f26f2ba5b970df7c32ec711/src/app/model/challenge/challenge.ts#L89-L96) 与 [保存状态](https://github.com/ffalt/mah/blob/1be7b78b10de4aa02f26f2ba5b970df7c32ec711/src/app/model/challenge/challenge.ts#L178-L191) 分开，本轮未从该文件确认内部时长单位，未迁移时长值。[美术另列出处](https://github.com/ffalt/mah/blob/1be7b78b10de4aa02f26f2ba5b970df7c32ec711/README.md#L154)。这里直接锁定游戏版本和配置，避免仅凭显示日期或种子混排。

### 官方说明和未计入项

- [Unity Gaming Services 的最佳分策略](https://docs.unity.com/en-us/leaderboards/concepts/update-strategies) 未标独立版本号。[Unity Leaderboards Admin API 1.0.0](https://docs.unity.com/en-us/oas-leaderboards-admin/1.0.0) 分别定义排序方向和更新策略。按高分排名与按短用时排名需要不同方向。
- [Epic Games UE 5.9 排行榜接口](https://dev.epicgames.com/documentation/en-us/unreal-engine/leaderboards-interface-in-unreal-engine) 分开描述保留历史最佳或写最新值，以及升降序。文档版本按查阅时页面，未调用服务。上述官方资料只作概念核对，不纳入开源仓数量。先比金心再比用时为本次独立设计。
- [sources.json](sources.json) 保存检索和未计入项。公开 X 检索没有把作者原帖与固定仓关联起来，**采信 0 条**。另有 3 仓未匹配到常见根许可，2 仓仅筛过入口或许可，1 仓已收录，均不计为本次新增。

### 可追溯口径

[records.json](records.json) 收录 2 个网页游戏、1 个 Godot 工具、5 条机制。[proof.json](proof.json) 保存 3 个提交、树、14 份文本的路径、字节数、行数、Git blob 和 SHA-256。共 36 处去重行定位。旧库用 verified-search/complete 加 transfer-controls、decision-inputs15、causal-replay16、roster17、choices18、decision19，按仓名忽略大小写。只在内存合并，482 → 485 仓，522 → 527 条。旧索引的 fixed 仍为 450，增量归入 external，17 → 20。没有写入共享索引，累计数包含工具和历史线索。

离线核查只能验证已保存资料间的一致性。公开 GitHub API 初采已按提交、作者、树、文件摘要及许可署名核对。可选 `python -B -X utf8 source.py --check` 重新发起约 20 次匿名只读请求并与本地摘要比对，受网络及匿名配额约束。无需凭证，脚本不存上游正文。人工仍需打开行链接核对语义。
