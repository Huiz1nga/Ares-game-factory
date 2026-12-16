# 造场 · AG 离线研发参考

直接打开 [index.html](index.html)。交给作者时只需这一份文件，无需服务或网络。页面用本地记录解释玩家做哪项决定、上游的原条件、造场可以怎么试、何时不能照搬。点「查依据」可以在离线弹窗核对版本、路径、行号和许可范围。只有主动点击 GitHub 出处才需联网看原文。

## 最短体验路线

1. 选 [双人做餐](index.html?mechanism=coop)，保持第 9 步截止、第 5 步开单，先看 9 条达标序列。只提前截止到第 8 步，余 6 条。此时再推迟开单到第 9 步，余 0 条。只把截止放回第 9 步，恢复 3 条。两项单独改都能通关，组合后断路。
2. 点 [查配方核对](index.html?ref=coop-cooking%2Fmix)。每份原料只能抵一次需求，还要检查状态。用相同原料换次序与少一份原料对照，前者应允许，后者应拒绝。这个原则没有给出多张重叠订单的匹配优先级。
3. 搜“新手提示”或直接看 [教学反例](index.html?ref=coop-cooking%2Fteach)。观察里虽有等待动作的步骤，定位到的协程只在计时。拟做的验收应分别输入不操作、错操作和成功操作，只有成功动作才推进。这是设计建议。
4. 搜“交接”“厨师选择原材料”“配方组合”“步骤反馈”“订单节奏”可把相应机制排在最前。勾选「只匹配原文」可排除同义词与意图扩展。粘贴文件名、行号、提交号、旧编号也能查。[旧编号示例](index.html?ref=authoring%2Forder) 展示合并后的多处定位和两批建议。

这里的 9、6、0、3 来自 [AF 的本地穷举](../../coop-cooking/experiments.json)。合并状态与逐条展开两种计数在四种设置上相符。页面只切换这四个既有结果，不重算任意参数。以 9 个有效动作、两格、各订单一次、交付才入账、合计 8 币为准。不同取料顺序各算一条，不含交接或无效输入。它们不代表上游实测胜率，也不能推断真人体验。完整规则与实验见 [AF 说明](../../coop-cooking/RESULT.md) 和 [原有本地双人实验](../../coop-cooking/lab.html)。

## 实际计数

| 口径 | 旧库 | AF 增量 | 并集原记录 | 页面去重 |
|---|---:|---:|---:|---:|
| 主仓 | 457 | 8 | 465 | 465 |
| 有固定实现的主仓 | 442 | 8 | 450 | 450 |
| 只有线索的主仓 | 15 | 0 | 15 | 15 |
| 实现记录 | 486 | 10 | 496 | 483 |
| 线索记录 | 17 | 0 | 17 | 17 |
| 记录合计 | 503 | 10 | 513 | 500 |
| 不同依据网址 | 1,153 | 43 | 1,196 | 1,196 |

- 主仓按 GitHub 仓主和仓名忽略大小写。沿用 AF 已排除的历史别名，本次对 457 与 8 的主仓键求交集为空。未做跨仓代码相似度或所有派生仓关系鉴定。
- 合并键为同仓、同提交、同观察。比较时做 NFKC 和空白归一，折叠前另要求原观察、证据状态、许可名称、定位和许可状态完全一致。13 对旧记录各合为一张，保留原编号、复测、范围与所有行定位。同一文件不同观察仍分开。两条观察各有两个玩法方向，两个方向均可搜，直接相加各筛选项会重叠。
- 483 张固定实现卡有 480 个不同的主定位，所有卡的出处含 1,195 个文件行链接和 1 个目录线索。17 仓含线索，其中 2 仓还包含其他固定实现。线索有版本号也不因此提升为实现。
- 443 仓有一般许可出处，20 仓需核对适用范围，2 仓许可待核。前两类共 463 仓、464 个不同许可网址，Godot 示例仓同时保留根许可与子项目许可。两仓待核分别为 [riba2534/claude-opus-5-5-demo](index.html?ref=base%2Fbike) 和 [vcahlik/palmera-bay](index.html?ref=base%2Fbay)。待核项保持空许可链接，可以从许可状态单独筛选。
- 按资料用途分为游戏记录 265 仓、工具与组件 64、示例与原型 40、模拟与沙盘 7、混合或再实现 4、用途未标明 85。新记录按 AF 明示的“原型”“示例”“游戏”分类，其余保留原叙述和未知分类。仓数不等于可运行组件、已接入产品或可商用模板数量。
- 新增 Web 3 仓、Godot 4 仓、Unity 1 仓。8 份根许可均记录为 MIT。代码许可、引擎、素材、音频、依赖、商标、服务及词库须分开核对。设备信息只来自记录，指针与纯规则均不推定触屏实测。

## 给总控的接入方式

页面独立复制 [index.html](index.html) 即可，支持 `?mechanism=coop`、`?ref=coop-cooking%2Fqueue`、`?licenseStatus=pending` 和 `?q=合成`。面板「试写一条制作单建议」沿用旧版预览，独立于搜索结果。本次没有改主线、原记录、旧索引或应用内推荐。

在项目内用 [index.mjs](index.mjs) 或 [search.mjs](search.mjs) 导入查询。模块读取同目录 [catalog.json](catalog.json) 和 [api.mjs](api.mjs)，后者复用上级目录的 [原查询核心](../api.mjs)。HTML 已内嵌数据和本地查询代码，无上述运行时路径依赖。不要将整库作为运行游戏的必需依赖。

```js
import { search, evidenceFor } from './index.mjs'
const table = search({ mechanism: 'coop', status: 'fixed', engine: 'Unity', limit: 6 })
const evidence = evidenceFor('coop-cooking/queue')
console.log(table.summary, evidence.observation, evidence.parameter, evidence.risk, evidence.refs)
```

- `search(filter | string)` 按仓分页，返回 `summary,items,plan,offset,limit`。每组 `{repo,entries}` 只含同时命中筛选条件的卡。分页从 0 开始，默认每页 10 仓，最多 500 仓，0 只要统计。支持 `q,literal,mechanism,device,status,licenseStatus,license,engine,role,topic`。
- `evidenceFor(id)` 返回主卡，找不到返回 null。旧编号可从 `also` 取原始条目，`refs` 是本观察的全部依据。先判断 `status` 和 `licenseStatus`，再展示原条件 `observation`、试验建议 `parameter`、边界 `risk`、许可范围 `scope` 与出处。
- `createSearch(patch)` 兼容上级 version 1 的 records 声明。同观察跳过，新观察标为 external / reported，浏览器只在内存中临时处理。本页顶部数字固定表示内置快照。查询条件命中数量看列表上方。不要据此将临时扩展提升为核实记录。

## 复验

在本目录运行。Node 24 与 Windows Edge 159.0.4402.55 实测。

```powershell
node build.mjs --check
node verify.mjs
python -B -X utf8 edge.py
```

前两条只读，复算依赖同项目公开的旧库与 AF 原记录。最后一条在本目录建立隔离临时配置并重生成三张截图，需要本机 Edge、Python 3 和 PowerShell 7。目录内的 [inventory.json](inventory.json) 记录输入输出哈希、13 个编号映射和分类统计。[verification.json](verification.json) 记录 17 个查询例、17 组筛选、四种订单设置和许可统计。

- [merge.mjs](merge.mjs) 比对 [457 仓底库](../combined/catalog.json)、[AF 记录](../../coop-cooking/records.json)、[文件凭据](../../coop-cooking/verified.json)、[前批回查结果](../../coop-cooking/online.json) 和实验结果的快照摘要。逐项比对 16 份实现或界面、2 份文档及 8 份许可的仓、提交、路径、Git blob、SHA-256、长度和行范围。仅复核既有凭据，本轮没有重新请求或运行上游文件。
- [verify.mjs](verify.mjs) 逐条核对 513 个旧新编号、许可状态、所有来源、跨方向检索、分页、同仓重复补丁、空结果和页面内嵌数据。原始源码与第三方资产均未纳入生成物。
- [edge.py](edge.py) 以本地文件直接打开 [专题首页截图](direct.png)。另在 [1320 宽桌面](desktop.png) 和 [390 宽窄屏](mobile.png) 的内嵌页面各遍历 78 页、打开 500 张卡，核对仓名、旧编号、依据和许可 href，检查页面与弹窗无横向溢出，覆盖四种路线、旧筛选和键盘触屏建议。页面资源计数为零。截图顶端绿条是测试框架。未点击外部链接、未验证当前联网可达性，也没有在实体手机上测试。
