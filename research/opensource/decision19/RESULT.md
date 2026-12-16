# 第十九轮 · 改一帧，走两路

07 组 · 2026-12-15 · 内部合成演练

[试玩轮换球场](http://127.0.0.1:47361/research/opensource/decision19/index.html) · [试玩节奏长音](http://127.0.0.1:47361/research/opensource/decision19/index.html?engine=pulse) · [比较器](./index.mjs) · [实测记录](./verification.json)

**给创作者的判断**　轮换里第 32 帧出现操作反馈，第 64 帧改变下一轮能派谁，第 148 帧才扣心。把第二个时刻展示给玩家，比只看最后的比分更容易解释为什么要提前换人。长音则适合做反例，松早一帧会丢掉一次命中，多按一帧仍可得到相同结算。

### 亲手试一次

1. 点“重看分歧”，从改键之前开始看。两个画面都由本地实际组件绘制。点改按键、确认分歧、资源差等按钮可回到关键帧。
2. 在轮换中拖到第 32 帧，点“选用当前帧”。在 B 上点“右”，再点“确认分歧”与“资源差”。取消“右”即可恢复完全相同。改成“上”会看到有输入差、没有观测结果差。
3. 在长音中切换“早松一帧”和“多按一帧”。第一次 B 真丢了一颗心。第二次在第 190 帧暂停，A 已命中、B 仍在按，但第 191 帧 B 也命中。看单张画面会误判。
4. 在“保留这两段按键”内选取 JSON。更换编辑帧会撤销上一次编辑，避免叠加多个原因。页面不写回作品，不自动保存。

与 choices18 的规则样例分开。本次固定游戏和配置，真正重跑两段手柄输入。轮换、长音接入试玩页。驾驶作为额外数值反例，仅通过脚本查看。没有复制本机引擎到本目录。网页使用现有站点的相对模块导入，需要本机站点与原组件，不能单拷 index.html 后双击。比较器自身是无依赖 ES 模块。

## 证据与失败项

| 片段 | 唯一改动 | 最先看见 | 后果或反例 |
|---|---|---|---|
| [轮换，种子 226](./roster.inputs.json) | 第 32 帧 B 多按右 | 32 帧选中项不同。64 帧两边均 1 分、3 心，只有 B 下轮要换防 | 148 帧 A 为 2 分 3 心，B 为 1 分 2 心。182 帧片段完毕，两局仍在进行 |
| 轮换延后 | 将 B 的唯一改动放在第 78 帧 | 第一轮同分且轮休相同 | 148 帧才出现结果差。若第一组只观察到 63 帧，最多只能称选中了不同的人 |
| [长音，种子 801](./pulse.inputs.json) | A 第 190 帧松开，B 在 189 帧松，只有 189 帧的确认键不同 | 189 帧 B 已失误，190 帧 A 才结算。分歧发生和能确认分歧相差一步 | 第二个长音两边相同。290 帧末 A 为 1 分 3 心，B 为 0 分 2 心。若只给前 189 帧，返回待观察 |
| 长音延后 | B 只在 190 帧多按一次 | 190 帧 A 先命中 | 两次结果序列相同，记为仅时序变化。单加左键则观察项未变 |
| 驾驶，种子 808 | B 只在第 10 帧右转，其余均松开 | 两车偏移差到第 29 帧才超过实验阈值 0.05 米。B、A 分别在 139、141 帧离路 | B、A 分别在 216、218 帧失利，均 0 分。离路与失利顺序相同，保留 2 步时差，不声称改写胜负 |

真实组件入口为[轮换](../../../production/forge/roster/index.mjs#L50-L93)、[节奏](../../../production/forge/pulse/index.mjs#L92-L141)和[驾驶](../../../production/forge/drive/index.mjs#L67-L106)。[片段生成](./examples.mjs)根据公开的本轮与下轮候选、首个音符及容错窗排按键。没有修改场景内部状态，复演也不查任何题库。两段固定输入使用完全相同的后续按键。长音早松的差距是 1 个固定步，约 16.67 毫秒，与设备实际延迟无关。

**覆盖范围**　同一构造规则在轮换和节奏上，分别用种子 1、2、3、4、5、6、9999，三种手感、三档难度，共 126 对。默认改键均得到片段末 A 多 1 分且多 1 心。这个网格只覆盖 sweep、目标 3，世界分别固定 alpine、neon，不能外推为任意种子、题目、玩法或真人选择的分布。驾驶仅做一组时间反例。组件版本以验证文件中 LF 归一化的 SHA-256 为准。

## 在其他流程中使用

在本目录内可按以下形式运行。两段输入可直接使用普通布尔对象数组、0 至 31 的整数数组或 Uint8Array。位值依次为左 1、右 2、上 4、下 8、确认 16。第零帧是初态，数组第零项作用于第 1 个模拟步，每步固定 1/60 秒。

```js
import { readFileSync } from 'node:fs'
import { compareInputs, compareTapes } from './index.mjs'
import { createScene } from '../../../production/forge/roster/index.mjs'

const { left, right } = JSON.parse(readFileSync('roster.inputs.json', 'utf8'))
const result = compareTapes(createScene, left, right)
console.log(result.firstInput, result.firstOutcome, result.firstCostAligned)

const sameConfig = compareInputs(createScene, left.config, left.frames, right.frames)
console.log(sameConfig.state, sameConfig.final)
```

- 有原录制元数据时用 `compareTapes`。每侧必填 `{config,hz:60,startTick:0,frames}`。不等长、不同起点、不同配置或种子、非法按钮、变步长会被拒绝。上限每段 18,000 帧。无元数据用 `compareInputs` 时，两边只用调用方给的同一配置从头重算，无法追认原始录制环境。
- 按 A、B、B、A 各自新建场景。第零步、每一步的观察字段和操作反馈必须严格复现。相同输入前缀若已不同，或复演不一致，标记 `unstable`。观察不到的隐状态、外部计时或场景自身随机性仍需组件作者排查。已终局的场景保持终态，不额外推进。
- `firstInput` 记录首个不同的按键帧。`firstResponse` 是选中项、长音按住等反馈。`firstAligned` 是同一时刻第一次出现公开结果值差。`firstCostAligned` 是同一时刻的心数或失误差，可能是暂时的。单看这两个值不能下结论。
- 分别去掉重复的结果状态，按发生顺序比较两侧结算。首个不同结果见 `firstOutcome`，其中 `tick` 是较早发生的一侧，`verifiedAt` 是两边都已经观察到该次结果的帧，`aTick` 与 `bTick` 分列。界面“确认分歧”落在 verifiedAt。序列不同为 `outcome`，末尾是否仍不同另看 `final.fields`。同序列仅时间不同为 `timing-only`，序列一边只有多出来的尾部为 `pending`。余下分别为 `response-only`、`no-effect`、`identical`。早到本身就是玩法目标时，应增加真实的达标或超时判定，不能把时间差一概判作无意义。
- `singleEdit` 只在全段恰好一个键位的一帧变化时为真。多帧变化时，再用 B 的第一处不同帧替换 A 的同一帧，保留 A 后续原输入，独立复演两次，存入 `firstFrameOnly`。反例是第 1 帧加一个无用的上键、第 32 帧再改右键。总结果有差，首帧单独改则无差。仅证明该帧在 A 后续下是否足够，不推断所有改动的唯一原因。
- 未配置的引擎默认仅比较 `status` 与 `score`。可用末参 `{extra:[{key:'offRoad',unit:'布尔'},{key:'offset',kind:'response',unit:'米',epsilon:0.05}]}` 增加离散结果及连续反馈。只接受公开数值或布尔字段，名称、单位和容差要由接入者核定。时间、种子、输入回显与提示等已知字段拒绝加入。不要将每帧跳变的坐标或计时代理量当结算。比较只针对声明的字段，不代表整幅画面或整局状态等价。

## 上游依据

[研究补丁](./records.json) · [原提交与文件摘要](./proof.json) · [文档和 X 检索范围](./sources.json)

| 来源和许可 | 可定位的原关系 | 本次独立应用 |
|---|---|---|
| [jfmherokiller/godot-demo-recorder](https://github.com/jfmherokiller/godot-demo-recorder/commit/e2a342167bdf783df47413f49b0c05707df20c40)，提交和 [MIT](https://github.com/jfmherokiller/godot-demo-recorder/blob/e2a342167bdf783df47413f49b0c05707df20c40/LICENSE#L1-L21) 署名 jfmherokiller。[插件许可](https://github.com/jfmherokiller/godot-demo-recorder/blob/e2a342167bdf783df47413f49b0c05707df20c40/addons/demo_recorder/LICENSE#L1-L21)与根许可同一 blob | [同步检查](https://github.com/jfmherokiller/godot-demo-recorder/blob/e2a342167bdf783df47413f49b0c05707df20c40/addons/demo_recorder/demo_recorder.gd#L569-L579)记录首次发现摘要不同的物理步。[采样输出](https://github.com/jfmherokiller/godot-demo-recorder/blob/e2a342167bdf783df47413f49b0c05707df20c40/addons/demo_recorder/demo_recorder.gd#L720-L729)区分按键和观察值。[摘要](https://github.com/jfmherokiller/godot-demo-recorder/blob/e2a342167bdf783df47413f49b0c05707df20c40/addons/demo_recorder/watch_list.gd#L50-L64)为 32 位，[浮点转文本](https://github.com/jfmherokiller/godot-demo-recorder/blob/e2a342167bdf783df47413f49b0c05707df20c40/addons/demo_recorder/watch_list.gd#L67-L75)保留至多 6 位小数 | 早于首个采样点的变化无法由稀疏记录精确定位。本次每步按白名单核值，不执行上游表达式 |
| [cosgunhalil/Tickwise](https://github.com/cosgunhalil/Tickwise/commit/2d26c06416cc90357c43c454a1209cdd496269f1)，提交账户 cosgunhalil，MIT 署名 Halil Coşgun。[工作区声明](https://github.com/cosgunhalil/Tickwise/blob/2d26c06416cc90357c43c454a1209cdd496269f1/Cargo.toml#L10-L13)及[核心包](https://github.com/cosgunhalil/Tickwise/blob/2d26c06416cc90357c43c454a1209cdd496269f1/crates/tickwise/Cargo.toml#L1-L8)为 [MIT](https://github.com/cosgunhalil/Tickwise/blob/2d26c06416cc90357c43c454a1209cdd496269f1/LICENSE-MIT#L1-L21) 或 [Apache-2.0](https://github.com/cosgunhalil/Tickwise/blob/2d26c06416cc90357c43c454a1209cdd496269f1/LICENSE-APACHE#L1-L13) | [按步配对](https://github.com/cosgunhalil/Tickwise/blob/2d26c06416cc90357c43c454a1209cdd496269f1/crates/tickwise/src/diff.rs#L435-L460)列出单侧缺失步，没有共同步时报错。[浮点策略](https://github.com/cosgunhalil/Tickwise/blob/2d26c06416cc90357c43c454a1209cdd496269f1/crates/tickwise/src/diff.rs#L103-L119)的 f32、f64 默认绝对阈值为 1e−5、1e−12，[f32 判定](https://github.com/cosgunhalil/Tickwise/blob/2d26c06416cc90357c43c454a1209cdd496269f1/crates/tickwise/src/diff.rs#L291-L301)将有限且不超过阈值的差单列 | 本次严格等长。离散值精确比较，驾驶 0.05 米是本地试验选择，无真人感知阈值证据 |
| [Lacaedemon/sparta](https://github.com/Lacaedemon/sparta/commit/5b00745326e1ada97a49de44b09399abe9a88b41)，提交账户 dem-extra1，[MIT](https://github.com/Lacaedemon/sparta/blob/5b00745326e1ada97a49de44b09399abe9a88b41/LICENSE#L1-L21)署名 Douglas Ezra Morrison 及贡献者。[资源另行授权](https://github.com/Lacaedemon/sparta/blob/5b00745326e1ada97a49de44b09399abe9a88b41/README.md#L203-L211) | [倍率轨](https://github.com/Lacaedemon/sparta/blob/5b00745326e1ada97a49de44b09399abe9a88b41/scripts/ReplayTimeScaleTrack.gd#L13-L19)以 1.0 倍为初始基准，近似相同不再追加。[缓存默认值](https://github.com/Lacaedemon/sparta/blob/5b00745326e1ada97a49de44b09399abe9a88b41/scripts/ReplaySnapshotCache.gd#L18-L31)为间隔 300 步、最多 20 份。[拖回停点](https://github.com/Lacaedemon/sparta/blob/5b00745326e1ada97a49de44b09399abe9a88b41/scripts/ReplaySnapshotCache.gd#L84-L92)选不晚于目标的最近快照 | 本次片段短，退回或改键直接从零重演。刷新只控制展示进度。没有使用该项目的内容和资源 |
 
[Unity Input System 1.4.3 的逐帧回放说明](https://docs.unity3d.com/ja/Packages/com.unity.inputsystem%401.4/api/UnityEngine.InputSystem.LowLevel.InputEventTrace.ReplayController.html)指出，按帧播放需要帧标记，缺标记时事件会集中到第一帧。本页显式保留松键空帧。[Epic UE 5.9 回放说明](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-the-replay-system-in-unreal-engine)描述了由 DemoNetDriver 将复制数据交给记录流的方式。能播放历史画面不能直接证明能替换输入重演，因此本工具要求可重新创建的场景。两份官方说明未作为新项目或可移植代码。X 中英文检索及按名称追索，未核到作者原帖与提交的可信关联，采信 0 条。

按小写 owner/repo 对照 complete 基础目录和 transfer-controls、decision-inputs15、causal-replay16、roster17、choices18 的公开补丁，内存预览为 479 → 482 仓、517 → 522 条。两项工具、一项游戏回放模块，新增可直接运行的上游游戏模板 0。未修改原库。先读许可和资源例外，再按固定提交、文件树与 blob 读取少量文本，校验 Git SHA-1、字节数及 SHA-256。13 份文本共 22 个去重行链接。仅留定位、摘要和抽象关系，不保存上游实现或素材，不执行第三方软件。

## 复验

```powershell
Set-Location -LiteralPath './research/opensource/decision19'
node --test index.test.mjs
node verify.mjs
python -B -X utf8 edge.py
```

Node 24.16.0 的 12 项测试通过。第二条 Node 命令用本地版本重新计算真实输入、126 对参数网格、资料排重和摘要，同时比对交付时证据。两条都无需联网。另有可选的 `python -B -X utf8 source.py --check` 对 3 份公开提交、目录和指定文本作 19 次匿名只读请求。已完成首次取证，未再次联网重跑整批。

[服务入口截图](./landing.png) · [桌面 1120](./desktop.png) · [390 宽长音失误](./mobile.png) · [320 宽时序反例](./small.png)

Edge 159.0.4402.55 无头桌面使用现有本机站点。自有页面和三份脚本均返回 HTTP 200，与磁盘正文一致。验证模拟点击、同帧画面比较、预设、单帧编辑、时间条、导出按键以及页面无横向溢出。宽度单位为 CSS 像素。没有实体手柄、手机触控、音频、帧率、真人体验或审美结论。没有更改生产入口或发布。
