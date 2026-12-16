# 第 12 轮 J 批 · 第一项选择方向

2026-12-15 内部演练。工作树 HEAD 为 d82e151。运行时入口 [index.mjs](index.mjs)，证据与误伤见 [results.json](results.json) 和 [148 条复读记录](examples.tsv)。

## 接入结论

**把调度列为独立可选方向。** 3,341 款中只有 22 款具备派工证据。8 款有直接分派与约束，仍只足以说明局部。14 款需要作者确认。原有空槽中仅 3 款得到候选，全部需确认，没有新增可直接宣称对上主要选择的作品。

本目录不排序、不写用户选择、不修改工作台。03:39 只读核对并行接线时，工作台已展示全部 22 个调度候选。原首项有 7 项发生变化，其中 3 项原为空，**4 项挤掉了已有首选**。当前生产目录的综合排序会优先放行通过项，仅调低排名不足以保证旧顺序。建议由总控先照原逻辑生成已有列表，再给调度单独做同样审核并追加到列表末尾。已有选择始终按原键解析。需要补答时保留作者决定，不能把作者回答变成原作证据。

| 当时已有首选被挤到后面的记录 | 原首项 | 调度变体 |
|---|---|---|
| console-hyrule-warriors-age-of-calamity | tactics.sweep | sweep |
| console-age-of-empires-4 | workshop.sweep | switch |
| west-warcraft | settle.switch | switch |
| west-starcraft | tactics.sweep | switch |

这张表仅供重现排序变化。提取器没有按编号、题名或系列分支。实时差异以 `node library/role-match/report.mjs --integration` 末表为准。若总控已经调整，历史观察保留不回填。

## 两个接口

```js
import { dispatchFor, scopeFor } from '../../library/role-match/index.mjs'

const options = dispatchFor(record)
const choice = offer(row, 0, selected)
const { kind, why, loss } = scopeFor(row, choice)
```

- `dispatchFor` 取百科原始记录，返回零或一项。候选按 mechanism 的字段给出 engine、pattern、confidence、cues、origin、rule、label、reason、limit、witness 和 archive 或 store。保留 extractor 为 mechanism，现有审核才能将 partial 限制为 confirm。没有预设 key、rank 或强行通过的 proof。工作台在已有包装函数中补 key、mode、source，中文商店来源应附 `?l=schinese`。
- `scopeFor` 接受工作台行或原始记录，以及**当前实际候选**。推荐传 offer 返回的对象。也支持行内有效候选键及 @、? 的改编键。传空返回 none，不自动回到首位。补答键的有效性仍由 offer 负责。先由工作台校验作者可选的引擎，再展示改编性质。界面与导出都可直接使用 why 和 loss。
- 建议文案分别为 core「主要选择相近」、part「只借其中一步」、analogy「改编方向，待确认」、custom「由你指定」、none「缺少选择」。core 的含义限定在一项主要决策，不涵盖整体还原。旧有 confirm 不升为已核实。拒绝项和不支持的变体返回 none。多人、大世界、拟真物理与实时指挥是需要说明的舍弃项，文本提及可能只在可选模式，未发现也不承诺支持。
- 对三种调度，sweep 重点核查不同任务的优先级、时限或召回，switch 核查人员和生产工序间的分配，pulse 同时要求周期、预告与调配时机。原作用人分工与两艇三线的具体规则分开说明。参考样本未见直接支持周期调度的资料，pulse 仅以合成输入验证，可由作者自定。没有用天气题材充数。

| 调度变体 | strong 且范围为 part | partial 且范围为 analogy |
|---|---:|---:|
| sweep | 1 | 9 |
| switch | 7 | 5 |
| pulse | 0 | 0 |

22 项里，先前通过的 16 项含 6 强、10 弱，先前需确认的 3 项含 2 强、1 弱。3 个原空槽的材料分别只证实有限暂停下的分派、危机中的船员调配、派员完成专门任务。最后一项的先后顺序与召回证据较弱。

## 来源与可核性

- 仅用 live-catalog 的 genre、play、summary 及本地现有公开商店资料。校验 appid、语言、规范化名称或别名和名称加换行加简述加换行加正文的 SHA-256。2,932 份英文、2,913 份中文通过，47 份英文和 66 份中文被拒。按作品去重 2,934 款，余 407 款仅查百科。中英文相同商品只取最佳单条证据，不累加票数。22 个调度候选中百科 9、中文商店 7、英文商店 6。
- archive 指向 summary。store 的 lang 对应本机 `.local/semantics/<lang>-<appid>.json`，将 summary、单个换行、description 拼接后按 UTF-16 取证。at、size 标明上下文，witness.actionAt、actionSize 给出其中的动作关系，均从同一字段的开头计。store.digest 绑定这份语言版本。未交付原文、截图、远程脚本或网络请求。
- 浏览器只导入本目录、现有档案指纹和只读百科。工作台行缺失原摘要时用记录键、类型与标签关联百科。指纹仅用于拒绝错配，动作判读不接收标题、编号、系列或历史判词。没有从运行时反向导入工作台，统计、样本、测试和构建脚本都不在运行时依赖中。
- 规则先要求动作和结果在同一句内有不同位置，核对控制者、主要位置、可选活动与竞争主线。强动作只能说明动作证据充分。严格层进一步处理守门与射门等反方向、类型名与真实动作差异及混合主线。部分信号仅证明局部动作，英文低频句式、跨句因果、无明确主语的句子容易漏报。没有使用之前的抽查答案或外部题库。

## 误伤和残余风险

封存的原 21 类、6,256 个首选和次选逐项复算，附 [按引擎分布](results.json)。原首选共有 2,349 项通过、700 项需确认、292 项缺失。严格层后为 23 个 core、687 个 part、2,339 个 analogy、292 个 none。215 个强通过首项中 7 个 core、144 个 part、64 个 analogy。这个口径十分保守，不能把进入 analogy 的 1,639 个已通过首项直接当错配，也不宜据此批量下架。建议先用作说明，保留作者选择。

独立随机源为 `zc12-J-role-intent-v1`。首轮覆盖全部 32 个 core，part 与 analogy 各从强通过和其他通过各抽 15，另取 10 个确认项、12 个次选、22 个调度候选和 12 个接近调度但未入选的对照。合计 148 票、145 款。材料隐藏编号、标题字段、规则结论及置信度，摘要内可能仍含专名。审查者为同一助手，先前做过开发调试，不能称为独立真人或留出评测。分层不等比例，不外推全库误差率。

| 初版说明 | 复读主要选择 C | 只支持局部 P | 材料不足或相反 A |
|---|---:|---:|---:|
| core | 24 | 7 | 1 |
| part | 8 | 16 | 7 |
| analogy | 2 | 18 | 31 |

- 初版将扑救与射门方向混淆，另有构筑与牌型、跳跃与战斗并重等情况。保留初判 [scope.json](scope.json)、抽样顺序 [cases.json](cases.json) 和原意见 [judgments.txt](judgments.txt)。严格层对全体旧候选仅下调 16 个，其中 8 个 core 到 part、1 个 core 到 analogy、7 个 part 到 analogy。
- 还是这批 114 个旧选项，收紧后 core 为 23 个 C，part 为 9 个 C、23 个 P、4 个 A，analogy 为 2 个 C、18 个 P、35 个 A。新增误伤为 1 个归位整理案例从主要变成局部。**修订使用了本批暴露出的通用问题，同批复算不能作为新盲审成绩。** 仍有 11 个实读主要决策被低估，4 个局部判断仅从呈现片段看证据不足，优先继续独立校验。
- 调度复读中 Y 表示能找到玩家分派任务，U 表示具体调配权或改派条件不够明确，N 表示未支持。8 强全为 Y，14 弱为 10 Y、4 U。12 个对照为 1 Y、3 U、8 N，漏掉的典型是明确让伙伴留在不同工位但没使用常见派工动词。真实多人协商、预排上场顺序、自动出手都不能当成独立派工。
- 演练只核对文本、代码契约和本地候选，不代表界面或离线导出已经实机验收，更不能计入真人满意度。

## 本地重验

在项目根目录运行。第一行比较封存候选、原判、修订与 10 个测试，无需英文或中文原文。第二行另核对现有本机商店缓存、全库证据偏移和实际工作台。第三行可在本地终端核对指定票号的简短上下文。均不修改交付文件。

```powershell
node library/role-match/verify.mjs
node library/role-match/verify.mjs --source --integration
node library/role-match/audit.mjs --read 115 120
```

在 Node v24.16.0 已通过 10 项测试和全部复算。若工作台另加玩法或改动旧候选，使用第一行复查冻结口径，用 `node library/role-match/report.mjs --integration` 查看当前差异。工程内其它文件与已有审查材料未改动。
