# 掌心礼岛 · construct

**双击 [evidence/play.html](evidence/play.html) 即可试玩。** 无需服务器或外部资源。切换连桥、花岛、围池会重开。右下可换世界、手感、难度、目标和种子。使用当前组件与公开播放器封装的独立接入样例，尚未注册进工作台。所有文件均在本目录，未改共享代码或旧版本。

[四世界开局小图](evidence/places/opening-all.png)　[搭成后](evidence/places/built-all.png)　[320 宽](evidence/player/sweep-320.png)　[390 宽](evidence/player/switch-390.png)　[横屏](evidence/player/pulse-844.png)　[桌面离线版](evidence/standalone-final/switch-1024.png)

## 一分钟试用

初始水墨、种子 2398、普通难度下，左边插旗的邮局在第三行。点邮局正上方的水格，桥一接通就有亮勾。点第一行左上角的礼屋，再点亮起的邮局，礼物沿桥送出。现在可以拆掉桥板，把它拿到新码头旁边再用。这个例子仅用于手工复验，生成与判定不按种子分支。

所有模式可在任意空水格直接搭建，再点原格拆回材料。键盘用方向键选格、空格操作。四邻相连，斜角不算。未达标时点目标先提示原因，移开光标取消，原地再试才扣一心。扣完失败，无时间限制。送礼的短暂动画期间不接受施工，进度在送达时逐个增加，达到目标就停止。后续材料用完也可以拆改，无需重开。

| 玩法与建议标签 | 玩家决定 | 对后续的影响 |
| --- | --- | --- |
| sweep 连桥送礼 · 自由搭桥、分支路网、路线规划 | 在海上铺一条主桥或散开搭分支。先选连通礼屋，再点可达的邮局或已送达码头。若多处可达，发货点由玩家选。 | 礼物沿当前真实连通路径移动。送过的礼屋成为新出发点。拆改会取消待发，桥板可以复用。 |
| switch 花岛拼形 · 海岛塑形、旋转、空间取舍 | 对齐图样中的蝴蝶结与花心，在花心周围造地。可整体旋转，不能镜像。只有与花心连通的草地计入判定。 | 多连一格会改变形状。孤岛可以留给下一张图，但要占库存。新花心占到旧地时自动退还该格材料。 |
| pulse 筑堤围池 · 岸线编辑、围水、面积控制 | 用堤石和天然礁石隔断花与外海，让含花水域恰好达到指定格数。外沿箭头表示仍与花相通的出口。 | 舍掉一个缺口可让水重新连海，填入一格可缩小池塘。旧堤保留，下一轮目标区域与面积会变，需选择复用、回填或拆除。 |

每局 7 × 5 格。简单、普通、困难依次给 4、3、2 心及 2、3、4 礁石。桥板 5/4/3、草地 6/5/4、堤石 10/9/8。花岛首轮难度和可用图样不同，围池从 2/3/4 格起。四个世界分别画出荷塘锦鲤、裂冰雪峰、沙洲棕榈、都市轨道倒影，信使也有不同装备。地域装饰不改变规则或可走格。海格中央有浅色点，带实心底座的礁石与地块才改变判定。

## 总控接入

- [index.mjs](index.mjs) 只有具名 `createScene(config)`，函数内自包含，移除导出关键字后可直接置于离线闭包。`engine='construct'`，`world=ink/alpine/dusk/neon`，`pattern=sweep/switch/pulse`，`feel=snap/flow/weight`，`difficulty=easy/normal/hard`，整数 `seed=1..9999`，`target=3/5/7`。调用 `step(1/60,input)`、`draw(ctx)`、`snapshot()`、`reset()`。画布逻辑 960 × 540。图层每局缓存一次，输入仅 left/right/up/down/action。按住方向可连移，动作按下沿只操作一次。
- [adapter.mjs](adapter.mjs) 导出 `createGestures`、`controlScheme`、`firstStep`、`decisionFor`、`makeDemo`、`explainFeel`，各函数独立可提取。建议只在 construct 分支委托。控制标签「搭拆」，上下键开启。`mountPlayer(el,createScene,cfg,createGestures)`。接入样例仅在测试宿主内把 `controlScheme` 接到新分支。点按坐标先换算至原画布，每格中心为 `(76+100×列,88+81×行)`，从 0 开始。点按转换为普通方向和一次动作，过程中核验局面、按键和逐帧位置。新点击替换旧操作，外壳键盘、暂停或重置时调用 `clear()`。试送选择码头后仍由玩家决定，手势适配器不规划路线。
- 快照包含 `status/score/target/hint/tick/held/selected`。`grid` 的值为 sea、built、rock、home、dock、goal，`stock/capacity/built/removed/placed/refunds` 表示库存和已建记录。`ready` 为当前达标目标，`armed` 为再试扣心的格号，-1 表示没有。桥用 `houses/docks/pickup/origins/route`，花岛用 `pin/shape/connected`，围池用 `pin/quota/water/openSea`。`remaining/travel` 为送礼动画剩余步与总步，`last` 是上次交付记录。`serial/event` 记录最后一次操作反馈，`cursorX/cursorY` 是选择动效跟随位置。公开数组均返回副本。
- 同一段 96 步屏幕演示第 10 至 41 步按右键。首格立即移动，三手感延迟 10/19/29 步后每 6/10/14 步连移。用公开 `clockRate/advanceClock` 跑三种布局和七种节奏，灵敏、平顺、惯性在标准节奏停第 7/5/4 列，舒缓停第 6/4/3 列，其余停第 7/5/4 列。没有暗中改变动作内容。
- [tests/replay.mjs](tests/replay.mjs) 的 `makeDriver(config)` 只从公开棋面推导施工方案，输出普通按键。只用于演练，不随离线样例分发。桥查已建与可搭节点，花岛枚举旋转，围池枚举当前花心的小片四邻水域。没有预存通关路线。

## 实测、反例和边界

[矩阵与盲按记录](evidence/runs.txt)　[浏览器输入和截图摘要](evidence/player/player.json)　[同机位场景记录](evidence/places/look.json)　[离线版加载](evidence/standalone-final/standalone.json)

- 11 项测试通过。对 1 至 9999 每个种子跑三档难度和三种布局，共 89,991 个开局配置，使用 7 目标。不等于每个配置都完整通关，也不保证每个种子开局独一无二。另将 4 世界 × 3 布局 × 3 手感 × 3 目标 × 3 难度 × 3 种子共 972 个组合用公开输入完整通关，逐步核对分数、库存、目标与重置。自动走法各模式最长 15.35、18.40、22.00 秒，不能推断真人用时。
- **保留的反例**。最初桥一通、点礼屋即送。矩阵的第六种盲扫在水墨、简单、7 目标、种子 4387 的三个手感都曾误打通关。按 4 帧一个格子，先按动作、两帧后横移，走 6 格后换行并反向。现改为先选礼屋，再由玩家点选可达码头发货。施工会撤销待发，交付必须有实际路径。这是所有桥局共用的规则。初版为开发时观察，未保存初版二进制。原输入仍在 `tests/matrix.mjs`，现版 1,458 条对照无胜局。
- 扩测 100 个新种子、三档难度、最短 3 目标、六种扫描与循环，5,400 条无通关。花岛 33 条碰巧交付一份，未到第二份。不能保证任意盲序列都不可能幸运获胜。未按输入频率或具体题目施加限制。
- Chrome 使用隔离配置与调试管道，无服务器。320 × 640、390 × 844、844 × 390 三种触屏模拟和 1024 × 600 键盘各三种模式，共 12 组完成搭建、拆回及首份交付。实际点按玩家按钮和格子，按钮中心可命中、无画布遮挡。离线 HTML 另在两种尺寸切换三种模式。320 宽每格仅约 31 × 25 CSS 像素，手大时建议横屏或使用方向键。没有进行实体机或真人可用性验收。
- [初版美术](evidence/preview/opening-all.png)中世界主要依靠水色与天际线区分，已在 [候选版](evidence/places/opening-all.png)扩展地形。`evidence/standalone/` 为低分辨率下底栏需滚动的旧预览，`standalone-final/` 已把桌面配置移到右侧。后续还需总控验证工作台调色、完整离线包装与新手引导。当前非联网、非开放世界、无永久存档与多人协作。

## 复跑

从项目根执行。后三条需要本机 Chromium，浏览器脚本可通过 `CHROME` 指定 Chrome 路径，采用新建隔离目录，不动共享端口。每次实绘写入 `evidence/` 新时间戳子目录。离线检查会比对生成器使用的播放器、CSS、组件及适配器与保存的 HTML 是否匹配，主线升级后若有出入需重新评估。

```powershell
Set-Location production/forge/construct
node --test tests/construct.test.mjs
node tests/matrix.mjs
node tests/blind.mjs --long
node tests/seeds.mjs --all
node tests/look.mjs
node tests/player.mjs
node tests/preview.mjs
```
