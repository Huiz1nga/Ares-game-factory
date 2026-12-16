# 第十九轮 · 中文决策关系复核

本次只交付可复查的玩法建议，未改宿主、排序、资格、画面或手感。优先复核 [逐款核对表](CANDIDATES.md) 的“无同键”行。每行有同一作品的原始简中商店链接、应用号、短词、位置和旧菜单状态。[机器可读快照](coverage.json) 另存片段指纹、边界与输入对照结果。

## 结论与优先级

全库 3,341 款，2,934 份简中来源通过基本校验。其中 2,913 份直接核名，21 份由同应用的已核验英文名称辅助确认身份。2,662 份含汉字。最终 28 款各一条，全由简中名称直接核实，未与第十八轮 linkedActions 的同作品同操作重复。

按交付时工作台 available[0] 的 engine.pattern 比较，13 款无同键，4 款有同键待确认，11 款同键已有依据。后 15 款只有来源补充价值。同键校验不等于候选合格，也不能推算新增可玩数、排名收益或用户偏好。

|操作及数量|原材料最少支撑的一步|本地双路操作的可见后果|不能承诺|
|---|---|---|---|
|deduce.switch · 9|[对照不同材料查明情况](https://store.steampowered.com/app/5044770/?l=schinese)，或[通过回答排除选项](https://store.steampowered.com/app/5589670/?l=schinese)|误划失去一次机会，正确排除推进一阶段|不生成案卷，不提供自由问话、猜牌或审判|
|story.switch · 8|[从问话取得的证言发现漏洞](https://store.steampowered.com/app/1746030/?l=schinese)，或将谈话信息与其他线索合用|读预写提示后选路，错误与正确分支的油和线索分别为 0 与 1|不能自行追问、搜证或指认人物|
|quest.switch · 4|[按员工特长安排岗位](https://store.steampowered.com/app/1602000/?l=schinese)|出发前选人，同样起跳后高度约 103 与 92，体力上限 5 与 6|仅借按特长选人，没有经营任命或多岗调配|
|dispatch.switch · 4|[把人手分到不同工序](https://store.steampowered.com/app/4026480/?l=schinese)|两路备料库存为 [1,1]，过早派往装箱时为 [0,1] 且缺料|两位信使能力相同，工序为本地设定|
|dispatch.sweep · 3|[决定派哪队去哪个地点](https://store.steampowered.com/app/2873660/?l=schinese)|同一时刻合派已交 1 单，分派仍各在路上|不含现场调查、救援过程或职业能力|

优先看核对材料和问话后判断。特长选人只在作者接受“选谁同行”时才有意义，按地点派遣也只保留分头行动。若需要让两名不同专长的人分别问话与现场调查，目前没有一条对应的完整机制。divide 关系只有自造正例，正式来源 0 条。不要用数个局部建议拼成已支持整套流程的结论。

## 证据与反例

- [extract.mjs](extract.mjs) 的 extract(text) 返回 type、at、size 和 words。提取依赖有顺序的动作、对象与判断或任务关系，不读取名称、应用号、题号或榜单。同一操作至多一条。只在明确回指证据或紧邻的具体分工说明时连接两句，不跨摘要与正文。先排除否定、旁观、非玩家执行、未开放及宣传语境。已有公共作用域检查也须通过。
- 精确限定有代价。只提“证据”“剧情”或“合作”都不够。受派到现场无法证明玩家分派，队友同行无法证明玩家按特长选人，查数据库并指认目标也未必核对了不同材料。对单独出现的侦探身份、系统自动判断、问客服、不能操作的演示和泛泛的分工宣传均保留反例。主语省略、跨段回指、分散在长文中的操作仍可能漏掉，商店列举连续动作也可能比实际因果关系更宽。
- 本轮按应用指纹划两组仅为离线检查，组别不参与匹配。首组 2,177 份中 1,971 份含汉字，初筛有 23 款。初版对次组 757 份中 691 份含汉字的材料一条也未提取。复读后补了紧邻回指、职责与核对关系，次组最终 5 款。该组已参与修订，不能再当独立准确率。未对所有未检出项逐条标注，不报告召回率。
- [corpus.mjs](corpus.mjs) 只读本机已有商店快照，核对应用号、语言、产品名称和 SHA-256。完整来源指纹按名称、摘要、描述用 LF 相接后取 UTF-8 哈希。位置基于已清洗摘要 + LF + 描述，UTF-16 零起点，区间为 [at,at+size)。build 按序检查所有短词，覆盖快照另核片段哈希。英文只用于同产品名称校验。
- [index.mjs](index.mjs) 与 [transfer.mjs](transfer.mjs)、[spans.mjs](spans.mjs) 及现有 actions/binding.mjs 可在客户端使用。仅打包这条依赖链，无正文、私有文件或网络请求。stamp 或产品链接错配即放弃。浏览器无法检测外站更新，资料更换后必须离线复算再复核。

## 复验与接线

在有原商店快照的项目根目录运行以下只读命令。

```powershell
Set-Location -LiteralPath '.'
node library/evidence-turn19/build.mjs
node --test library/evidence-turn19/verify.test.mjs
node library/evidence-turn19/audit.mjs
node library/evidence-turn19/replay.mjs
```

build 默认只比较，显式 --write 才会重建 spans.mjs。audit 默认对照初次留存结果，宿主菜单后续变化单独提醒，保留原始状态。交付的 spans.mjs 按 LF 计算 SHA-256 为 `29b29332a19631f3590ba28144d0e6af1a5f7c3212473e11f4df696a16ab1606`。

6 组 Node 测试通过，含 34 条自造正例、97 条自造负例、原文定位、改档失效与重置验证。[replay.mjs](replay.mjs) 直接调用现有生产场景，统一 seed 29、normal、target 3、alpine、snap，每步 1/60 秒。前三组只让第二路在第 0 帧向右，两路第 15 帧确认，选人后第 90 帧起按住动作。两组派遣在第 1、28 帧确认，第 15 帧第二路向右，第一路仅备料玩法向左。对比相同帧后重置复跑。以上只验证本地逻辑有差异，不代表最优解、原作实机测试或真人反馈。现有本机服务返回三个浏览器模块和 coverage.json 均为 HTTP 200，内容与磁盘相同，未做接线后的页面验收。

供总控选择接入时用 `import {candidates as compareActions} from '../../library/evidence-turn19/index.mjs'`（相对 fusion/weave/catalog.mjs）。只将 compareActions(record) 交给第 0 槽原有 enrich 流程。另在 library/store-zh/index.mjs 的 localizedWitness 对第 0 槽 zh.compare. 前缀重取同一候选，沿用原校验与统一资格、去重、排序。规则尾部是来源哈希前 12 位，仅为区分同类来源，构建时校验全局唯一。localized、strong 与 rank 89 沿用 linkedActions 传输约定，未附加通过结论。审计、构建文件与本报告不作为发布依赖。
