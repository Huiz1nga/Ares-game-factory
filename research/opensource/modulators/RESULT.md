# 一招两局 · 同一输入，什么会改变选择

第 12 轮 J 批　2026-12-15　项目基线 `d82e151`

**先试 [离线合集](lab.html)。** 例如选茶铺，点「先烤饼」，把 B 局等茶时限从 4 秒拨到 5 秒。饼都能按时做好，茶从超时变成压线交付，先烤饼的收益由 4 变 10，超过先做茶的 6 分。将时限拨回 3 秒，A、B 结果应完全相同。

滑杆只改 B 局。点任一动作或按数字 1、2，两局会同步重放这个动作。表内勾号表示两种做法中哪种收益高，下面列出所有取值区间。展开「复现步骤与设计依据」即可选中当前条件下的制作单文字。双拍还可直接在「点两下」按钮试打，或聚焦按钮后敲两次空格。按复位回到 175 毫秒示范。所有页面都有静态结算，动画只说明结果，不按播放速度计分。

## 六个单文件实验

每个页面可单独带走。下表的数值是为隔离变量专门设定的原创小局。A、B 两列均按动作一 / 动作二排列，单位见表。各局只比较一回合收益，不代表长期玩家偏好。

|单页|动作一 / 动作二|只改这一项|A 的两项收益|B 的两项收益|选择转折|
|---|---|---|---|---|---|
|[海钓](play/tide.html)|拉紧 / 松线|冲力 3 → 7 格|8 / 3 米|0 / 3 米|初始 4，合计到 10 断线，冲力 6 起选松线|
|[茶铺](play/tea.html)|先茶 / 先饼|等茶 3 → 6 秒|6 / 4 分|6 / 10 分|第 5 秒仍收茶就应先烤饼|
|[跃谷](play/leap.html)|边缘跳 / 晚 3 帧|离台宽限 1 → 4 帧|4 / 0 分|4 / 7 分|60 Hz 下允许到第 3 帧，才值得晚跳|
|[星港](play/route.html)|直达 / 经停|起航费 5 → 11 点|11 / 14 点|5 / 2 点|经停多赚 8 点也多付一次费用，8 点打平|
|[雪运](play/snow.html)|近站 / 远站|额外滑 0 → 2 格|6 / 0 分|0 / 6 分|滑 1 格两站各 3 分，滑 2 格选远站|
|[双拍](play/beat.html)|长音 / 双拍|容差 35 → 90 毫秒|4 / 2 分|4 / 7 分|目标 240，示范 175，偏差正好 65 也算中|

## 先确定上游究竟改变了什么

* **按住收线**　[line](https://github.com/masafykun/sea-fishing/blob/e8f4e1ed5966d2c5ea6b771135dd03aa7f428baf/src/Scripts/FishingGameManager.cs#L419-L440) 在张力达到 0.97 时逃鱼，[安全区外收线](https://github.com/masafykun/sea-fishing/blob/e8f4e1ed5966d2c5ea6b771135dd03aa7f428baf/src/Scripts/FishingGameManager.cs#L455-L468)仍有四分之一进度。[surge](https://github.com/ItsJazii/lantern-hallow/blob/76fc240b4c8eb04112ea153785b40254ff185c45/game/scripts/fishing/fishing_controller.gd#L319-L335) 在张力达到 1 时回吐 0.12 进度，并将张力卸到 0.35。按住同样会冒险，重来与可恢复的损失会改变愿意冒险的程度。海钓小局采用一次断线，并自设松线保底。
* **延迟处理**　[patience](https://github.com/NikolayS/simbucks/blob/8d962e585cfbf1cdeb731bc8b676c46e6fd8015f/src/game/customers.js#L548-L553) 对累计等候量用严格大于判断，等于时仍能继续。[queue](https://github.com/ryanshatz/the-call-floor/blob/0235b5a2b61cd185c68c02f9bca2584a71ec9d28/src/models/Dialer.js#L42-L48) 用随机抽样与概率比较。茶铺用前一种模型，才能让第 5 秒交付成为可预测的选择。把放弃概率当等待秒数会破坏该结论。
* **同一个跳键**　[grace](https://github.com/chuckabox/Pixel-Heart/blob/f7e3ddbcc14a6483305a5c52e4ed2692dceb2dca/player.gd#L54-L69) 离台后还可触发地跳，从而保留一次空跳。[edge](https://github.com/aydenspringer/BlockHit/blob/eaaf04590614bcca85069ceff7c5b716387e5612/src/Player/PlayerController.cs#L64-L109) 的按键缓存先扣帧再看触地，6 步缓存到第 6 步已清。[buffer](https://github.com/kaushalmeena/marble-runner/blob/c4890ca468a54600db135659f82bf480de16cc5b/player/marble.gd#L233-L252) 按住还会刷新缓存。跃谷只设离台后宽限，没有模拟另两种机制。
* **切分航程**　[fuel](https://github.com/Ovid/tramp-freighter/blob/cc7e63237f0efaf99917c7ec312aea95888b78e2/src/game/game-navigation.js#L57-L69) 有每段固定消耗和距离项，[engine](https://github.com/eriknyquist/deep_space_trader/blob/3deea5ae47e4154ffa44e1079ad4b9b280240602/deep_space_trader/game_state.py#L345-L353) 的距离费另受等级、取整和最低费用影响。星港只保留分段固定成本，直达净值为 16 − 起航费，经停为 24 − 2 × 起航费。若加入资金门槛，先检验是否付得起，再比收益。
* **只推一次**　[ice](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/src/rules.rs#L966-L992) 允许冰上继续滑行，改变可达位置。[par](https://github.com/agayushh/boxctl/blob/3f0d1a29a9006d01224ed9b4bcab3bd63d83fcc0/src/scores/store.ts#L95-L110) 通过步数阈值改变通关评级。雪运用距离计分，先验证停车格，再比较扣分。只改评级无法证明运动规则有变。
* **同一记敲击**　[guitar](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/fofix/game/guitarscene/instruments/Instrument.py#L636-L660) 的候选窗在每分钟 120 拍、[档位 2 和 3](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/fofix/game/guitarscene/instruments/Instrument.py#L170-L182) 时[分别为 142 与 156 毫秒](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/fofix/game/guitarscene/instruments/Instrument.py#L608-L609)。[track](https://github.com/henryzt/Rhythm-Plus-Music-Game/blob/073aa77b8a142aabc8014f02fb7177a118e8c30d/src/javascript/track.js#L31-L36) 比较相对偏差，[late](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/scripts/game/NoteManager.gd#L259-L268) 先看碰撞再判漏。双拍使用整数毫秒的对称窗，保底长音直接结算。没有音频延迟测试，也没有用上游音乐。

更多项目见 [44 条固定行号索引](SOURCES.md)。其中包括移动与转向、作物日切、资源冻结、配方顺序、回合顺序、计分与失误恢复等。局部条件、换值依据、单位和两个结果分别记录在 [records.json](records.json) 的 `trial` 中。它们是静态推演，对照页使用另一套明确给定的参数。

## 已经在造场组件上验证了什么

[bridge.mjs](bridge.mjs) 只调用同一工作区四个现有组件的公开入口，用五键、`step(1/60, input)` 与 `snapshot()` 做合成试验。[bridge.json](bridge.json) 保存文件哈希、采样方式、首组可复算明细及统计。前三项各取 24 个不同种子，覆盖四个世界和三种目标，普通难度。采收直接用 `createHarvest` 的三档难度。**合计 441 条局部输入轨迹**，没有全局通关或真实用户评测。

|组件与轨迹数|输入与实测结果|可以直接验收的区别|
|---|---|---|
|[节拍](../../../production/forge/pulse/index.mjs) 96 条|`pattern=pulse` 首拍，提前 7 帧时 flow 命中、weight 抢拍。晚 8 帧时 flow 漏拍、weight 命中。两种手感的首拍起点相同。|把早按与晚按分列。flow 的早晚窗口为 8 / 7 帧，weight 为 5 / 8 帧。不能笼统写成一个更宽。|
|[跳跃](../../../production/forge/jump/index.mjs) 192 条|`sweep` 一直向右，首次快照离地后再数。第 6 帧 flow、snap 都能跳，7 和 8 帧仅 flow 能跳，9 帧都不能跳。|以离地时刻对齐，记录 `jumps` 和 `jumpKind`。手感也会改变速度，不能用绝对开局时刻比较。|
|[调度](../../../production/forge/dispatch/index.mjs) 144 条|`sweep` 最早的双艇订单，第二艇在最迟帧派出仍交付，晚一帧就漏单。首组 flow 的两次试验均在 212 帧派第一艇，第二艇 214 帧成功、215 帧失败。三种手感各按实际航程重算。|用公开的截止帧 − 向上取整的剩余工作帧 − 航程帧 + 2 计算最迟发令。发令当帧飞行，到岗当帧工作，最后一帧也可完成。|
|[采收](../../../production/forge/harvest/index.mjs) 9 条|按住 80 帧再松到第 160 帧，保留 729.167 毫秒进度。按住 81 帧再松，和连续按 87 帧一样，都在第 87 帧过载。三档难度一致。|放开后仍要经历卸力，越过危险线之前继续累计热区时间。提醒应比失败更早出现。|

这四项可立即作为制作单验收建议。现有产品没有接入本批模块。星港的分段费用、雪运的目标评分，以及小局的保底收益都需要新增规则，不能当作现有手感开关。制作单若需要按模型取值，可从 [model.mjs](model.mjs) 调 `match(id, setting, gap)` 取两种动作的结算，`bands(id, gap)` 取最优区间，`brief(id, setting, action, gap)` 取复现说明。动作索引为 0 或 1，平手的 winner 为 −1。双拍以外忽略间隔，默认 175 毫秒。各页的默认结果见 [examples.json](examples.json)。

## 证据与限制

- [audit.py](audit.py) 从历史十份索引重建 266 个主仓，计入别名等已有标识共 274 个名字，大小写折叠后排重。新增 **44 个主仓**，其中 **41 个游戏项目、1 个演示、2 个打字工具**。三项已知异名或同作不重复计，累计 **310 个主仓**。没有按单个依赖或每份文件计数。未对全网未声明的镜像做代码相似度扫描。
- 新增项目按实现环境含 Web 14、Godot 12、Unity 5 及其他 13。只读公开固定文本，未运行仓库、未复制媒体或第三方实现、未以社交热度作证。本批没有新增 X 原帖或 UE 样本。游戏项目包括短作、课程作业和需要外设的项目，未逐一试玩。
- [联网复核报告](report.json) 记录 167 份固定文本 SHA-256 匹配，含 44 份项目说明、44 份主许可及 79 份实现、配置和补充许可等材料。每行资料有完整提交号、直达行号和文件摘要。复核哈希只说明文件一致，机制解读仍需对照所列行。
- 按主许可文本分组，MIT 33、MIT/X 1、Apache-2.0 2、Apache-2.0 或 MIT 1、BSD-3-Clause 1、GPL-3.0 正文 4、AGPL-3.0 正文 1，另有 1 项 FoFiX 所选文件明示 GPL 2 或以后版本。不从仓库根许可推断字体、商店素材、曲目、角色或引擎授权。所有互动页使用本地自绘几何图形，未引入音频。
- [桌面图](desktop.png) 和 [320 像素宽验证图](mobile.png) 由本机 Edge 无头模式离线生成。每页测试两项动作、所有滑杆取值、加减按钮、展开说明、复位、横向溢出。双拍额外合成两次触控与键盘事件。页面支持纵向滚动，未做实体手机、浏览器跨平台、输入延迟或玩家偏好验证。

## 如何复查

在项目根目录用 PowerShell 执行下列命令。无需安装依赖或启动端口。前四项为本地检查，第五项用 Windows 已有的 Edge 重制截图，最后一项可选，联网只读取固定公开文本。

```powershell
Set-Location -LiteralPath './research/opensource/modulators'
python -B -X utf8 audit.py
node --test lab.test.mjs
node build.mjs --check
node bridge.mjs --check
./capture.ps1
python -B -X utf8 audit.py --online
```

`node build.mjs` 从本目录的模板、自绘程序、模型和观察摘要重建 6 个单页、合集、索引与例子。11 项 Node 测试包含 44 对局部判定、默认得分、六组共 59 个参数取值、双拍 42,021 组间隔与容差组合以及离线依赖检查。若生产模块或历史库已更新，先比较哈希或主仓数量，再解释与当前结果的差别。
