# 第 11 轮 C 批 · 公开编排和双协议接入准备

北京时间 2026-12-15。项目起点 `1f2755b`，工作树由多组并行修改。**适配和演练已完成，候选尚未冻结，未开卷。** 未读取历史固定题、题目分布或保留题，未改原协议或动作补充协议。本批仅含人工设定的工程场景与公开目录分层样例，不公布盲评结果。

## 1. 这次实际验证了什么

| 范围 | 实测 | 解释 |
|---|---|---|
| [1,000 组自造请求](../../checks/phase5c/audit/bridge/bench-1000.json) | 四线程 40.65 秒，1,000 项均有逐条记录，线程中止 0。26 局首个控制器失败，11 局在上限内未完成 | 输入是自行生成的模拟提议，经过真实计时和场景、两套逻辑探针。未使用真实作品 ID、生产编排、画布或来源评分。时间包含各行早停 |
| [公开接口 16 项](../../checks/phase5c/audit/bridge/open-cases.json) | 15 项可编排，1 项缺玩法阻断。14 项通过键盘时钟和重放，另 1 项节拍仅做独立诊断。原协议动作复演 6 项，补充协议动作复演 13 项 | 这些层次互相重叠，不能相加。没有独立来源凭据、五目标布局审查、作品交付或真人反馈，不能报成覆盖率 |
| [装饰单变量对照](../../checks/phase5c/audit/bridge/finishes.json) | 同一棋盘、雪岭、平顺、快速节奏下对照全部 21 种 look。21 组稳定重绘，10 组像素边缘达线，9 组同时满足路径顶点差异要求 | 未通过结构阈值不代表装饰没有显示。通过也可能受到装饰层、缓存或重采样影响，不能据此声称真实借鉴了某款画风 |
| [12 项独立反例与回归](../../checks/phase5c/audit/bridge/bridge.test.mjs) | 全部通过 | 包含伪提议、换序、自动填充、未登记玩法、超时、重复领取、错版本、错题、缺证据、空步和多步控制 |

**冻结风险**　压测期间 sport 和 stealth 变动，公开取证期间 sport 变动，公开取证命令因整树漂移退出 1 并保存结果。[复核程序](../../checks/phase5c/audit/bridge/verify.mjs)核对两次首跑的变动，均不在实际调用的引擎和共享模块内。整批仍属开发中校准，不能移作正式候选证明。未修改或重抽任何已记录行。

公开样例由[固定选择算法](../../checks/phase5c/audit/bridge/public.mjs)从公开目录按另设的字符串散列排序，每种有默认入口的玩法选首个匹配项，再按首个可用装饰与轮换节奏选不重复的两项。另设缺口及直接档案样例。选择时没有调用生成结果、查看留出题或排除任何旧题。公开样例偏向同一装饰，故另做全部 21 种的相同场景对照。

## 2. 实际差异及建议

1. **短按与模拟步分开观察。** [真实外壳适配](../../checks/phase5c/audit/bridge/clock.mjs)调用 mountPlayer，提供隔离的 DOM 事件和每秒 60 次的展示时钟。真实按键按下、保持、松开经运行时生成每个模拟步的五位输入。主探针保持当前指令到至少一个模拟步。另保留严格单屏幕帧输入，作为诊断，不能覆盖首答。当前 14 项中两种输入各有 14、12 项完成。电路由 5 分变 0 分，摆放由 5 分变 4 分。按键只持续一帧时，减速可能使连续输入之间缺少一次模拟松手。建议总控针对这两项复验快速连点和真实手机事件。
2. **手感闸门仍须分开。** 独立复算按键活跃状态、124 毫秒得分窗口、tempoRate、clockRate 和 advanceClock。14 项中观测步数与复算一致。驾驶 think 有 1,554 个无模拟步的展示帧，滑翔 quick 有 122 个多步帧。两项 steady 在标准输入和通关输入上都与省略 tempo 一致，不能把默认速度单独计为新增贡献。跳跃、探路、生存中有四项没有达到补充协议的位移差异门槛，时间变化不代替原判。
3. **保持剧情和节拍的原拒绝。** [独立诊断](../../checks/phase5c/audit/bridge/drift.mjs)发现剧情增加了延迟确认。同一输入从第 2 帧按下，flow、snap、weight 分别在第 6、2、12 帧进入回复。补充协议要求当帧确认，仍记录 `premature commit`。节拍当前按乐句结算，每 3 次命中得 1 分。单独诊断 810 帧、15 次命中目标、5 分并可复演，申请 relaxed 时钟实际固定为 1。它没有预登记的单拍快照结构。两项要由总控另行决定是否登记新版本，不能把诊断替换原判。
4. **画面和可玩性独立留证。** [画布适配](../../checks/phase5c/audit/bridge/paint.mjs)在本机独立 Chrome 配置下离线绘制，复用已登记的视觉测量函数。分别比较固定模拟步换 world、真实屏幕时钟换 world、同一世界只去掉 look。第一种有 9 组达结构与像素阈值，跳跃原探针第 60 帧前已结束，记缺帧。第二种有 10 组达阈值。公开样例中的 13 个装饰对照均未同时达线。另测全装饰时达线的九种为 cosmos、deep、duskfilm、gallery、mono、ocean、pixel、vintage、violet。noir 只达到像素条件。应复看片中结构、地形或物体差异，不能把纹理滤镜独立记为新的玩法。
5. **未登记引擎单列。** sport、quest、stealth、idle 在公开采集时没有默认可选项。反例测试以模拟提议验证，遇到可编排但未登记的引擎会保留原方案、标注 `scope/unregistered_engine`，不调用未登记控制器。可玩性未知，不能按已通过或已证实失败宣传。它们继续占完整分母。

## 3. 复验与耗时

以下在项目根目录执行。实测 Node 24.16.0、Windows、本机 Chrome。命令只调用公开模块、检查存档或生成自造请求。无需 HTTP 服务、端口或个人浏览器配置。

```powershell
node --test checks/phase5c/audit/bridge/bridge.test.mjs
node checks/phase5c/audit/bridge/verify.mjs
node checks/phase5c/audit/bridge/freeze.mjs show
node checks/phase5c/audit/bridge/exercise.mjs check
node checks/phase5c/audit/bridge/finish-check.mjs
node checks/phase5c/audit/bridge/bench.mjs check
```

只做接口先检可用 `exercise.mjs logic` 和 `bench.mjs short`。首次公开样例逻辑耗时 2.83 秒，14 组配对画面耗时 8.80 秒。21 组单场景装饰对照耗时 10.58 秒。按本机观测每组画面约 0.50–0.63 秒，1,000 组全做画布与动作可先预留 10–12 分钟机器时间，另计证据复核、归档和离线交付。仅逻辑压测实际跑满 1,000 组，视觉全量耗时为外推。

## 4. 总控冻结与正式实测步骤

**本轮未执行 lock，也没有试图打开保留题。** [源码指纹工具](../../checks/phase5c/audit/bridge/freeze.mjs)追踪 all、catalog、finish、runtime、相对静态依赖、引擎和审计脚本。新增动态加载、非脚本资源、浏览器版本以及人工资料须另行列入冻结清单。

1. 待并行写入结束，先复核公开演练结果。明确是否只保留剧情与节拍的原拒绝、是否另行登记新引擎。候选、控制器、适配、原始来源和浏览器环境定稿后，运行以下三条。lock 只允许独占创建一次，另存其 key 供独立核对。

```powershell
node checks/phase5c/audit/actions/register.mjs verify
node checks/phase5c/audit/bridge/freeze.mjs lock
node checks/phase5c/audit/bridge/freeze.mjs verify
```

2. **等待总控明确开封通知。** 先在保管方核对既有承诺、候选 key 和隔离条件。候选进程只收到单行三个 ID，不能看到题号、其他行、密钥和审核资料。Node 工作线程仅用于本次本地性能测试，不提供隔离安全保证。正式执行需要独立受限运行环境，不能直接拿压测线程当作保密边界。
3. [宿主入口](../../checks/phase5c/audit/bridge/host.mjs)提供 `captureFrame({expected, read, ledger, open, storeEvidence, concurrency})`。expected 为外部核准的候选 key。保管方注入仅按序号返回当行的 read、隔离执行器 open 和独占加密证据存储 storeEvidence。本包没有题库读取器和开封命令。执行器接口为 `runOnce(ids)` 与 `close()`。独立测量端调用 [one](../../checks/phase5c/audit/bridge/join.mjs)，生产入口只执行一次 `plan(ids,{seed:42,target:5,difficulty:'normal'})`。原始首次提交、角色、实际参数、状态与材料都要留档。所有对照从原计划和原输入派生，不重复请求编排。
4. [并发调度](../../checks/phase5c/audit/bridge/batch.mjs)默认四路，单次执行限 30 秒，固定 1,000 行。先领取再执行。[加密日志](../../checks/phase5c/audit/bridge/ledger.mjs)用 `journal({run,build,key})`，run 为本批短名，build 为候选摘要，key 由审计方另行保管的 32 字节随机密钥提供，不传命令行。仅在本组忽略目录保存密文。已完成行只复用原记录，已领取无结果记 `orphan_claim`。错行、密钥无效、候选漂移均停止。画布每 12 行一批。宿主开始、逻辑结束与全部结束均重新比对冻结摘要。
5. 每行分别查看 plan、issues、screen、tempoAblation、motion、action、art。issues 的 stage 区分编排、玩法范围、计时、控制器、原动作 A、补充动作 B 和画布。slot 从 0 开始依次为玩法、画面、操控。输入按 `[掩码,连续帧数]` 压缩，兼有屏幕和模拟步两条记录。公开复验只留结构与像素统计，正式审核还需由独立环境留存原始截图、来源与改版交付证据。
6. [双协议汇总](../../checks/phase5c/audit/bridge/receivers.mjs)提供 `reduceBoth({originals,commitments,rows,reviews,primary,additional})`。两份审核清单分别传入 build、index、indexHash、reader。reviews 只能由审计方按序号提交，包含已核实的角色分档、真实动作类别和原协议所需的五个目标点。接口不从产品 coverage 自动签发凭据。A 与 B 使用原有判定函数，保持各自拒绝、缺口和 1,000 行分母，不取两者较高值。外发范围另由总控决定。

**剩余条件**　候选冻结、保管方的只读输入绑定、候选进程隔离、证据索引签收和总控开封授权均未完成。当前可以复验接线与运行成本，不能报告新全库盲评成绩。
