# 同一个决定，改变后半局

造场第 13 轮 Y 批。2026-12-15。新增内容只在 `research/opensource/routes/`。没有修改生产组件、旧研究或工作台。

**最值得先试的是 [拆桥货栈](bridge.html)**。保留 6 格油，点“接着走 B 路”，先装满再走快路，货会送不到。退回装货前，选“留出一格”，同一条船现在能带两箱回来。桥板去了船上，桥的位置不能同时保留。这一个状态变化把建造和返航连在了一起。

## 交给作者的三张实验卡

每张卡都是独立 HTML，直接双击可玩，无库、外部字体、网络请求、媒体或服务器。共用规则和本次自绘矢量图已经打入每个文件。操作三步，可撤回、点历史重走、切换条件重开，底部 A/B 可以从第一步之后接手。两路使用相同初始条件和后续指令。换条件时两路同时重算。所有系数均为实验自设。

|入口及第一步|后续操作相同|初始条件 A / B|换条件 A / B|反例与补救|
|---|---|---|---|---|
|[拆桥货栈](bridge.html)　A 保桥，B 拆桥|装满、走可用快路|油 6 格，4 / 0 币|油 7 格，4 / 12 币|油 6 格也能拆桥，少装一箱可赚 8 币|
|[月光奶铺](night.html)　A 装冰，B 不装冰|买满、全部煮汤|炎夜，10 / 6 币|凉夜，10 / 12 币|炎夜带冰能做拼盘，打烊 12 币。凉夜不带冰做拼盘，打烊 14 币|
|[云港双铃](signal.html)　A 呼叫，B 独行|顺接小件、优先重单|第 4 拍关门，11 / 7 分|第 3 拍关门，2 / 7 分|提前关门仍可呼叫，取消小件，压线拿 9 分|

**A/B 是局部对照。** 后续采用同一规则，得到的装载量、路线和订单可以不同。它不等价于每个开局都走最优解。上表三个补救动作专门保留了后续决策权。

- 建造写入道路和容量。保桥 1 箱走 2 格，拆桥 3 箱绕 4 格。油耗为路程格数加箱数，足额才得每箱 4 币。借鉴 [Tiny Town 的道路与车流](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/src/life/TrafficSim.ts#L493-L502) 和 [Industry Idle 储能容量与充电速率](https://github.com/fishpondstudio/IndustryIdle/blob/2f0cc5092ae1a4a6efd9d99aa07521e2d660666e/assets/Script/CoreGame/Logic/Production.ts#L260-L279)。实验自行加入桥板回收和返航油耗。
- 采购同时写入剩余篮格与保鲜能力。起始 6 币，每瓶成本 1，炎夜无冰最多坏 2 瓶。汤每瓶卖 3，拼盘两瓶卖 8，剩余转成汤。借鉴 [Crew and Crop 的在途占仓](https://github.com/kangkungmozzarella/crew-and-crop/blob/16684a8944bfea52b68e80859bd0bb785e76ba6b/public/game.js#L28-L30) 和 [跨日推进](https://github.com/nadia-nh/rc-godot-farm-rpg/blob/c80e6e85af60469b322f7cc696e8556bf0ee9438/scripts/crop_node.gd#L17-L38)。本页的保鲜损耗与配方由本地设计。
- 联络写入到岗时刻和队伍人数。呼叫耗 1 拍，伙伴第 3 拍到，自己行程 2 拍，小件多占 1 拍，得 2 分。准时交重单需两人在场，得 9 分，否则自己准时最多得轻单 5 分。借鉴 [采收者影响货物入库时机](https://github.com/tanuu5/astra-potato-farm/blob/88a0923b260a80f63d231fe230364a9701f1918a/src/game/Game.js#L630-L647) 和 [岸上暂存与装船分账](https://github.com/MrCull/shipping-container-sims/blob/f7be805c06085e47098f4b202a5a4f80e2531312/src/sims/box-empire/modules/operations/jobCompletion.ts#L145-L176)。联络与交件场景为原创组合。

## 如何在制作单使用

`pairing.mjs` 是无依赖模块。`engines()` 给出 25 个公开 createScene 入口键。`linkFor(config)` 每次返回一条作者改法，包含前一步选择、应记住的量、后续玩法要读取的量、消除差异的对照和推荐小实验。未知引擎返回 null。只按引擎提出选项，不能据此宣称具体作品已有该能力。

```js
import {linkFor, judge} from './pairing.mjs'
const plan = linkFor({engine:'construct'})
// 先选拆桥或留桥，再看后续送货距离。对照时改拆非关键支路。
const a = {start:'同图同油6', first:'保桥', carry:'桥在', follow:['装满','走快路'], effect:4}
const b = {...a, first:'拆桥', carry:'桥断', effect:0}
console.log(plan, judge(a,b))
```

建议只给一条改法，先展示可见代价，再预告下一步能否执行。用户尝试后把本局的结果和换条件的反例一起显示。制作单需要保留如下三件事。

1. 先保存同样的可见起点，固定地图、时间和随机输入。只改变一次决定。起点标识由调用方提供，脚本不读取用户存档。
2. 比较中间状态和后续可达性、代价或收入。操作序列不同、记录不全，或两种输出相同，`judge` 返回证据不足。不要把换台词、换皮或直接加分当成串联。
3. 做破坏性假设的反例，例如统一两条路的长度或改成凉夜。即便两路有差值，仍可能有多个状态共同变化。这个轻量校验不能证明唯一因果，也不能替代游戏内部测试。

### 两个生产组件的真实回放

`bridge.mjs` 检查 25 个公开入口存在，另用五键实跑 `story/pulse`、`idle/pulse` 两个组件。仅用 createScene、step、snapshot，1/60 秒步长，每个按键按一帧、松九帧。四世界 × 六种子，固定 easy、snap、目标 3。每个组件 24 对，共 96 次独立回放。详见 [原始观测](bridge-results.json)。

- 故事首步选左或右，其后均按四次确认。第一位同行者被记住，末章油与绳的成本分别为 2 / 3 或 3 / 2，帮助方向会随首选互换。48 次故事回放中 24 次受助路线仍提示余量不足。不能把“减一”直接写成“解锁通路”。
- 经营先共同按一次蓄力。第二次按下或等相同帧数，此后均为右、确认、右、确认。成功爆发时热芯从 0 变为 1，升仓后回到 0，容量从 2 变 4。只蓄一次无法爆发，容量仍为 2。只验证这组初始余额，未穷举所有难度和手感。

## 来源、排重和许可

[逐项定位](SOURCES.md) 与 [机器记录](records.json) 对应 25 个主仓，均有公开账号、完整提交、机制文件行号、许可原文、范围及反证建议。静态核验 75 份固定文本，二次按字节比对 SHA-256 全部匹配，见 [报告](report.json)。没有执行上游代码。资产只看许可说明，场景文本仅核对参数，未下载模型、图像、音乐、整仓或商业素材。

|口径|实核结果|
|---|---|
|历史排重|355 个主仓加历史别名共 366 个名称，忽略大小写。新增 25，累计 380 个主仓|
|平台|Web 16、Godot 7、Unity 2。未将本次未证实的 UE 线索计入|
|类型|游戏 12、原型 7、模拟 3、搭建沙盘 3。未把原型宣称为完整游戏|
|根许可文本|MIT 21、GPL v3 文本 4。未推断 GPL 的 only 或 later，未据此认定商用资产可用|
|AI 开发自述|4 项，均见作者仓 README。没有把运行时调用模型算作 AI 开发证明，未新增可核实 X 原帖|

AI 出处为 [Capriccio](https://github.com/emollick/capriccio/blob/ca178c6b0e98a4d38e81c6bf39c8d87edc641a80/README.md#L68)、[Catstaurant](https://github.com/davepeck/cats-and-dogs-restaurant/blob/8c08543d6aee25e73ae5d474e0889387379613e0/README.md#L3-L11)、[Astra Potato Farm](https://github.com/tanuu5/astra-potato-farm/blob/88a0923b260a80f63d231fe230364a9701f1918a/README.md#L67-L69) 和 [Tiny Town](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/README.md#L71)。仅按自述归档，不推断代码生成比例。

排除项包括只授非商用或个人用途的候选、与历史原仓重合的镜像及无许可文件的线索。去重是仓名与已知别名层面的复核，不能排除全部未披露的衍生关系。原仓付费素材、私有子模块、第三方字体与音频、商标和引擎条款一律不视为随代码开放。

## 复验与移交

[三页窄屏](mobile.png) 在本机 Edge 的 320 CSS 像素框内验证选路、条件切换、撤步、手动回放、补救和禁用项。另有 [拆桥](bridge.png)、[奶铺](night.png)、[联络](signal.png) 三张真实 file 协议桌面首屏。不是实体手机或真人试玩结论。

```powershell
Set-Location -LiteralPath './research/opensource/routes'
node build.mjs --check
node verify.mjs
node bridge.mjs
python -B -X utf8 recheck.py
./capture.ps1
```

Node 24，无需安装包。可选 `python -B -X utf8 recheck.py --online` 以最多两路复核固定公开文本。浏览器脚本只在本目录建一次性资料，不开服务。修改自有源码后才需 `node build.mjs` 重建三页。逻辑检查涵盖 76 个状态节点、36 条完整路径、10 处禁用动作、42 个无效对照和三组优劣翻转，见 [验证结果](verification.json)。

[索引增补建议](manifest.suggestion.json) 仅供总控后续挑选。每个实验拷贝一个同名 HTML，按相邻目录直接打开，不需要页签、第三方资源或额外运行时代码。未改 workbench。