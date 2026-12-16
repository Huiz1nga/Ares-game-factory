# 一个选择，两种后果 · Z 批

2026-12-15　造场玩法研究

用 Edge 直接打开 [离线索引](index.html)。先玩 [风铃夜市](bells.html) 和 [落潮邮渡](post.html)，再读 [按键前后对照图](keys.png)。每个游戏只复制对应 HTML 即可离线运行，输入、画面和规则都在文件内。没有引入上游代码、媒体或运行时，不保存玩家数据，不会改动制作中的游戏。

**建议优先给作者两个选项。** 一是让玩家从免费线索推理，主动求助则保留进度并改变奖章。二是让一次加急交付改变下一次操作的实际距离。前者能把隐藏信息和叙事结果联系起来。后者让同样的额外惯性在不同地点有利也有弊。

## 两个可以推翻的假设

### 风铃夜市　可推断的门槛能改变第一步

六摊围成环，每次直接点亮一家。旧灯和这一家同时向左右各传一声，达到 1 或 2 声就接响。新接响者下一轮才能传。两次主动敲铃必须全亮。两处问号分别需要一声、两声，摊主提供的一句邻接线索能唯一指出高门槛。按 H 直接揭底，或按 Z 回退，都会进入排练。R 重开，N 换夜市。手机点摊位和下方按钮。

| 玩家操作 | 原布局 | 交换两个问号的门槛 |
|---|---|---|
| 1 → 3 | 6 盏，老铺领唱 | 5 盏，失败 |
| 2 → 4 | 4 盏，失败 | 6 盏，老铺领唱 |
| 第一夜的 1 → 2 → Z → 3 | 从 4 盏退至 2 盏，再到 6 盏，得排练章 | 只用于第一夜的回退对照 |

第一夜改敲 5、2 也能全亮，改由小巷合唱。若按遍历顺序边亮边传，一次操作会越过多条边，玩家无法预测。若撤步抹掉求助，反复查看就可绕开代价。重开可以凭记忆拿即兴章，奖章只说明当局操作。

上游分别提供[邻居计数与比例](https://github.com/ncase/crowds/blob/9c475822142b6457767c94481b3ad66766e94bf1/js/sim/Peep.js#L44-L65)、[行动分数选择对白](https://github.com/Scarpion2/Adimensional/blob/8e9e02895df69e81a6bd39f2e828d13109d100fb/scripts/beta_run_state.gd#L35-L50)、[提示后保留和撤销](https://github.com/davezagin-max/refract/blob/2a213255d62cb28b04a8c98aa36cabcba37e1b55/lib/game/state.ts#L92-L112)和[求助单独记账](https://github.com/mattiassjobergconsidse/lovesamazingwordgame/blob/8ef1c476ea16afdd2b84ad67f0523b89c3b7967d/src/core/gameUnlock.ts#L25-L34)的思路。本实验的同步单波、双门槛、免费线索、两次操作与双结局为新设计。

### 落潮邮渡　多拿一枚会改变下一手

按住启航键或空格加速，松手后滑至停稳。G 切换落点预报。绿区得 1 戳，橙区得 2 戳且让下趟变重。落空计一次船损，两损立即停航。四趟必须收满 5 戳。以下时间均从第一条航线重开计算，单位为秒。

| 前置输入 | 下一次同按 | 轻载结果 | 重载结果 |
|---|---|---|---|
| 第 1 趟按 1.8 或 2.2 | 第 2 趟按 1.8 | 停 540，差 60，失手 | 停 622，普通单 |
| 第 1 趟固定 1.8，第 2 趟按 2.2 或 3.0 | 第 3 趟按 1.6 | 停 485，加急单 | 停 567，超 67，失手 |

- 2.2、1.8、1.1、2.2 可收 5 戳。1.8、2.2、1.1、2.2 趟趟到岸却只有 4 戳。连续两次 0.2 秒提前停航。
- 起点 60 格，恒加速度每秒平方 375 格，限速每秒 275 格。松手滑行距离为 v²/(2a)。轻重减速度分别为每秒平方 440 和 225 格，满速相差约 82.12 格。停点四舍五入到一格，橙区两端计入。滑行期间不能再次启航。指针取消不交货。
- 第一版有反例，四次固定按 1.8 秒也能过关。现版将四处泊位分散到 385–720、600–948、210–500、555–861，到终点余 120 格时进入橙区。四条航线只轮换顺序。以 1 毫秒为步长，在 0 至 4500 毫秒做 18,004 组固定时长测试，获胜 0 组。此结论只覆盖扫描范围。

上游分别提供[同指输入随动作阶段改变效果](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/src/07_game.js#L13)、[动作模式改变运动参数](https://github.com/setnessconsulting/game-foldwind/blob/8fca768ff84a3b0029bbafd9b8843c8f148037c4/scripts/sim/flight_sim.gd#L10-L24)、[上次精度改变下次摆幅](https://github.com/Ar7ti/joulupelit/blob/b0844ae2e696ec0bb448f5fdaa0cfedbea39d28e/public/games/lahjatorni.html#L310-L370)和[排完队仍需等结清](https://github.com/janikowski-dev/Teahouse-Remastered/blob/088518c926f095dcecd1a9ba8c1e921c702aecc6/Assets/Scripts/Customers/CustomerSpawner.cs#L29-L44)的参照。码头、邮戳、负重模型及参数均为原创假设。出现风场、阻挡或变减速度时不能直接套用本预报公式。

## 给制作单

[fragments.mjs](fragments.mjs) 提供 6 条可检验的建议，映射到 23 个不同的引擎名。每项带操作、建议规则、对照、边界、来源编号和演示文件。来源编号对应 [records.json](records.json) 的 candidates.id。独立函数 canHint、canClose、forecast 分别检查是否保留最终确认、任务是否清空、恒减速预报。只按 engine 选建议，未知类型返回空数组。未修改生产组件，未证明这 23 类已内置对应规则。

```js
import {decisionsFor,canHint,canClose,forecast} from './fragments.mjs'
const cards = decisionsFor({engine:'deduce'})
canHint(5,5) // false，提示会耗尽最后一次确认
canClose({scheduled:3,arrived:3,waiting:0,inTransit:1,periodEnded:true}) // false
forecast({position:454,speed:275,brake:225}) // 622
```

[建议清单](manifest.suggestion.json) 可供主线挑选。两个实验是独立页面，可用相对链接直达，未改旧实验室。保留完整索引入口时，额外带上 index.html、keys.png、records.json、verification.json。

## 来源和复查

[逐条来源](SOURCES.md) · [固定文本复核](report.json) · [路线与数值证据](verification.json) · [索引截图](index.png) · [夜市截图](bells.png) · [邮渡截图](post.png)

- 对照到 routes 为止的公开记录，排除 380 个主仓和 12 个已知别名。按 owner/repo 忽略大小写，新增 35，累计 415。这个口径不声称排除了所有历史分叉或未记录的改名。
- 新增含 26 个游戏仓、2 个原型、3 个交互教学项目、2 个互动场景和 2 个叙事引擎。24 个 Web、6 个 Godot、5 个 Unity。本批没有新增 UE 项目。静态阅读和算例不代表已运行上游游戏。
- 35 份根许可与 68 份实现、作者说明及授权补充均固定到提交和文件摘要。103 个文件在线逐项复核，差异 0。根文本为 32 份 MIT、2 份 CC0、1 份 MPL 2.0。根许可不覆盖一切。特别留意 [另有非商业音效](https://github.com/ncase/remember/blob/c42502c36f7abf658cf7b33fc10af76287b3bb81/README.md#L14-L28)、[素材需先询问](https://github.com/lunarcloud/not-a-halloween-game/blob/df2b164df4328ea6d33868997e21e8b08fbbffc8/README.md#L10-L18) 和 [原创素材单列许可](https://github.com/setnessconsulting/game-foldwind/blob/8fca768ff84a3b0029bbafd9b8843c8f148037c4/ASSET-LICENSE.md#L6-L9)。本批仅抽象机制。
- 12 个仓库 README 自述 AI 辅助。X 线索通过公开嵌入接口和短链首跳实查，新增 2 个不同帖子，与历史 39 个 ID 不重复。[鱼塘作者帖](https://x.com/SouranyPhomhome/status/2104273690796179513) 经作品页与仓库署名对应，[骑行分享帖](https://x.com/0x0SojalSec/status/2103232621669220827) 直达仓库，未证发帖人为仓主。两帖对应的仓库已在 35 项内。未取图片视频，未验证具体模型。

## 本地复验

先进入 `./research/opensource/choice-systems/` 执行下列命令。默认无需联网。重建只需 node build.mjs。Edge 脚本需要 Windows、PowerShell 7 和默认路径下的 Edge，使用本目录独立临时资料，结束后清理。在线项仅在需要复查公开文本时手动运行。

```powershell
node build.mjs --check
node verify.mjs
python -B -X utf8 recheck.py
python -B -X utf8 edge.py
# 可选，逐个核对公开文本 SHA-256 和 X 首跳
python -B -X utf8 recheck.py --online --posts
```

- 夜市 12 局共 288 条合法结束路径，36 条胜、252 条败。逐一检查失败提示能导向胜局，6 对布局获胜首选集合互斥。12 局来自旋转和隐藏门槛互换，不等于 12 套独立机制。
- 邮渡 4 条线各试遍 16 种目标序列，共 256 个泊位命中。另测 30、60、120、144 帧每秒下的 48 组拆步，以及落点边界、触控取消、重复按键与输赢重开。
- 本机 Edge 159.0.4402.55 从 file 打开桌面页。320 CSS 像素的 12 幅状态图使用同一页面内容，加确定性时钟与浏览器 DOM 键盘、指针事件。每幅绿条仅在断言通过后出现。两次尝试原生按键管道均未取得响应，未测实体键盘、真实触屏、真机延迟或真人可用性。该证据限于页面交互与数值验证。
