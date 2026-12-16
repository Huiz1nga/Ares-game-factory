# 第十八轮 · 潮灯渡口

07 开源研究组，2026-12-15。仅内部演练。

[断网单文件](./index.html) · [本机直接玩](http://127.0.0.1:47361/research/opensource/choices18/lab.html) · [同键对照](http://127.0.0.1:47361/research/opensource/choices18/lab.html?case=compare) · [作者验收数据](./fusion.json)

**给创作者的一句话**　让玩家答应一件事时，同时得到一项权利、占住一份资源。后面的路线要用这两笔账来判断能不能走，走到最后还要兑现承诺。

在“同键对照”中点左右任一动作，两船会从各自列出的准备过程到达同一决策点，再收到相同的四帧输入。也可以用方向键定位、空格执行。点“接手”继续其中一船，点“撤一步”改先前决定。只带走 index.html 即可离线玩。使用已有站点时请走 lab.html 和同目录 lab.js，适配站点对内嵌脚本的限制。

## 两组同键反转

这里的“同键”指比较点起完全相同的方向、松开、确认、松开。前史有意改变，全部前史也通过正常动作产生。[完整帧序列、执行前后状态与仍可做的动作](./verification.json)可复算。

| 场景 | 共同条件 | A 的前史 | B 的前史 | 同按左再确认 |
|---|---|---|---|---|
| 乘客改变通行权 | 都有 3 格电、已记潮纹，准备选择航线 | 守灯人同行，预留 1 格 | 花客同行，不用留电 | A 穿灯闸耗 1 格，余 2 格。B 无通行权，仍有 3 格，停在原步骤 |
| 记忆改变靠岸方式 | 都载守灯人、都穿过灯闸、都余 2 格，预留 1 格 | 记潮后走闸，3 − 1 = 2 | 充电后走闸，3 + 1 − 2 = 2 | A 循潮靠岸，点灯结算后余 1 格。B 没记潮纹，动作未执行，可改用引灯 |

**反向检查**　第一组改按右边绕沙洲，A 的可用量只有 2 格，付不起 3 格船费，B 恰好付得起。第二组改用右边的引灯，两船都能送达。锁定时仍能看见原来的行动与理由，不会把下一项移到同一方向。一次被拦下不表示整局无解。

**补给反例**　同送守灯人、同选充电、同按右绕行。起步 4 格的一船耗完 3 格航费后还剩 2 格，够开引灯并兑现点灯。起步 3 格的一船只剩预留的 1 格。两船都能出发，后一船在到达后没有合法靠岸方式，明确判负。出发前有警告，撤一步改穿灯闸再开引灯即可送达。

## 怎样给用户做融合

| 用户要的组合 | 共同改变的状态 | 制作时给玩家看的依据 | 拆掉机制时应出现的反例 |
|---|---|---|---|
| 剧情 + 经营调度 | 同行者决定通行权和预留量。可用电 = 总电 − 预留 | 先显示可用、锁定格数与通行权，再确认派船 | 只给通行权却不预留，守灯人也能绕行，第一组右键失去差异 |
| 调查 + 路线探索 | 观潮写入行程记录，穿闸时省电，靠岸时再读是否观测过 | 当场告知省电，下一个路口保留“没记潮纹”的解释 | 只保存余额会使第二组两条路线完全相同 |
| 改低难度 | 只加 1 格起步电，不动其余消耗 | 预告航程结束时是否还剩够用的电 | 末段会失败的分支消失。若要保留路线取舍，优先增加提示或允许撤步 |

[制作单小表](./fusion.json) 的四行分别核验通行、留电、历史和补给。每行给出开局数值、完整前缀、相同方向的四帧输入、执行结果、余电、预留和下一步可用动作。例子里的左右位置固定，方向和确认映射参照现有 story 的五键含义。可以把它接到故事选择与派工预览之间，在确认前检查动作身份和条件，在确认后同时更新库存与历史。这里没有运行或修改任何生产组件，尚未验证已有配方自动组合、运行时的确认缓冲或跨设备存档。

### 本地规则与测法

- 独立原创规则均在 [model.mjs](./model.mjs)。3 格起步，守灯人上船时留 1 格，送达时才扣这 1 格。充电 +1 与记潮二选一。灯闸只允许守灯人通过，记过潮耗 1 格，否则 2 格。沙洲固定 3 格。循潮要求历史中有记潮，耗电 0。引灯需 1 格可用电。每次有效选择只结算一次。
- `session([],3)` 从空历史开始。`step(input)` 读取 left/right/up/down/action 布尔值，按下沿执行，左右同按不动。上等同左，下等同右。`read()` 给出状态副本和当前选项。撤步从已成功的动作前缀重算。身份和版本校验只适用本局内的动作票据，不承担跨进程鉴权或存档迁移。
- [verify.mjs](./verify.mjs) 按动作前缀另算一份库存，枚举所有有效选择，在每个中间节点也试被拦分支，核对被拦时不扣电、不推进、仍能选另一侧。测试还覆盖按住确认 60 次、撤步后旧票据失效、历史回退和从初始按键复演四行验收数据，不给场景注入胜利。
- 默认 3 格下共 17 个历史节点，5 条送达路径、1 条失败路径、6 处被拦尝试，唯一失败在出发前即给出警告。起步 4 格下共 21 个节点，8 条送达路径、无失败路径、6 处被拦尝试。按已执行动作的不同前缀计数，重复试按、撤销循环不扩展为新路径。路径数不表示用户成功率。

## 公开实现与证据

仅参考下列机制。没有执行上游代码或迁入剧情、文字、美术、音频、场景、角色及依赖。网页的图形使用自绘内联 SVG。通行证、预留、船电和四步航行均为本地设计。

1. [BubblyBytes/qnce-engine 固定提交](https://github.com/BubblyBytes/qnce-engine/commit/0b46f1c4518e7a68033687777f6df301cdc65d8a)。提交账户 ByteSower，[MIT 原文](https://github.com/BubblyBytes/qnce-engine/blob/0b46f1c4518e7a68033687777f6df301cdc65d8a/LICENSE#L1-L21)同样署名 ByteSower。只查叙事引擎、演示条件和测试，第三方包、样例故事与媒体不纳入复用。
   - [示例条件 121–136](https://github.com/BubblyBytes/qnce-engine/blob/0b46f1c4518e7a68033687777f6df301cdc65d8a/src/engine/demo-story.ts#L121-L136) 有两种关系。知识计数至少 2 或已有相应历史标志即可满足一项。另一项要求好奇和勇气两个计数都至少 1。[前段赋值](https://github.com/BubblyBytes/qnce-engine/blob/0b46f1c4518e7a68033687777f6df301cdc65d8a/src/engine/demo-story.ts#L35-L40)和[上游条件测试](https://github.com/BubblyBytes/qnce-engine/blob/0b46f1c4518e7a68033687777f6df301cdc65d8a/tests/conditional-choices.test.ts#L256-L274)可对读。这些是无量纲计数和布尔条件。未验证示例所有节点可达。
   - [当前可选表](https://github.com/BubblyBytes/qnce-engine/blob/0b46f1c4518e7a68033687777f6df301cdc65d8a/src/engine/core.ts#L489-L499)、[条件过滤](https://github.com/BubblyBytes/qnce-engine/blob/0b46f1c4518e7a68033687777f6df301cdc65d8a/src/engine/core.ts#L515-L527)与[选择下标检查](https://github.com/BubblyBytes/qnce-engine/blob/0b46f1c4518e7a68033687777f6df301cdc65d8a/src/engine/core.ts#L568-L586)给出判定时机。有效下标从 0 到当前表长度减 1。若可选表被压缩，单查范围不能保证相同方向仍指向同一动作。本地额外固定左右格，确认时重新查动作、版本和当前库存。
2. [textadventures/squiffy 固定提交](https://github.com/textadventures/squiffy/commit/f573e4785b2880760dc390919a3412e3fe69c7e6)。提交账户 alexwarren，[MIT 原文](https://github.com/textadventures/squiffy/blob/f573e4785b2880760dc390919a3412e3fe69c7e6/LICENSE#L1-L22)署名 Alex Warren、textadventures.co.uk 和贡献者。只考查运行时、测试与教学条件，不推定站点资源、插件或示例故事的单独授权。
   - [记录访问](https://github.com/textadventures/squiffy/blob/f573e4785b2880760dc390919a3412e3fe69c7e6/runtime/src/state.ts#L270-L292)、[读取次数及距离上次访问的回合数](https://github.com/textadventures/squiffy/blob/f573e4785b2880760dc390919a3412e3fe69c7e6/runtime/src/state.ts#L295-L312)与[条件助手](https://github.com/textadventures/squiffy/blob/f573e4785b2880760dc390919a3412e3fe69c7e6/runtime/src/textProcessor.ts#L210-L212)区分是否见过、访问次数和回合。未见为 0 次，旧数据只有见过标记时按 1 次处理。[教学例的设置](https://github.com/textadventures/squiffy/blob/f573e4785b2880760dc390919a3412e3fe69c7e6/site/src/tutorial/4-conditions.squiffy#L19)和[稍后的条件分支](https://github.com/textadventures/squiffy/blob/f573e4785b2880760dc390919a3412e3fe69c7e6/site/src/tutorial/4-conditions.squiffy#L30-L33)对照了先存再读。本地只需一次记潮标志，不用真实时间或累计次数。
   - [链接激活](https://github.com/textadventures/squiffy/blob/f573e4785b2880760dc390919a3412e3fe69c7e6/runtime/src/linkStates.ts#L21-L25)检查是否禁用及所在段落。[离开时的测试](https://github.com/textadventures/squiffy/blob/f573e4785b2880760dc390919a3412e3fe69c7e6/runtime/src/linkStates.test.ts#L68-L89)和[退回后的测试](https://github.com/textadventures/squiffy/blob/f573e4785b2880760dc390919a3412e3fe69c7e6/runtime/src/linkStates.test.ts#L96-L106)给出焦点边界。上游测试只做文本核查。本页让当前锁定项仍可查看原因，旧一步的动作不能继续执行。
3. [Unity Behavior 1.0.3 · Conditional Branch](https://docs.unity.cn/Packages/com.unity.behavior@1.0/manual/conditional-node.html) 的多条件表区分任意为真与全部为真。判断能走灯闸要求同行者和可用电同时满足，不能将二者写成任一个。[Epic UE 5.9 · Gameplay Tag Queries](https://dev.epicgames.com/documentation/unreal-engine/using-gameplay-tags-in-unreal-engine?lang=en-US) 说明全部匹配和无匹配在空标签查询时可能为真。制作时应把必需的通行证直接列成明确条件，缺配置时不要默认放行。两份文档仅供规则对照，未运行 Unity 或 UE，不作为软件许可或游戏项目计数。

### 去重、证据强度与未核项

[候选清单](./candidates.json) · [可选补丁](./records.json) · [首轮固定文件凭据](./proof.json)

- 按小写 owner/repo 读取本地 complete 目录和 transfer-controls、decision-inputs15、causal-replay16、roster17 四个旧补丁。用旧查询接口在内存预览，去重 477 → 479 仓，513 → 517 条。外部补丁仓 12 → 14，旧 fixed 字段维持 450。新增两套都是工具和例程，**可运行游戏模板新增 0 个**。正式索引未变，未按代码谱系追查全部派生仓。
- 两份 GitHub 公开提交共 10 个文本文件、24 个固定行链接，包含 2 份许可。核对提交账户、树与文件位置，依次校验文件字节数、Git blob SHA-1 和独立 SHA-256。所有上游正文仅在内存读取。离线核对保存的摘要和链接范围，不能重新证明远端内容。
- X 未核到能连回作者原仓的原帖，采信 0 条。筛查的其他 8 项保留为许可、实现或关联待核，另 1 项旧库重复。Narrat 提交页、Dialogos 许可读取及 Godot 候选网络失败后已隔离，未以页面标签或二手摘要补齐。旧轮隔离项目未重试。

## 复验

在 PowerShell 运行。前两条 Node 命令不联网。Edge 的服务复验只读取已有本机站点下本目录的样例，不启动服务。省略 `--service` 时仅测离线文件。

```powershell
Set-Location -LiteralPath './research/opensource/choices18'
node build.mjs --check
node verify.mjs
python -B -X utf8 edge.py --service
```

可选联网复核为 `python -B -X utf8 source.py --check`，只读两套已核仓的固定提交、文件树及指定文本，共 14 次公开 API 请求。脚本无凭据、不执行正文、不覆盖凭据。此次已完成取证，未额外跑第二遍联网检查。

本机 Node 24.16.0、桌面 Edge 159.0.4402.55 无头测试通过。服务版 HTML 与 JS 均返回 200 且内容与落盘一致。已核键盘、合成按钮点击、锁定不扣、两船同步、撤回重选和界面无横向溢出。

[单文件直接打开](./direct.png) · [本机站点直达](./service.png) · [1110](./desktop.png) · [701](./middle.png) · [390](./mobile.png) · [320](./small.png) · [服务版 1030](./web.png) · [服务版 320](./web-small.png)

带绿色检查条的离线图使用本地 iframe 的 srcdoc 载入完整单文件，核对没有子资源请求。站点图在同源测试页内载入 lab.html，仅加载本地 lab.js。宽度是 CSS 像素，不能代表真机触控、不同浏览器性能、真人偏好或审美验收。未发布、未接线、未提交。
