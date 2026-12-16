# 第 11 轮独立复审 B · 非移动与混合玩法的动作证据

北京时间 2026-12-15。以 `1f2755b` 为起点，公开运行时由各组并行修改。本次使用独立控制器和自造场景，直接取运行时快照和离线画布。没有打开封存题库、读取固定题分布、运行新盲评或采用总控的第一方验收结果。

**补充协议单列。原协议所有通过、拒绝、缺答和分母不动。** 已登记 14 类动作。现有五类移动玩法只核对快照和重置。八个非移动或混合原型在本次公开校准中完成了独立输入、复演和三组变量对照，七个同时测到三项差异。剧情的选择动画变快，实际操作结果没变。节拍只做了合成反例。以上没有真实参考来源票据，均不计入全库覆盖率。

## 1. 登记与复核

- [补充登记单](../../checks/phase5c/audit/actions/registration.json)于 01:11:47 登记，SHA-256 为 `fb3b9c1841f31f63a53250affa02682b49d646552329b34ab3a65af077dfd2ae`。先用无参考 ID 的公开场景开发和校准，再冻结判据、适配器、反例与对照。首次使用保留题前须另获授权、另锁候选。此登记不声称对公开原型未知。
- [公开校准记录](../../checks/phase5c/audit/actions/observations.json)保存各引擎源码摘要、输入游程、分数事件、对照结果、渲染距离与异常。对解析后的对象按 JSON.stringify 取 SHA-256 得 `1adac75e953ba796e4712c380d71c6dc6e27df8bf20dcb438a8e3c3266370713`。后续重新运行读取的是当前工作树，要先对照每项 source，不能跨版本沿用结果。
- 三个早期 Edge 临时目录留在审计子目录已忽略的 `.scratch/` 内。自动审批拒绝了按计算路径递归清理的命令，提示策略拦截。临时目录仅用于隔离环境，无个人配置或评测题。正式校准使用独立的本地 Chrome 画布。

在项目根目录执行下列只读复验。第三条只跑快照和控制，最后一条加本机 Chrome 的离线画布，使用临时目录和独立配置，不占服务端口。Node 实测 24.16.0。

```powershell
node checks/phase5c/audit/actions/register.mjs verify
node --test checks/phase5c/audit/actions/actions.test.mjs
node checks/phase5c/audit/actions/check.mjs logic
node checks/phase5c/audit/actions/check.mjs check
```

登记校验只读取补充脚本、原公开协议与公用纯函数。13 项合成测试覆盖伪入账、仅移动光标、无电源跳分、库存与金额不守恒、未回弹加分、重复用牌、遮挡采集、非法邻接、错拍、伪画面差异、改名增簇与凭据移用。命令成功只说明程序完成检查。须逐项读输出中的 issue、controls 和校准范围。

## 2. 现场记录

控制条件统一为普通难度、种子 42、目标 5、雪岭画面和平顺手感。所有正向局都从初态开始，60 Hz，输入序列的末帧达到目标。删键与换玩法对照复用同一段输入，到原终点或提前结算即停。它们检验这段输入的因果关系，不能推断另一套打法的胜率。

| 合成场景 | 到 5 分帧数 | 去确认分 | 去方向分 | 换玩法分 | 操作有差异的探针帧 / 292 | 三帧中最小结构距离 / 像素距离 |
|---|---:|---:|---:|---:|---:|---:|
| 剧情 story · switch | 29 | 0 | 3 | 5 | 0 | 0.412 / 0.256 |
| 棋盘 tactics · sweep | 59 | 0 | 1 | 0 | 136 | 0.454 / 0.598 |
| 电路 circuit · pulse | 15 | 0 | 0 | 0 | 21 | 0.375 / 0.622 |
| 订单 workshop · sweep | 453 | 0 | 0 | 5 | 72 | 0.472 / 0.660 |
| 预判 duel · switch | 1,383 | 0 | 0 | 0 | 30 | 0.386 / 0.493 |
| 组牌 deck · switch | 403 | 0 | 5 | 5 | 85 | 0.379 / 0.332 |
| 瞄准采集 aim · sweep | 494 | 0 | 0 | 0 | 292 | 0.636 / 0.872 |
| 摆放 collect · sweep | 33 | 0 | 0 | 0 | 248 | 0.287 / 0.535 |

摆放在采集后有并行修改。[01:13:17 的独立复查](../../checks/phase5c/audit/actions/collect-followup.json)以相同公开条件验证新源码 `1d80b00869`，仍为 33 帧且三项对照有效。逐帧摘要与原记录不同，两次证据分开保存。

**需要保留的三个发现**

1. 剧情换手感的 292 帧中，指针缓动发生变化，所选项、确认入账和改口时点均相同。只记动画反馈。若要承诺操控借鉴，应展示可观测的确认缓冲或撤回时机，且不能暗改作者选择。
2. 电路的实际操作后得分依次为 0、1、3、5。一次接通多盏灯完全合法。重算端口连接能保留这种成功，也能拒绝未连通的伪得分。
3. 组牌去掉方向键仍能按原确认节奏完成。选牌会改变花费、抽弃牌和牌组，单个校准局无法证明策略有必要。后续应在独立任务中比较始终确认与主动决策的资源结余、代价和失败条件。不能据本局宣称策略深度。

## 3. 预登记操作协议

[控制器](../../checks/phase5c/audit/actions/drivers.mjs)只读当前快照。剧情根据线索关系选项，棋盘按最近目标走，电路在公开初始板上推导列位移，订单按库存和升级限制操作。仿真中没有调用产品测试、推荐按钮、录好的通关脚本或第一方评分。各运行时只验证一种公开初始配置，未遍历所有关卡。

[探针](../../checks/phase5c/audit/actions/probe.mjs)接受 `probe(createScene, config, controller)`。控制器每帧接收快照副本与从 0 开始的帧号，返回整数掩码，左、右、上、下、确认分别为 1、2、4、8、16。保持和释放逐帧显式记录。固定 1/60 秒，最多 3,600 帧。非移动玩法沿用目标 5，允许合法初始亮灯、联动跳分和可逆失分。每次得分必须有可核验的前置条件与实际结算。

- 首答输入须经 reset 和新实例各复演一次，核对逐帧状态摘要及实际事件序列。静置至上限或结算不得胜利。摘要只做完整性校验。[事件判据](../../checks/phase5c/audit/actions/events.mjs)逐步核对操作对象、合法性和结算。预览、等待、撤回不能充当有效落子或正式选择。
- 离散类至少有两次实质事件。分别屏蔽方向和确认，要求真实结算、库存、目标、局面或决策发生变化。混合类再要求任一通道缺失均无法完成。保留纯确认仍获胜的风险标记。五类连续移动仍须交付原协议的运动证据。
- 每次只改一个参数，其他六个字段与输入固定。玩法对照按 sweep → switch → pulse → sweep 切换，核实实际规则、动作、资源或目标后果。按原局分数相同的两组也须核对中间状态。若参数没有可观察差异，保持未证。
- 画面对照按 alpine → ink → neon → dusk → alpine 切换。要求操作结算一致。用[独立画布采集](../../checks/phase5c/audit/actions/visual.mjs)取标准输入第 0、30、60 帧，关闭文字绘制，分别计算实际像素强边与路径顶点占据格，投影缓存图层。原画面重新绘制须稳定。两种指标各需至少两帧 Jaccard 距离达到 0.25，单帧每侧至少 20 个有效格。仅换滤镜、色板或文字不能凭像素变化通过。相机抖动、重复纹理和遮挡仍需要审计方复看原图。现场只保存距离统计。
- 手感对照按 flow → snap → weight → flow 切换。每个方向按 42 帧、松 7 帧，再做四次反转与确认，共 292 帧。比较实际选中格、入账、转向、起跳状态或采集位置。至少 30 帧可比、两帧有效变化，连续位移额外要求归一化 RMS 不低于 0.02。剧情指针插值不计。节拍以确认偏移 −12、−6、−3、−1、0、1、3、6、12 帧检测有效窗口，补留延迟尾帧。两侧偏移 12 帧都应无法原样获胜，换手感须至少两种偏移结果变化。

## 4. 各引擎取证字段

所有快照共需 status、score、target。下表列主要材料，逐字段清单及分型以[接口约定](../../checks/phase5c/audit/actions/contracts.mjs)和登记单为准。位于在制目录的预判、组牌、瞄准、摆放只对采样时的源码成立。

| 引擎 | 关键快照 | 核验动作 |
|---|---|---|
| drive | distance、nextGate、offset、roadLimit、steering、offRoad | 经过上帧检查点且车身在路内 |
| fly | x/y/z、gate、gateIndex、vx/vy、misses | 在门平面插值，检验半径 |
| jump | jumps、landings、platform、x/y、nextX/Y、platforms | 起跳后进入星印范围 |
| traverse | x/z、speed、charging、capture、next.goal、fuel | 目标内停稳再点亮 |
| survive | x/y、cores、radius、gold、wind、hp、dash | 接触旧目标并改变对应库存 |
| story | phase、selected、committed、stock、history、clues、revisions、selectionPosition | 预览不入账，确认才兑现同一角色资源，改口不增分 |
| tactics | legal、waitCell、cursor、turn、unit、land、buds、lamps、foes、shadow、last | 区分等待、合法占领、同回合被清除与拦截 |
| circuit | cols、rows、cursor、moves、limit、tiles 的 ports/source/goal/partner | 独立重建双向通电路径及旋转、联动、移列 |
| workshop | selected、pending、raw、recipe、goods、shipped、coins、spent、revenue、upgrade、order | 原料、加工、升级和交货守恒 |
| duel | phase、goal、lane、airborne、dodges、charge、requiredAim、beatOffset、round | 预警后到位蓄力，窗口内回弹，抵达才结算 |
| deck | selected、hand、drawPile、discard、energy、spent、recovered、need、generated、offers、swaps | 出牌离手、资源扣回、补抽与增换牌保序 |
| aim | x/y、subject、radius、visible、aligned、focus、clicks、captured | 按下前目标可见且对准，对应位置实际进入采集记录 |
| collect | cursor、request、board、available、loose、adjust、decor、album、samples、done | 邻接摆放、临时错放、成对移除或整列验收守恒 |
| pulse | beatIndex、beatFrame、inputWindow、lane、cueLane、hits、misses、combo | 仅按键升沿，在正确列与窗口内计一次。当前为预留适配字段 |

五类移动只做初态、最多 120 帧标准输入和重置检查。跳跃在第 47 帧提前结算。节拍在采集时无运行时，合成用例不能替代真实验收。后续若字段不一致，须先独立登记适配器再执行，不能按已见题目补写。

## 5. 大样本入口与防误计

[汇总器](../../checks/phase5c/audit/actions/reduce.mjs)提供 `secondary(frame, records, {build,index,indexHash,reader})`，没有解封和读题功能。frame 由独立保管方按题序传入 1,000 个私有加盐的原始请求摘要。records 每行需 n、build、request、status、labels、probe 和 visual。完整例子见[合成反例测试](../../checks/phase5c/audit/actions/actions.test.mjs)末项。

1. 获授权后先固定候选、控制器、适配器与渲染环境，原三项只传一次。先沿用原审计的角色来源与换位审查，再独立核对上述不同输入下的真实效果。控制变量变化本身无法证明来自指定作品。
2. 审计方独立保管原始动作、对照、截图和来源材料。每份凭据按版本、序号、原始请求、完整输出、证据类型生成 receiptKey，凭据和附件用内容寻址，独立锁定索引摘要。实施方自报通过不能作凭据。任何静默替代、错版、重排和证据缺失不计成功。明确同意的替代另列，直档与含规则的局部分开。
3. 实际动作集合相同，且标准操作状态发生变化的帧序列差异少于 4 帧或不足共同区间的 5%，按连通分量保守合并。报告最大簇、碰撞率和全题占比。引擎名、画面、种子、文本与摘要不能拆簇。这种方法会合并部分同操作不同关卡，也可能受边界碰撞影响，需要保留原始轨迹复查。
4. 拒绝重复和越界记录，缺答、失败和无凭据保留分母。新增协议独立报告，不能覆盖原判。离线交付另需改版与断网凭据。没有真人、审美、策略深度或转化率结论。
