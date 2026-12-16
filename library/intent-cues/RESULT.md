# T 批 · 公开玩法依据与可选改编

内部复验日期为 2026-12-15。生产库及既有配方保持原样。

## 本批对用户有何帮助

34 款中核到 11 款共 12 条行为依据，分布在 7 个抽样类别。5 款原本没有玩法首项，6 款的首项需要确认。5 款在已有英语派生事实表里没有记录，不能据此推断其以前没有商店简介。**严格计入新增改编方向的只有 3 款**，均须用户主动选用。现有引擎能演示其中的一步，对应原作的完整能力仍有缺口。

|来源与可核事实|向用户提供的局部改编|旧首项和演练结果|
|---|---|---|
|[足球经理27 开发团队](https://www.footballmanager.com/fm27/features/fm27-training-and-tactical-effectiveness) 训练发展要兼顾近期比赛|接受用冒险前的训练与休息代替比赛安排吗？缺赛程与战术。|空缺，经手选 `~quest.pulse` 后训练 5 次，升级 4 次|
|[拆迁 官网](https://www.teardowngame.com/) 改变障碍能开出通路|接受用顺序踏板切换通路吗？缺自由拆建。|空缺，经手选 `~logic.switch` 后门状态变动 5 次，点亮 5 处|
|[冲就完事模拟器2 发行页](https://www.playstation.com/en-us/games/powerwash-simulator-2/) 收集摆设装饰家园|只取摆放，并明确邻接计分属于新设计。缺清洁流程与长期家园。|空缺，经手选 `~collect.sweep` 后摆放 5 件|
|[掘地求狗 发行页](https://store.playstation.com/en-us/concept/10019454/) 找补给恢复、用工具越过地形|仅把恢复改为途中补灯油。工具过沟仍待问。|已有同族 `traverse.switch`，另试 `~traverse.sweep`，10 帧出现补充，未计新方向|
|[木筏求生 官网](https://raft-game.com/) 收材料、扩建|已能借采集和扩建。改为木料与仓库，材料开支来自组件设计。|已有 `workshop.sweep`，试验同键手选版，采集 14，等级 2，投入 10。只补证|

其余 6 款只问需求。可核依据分别是[跨职业组合能力](https://www.playstation.com/en-us/games/path-of-exile-2/)、[根据参与人数调整场景](https://bigwalk.game/faq/)、[猜词速度影响得分](https://drawandguess.com/)、[配置渔具和渔获](https://rf4game.com/about/)、[语音发音影响触发](https://www.gamespress.com/es/YAPYAP-Launches-on-Steam-February-3rd)、[改变倾斜参数观察季节变化](https://universesandbox.com/)。语音项的依据为公开发布稿，建议后续优先核对作者站。工坊缺少这些准确机制，不能仅凭相关类型套入其他组件。

**23 款尚无合格段落**，其中 10 款尝试打开了目标网页，3 款只查到了搜索线索，另 10 款未查。11 款有依据的也都需要确认。没有增加自动通过或新引擎。不能用本批估算全目录命中率，也未做真人验证。

## 复验及调用

从项目根目录运行，已在 Node 24.16.0 验证。默认离线仅读。

```powershell
node --test library/intent-cues/review.test.mjs
node library/intent-cues/reproduce.mjs
```

- 5 组测试覆盖 12 个合成正例、逐一移除三段证据的 36 例、30 条混淆反例、72 次前缀扰动、段落哈希和身份篡改以及真实 stdin。开发时发现“梦中情景”前缀误收 12 例，补入语境拦截后重跑。测试用于回归，不能当作独立精度。
- `reproduce.mjs` 从现行公开库重建抽样清单和旧键，发现漂移时停止。取目录中前两条适合画面和手感且与本条不重合的记录，不依赖预设。首项手选后验证 `custom/manual`、配方序列化和重读，使用组件自身公开驱动及快照以 60 Hz 演练到目标 5。五局均胜，复位与首帧一致，同等时长空输入均为 0 分。三个空缺示例在相同搭配下从 blocked 经手选变 ready。这个能力原本就能手选，增量仅是有依据的候选和边界说明。
- 加 `--write` 会更新本目录对应的 `.local/intent-cues/replay.json`，含 34 条状态、现有英文命中标签、配方、输入序列摘要及可观察变化。`.local/intent-cues/review.json` 是本批原段在内存复验的摘要。离线仅能复查结构、规则和工坊，不能还原网页原文。

```js
import {intentCues} from './library/intent-cues/index.mjs'
import {extract, describe} from './library/intent-cues/rules.mjs'

// record 取自 live-catalog，profile 取自同作品的 byId。两者均只读。
const prior = profile.available[0].map(x => x.key)
const {decision, items} = intentCues(record, prior)
for (const item of items) {
  // 用文本节点显示 fact、question、evidence.source 与 bridge?.omits。
  // 用户明确选取一项改编后，再用 bridge.pick 填入玩法槽，其他两槽保持原选。
  console.log(item.fact, item.question, item.comparison, item.bridge)
}
// 单段研究接口。输出仍需核主体、出处、版本和前后文。
const proposals = extract('Build a bridge to span the river.').map(hit=>describe(hit.code))
```

入口零网络、无顶层写入。公开清单按 `id + steamId + en + title` 全部一致绑定，规则只读正文。`comparison` 以当前玩法键区分 different、related、same、question，未传键时桥接项会标 unknown。`decision` 只有 confirm 或 needs_input，`auto` 恒为 false。`~` 代表作者另行指定。不得静默预选、替换来源，或把 `bridge` 当官方行为。提问项的 `bridge` 为空。

## 采集和复核边界

在查看来源之前固定 `sample.json`。目录 3341 款，2476 款没有 summary。限制为 Steam 身份可核、无已接入中文派生事实、没有首项或首项为 confirm，并归入 9 类之一，共 356 款。按当前目录顺序在每类每状态最多取前两款，合计 17 空缺和 17 弱首项。类型只用于分层，不参与语义规则。下一批可从 `choose(...).pool` 取各层后续 order 并排除已查 URL。排序偏向目录前部，10 款未查优先留待下一批。

- 用公开网页工具逐个打开作品官网、发行平台商品页、开发者问答和公开发布稿。按[平台使用条款](https://store.steampowered.com/subscriber_agreement/)保守处理，没有批量请求 Steam 商品详情。只用可见正文，未登录、访问受限附件、获取商业素材或修改网络。32 次目标页尝试，每次结束后至少等 2.4 秒。另有 8 次政策或文档预检和 9 次独立检索，检索间隔至少 2.5 秒。将检索结果列出的 181 个链接也逐个计入预算，共计 230，未将结果标题当成证据。该数是任务预算口径，工具缓存与底层请求次数不可观测。
- `attempts.json` 记录逐次网址和终止原因。32 次中 11 段有据，10 页信息不足，6 次工具无法读取，2 页空、1 页依赖前端加载、1 页错代、1 页同版身份不清。比如[初代页面](https://www.futurlab.co.uk/games/powerwash-simulator)不用于二代，[另一平台的排球产品](https://apps.apple.com/ca/app/the-spike-volleyball-story/id1510097347)没有充分同版依据，[密室解谜官网](https://pinestudio.com/games/escape-simulator-2/)的类型和编辑器信息不足以证明解谜步骤。网址打不开不等于作品没有对应玩法。
- `sources.mjs` 仅含身份字段、出处、日期、中文章节提示、网页工具行号、摘要与规则区间。原始英文没有落盘。以工具可见正文一段为单位，去掉行号、链接标记、列表前缀等展示格式，NFKC 规范化，统一弯单引号和连字符，折空白、转小写，按 UTF-8 求 SHA-256。区间为规范化文本的 UTF-16 左闭右开位置。行号只用于原视图定位。摘要针对该段，并非整站签名、许可证或网页时效证明。
- 逐段在内存中比对同一批原始可见正文，11 段全部复现相同的哈希、规则和区间。采用动作、条件、反馈三部分，条件可以是材料、参数、工具或先后关系，不能凭空补出消耗值。与上一批沿用相同判据，这一批是独立英文窄规则，未拉入上一批运行时。单段不覆盖跨页因果、隐喻、代词和复杂否定，混合中文及截断不明的片段需人工退回。暂不支持无依据自动注册。

## 后续批量输入

`review-lines.mjs` 通过 stdin 收一行一个 JSON。可以接已有获准正文流，无需在本模块保存正文，也不提供自动爬站。每批至多处理 300 行，同一作品同段去重。审批字段由核实来源的人填写，程序不能代为证明授权或网页身份。每条记录须确认正文可公开使用、来源可核、游戏同版、正文区域只含玩法描述。不要提交账户页、评论、限流响应、图片、带凭证 URL 或未获准的材料。建议按官方域名留缓存索引，遇到登录、限流或禁止访问就停止，不换入口绕行。

```js
// 输入 schema，字段从本次核对结果填充，checked 不设默认通过。
const line = {
  id: record.id, steamId: record.steamId, en: record.en,
  url, kind, accessed, text,
  checked: {publicText,rightsChecked,sameEdition,bodyOnly,officialOrigin}
}
```

`kind` 取 official、platform、press。`accessed` 使用 YYYY-MM-DD。正文每段规范化后上限 1200 字符，输出仅有待复核状态、来源标识、哈希、长度、规则及证据位置。`editorial_review` 需要人核对原作身份、相邻段落和可借边界，完成后才能加入下一批清单。运行 `node library/intent-cues/review-lines.mjs --verify` 时只需逐行提供 `{url,text}`，比对已登记段落。返回 same_evidence 代表摘要与规则位置一致，不能验证授权。遇到 changed_or_incomplete 保留原记录并重新查看来源，不用新内容覆盖旧版。

仍有实际漏检。比如合成的 `Collect metal from the shore, then add a floor above your cabin.` 有材料和扩建含义，但表达超出当前窄语法，保留待问。公开页面的负例只能说明本次可见段落证据不足。后续建议对未看过的发行方及同义表达单独分层复查，优先补经营与谜题类具体动作。

