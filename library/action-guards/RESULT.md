# 一句话里的硬要求与修改历史 · AC 批

建议先用作**作者复核面板**。在这个实验里，动作判读可撤回，候选分数不能盖过已经明确的约束。长句识别仍有漏项和方向错误，当前不建议把自然语言输出直接当作已确认的过滤条件。

所有新增内容都在 `library/action-guards/`。没有接入主线，不访问作品档案、旧题、账号或用户输入记录。只读借鉴公开的 action-context，使用 verb-rank/safe 提供正向动作线索，使用 decision-contracts 校验操作代码。没有网络、存储或外部运行库。

## 可接入接口

推荐从 [review.mjs](review.mjs) 导入。它为高风险改动提供暂缓机制。[index.mjs](index.mjs) 是保留原始分数的解析层。

```js
import {actionGuards, checkAction} from './library/action-guards/review.mjs'

const review = actionGuards(
  '必须留住搭桥，再做推箱子。我刚说错了，改成派人送货',
  {forbidden: ['fly']}
)
const check = checkAction(review, {engine:'construct', pattern:'sweep'})
```

上例保留搭桥和上一版的禁飞，撤回推箱子，把派送接到搭桥后面。搭桥返回 ask，须先确认是否能把这两步放在一局。飞行返回 block。已确认的上一版对象保持原样。

- `actionGuards(raw, previous = {})` 接收当前原话与上一版已经由作者确认的决定。previous 可传 `current` 操作代码或 `{engine,pattern}`，以及 `required`、`forbidden`、`kept` 字符串数组。家族如 `deck`、具体操作如 `deck.switch`。额外的 `@hold` 只涵盖四种已列出的长按动作，无法代表所有支持持续按键的场景。
- 结果的 `rules` 逐条给出 id、kind、code、origin、state、hard、reason、start、end、text、evidence、options。起点包含、终点不含，按 JS UTF-16 位置执行 `raw.slice(start,end)` 即可复核。evidence 是更短的触发片段。继承项 origin 为 previous，原话位置留空。未识别的要求以 pending 记录，options 只是可能方向。引号内容不作新动作证据。
- `current` 表示原来已有此操作。只有明确保留或要求才锁定。require、keep、forbid 是待核对的硬约束。want 和 append 只提议单步及后一步。other、background、history 不参与玩法选取。retired 保留撤回历史。links 包括 replaces、withdraws、corrects、reframes、retains、protected、after，均能追到规则与原话触发处。
- `conflicts`、`questions` 引用规则 id。建议将相同问法合并展示，同时保留引用。needsAnswer 或 suspended 时先停下追问。若 suspended 为真，本次混合要求整体暂缓，旧限制继续生效。不能把返回对象直接覆盖原配方，也不要把未确认的本轮推测送入下一轮。
- `checkAction(review, candidate)` 支持操作代码或对象。先查所有生效硬约束，命中返回 block 和 blockers。存在冲突、依赖未确认或被禁动作可能出现在另一分支时返回 ask。其余返回 review，仍要作者确认。它不读任何排名分数字段，不会选中候选。需把本检查与原有排除条件取交集，不能以语义相似度、作者未确认的改写或备选项数量放宽限制。
- 例如“把牌组里的旧牌换新牌”只建议换牌，不会产生禁止或撤销。“把换牌改成射门”才指向替换游戏操作。已明确保留换牌时，这个替换引出冲突。普通“改成”不清除旧禁令。“刚说错了”只撤回最近一条当前话语中的决定，不擅自清空继承约束。

## 自建判读

[108 条自拟正反例](cases.txt) 在实现前按 9 类登记，每类 12 条。以随机种子每类留出 5 条复检，共 63 条开发、45 条复检。预期符号为 ~ 当前、+ 必须、- 排除、= 保留、? 提议、> 后一步。比较生效集合、撤回代码、要求出现的背景等分类和是否应追问，未对所有中文问法逐字评分。出题和开发为同一助手，不能当成独立真人评估。

| 解析层 | 全项符合 | 漏硬要求 | 多判硬要求 | 漏问或多问 |
|---|---:|---:|---:|---:|
| 开发 63 条 | 63 | 0 | 0 | 0 |
| 预留 45 条 | 44 | 1 | 0 | 0 |
| 共 108 条 | 107 | 1 | 0 | 0 |

[登记](registered.json)、[评估摘要](evaluation.json)、[逐例输出](outcomes.json) 保存首版判读。第 30 条的“我得搭桥”被判作普通意愿。额外探索又发现“不能拿掉射门”可能被反向解释。推荐入口把这类口语强制、否定删除、条件句、指代不明的修改和混合主体转交追问。在 108 条中暂缓了第 30 条，未把追问补记为正确。

## 更严的跨分支检查

用公开的 75 个操作短句各加“必须”和“禁止”前缀，只看能否定位到同一个具体操作。它们是开发目录的压力检查，和自拟句分开计。[明细](crosscheck.json) 保留全部结果。

| 原话起始 | 准确到分支 | 只到家族 | 需追问 | 方向或操作不符 |
|---|---:|---:|---:|---:|
| 必须 | 20 | 1 | 51 | 3 |
| 禁止 | 18 | 1 | 53 | 3 |

两组的 3 个偏差来源相同。折返跳被解为直跳，左右穿环被解为普通穿环，卖矿或留着建楼里的“留着”被当作保留玩法。这最后一个会误解禁令，不能自动据此剔除方案。额外检查还看到“朋友在开车，换牌只是背景”第二句继承了他人主语，虽然没有推成玩家动作，忽略原因仍有偏差。优先复核含局内资源保留、复合方向和多主体的长句。对能力边界不确定的建议应直接显示原话，允许作者修正。

另以 75 个已确认的代码作硬约束，逐一交叉 75 个实际手选分支，测试禁止与保留共 11,250 次。极高分、首位和高置信标记均不能覆盖已经识别的限制。这只证明过滤逻辑，不能证明自然语言都能准确识别。共核对 337 个规则、线索与关系位置。超过 1,200 个码元、32 段或单段过长会要求拆开说明，避免截掉后半段限制。

## 复验

从工程根目录运行。以下命令不改写已存数据。

```powershell
node library/action-guards/show.mjs
node --test library/action-guards/guards.test.mjs
node library/action-guards/evaluate.mjs
node library/action-guards/crosscheck.mjs
```

show 只演练五段内部样例。6 项测试包含手选菜单、继承、撤回、前后顺序、角色、硬限制和原话范围。evaluate 复算封存前的解析结果，crosscheck 单独复算推荐入口的目录压力检查。没有浏览器或真人验收。
