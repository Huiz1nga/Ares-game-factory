# 第五次复审跟进 · 按明确确认的范围复建部分试玩

2026 年 12 月 14 日。仅在 `production/pipeline/` 内变更。此次用[复审反例](../../docs/pm/review-05.md)的公开合成原稿复现了旧设计单无法复建的问题。未确认的原单仍会被拒绝。新增[合成确认样本](examples/edition-partial.json)，保留原话、三款作品的四项选择、来源和首版说明，模拟作者只接受省略《战锤任务》的「探索房间」。未把历史样本视为真人确认，也未改写旧证据。

## 复验入口

项目根目录运行。第一条业务命令核验指定版本，第二条在已有目录中独占新建一个本地文件，若已存在请改用新文件名。

```powershell
$tool = 'production/pipeline/harness.mjs'
$brief = 'production/pipeline/examples/edition-partial.json'
node $tool edition $brief --atlas
node $tool build $brief --atlas --out 'production/pipeline/tests/方格部分试玩.html'
```

- 两条命令都在成功结果中给出 `scope:"partial"`、`partial.accepted:true`、按原顺序重建的 `partial.omitted` 及列出未实现标签的 `notice`。只返回核过目录的公开编号和标签，原话、参考全文和历史不进入摘要。正常交付结果的字段保持原状。部分版的 `status:"ready"` 仅指已接受范围通过核验。
- 以下是**增量字段**。仅适用于原三类 `zaochang/reference-brief/1`。创作室应在作者确认当前范围后保存此声明。不要删改原稿、删去未支持项、清空 `prototype.gaps`，也不要为旧设计单自动补确认。组牌历史单、仅需求单不能使用这个字段。

```json
{
  "partial": {
    "accepted": true,
    "omitted": [
      {"gameId":"lore-warhammer-quest","momentId":"lore-warhammer-quest-play-17dywni"}
    ]
  }
}
```

## 核验边界

1. [edition.mjs](edition.mjs) 复核完整原话、分流、选择和当前参考目录。部分版要求每项来源的年份、链接、用途齐全，`prototype` 的 `applied`、`gaps`、`questions`、`conflicts` 必须逐项等于完整原稿重算结果。选定玩法、首版参数、连胜保护及已采用说明必须与可交付子集相同。
2. 只允许省略目录实际标为 `unsupported`、`mapping:null`、`scope:"design-only"` 且优先级为 `prefer` 的参考。清单必须非空、完整同序且只有两种编号。每个省略项单独加回只能新增一个缺口，合并后须匹配完整说明。多人、联机类设计项不允许借此省略。锁定和排除项保留并继续约束改版，仅供设计的锁定或排除项也不能作为部分交付的依据。
3. 原话不删字。保留全部可执行参考，重新分流并以原 `decide` 严格核验，包含残余文字检查。仍有文字要求未覆盖、参数冲突、缺少核心玩法、未完成选择均拒绝。二选一仍要求完整 `original`、明确 `choice:"route"` 并通过两次分流复核。实选参数同时检查原稿和可交付子集的改版限制。沿用原运行时、规则回放、HTML 打包与写后校验。
4. 设计单未签名，只能核对声明、参考、说明、参数和规则是否一致。无法证明点击人、确认时间，或识别整份自洽替换。联机词识别沿用原稿严格校验并补查已知多人标签，无法保证任意自然语言都能辨认。未修改 `run`、`verify`、`serve`、旧封存及组牌版本校验。

## 本机结果与总控事项

- 33 项测试全通过，含原 28 项、[本轮 5 项](tests/partial.test.mjs)、历史 `sample-initial` 封存及四类旧版离线回归。部分版覆盖方格、配货、航线、二选航线、连胜保护、多项省略及合法改版。缺确认、错项、重复、漏项、错序、篡改说明或来源、要求联机、强制偏好冲突、隐藏文字要求、突破霓虹锁定或偷改 7 目标均拒绝。命令级反例未新增文件，重名文件内容不变。
- 方格 5 目标、霓虹、舒缓、允许重试，明确未实现房间探索。HTML 共 **70,574 字节**，SHA-256 为 `1401a375d814b293c313ee338113c5fa1c7e997c5fef217b5ea254f73fa9f3a4`，与[浏览器留证](../../docs/pm/tools/cross-reference-live.json)的 `results.only.v1.html` 完全相同。改成 3 目标后核验的摘要与相同参数完整玩法一致。省略范围只在设计单和核验结果中声明，离线 HTML 不包含原稿或参考清单，不能只凭 HTML 判断省略了什么。
- 隔离 Edge 159.0.4402.55、390 × 844 模拟触屏断网打开实建文件，向上两步收集第一颗晶石，重置回 0，未发 HTTP 请求。仅合成操作，`humanEvidence:false`。总控仍需把当前创作室实际确认前后的两份设计单分别交给命令行，核对前者拒绝、后者通过且与同次浏览器下载件一致。本轮使用复审原单加合成声明，未声称已验证新按钮。

```powershell
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
$env:ZC_OFFLINE_BUILD = '1'
node --test production/pipeline/tests/*.test.mjs
```

---

# 第四阶段末批 · 制作指定版本的离线文件

2026 年 12 月 14 日。新增命令 `build`，支持航线、配货、方格和组牌。使用现有 `edition` 校验与原离线打包器，按同一份已核验的字节生成文件。仅有需求、未选择玩法、规则不成立或版本被篡改时拒绝交付。

```powershell
$tool = 'production/pipeline/harness.mjs'
node $tool build production/pipeline/examples/edition-grid.json --atlas --out '方格七目标.html'
node production/pipeline/examples/edition-deck.mjs | node $tool build - --atlas --out '组牌第二版.html'
```

输入支持单份本机设计单或标准输入。输出须显式指定一个新的本地 `.html` 文件，父目录须已存在且不经链接重定向。拒绝网络路径和设备名。`build.mjs` 先校验版本与内存中的 HTML，再用 `wx+` 独占新建、同步写盘、回读同一文件，核对文件身份、字节数和完整 SHA-256。已存在的目标不会被覆盖。成功输出 `operation:build`、`output.verified:true`，`output.bytes`、`output.sha256` 分别等于 `standalone` 的对应字段。组牌的 `standalone.filename` 是打包器建议名，实际路径以 `--out` 为准。标准输出不回显原稿、历史或 HTML。制作命令不写封存，`edition` 仍只核验。

## 验收

全部使用合成设计单。Node 测试 28 项通过。开启下方可选浏览器检查后，四份实际文件在 Edge 159.0.4402.55 的隔离断网环境中通过 `file:` 打开，均从 0 得分至 1 再重置为 0，没有 HTTP 请求。文件由测试临时生成并清理。表列 SHA-256 前 12 位，测试逐一比较完整摘要和字节数。

| 样本 | 选择与实选版本 | 字节数 | SHA-256 前缀 |
| --- | --- | ---: | --- |
| 方格 | 初版 3 颗改为 7 颗 | 70574 | 892f841a3fb6 |
| 配货 | 初版 5 单改为 7 单 | 70576 | e453a1a7ba0f |
| 审查题二选航线 | 薄荷、3 环、允许重试 | 70575 | 42f1ab147220 |
| 审查题二选组牌 | 薄荷、3 单、v2 失误即败 | 27347 | 5c89f14cd56c |

上批提到的题二航线分支已由共享选择模块调整。本轮按最新等价输入验证通过。上批换行统一之前的 HTML 摘要保留作历史记录。总控新增的文件名匹配测试原样保留，另跑 14 对创作室 JSON 和 HTML，名称与版本标识匹配，摘要和字节数一致。旧 `sample-initial` 按原凭据复核通过。

反例包括未确认、历史记录与参数不一致、附加联机、原话锁定冲突、仅有需求、缺选项、网络路径、错误扩展名、备用数据流、已有同名文件。拒绝时退出码非零，目标目录只留下内容未变的预置文件。仅验证合成样本和首次有效操作，不代表真人验收或四份离线文件全部通关。

```powershell
node --test production/pipeline/tests/*.test.mjs
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
$env:ZC_OFFLINE_BUILD = '1'
node --test production/pipeline/tests/build.test.mjs
# 下项需本机站点已运行
node production/pipeline/tests/edition-browser.mjs
```

待总控集成时使用新的 `--out` 文件名，并按 `output.verified` 和退出码判断本次交付，避免把旧文件误计为新产物。

---

# 第四阶段第二批 · 统一命令行核验

2026 年 12 月 14 日，内部合成演练。所有改动位于 `production/pipeline/`。在项目根目录用 Node 22 或更高版本执行。命令读取单份设计单，返回 JSON 摘要，不写 HTML、不新建封存、不启动服务。作者要带走的文件仍从创作室下载。

```powershell
$tool = 'production/pipeline/harness.mjs'
node $tool edition production/pipeline/examples/edition-grid.json --atlas
node production/pipeline/examples/edition-deck.mjs | node $tool edition - --atlas
node --test production/pipeline/tests/*.test.mjs
node $tool verify sample-initial --seal ecfb6f655f94578cb5c53e4d0b4bb5643d25921630dd948bbadf65a1fd0db309
```

核验其他设计单可直接运行 `node production/pipeline/harness.mjs edition 设计单.json --atlas`。输入限 256 KiB UTF-8，拒绝重复字段、非 JSON 文件和不完整记录。只为 `edition` 支持指定本地文件和最多 12 层数据，以容纳组牌账本。旧命令的工单读取目录、5 层上限、封存内容、比较及回放规则不变。

## 怎样读结果

- `mode:selected` 对应所选配置。`initialParams` 来自重算初版，`config` 是核验后的运行参数。`proof` 包含通关、两种失败及适用时的护盾回放。`sha256` 是配置与规则证据的摘要。实际 HTML 要比较 `standalone.sha256` 和 `standalone.bytes`。参见 [命令使用示例](SKILL.md)。
- `edition.mjs` 先通过共享的 `production/choice.mjs` 重算原稿和选择。要求航线分支与 `intent`、`picks` 完全一致，组牌分支与 `version.draft` 完全一致。未选、选错、拼接或附加无法兑现的新要求都不得复用旧文件。
- 原三类复用 `requestFromBrief`、`decide`、`limits`、`checkRuntime`、`restore` 与规则证明。连胜取自重算结果。`edition-html.mjs` 在隔离线程内调用创作室原有 `lab/export.mjs` 打包器，只从本地固定运行时清单供给文件，无网络。v1 设计单没有真实版号，所以 `version:null`。合法改动仍可重算，不能仅凭可编辑的 v1 设计单认证历史或修改人。
- 组牌调用 `verifyVersion` 和 `exportStandalone`，重建历史及回放，返回版号、版本摘要与文件摘要。命令行核验结果不含原稿文本、参考详情、完整历史或 HTML。拒绝时退出码非零，失败说明写入标准错误。
- `run`、`verify` 的摘要新增用途说明及来源提示，`mode:intent-recompile` 的 v2 是自动试改。旧字段 `synthetic:false` 不说明真人身份。未标来源为 `unverified`，`humanEvidence:false`。本次合成样例模拟无来源标记的创作室下载件，演练属性由外层测试记录。

## 实测证据

Node v24.16.0 通过 26 项测试，包括旧模式封存、生产 216 组规则、原始参考、锁定、排除、护盾冲突、参数枚举、二选一以及组牌改历史、伪造证明、替换原稿和联机拒绝。旧 `sample-initial` 按原封存凭据复核通过，`compilerChanged:true`，报告仍为 3 可玩、2 待确认、5 超范围。

原三类审查题中，原 `run` 的初版与自动改版分别为方格 3 → 5、配货 5 → 3、航线 3 → 5。`edition` 核验三份实选改版均为 7，并逐条跑通到 7 分。

用正在运行的本机服务 47361、Edge 159.0.4402.55 与 Playwright 复跑下列脚本。每道题都使用隔离浏览器上下文，封面请求拦截在本机。脚本用界面实际下载 JSON 和 HTML，以下载的 JSON 调用 CLI，逐一比较 HTML 的完整 SHA-256 与字节数。临时下载随测试关闭清理，标准输出保留完整摘要。

```powershell
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node production/pipeline/tests/edition-browser.mjs
```

14 对文件全部一致。表内是当时工作区文件摘要的前 12 位，运行时文件和行尾变化都可能改变摘要。

| 合成题 | 首版 | 实选改版 | 恢复首版 |
| --- | --- | --- | --- |
| 方格 3 → 7 | e9a006151ace | 85b29044d866 | 未在浏览器测 |
| 配货 5 → 7 | c8a4e06e3888 | 1eb5cc87f5b2 | 未在浏览器测 |
| 航线 3 → 7 | 5b4ed5769cab | 0d213ade6c43 | 未在浏览器测 |
| 二选一选航线 5 → 7，见下方说明 | 369c61530a4a | 0d213ade6c43 | 未在浏览器测 |
| 审查题一，组牌风力由高改为标准 | b0efb16b6480 | e887fd801400 | b0efb16b6480 |
| 审查题二，选组牌后改为失误即败 | f1c504ff488a | 5c89f14cd56c | f1c504ff488a |

**待总控处理**　审查题二若选航线，当前共享模块仍将“允许重选一次”保留在航线分支。实际 `decide` 返回 `unsupported`，`edition` 按不完整兑现拒绝。该句如何归属需由共享选择逻辑处理。表中航线二选一用的是“我想选航道，控制速度。也想组牌，选路线，送3单。”，没有将另一道题算作题二通过。本轮仅验证当前工作区的生成字节及规则证据，未据此宣称逐份断网通关、真人验收或长期版本兼容。

---

# 第二轮生产流程交接

本组仅新增 `production/pipeline/`。新窗口请先读 [SKILL.md](SKILL.md)。`harness.mjs` 接收单条或批量匿名 JSON，调用已有工作台编译流程。通过真实规则验证的版本可在本机浏览器试玩。未改动小游戏、百科和工作台，未发布或安装全局技能。后续扩展百科批次使用文末独立的 `--atlas` 命令。

## 复现

项目根目录为 `.`。无需安装 npm 依赖。下列命令先验证已有合成封存，再创建一份新批次。`serve` 输出仅本机可访问的临时地址，结束时按 Ctrl+C。

```powershell
$tool = 'production/pipeline/harness.mjs'
node --test production/pipeline/tests/*.test.mjs
node $tool verify sample-initial --seal ecfb6f655f94578cb5c53e4d0b4bb5643d25921630dd948bbadf65a1fd0db309
node production/pipeline/tests/browser.mjs sample-initial
$job = node $tool run production/pipeline/examples/popular.json | ConvertFrom-Json
node $tool verify $job.name --seal $job.seal
node $tool serve $job.name --seal $job.seal
```

单条文本用 `node production/pipeline/harness.mjs run production/pipeline/examples/one.json`。文件输入限本组目录内的 JSON，其他匿名内容可通过 `run -` 读标准输入。`--name` 可指定新封存名，默认分配唯一名称。

## 合成案例的实际结果

[批量工单](examples/popular.json) 共 10 条，得到 3 条 `ready`、2 条 `needs_input`、5 条 `unsupported`。全部为本组自拟的合成演练，未使用留出题，不代表真人或产品成功率。

| 编号 | 采用的体验切片 | 首版与隔离试改 | 移除参考后实际变化 |
| --- | --- | --- | --- |
| P01 | 极限竞速 地平线 5 的选路，附加霓虹和快节奏 | 航线过 3 环，试改为 5 环 | 去掉选路后缺少玩法。整款移除 F1 后恢复暮色和舒缓 |
| P02 | 星露谷物语的采收交单和嫩绿，附加造场原创连胜保护 | 果园交 5 单，试改为 3 单 | 去掉 E2 的采收时刻后缺少玩法。移除 BAL 保护后不再获得护盾 |
| P03 | 怪兽远征的规划落脚，2048 仅取落定后思考的节奏 | 方格拾 7 颗晶石，试改为 3 颗 | 去掉 2048 后与默认舒缓相同。原话已提到晶石，去掉 C1 也仍能确认方格玩法 |

P04 至 P06 分别要求整盘合并、跨日照料和自由驶离赛道，现有引擎均无法兑现。P07 同时锁定两种玩法，P08 未提供动作，需确认。P09 的“走格子并孵化小龙”虽被上游编译成方格，覆盖检查仍拦下未实现的孵化。P10 的联机要求也未交付。单条示例 P11 可直接走方格，零参考明确标记 `no_reference`。

**首版可复现胜路**

- 航线依次选左慢、右快、左快，每过一环再切换。反例分别选错道和选错速度。
- 果园按莓果、雪梨、葡萄对应数字 1、2、3，依次配 `12`、`233`、`113`、`123`、`2233`，每单配齐后发货。反例为错单和超时。另测连续两单后错单只消耗护盾。
- 方格从左下角出发，依次上四格、右四格、下两格、左两格、下两格。反例为踩裂石和耗尽步数。求解器独立搜索位置和剩余晶石集合，再由共用引擎判定每一步。

## 验证证据

- Node 24.16.0 的 15 项测试全部通过。真实 `production/rules.mjs` 执行 144 个基本参数组合和 72 个带保护的组合。每组至少有一条通关轨迹和两条失败轨迹，另对保护组合验证护盾获得与消耗。复核使用 `input`、`tick` 和 `snapshot`，比对动作、计分节点、终态与过程摘要，不写引擎状态。
- 每个可玩候选都在 `studio/model.mjs` 的 `limits` 约束下试改一个允许项，经 `restore` 重新打开和切回首版，再重放首版记录。全锁定时记录 `locked`，没有擅自解锁。另测了默认入口、受信模块注入、参数键顺序改变、结构非法、未知字段、同名并发写入、摘要不符和服务文件白名单。
- Chrome 159.0.8154.58 模拟 360 × 800 触屏。首次快速连续操作中，方格试改版踩裂石失败，未能单独确认成因。脚本随后等待样式就绪，逐步检查按钮命中和 `zc:state` 的动作回执。复跑时六个版本均零失误通关。游戏规则与输入控件未改动。
- 已运行技能格式校验脚本 `quick_validate.py`，结果通过。该检查只用于编写阶段，生产 CLI 全程依赖 Node 内建模块。本地测试端口已关闭。

## 来源、封存和边界

本组只取既有 `library/catalog.mjs` 时刻和 `lab/reference.mjs` 的公开规则，通过 `studio/model.mjs` 的 `makePlan` 编译。没有使用第二轮新增百科编号、商业素材、外部生成服务或原作代码。受信任的后续扩展接入方式见技能末节。

`private/sample-initial/` 保留首次合成工单、详细报告及清单。此后增加了覆盖检查和注入测试，旧封存复核会返回 `compilerChanged=true`。用当前代码重新构建时，报告、版本摘要、运行时摘要和首次封存仍一致。后续工单默认由本目录的忽略规则排除在 Git 跟踪之外。摘要用于检测差异，建议将 CLI 输出的 `seal` 分开保存。未使用签名或加密，不可据此认定身份或保密性。

`ready` 只承诺已登记引擎和本次核实过的动作。文字覆盖检查依赖现有词典和保守的剩余片段判定，仍可能漏判或误拦。新规则生成、独立视觉验收、实体手机、真人试玩、正式部署和长期版本托管均不在本轮结论内。

## 追加验证 · Steam 榜单参考

数据来自本机 `library/chart.json` 的 2026 年 12 月 13 日 Steam 最常玩榜单快照。按 Steam 应用编号核对，前 100 名有 90 款进入当前目录，排除原 59 款后余 76 款可供筛选。只验证小片段，作品的完整玩法、销量和在线人数都不在检验范围内。没有联网抓取，未将合成案例记为真人。

新增开关 `--atlas` 只启用固定入口 `library/explore.mjs`。不传开关则沿用原模式。原 `sample-initial` 封存保留原摘要，普通模式下已重新通过原清单、胜负回放和浏览器模拟触控复核。扩展模式只提供有效参考编号，不自动为用户挑选作品。每个可玩样例均有一条参考完全相同的追加需求，检查系统是否会把尚未实现的新要求误报为已完成。

```powershell
$tool = 'production/pipeline/harness.mjs'
node $tool search 赛博朋克 --atlas
$batch = node $tool run production/pipeline/examples/steam-six.json --atlas | ConvertFrom-Json
node $tool verify $batch.name --atlas --seal $batch.seal
node production/pipeline/atlas-study.mjs check $batch.name --seal $batch.seal
node production/pipeline/atlas-study.mjs tags $batch.name --seal $batch.seal
node production/pipeline/tests/browser.mjs $batch.name --atlas
node $tool serve $batch.name --atlas --seal $batch.seal
```

首次封存在本机。交付包中附 [12 条合成输入](examples/steam-six.json)、[最终配对核验](../../docs/atlas/check.json) 和 [原始标签退回核验](../../docs/atlas/tags.json)。在新目录按上方命令生成属于本次运行的新封存名和摘要。

- 选取榜单第 1、2、4、9、10、21 名，主参考分别对应严格、明快、七个目标、选路、墨线、霓虹。方格、果园和航线各两组。
- 6 个基础方案可玩，6 个带额外硬要求的对照全部退回。另将六个仅供研究的原始玩法标签各自锁定，均未生成可玩版本。
- 19 项 Node 测试通过。Chrome 159 模拟 360 × 800 触屏，6 个首版、6 个试改版、6 个恢复首版均零失误通关，共 18 局。未验证实体手机或真人偏好。
- 首次封存后 `library/explore.mjs` 与 `library/registry.mjs` 有更新，最终 `compilerChanged=true`。按同一封存凭据复核，输入、报告、运行时、各版本摘要与实测对照均一致。原模式 `sample-initial` 保留原摘要，没有覆盖旧版。


当前扩展版基于最终的 3,261 条目录重新执行了 12 条样例，封存读取结果为 `compilerChanged=false`。上文的首次封存保留作历史记录。创作室的参考设计单也可通过标准输入接收，见 [技能说明](SKILL.md)。
