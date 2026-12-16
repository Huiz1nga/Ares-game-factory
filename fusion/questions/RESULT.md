# 三参考澄清器 · 第 11 轮 H 批

只修改 `fusion/questions/`。生产入口 [index.mjs](index.mjs) 是浏览器可直接导入的单个 ES 模块。无导入、网络、存储或页面操作。没有修改档案、引擎和工作台接线。以下是公开档案上的内部合成验证，没有读取用户存档或计入真人数据。

## 作者现在能决定什么

“多人”以前把争夺据点和社交推理分到同一题。现在团队分路或多人推塔会问单人版要保留哪一步。下表是三个互斥的回答，每个回答都只落到现有的一种具体规则。

| 回答 | 试玩中能实际做的事 | 传出的值 |
|---|---|---|
| 占格扩领地 | 沿相邻格扩张，夺回地块切断藤蔓 | `tactics.sweep` |
| 选人配阵容 | 招募旅伴，挑两人搭档去摘星 | `quest.switch` |
| 布灯守路 | 看影兽从哪来，在路边选格布灯 | `tactics.pulse` |

[推塔题效果](evidence/lane-352.png)明确写出省去联机、兵线和拆塔。只有分路或团队对抗标签时不补写推塔。普通[领地争夺](evidence/territory-352.png)侧重扩地、拦截、守路。守路、排阵、带队经营各有自己的问题。双人冒险中分路会合回到搭档决策。社交推理改为查线索或做信任选择，明确省去发言投票。

| 其他缺口 | 改编范围和取舍 |
|---|---|
| [竞速](evidence/racing-352.png) | 驾驶时只练过弯，省去名次。跑步、空中竞速、骑行及车队经理分别处理，体育标签不再把赛车导向球类 |
| [聚会](evidence/party-352.png) | 同屏比拼改为单人节拍、回弹、高低跳。棋盘、猜画、搬运、障碍和身份推理另问 |
| [弹珠](evidence/pin-352.png) | 单独选择回弹时机、踢球控力或推球入洞，不提供弹珠台 |
| [运动](evidence/sport-352.png) | 明说可能换球种，只练一项球技。联赛管理、田径和台球另问 |
| [生活扮演](evidence/life-352.png) | 选布置、采果接单或帮助他人。农家、住宅、照料伙伴和相处题另问，省去长期人生模拟 |

## 协议保持不变

```js
import {questionsFor, isPreviousAnswer} from '../../fusion/questions/index.mjs'
const options = profile.available[slot]
const prompt = questionsFor(record, slot, options)
// null 或 {question,reason,choices:[{value,text,detail}]}
```

- `record` 使用 `library/live-catalog.mjs` 记录。仅看 `genre`、`play`、本角色候选及其依据状态。忽略作品名、编号、正文、作者信息和排序分。分类与标签只帮助组织提问。答案由作者指定，不能算作找到了新的原作证据。
- 角色 0 返回 2 至 3 个 `engine.pattern`，角色 1 返回 `ink/alpine/dusk/neon`，角色 2 返回 `flow/snap/weight`。`value` 仍然无前缀。工作台在作者确认后传 `'?' + choice.value`。不改写原选，不使用首个答案补缺，不推断额外的调色和节奏。
- 缺项、待确认和弱类比可以提问。已有手选、编辑档案或无需确认的可靠证据时返回 `null`。识别已列明的短语否定和并列排除。候选被明确否决时排除整类玩法或相应画面、手感。剩余操作太少会换成开放问题，允许只剩一类但有两种不同规则。所有操作被否决或不足两种可选值时返回 `null`，应保留调整参考和返回入口。
- 这是面向分类和短操作标签的有限规则。混合标签可能同时支持多条合理路线。长句、反讽、复合否定及自由输入不在识别保证内。

### 总控待接的旧稿兼容

当前 `fusion/weave/catalog.mjs` 的 `preference` 只接受当前菜单可见的键。旧稿中已被移出菜单的 `?key` 可能被拒绝。额外提供纯函数 `isPreviousAnswer(record,slot,options,key)`，只用于恢复之前明确选过的玩法。只识别同一条记录按上轮规则确实提供过、本轮已撤下的回答。带明确否决、当前已有确定选择、任意越界值及非玩法键都不接受。建议只在旧稿读取路径允许以下校验，保持原键和 `custom / manual / author-answer` 标记，不自动换答案。

```js
const visible = prompt?.choices.some(c => '?' + c.value === key)
const validForRestore = visible || isPreviousAnswer(record, slot, options, key)
```

[两版对照](evidence/transition.json)用同一轮公开档案及候选分别调用修改前保留的 G 版和当前 H 版。2,861 个玩法问题中有 492 个变更了答案列表或顺序。463 条记录移出 933 个旧键，校验识别到 933 个。另用 [匿名复验](evidence/anonymous.json) 穷举 2,861 × 63 个可能的旧键，得到的集合摘要与两版差集一致。54 个现用团队三选项的问题中，原先 44 个带剧情选项，现在为 0。上述计数按记录与选项组合统计，不代表有相应数量的用户存档。此校验以当前档案与可见候选为基础，不保证恢复上游分类或候选也已改变的其他历史版本。

## 复验结果

[全库核验](coverage.json) 共 3,341 条公开记录、10,023 个角色位置。531 个缺项和 1,498 个首选待确认位置全部有问题。单项有明确依据时可以不问。

| 角色 | 缺项 | 首项待确认 | 可选追问 | 无需提问 | 实测选项数 |
|---|---:|---:|---:|---:|---:|
| 玩法 | 300 | 696 | 1,865 | 480 | 8,533 |
| 画面 | 30 | 245 | 227 | 2,839 | 2,008 |
| 手感 | 201 | 557 | 2,072 | 511 | 8,490 |

- 全部 6,193 个可问位置、19,031 个答案逐一通过 `validatePicks → plan → compact → readRecipe`，保留身份与配置，来源为作者回答、原作线索为空。每个待测位置搭配另两条不同且已具备明确档案的记录。另测三项同时缺失，少答一项保持阻断，换掉一行只清该行回答。
- 从公开全库均匀抽 1,000 组三参考，同组不重复，不按可用程度筛选。512 组至少一项缺失或待确认，共 630 个位置均有问句。种子与拒绝采样摘要在报告内。没有读取固定或保留评测题。
- 21 类、63 种玩法与 4 世界、3 手感共 756 个配置通过创建、静置一帧、按键和重置。验证范围到配置及运行时启动，未逐个通关。
- [离线字宽实测](evidence/reading.json) 在隔离 Chrome 中直接加载本模块，覆盖 76 个问句、102 种展示组合。320、352、390、960 像素宽的测试布局无水平溢出，问句、原因、选项、说明各自最长 15、18、7、18 字，均为单行。截图仅表示测试布局。正式页面、实体手机和真人理解程度仍需另外验收。
- 16 项 Node 测试通过。包括跨品类、否定、只余一类与全否决、过期键、三项同时缺失及实际工作台往返。其他组仍在更新候选与工作台，统计可能变化。

## 复验命令

在工程根目录执行。第 2 条默认复用已存抽样种子，另加 `--fresh` 才换种子。各脚本仅带 `--record` 时写报告。第 3 条输出的 `legacy.removedDigest` 可与 `evidence/transition.json` 的 `removedDigest` 比对。

```powershell
node --test fusion/questions/tests/*.test.mjs
node fusion/questions/tests/catalog.mjs
node fusion/questions/tests/anonymous.mjs
```

测字使用本机已有的 Playwright 与 Chrome。可设置 `GAME_CHROME` 指定浏览器程序。无需启动站点或使用私人配置。

```powershell
$env:PW=(Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node fusion/questions/tests/reading.mjs
```
