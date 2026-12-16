# 交叉印证与推理排除 · 第 12 轮 M 批

## 接入

`library/cross-evidence/index.mjs` 导出 `deduceFor(record)`。传入 `library/live-catalog.mjs` 的原始记录，返回候选数组。无已核实依据、记录绑定失效或传入仅含标签的简档时返回空数组。入口只加载静态定位表和档案绑定函数，浏览器端无文件访问、联网或第三方依赖。总控负责调用和显示，未更改运行时、库记录或默认资格。

```js
import {deduceFor} from './library/cross-evidence/index.mjs'
import {records} from './library/live-catalog.mjs'
const candidates = records.flatMap(deduceFor)
```

与 `dispatchFor` 对齐，包括 `engine / pattern / confidence / extractor / cues / origin / rule / reason / label / limit / witness / store`。`rule` 为 `deduce.switch` 等，`store.evidence[0].code` 为 `deduce-switch` 等。每次返回独立副本。`strong` 只说明有直接的推理决策依据。原作是否采用邮车、扣形或纹数不可从这些介绍推出。`partial` 建议留给作者确认。

## 本地公开资料复算

|项目|英文|简中|
|---|---:|---:|
|身份、语种和摘要校验通过|2932|2913|
|本地有文件但未通过校验|47|66|
|缺本地快照或无有效 Steam 编号|362|362|
|命中句次|1|6|
|去重后采用|1|5|

全库 3341 条，至少一份有效正文 2934 条，两种语言都有效 2911 条。7 处命中有 1 处摘要与正文重复。逐条复查后保留 6 个作品的 6 个候选，均为 `deduce.switch`，占全库 0.18%。其中 2 强、4 部分。没有把同一玩法两种译文算成独立线索，没有把重复段落计为多份证据。只使用本机现有快照，未下载补充材料。

|匿名核对结果|条数|证据能支持的动作|保留边界|
|---|---:|---|---|
|强|2|对照多方发言辨谎，或结合话语与生活痕迹找出说谎者|借用排除不符对象的判断，未复现角色辩论和社交系统|
|部分|1|把散落信息与名册、地图互证，推断案情|未明确逐项划除|
|部分|1|多份文件交叉匹配外貌|没有逐项排除的直接依据|
|部分|1|对照多种线索核实任务是否完成|原作是核验，改为筛站需要作者取舍|
|部分|1|指出文档之间的矛盾|冲突可核实，原文未明确用两步筛掉候选|

`deduce.sweep` 和 `deduce.pulse` 在此语料中均为 0。前者要求两个不同时间条件、时间限制和核查结果，后者要求有向承接、连续多步和推得端点。按时间叙事、跟随轨迹、拼凑背景和一般分析未补作两类命中。单独搜集、侦探身份、解谜标签、同一件物证的重复提及、场景装饰、可选支线、他人或系统代做均有拒绝测试。

## 核验与复建

在项目根目录执行。默认第一条仅校验，最后一条才更新静态表。

```powershell
node library/cross-evidence/build.mjs
node --test library/cross-evidence/tests/*.test.mjs
node library/cross-evidence/build.mjs --write
```

- `build.mjs` 复用 `library/role-match/source.mjs` 已有本机核验。有效文件须匹配整数 Steam 编号、规范化商品名或别名、语种及 `SHA-256(name + '\n' + summary + '\n' + description)`。`stamp` 只用于拒绝过期档案，识别器只接收正文字符串。`build.json` 保留语料、识别器与定位表的 SHA-256。校验需要同版本本机快照，语料变化会提示差异。
- `proofs.mjs` 只保存绑定、摘要散列、结构及偏移，不带商店原文。对已核实快照取 `text = summary + '\n' + description`。`store.evidence[0]` 的 `at,size` 是该文本中完整判据句的 UTF-16 起点和长度。`witness.actionAt/actionSize`、`witness.inputs`、`witness.result` 同为绝对位置。`grouped=true` 表示复数词组或相互指代，需连同所在句核查。缺少复数或互指依据的单一材料不纳入。
- 32 个 Node 测试通过。语法覆盖 19 个中英文构造正例、84 个干扰反例及跨句隔离。定位回放逐条比对动作、输入、结果、身份、摘要、错误语种和返回值隔离。正式 `production/forge/deduce/index.mjs` 通过公开 `step / snapshot` 完成 3 路线 × 3 难度 × 6 种子共 54 局，每局目标 3，静置 600 帧不计分，跳过证明不能得分，按对应策略均零错误完成。
- 这是离线规则核查和内部合成回放，未做前端集成、真人或保留集评估。句内规则会漏掉跨段解释、隐含主语、未显式标明数量和不同译文分别说明前因后果的情形。语种只表示快照字段。没有从样本数推断全库召回率或作品主玩法覆盖率。
