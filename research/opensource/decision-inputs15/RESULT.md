# 第十五轮 · 同一串动作，两种结果

[本机演练](http://127.0.0.1:47361/research/opensource/decision-inputs15/lab.html) · [单文件离线版](offline.html) · [参数卡](records.json) · [枚举明细](verification.json)

**内测建议**　把“拒绝的原因”和“下一步还能做什么”一起交给制作单。备货被拒要保留钱和货，投错站要保留已查证物，拍点合格仍要告诉玩家是否进门。三项均为独立实验，未改产品、既有索引和服务配置。下列路径数均为指定输入范围内的计数，不能解释成真人通过率。

## 先试三组同输入

| 本地实验 | 两边收到的动作 | A 结果 | B 结果 |
|---|---|---|---|
| [备货](http://127.0.0.1:47361/research/opensource/decision-inputs15/lab.html?case=stock) | 进、进、交大、进、交小 | 每份 2 币，交齐余 12 币 | 每份 3 币，第二次进货缺 1 币，最终仅交小单余 6 币 |
| [证物](http://127.0.0.1:47361/research/opensource/decision-inputs15/lab.html?case=proof) | 查印章、投西湾 | 只验站名，签收 | 还缺票根，保留印章。补看票根再投西湾可签收 |
| [节拍](http://127.0.0.1:47361/research/opensource/decision-inputs15/lab.html?case=gate) | 正拍、晚 60 ms、晚 120 ms，各独立试一次 | 通过、通过、拍外 | 门外、通过、拍外 |

每个按钮同时作用于两版。「重放示例」替换当前轨迹，之后可继续操作或撤一步。两边独立判定，已完成的一边冻结，展示时仍记录后续相同输入。节拍每次试按独立判定。界面最多保留 64 步，重开清空当前实验，三个页签只在本页内存保留进度。

### 造场自拟数值与反例

1. **备货**　初始 5 币，仓位 2 份，按份预付。小单 1 份换 4 币，大单 2 份换 7 币，先交大单另加 2 币。两单各一次。单价为 2 币时大单先交多赚 2 币，涨至 3 币就不能先凑齐两份。改成进、交小、进、进、交大，两版分别余 10 和 7 币。原路线受阻后继续进、进、交大也可完成。枚举 3⁵ = 243 串五键输入，达标序列由 3 种降至 1 种。逐前缀检查 1,498 次拒绝均未扣款或改货。
2. **证物**　桥头蓝印早班、西湾蓝印晚班、山门红印晚班。蓝印与晚班各自匹配两站，同时符合的只有西湾。严格版须实际查看两件，重复查看同一件不增加进度。完整验收还要试「印章、票根、桥头、西湾」，第一次投错应保留两件。5⁴ = 625 串四键输入，A 有 369 串签收，B 有 32 串，其中 16 串先投被拒后补救成功。完成后的多余按键保留在计数内。双栏用于比较，A 的反馈会提示 B，不能测独立推理难度。
3. **节拍**　输入时差 t 取 −180 至 +180 整数毫秒。正拍位于门心左侧 60 厘米，每秒向右 5 米，按下时的横坐标为 `−60 + 0.5t` 厘米。时间条件 `|t| ≤ 90`，位置条件 `|x| ≤ 30`。361 个采样点中 31 个两项均合格，150 个仅时间合格，90 个仅位置合格，90 个两项均不合格。交集为 +60 至 +90 ms，含端点。+59 ms 差 0.5 厘米进门，+91 ms 已进门但晚 1 ms。这里用指定时间戳，不测人的反应时或设备音画延迟。

## 上游原值和固定定位

### 备货和回款 · Raj Dhakan

[rdhakan13/CoffeeShop-Simulation · c8469c512](https://github.com/rdhakan13/CoffeeShop-Simulation/commit/c8469c512812443f9881b7e804833ebcfcc50fda) · [MIT 许可](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/LICENSE#L1-L21) · 提交身份 rdhakan13 · 二次摘要一致

**原实现**　初始现金 £10,000。Milk 容量 300 L，月耗损比例 0.4，供应价 £0.30/L。补货量为已用量加剩余量损耗向上取整，最多补至容量。输入需求按售价除以制作分钟数降序排。

**推导和边界**　假设月末用了 100 L，尚余 200 L，则需补 180 L，支出 £54。只算奶这一项，未含其他原料、员工、库存费用或租金。按售价/分钟排不等于按利润或现金排。原作按月补货且依次扣款，可能在后续原料前破产，不能推断整篮交易回滚。只阅读经营计算路径。依赖、品牌和美术不在本研究使用范围。

- `CoffeeShop.py`　[L39-L58](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/CoffeeShop.py#L39-L58) · [L108-L148](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/CoffeeShop.py#L108-L148) · [L442-L455](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/CoffeeShop.py#L442-L455) · [L466-L474](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/CoffeeShop.py#L466-L474) · [L541-L552](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/CoffeeShop.py#L541-L552) · [L599-L624](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/CoffeeShop.py#L599-L624)
- `CoffeeType.py`　[L15-L26](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/CoffeeType.py#L15-L26) · [L32-L41](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/CoffeeType.py#L32-L41) · [L61-L71](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/CoffeeType.py#L61-L71)
- `Ingredient.py`　[L86-L96](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/Ingredient.py#L86-L96) · [L108-L130](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/Ingredient.py#L108-L130)
- `Supplier.py`　[L12-L24](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/Supplier.py#L12-L24)
- `main.py`　[L76-L79](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/main.py#L76-L79) · [L217-L223](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/main.py#L217-L223) · [L332](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/main.py#L332) · [L362-L373](https://github.com/rdhakan13/CoffeeShop-Simulation/blob/c8469c512812443f9881b7e804833ebcfcc50fda/main.py#L362-L373)

### 证物与退回 · Kelvis Guerrero

[Kelvis123456/detective-game · 5b61f69e2](https://github.com/Kelvis123456/detective-game/commit/5b61f69e267f7ec795560b118f8bf42f6a068108) · [MIT 许可](https://github.com/Kelvis123456/detective-game/blob/5b61f69e267f7ec795560b118f8bf42f6a068108/LICENSE#L1-L21) · 提交身份 Kelvis123456 · 首次正文核实，二次连接中断

**原实现**　CaseEngine 用集合存已收证物 ID。非空类别须引用已收集且在允许列表内的 ID。目标正确后检查 3 类，3/3 才进完整推理分支。未配置或空列表的类别直接通过。同一来源的连线可覆盖。

**推导和边界**　3 是类别数，非证物件数。空表使类别自动通过，不能推出所有章节都必须逐条查看。上游可能接受目标正确但推理不全的结局。拒绝后原地补证再验是本次演练设定。未复制原作剧情和任何具体案件。只核收集去重、引用条件和评分。剧情、叙事文本、角色、图像及音乐均未取用。

- `src/engine/CaseEngine.ts`　[L132-L148](https://github.com/Kelvis123456/detective-game/blob/5b61f69e267f7ec795560b118f8bf42f6a068108/src/engine/CaseEngine.ts#L132-L148) · [L170-L182](https://github.com/Kelvis123456/detective-game/blob/5b61f69e267f7ec795560b118f8bf42f6a068108/src/engine/CaseEngine.ts#L170-L182) · [L32-L35](https://github.com/Kelvis123456/detective-game/blob/5b61f69e267f7ec795560b118f8bf42f6a068108/src/engine/CaseEngine.ts#L32-L35) · [L99-L101](https://github.com/Kelvis123456/detective-game/blob/5b61f69e267f7ec795560b118f8bf42f6a068108/src/engine/CaseEngine.ts#L99-L101)
- `src/engine/EvidenceEngine.ts`　[L73-L84](https://github.com/Kelvis123456/detective-game/blob/5b61f69e267f7ec795560b118f8bf42f6a068108/src/engine/EvidenceEngine.ts#L73-L84) · [L87-L100](https://github.com/Kelvis123456/detective-game/blob/5b61f69e267f7ec795560b118f8bf42f6a068108/src/engine/EvidenceEngine.ts#L87-L100)

### 拍点与门宽 · TLongzuize

[TLongzuize/Rhythm-Forge · 1896537a1](https://github.com/TLongzuize/Rhythm-Forge/commit/1896537a1a63a50dcc47a70aebeee40d07ebe2ae) · [MIT 许可](https://github.com/TLongzuize/Rhythm-Forge/blob/1896537a1a63a50dcc47a70aebeee40d07ebe2ae/LICENSE#L1-L21) · 提交身份 TLongzuize · 二次摘要一致

**原实现**　普通按键候选查找窗为 ±220 ms，排除已判音符，按轨道或映射后的输入位置筛选，再择最近。judgeDelta 按绝对时差以 ≤ 45、70、100、135、170、220 ms 分为六档，超过才落到 miss 档。

**推导和边界**　不同轨道的更近音符可能不是合法候选。超窗时可能根本没有候选，不能把每次空按都解释为立刻记 miss。上游用离散轨道。内测改用连续横坐标和门宽，没有音频设备、输入延迟、长按或录制回放路径的校准。只核单次按键的时间窗与轨道筛选。音乐、谱面、主题素材、商标、依赖均不取用。

- `src/app.js`　[L2171-L2181](https://github.com/TLongzuize/Rhythm-Forge/blob/1896537a1a63a50dcc47a70aebeee40d07ebe2ae/src/app.js#L2171-L2181) · [L2204-L2211](https://github.com/TLongzuize/Rhythm-Forge/blob/1896537a1a63a50dcc47a70aebeee40d07ebe2ae/src/app.js#L2204-L2211)
- `src/core.js`　[L448-L460](https://github.com/TLongzuize/Rhythm-Forge/blob/1896537a1a63a50dcc47a70aebeee40d07ebe2ae/src/core.js#L448-L460)

## 官方说明交叉核对

- [Unity Economy 的虚拟交易说明](https://docs.unity.com/en-us/economy/sdk/purchases)区分作为代价消耗的货币或库存与获得的回报，还可指定库存条目。本实验只用本地整数账本，拒绝时不改变状态是本地验收条件。未调用任何经济服务。
- [Unity AudioSettings.dspTime](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/AudioSettings-dspTime.html)以音频系统处理的采样为基础、单位为秒。[Epic Quartz 官方说明](https://dev.epicgames.com/documentation/unreal-engine/overview-of-quartz-in-unreal-engine?lang=en-US)给出 48 kHz 下 2,048 个采样约 43 ms 的缓冲示例，另讨论线程延迟与提前调度。跨实现应先对齐事件与谱面时钟再换单位。不能把 43 ms 当设备通用补偿。两个引擎文档只用于边界核对，不计新增源码仓。

## 检索、许可与复验

第十五轮内部核对日期为 2026-12-15。两轮中英文 X 公开检索未核实相关作者原帖，X 归因 0。匿名仓库搜索遇限流后改查 GitHub 公开网页。三个项目均核对仓主提交身份及同版本 MIT 许可。推理项目排除了机器人提交和没有根许可的较早修订。只阅读相关计算逻辑，未执行外部工程，未引入源码正文、角色、音乐或其他资产。

[proof.json](proof.json) 保留 3 个提交、9 份实现与 3 份许可共 28 处定位、字节数、行数与 SHA-256，blob 按 Git 文件对象格式本地推算。首次 12 份均核实。二次比对咖啡、节奏共 9 份一致。证物仓二次回查连接连续中断，已隔离，不宣称二次通过。检索词、异常及范围见 [sources-status.json](sources-status.json)。

[AG 快照](../verified-search/complete/catalog.json) 与 [AH 扩展](../transfer-controls/records.json) 合并为 469 仓。按仓主与仓名忽略大小写排重，本次新增 3 仓。内存查询预览 472 仓、507 条依据，既有固定实现统计仍为 450 仓，两批共 7 仓作为扩展声明。**新增是一个模拟器与两份游戏的局部逻辑，不能计为三个已集成组件。**

在本目录执行以下命令。前两项离线只读，第三项对照本机既有服务并更新本目录截图。最后一项可选联网核对已通过复测的两仓，不会改写原凭据。

```powershell
node build.mjs --check
node verify.mjs
python -B -X utf8 edge.py --service
python -B -X utf8 recheck.py --check r c
```

本机服务的安全策略限制内联脚本，服务入口应同放 **lab.html 与 lab.js**。离线分发演练只需 **offline.html**，不要把内联版当作服务入口。页面代码从 [模型](model.mjs)、[页面](shell.in) 和 [交互](view.js) 生成。只运行 `python -B -X utf8 edge.py` 可在没有本机服务时核查离线内嵌页。

Edge 159.0.4402.55 检查同源服务页 [1030 宽](web.png)、[320 宽](web-small.png) 及 [服务直开](service.png)，也在本地内嵌单文件页检查 [1110 宽](desktop.png)、[390 宽](mobile.png)、[320 宽](small.png)。按钮、拒绝、补救、撤一步、重开、切换保留、时差边界与宽度检查通过。绿条是检查框架。未实测实体手机、音频设备、生产主线或真人喜好。
