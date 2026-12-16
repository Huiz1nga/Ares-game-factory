# AC · 改一个设置，还能按原来的方式过关吗？

[离线九例](index.html)　[桌面截图](desktop.png)　[窄屏截图](mobile.png)　[逐局证据](examples.json)　[复算摘要](verification.json)　[固定上游证据](SOURCES.md)

建议制作单同时显示 **原按键结果、原选择是否保留、另找按法的结果**。三个问题各自判定。即使新按法能够取胜，原输入触发意外升级仍要提醒作者。预算用完只提示可以继续尝试，不能据此认定关卡不可通关。

本目录只读工坊、远行和生存的公开生产组件。所有配方与五键都是内部合成数据。只在本目录输出文件，未接入主线。双击 `index.html` 即可查阅内嵌记录，滑动帧条、点前后一帧或跳至下个决定。页面不执行上游代码，不读取其他文件，也不修改游戏。新配方须调用下方模块重算。

## 最值得保留的两个反例

**同分、同时、同按键，花钱决定变了。** 采果经营，雪岭、普通、种子 42、目标 5，手感从惯性改为灵敏。两局都在第 684 帧完成五份小单。原版没买精酿，余 27 币。改版第 47 帧买了精酿，余 29 币。结余增加也不能代替作者决定要不要升级。换按法可以在 527 帧交五份小单并保留不升级。

- 第 41 帧交第一单，第 42 帧松手，第 43 帧向右且按动作，第 49 帧向左。原版换站需 18 帧，回头时清掉未执行的动作。改版只需 5 帧，回头前已扣款。
- 反证只改第 42 帧，保持动作按下。第 43 帧就没有新的按下沿，两种手感均不升级。见 [01 与 02 的输入构造](cases.mjs) 和 [生产工坊](../../../production/forge/workshop/index.mjs) 的 `travel`、`pending` 与 `press`。
- 制作单宜显示“第 47 帧额外购买精酿”，让作者检查到站缓冲与转向取消的先后。不能看到 5 / 5 就把原决定打勾。

**同一局从未知到有解，只多试一次。** 俯视生存，沙海、折返、灵敏、种子 4、目标 7，从普通改困难。原普通胜局 1125 帧，在困难下按旧键第 573 帧失利，拿到 3 个护盾。每次尝试限 1500 帧，前四种按法分别得 3、2、3、4 分，都失利。第五种按法调整转向预判并在距离过近时闪避，第 987 帧拿到第七个护盾。前四次输入策略与结果固定。只改变总尝试数，不把成功归因于某一项控制参数。不同成长选择的胜局仍未知。

## 三种手感迁移对照

以下三组都用雪岭、疏密交替、普通、种子 42、目标 5，灵敏改惯性。帧数指实际消费的五键帧，步长 1/60 秒。每组最多尝试 6 路，找到同选择和异选择两类胜局后即停。

| 组件 | 原版胜局 | 改后用旧键 | 新按法保留选择 | 新按法改变选择 |
|---|---:|---|---|---|
| [采果经营](../../../production/forge/workshop/index.mjs) | 527 | 527 帧仍在场，0 单 | 657 帧，五份小单 | 639 帧，首单后升级 |
| [连续移动](../../../production/forge/traverse/index.mjs) | 1968 | 1244 帧失利，0 站 | 1988 帧，每段泉路补给 | 1859 帧，近路和泉路交替 |
| [俯视生存](../../../production/forge/survive/index.mjs) | 395 | 395 帧仍在场，0 分 | 464 帧，五次护盾 | 479 帧，提速和护盾交替 |

换地域另测三个组件各三种路线。水墨改夜城，普通、平顺、种子 19、目标 3，九组同键都过关，选取的公开指标未见分歧。只覆盖这九局，未验证画面是否相同、实际手柄、触控延迟或真人可玩性。

## 怎样接制作单

[入口](index.mjs) 仅依赖 [本地合成玩家](pilot.mjs) 和这三个现有生产模块。支持传完整七字段配置、已解析的 `{config}` 或第 1 版导出配方的 `{version:1,applied}`。只使用解析后的值，忽略外层名称和编号，未做配方签名或文件真伪校验。没有解析结果的编号集合、附加进阶目标及未知玩法字段会拒绝。忽略表现字段 `look / grade / tempo`，不测试外壳、渲染与变速播放。

```js
import {compare,record} from './index.mjs'
const c = {engine:'workshop',world:'alpine',pattern:'pulse',feel:'snap',
           difficulty:'normal',seed:42,target:5}
const original = record(c)
const r = compare({version:1,applied:c}, {feel:'weight'},
                  {tape:original.tape,budget:6,horizon:7200})
console.log(r.old?.status, r.old?.decisions, r.search?.preserve, r.search?.variation)
```

- 固定引擎和种子，每次只改 `feel / difficulty / world / pattern / target` 之一。每局重新创建场景，仅用 `step(1/60,input)` 与 `snapshot()`。从开局重来，不移植中途状态。
- 没有传 `tape` 时，用指定的 `option` 生成原版输入，默认 0。合成玩家只看公开快照。它比人更容易看清坐标。判断作者原玩法时，须提供原本获胜的五键记录。
- `pack`、`unpack` 在逐帧掩码与 `[[掩码,持续帧数],...]` 间转换。左、右、上、下、动作分别占 1、2、4、8、16，全松为 0。输入上限 7200 帧。原版胜利后的尾部不参与复演，改版提前结束则只消费原输入前缀。不补等待。
- `baseline-unproven` 代表原版自己没赢，此时 `old` 和 `search` 均为空。否则先读 `old.status` 的 `won / lost / playing`。最后一项只说明旧键用尽时尚未结束。只有获胜才比较 `old.decisions` 的 `same / changed`，其他为 `incomplete`。
- `old.firstMetricDifference` 是状态、分数及所选公开量首次分歧的帧。位置、资源等分项见 `stateLabel`。这里逐帧精确比较，展示轨迹仅每 15 帧及关键事件抽样。`old.firstChoiceDifference` 比较完成的选择序列，序号从 1 起。选项一致不要求时刻相同。
- `search.kept`、`search.other` 分别保存新按键的同选择与异选择胜局，找到后重建场景复演确认。要求至少一个消费过的按键位不同，单纯截短或尾随全松不能算新按法。不同按法可能只是节奏有别。想验证分支多样性，应查看 `other`。
- `search.status` 独立于旧键。找到任一新按法为 `alternative-won`，分项另看 `preserve / variation`。最多 16 组策略，默认 8 组，`horizon` 限制每条合成尝试，默认 7200 帧。预算按尝试次数计，可能出现相同按键。少试或有截断为 `unknown-budget`，全部策略跑完也没有证据为 `unknown-strategies`。二者都保留未知。传入的旧键独立受 7200 帧上限约束。
- 决策粒度有限。工坊记录交单大小或报价、升级与拒单。远行记录到站时的中段分路和是否补给。生存记录护盾或提速的取得顺序。改目标可能改变序列长度，变更路线也可能改变事件含义。相同标签仅表示这些观察项一致，不能推断游戏整体等价。

## 借鉴来源与核验

- [lifajin/UnityInputReplay](https://github.com/lifajin/UnityInputReplay/blob/41da73ea49d8b623c5199c6c1e9a40eb4c36fef4/LetsBuild/Managers/RecordingManager.cs#L471-L495)　同帧键查询与缺值处理，转为每帧完整五键。
- [yassinsolim/nordschleife-racer](https://github.com/yassinsolim/nordschleife-racer/blob/56fd76cc70b5da339c4d630ec66b8ca9102506c8/src/Application/Racing/Ghost/GhostReplay.ts#L6-L15)　间隔采样的遥测仅供观察，不用轨迹反推输入。
- [bazimazi/GhostBounce](https://github.com/bazimazi/GhostBounce/blob/ce122bafc095d65981075346a6a0f22e111fbb73/src/core/session.ts#L29-L33)　输入按步保存，首次分歧单独报告。这里只比较公开量，不搬用上游物理容差。
- [ahmedallam222/moth-game](https://github.com/ahmedallam222/moth-game/blob/f8364bcd4a219cf3b39558588aa39c4ebd310708/src/game/ghost.ts#L37-L47)　显示用时和位置会取整，改用真实结算帧和按键。
- [TheRealAlexxx/slipway](https://github.com/TheRealAlexxx/slipway/blob/00406dd6d5513db74c87264c34b15d3eaeb533f1/sim.js#L38-L55)　分层目标启发了分别保留同选择和异选择胜局。这里没有枚举最优解。
- [chapi1420/depot-dash](https://github.com/chapi1420/depot-dash/blob/9d832c0e459a53b527be4675c223a6e0c2b1adbe/src/solver.js#L21-L61)　预算耗尽要独立传播未知。这里每路算一次，不沿用节点数。
- [jimmyburrow48/lantern-drift](https://github.com/jimmyburrow48/lantern-drift/blob/8f8b084253e5173039323e58c3413811e8906b7d/src/solve.js#L12-L20)　有限搜索的结果只是下界。找到一条其他路线也不统计全局总解数。

[来源明细](SOURCES.md) 和 [结构化记录](records.json) 保留固定提交、行号、原数值、适用边界、许可与内容摘要。新增 6 个 Web 游戏和 1 个 Unity 工具，全部根许可为 MIT。赛车模型、字体、依赖与其他资源单独受约束，未引入第三方实现或素材。X 作者串未核实。原 442 主仓加本批 7 个为 **449**，另避开已知别名和指定 8 个仓，不并入别组统计。[在线复查](report.json) 核对了 21 个固定文本的长度、链接和 SHA-256，未发现不一致。未运行上游工程。

## 复验

在本目录运行，无需安装依赖或开服务。前三条分别复算九例、检查公开组件逐帧结果、核对本地来源结构及排重。最后一条演示通过标准输入复算一份合成配方，返回 JSON。

```powershell
node demo.mjs --check
node verify.mjs
python -B -X utf8 recheck.py
Get-Content -Raw request.json | node run.mjs | ConvertFrom-Json | Select-Object status,old,search
```

[独立验证器](verify.mjs) 直接在原组件拆段输入，从累计量重建选择。29 条复演含重复对照与未完成输入，不代表 29 个唯一关卡。另核对 21 组非法输入、零预算、单路仅 1 帧、16 组策略用尽等边界。摘要保留 Node 版本、组件与演示文件哈希及逐局公开快照摘要。组件变化时应先复核差异，再决定是否重建证据。

可选运行 `python -B -X utf8 edge.py`，用本机 Edge 临时独立配置检查 320、360、390 CSS 像素视口的九例切换、逐帧定位和两组按钮对照，并重制本目录截图。需要联网重新核对固定文本时，单独运行 `python -B -X utf8 recheck.py --online`。只读取 GitHub 公开文本，离线检查不重新获取正文。
