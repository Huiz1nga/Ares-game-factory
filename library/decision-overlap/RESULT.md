# 两个动作，能否让前一步改变后一步？

AB 批 · 仅本目录的内部规则实验。没有写主线、注册引擎、变更存档或评级。可直接双击 [demo.html](demo.html) 离线查看。先看甲乙的上一手，再按同一个绿色按钮。前两组可关掉附加规则重演。下方可以换任意两个动作查边界，未确认不会换掉上面的实验。

[桌面实测](desktop.png) · [352 像素触屏模拟](phone.png) · [有方向的配对矩阵](matrix.csv) · [初态、按键和结果](observations.json) · [浏览器记录](browser.json)

**只建议展示两项借用规则和一项换场景候选。** 每项都由一个场景维护状态。甲乙仅用来做可重复的对照，每一边独立完成两个动作。没有跨引擎传递存档。三组均有明确简化，不能把它们称为两套完整玩法同时运行。

## 给作者看的三个问题

|想留下的两步|建议先问|实际代价|
|---|---|---|
|自己报价 → 卖出后再投资|这单愿意少赚三币，换下一步立刻添炉吗？|保留手动报价和投入收入扩产。放弃自动采矿、熔炼和放置收益。|
|先选地建公园 → 把另一件东西摆在它旁边|愿意把摆放物换成住宅，保留找相邻空位吗？|改成水塔供水、公园邻接、住宅入住。没有原物件清单。摆错时序仍能住人，最后可能超支。|
|踩住踏板 → 换人过桥|接受改成两条路，自己换人开桥吗？|需换到独立 relay 候选。没有原来的编号踏板次序。共用一套按键，无双路同步、联网或自动搭档。|

作者坚持两套原动作完整保留时，返回需要重新设计。没有试作证据的其他组合只建议分关。分关建议没有实现从第一关跳转或带资源进第二关。

## 同一串按键的实际结果

固定展示参数为雪峰、平顺、普通、目标 5、种子 128。每个字母表示按下一帧后释放 23 帧，点号表示 24 帧空输入。每秒 60 个逻辑步。甲乙不同的准备段补齐到相同帧数，再对两边调用同一段输入。回放只用公开 `step`、`snapshot`、`reset` 与 `draw`。没有写入场景数值。展示页直接显示输入前后两帧，可重试，不是自由游玩控制器。

### 1　报价改变升级资格

`workshop.switch → idle.switch` 选用 `workshop.switch` 为唯一场景，启用 `wrapAftermath`。两边准备段只有一次报价键不同。最后同按一次确认，即 `A`。

|先前动作|确认前现金和储备|确认添炉后|去掉 aftermath，原样重放|
|---|---|---|---|
|甲按 4 币卖|9 币，2 格|扣 6 币、2 格，升到 1 级|也能升级|
|乙按 7 币卖|12 币，1 格|被拦下，12 币保留，仍为 0 级|也能升级|

两边确认前原局都允许添炉。前面的低价成交补储备，报高价消耗储备。新增规则让高收入暂时无法转化为炉级。两边之后仍都能完成五单。另用 `idle.switch` 原场景验证晶体会自动生产，按键卖一枚再升炉，保留的是“卖出再投资”这一段操作。

### 2　相同终局布局，先后次序改变结算

`settle.sweep → collect.sweep` 留在 `settle.sweep`，启用 `wrapGuest`。先公园后住宅和先住宅后公园两条路线，都在建好同一座水塔后对齐光标。此时两边图面相同，入住均为 2 人，余料均为 14。甲花 3 格，乙已花 5 格。后半段共同按 `RDAUALAUARUAA`。

|结果|甲|乙|
|---|---|---|
|最终布局、入住和余料|相同，6 人，9 份|相同，6 人，9 份|
|累计工时，限 7 格|6 格，胜|8 格，负|
|去掉 guest，原样重放|胜|胜|

建宅时横竖紧邻已有公园花 1 格，否则花 3 格。后补公园不会退工时。超支改变的是最终结算，不会禁止下一次落子。原画布仍提示小城建成，实验页另列附加规则的真实胜负。另用 `collect.sweep` 原场景实测贴邻放和远放，只有贴邻得分。此组合只借相邻约束，不主张在施工场景中逐件收纳。

### 3　站位改变另一人的可走路线

`logic.switch → relay.sweep` 换成独立 `relay.sweep`，没有给原机关强加第二个角色。甲先走一步压盘，乙原地等同样时间。两边都按 `ARR` 换人向右两步。甲到第 2 列并锁住已开的门，乙停在第 1 列，撞门一次且扣一步。列从 0 开始。另测在过门前先离开踏板会关门，过门后再离开则仍通。乙补踩后也能五盏通关。原 `logic.switch` 中按键走到首块编号踏板会切换关闭的门，只有一名玩家。换场后保留踩板改变通路，舍去顺序谜题。

## 约束与矩阵

`actions.mjs` 对 25 个原场景的 75 个子玩法加 3 个 relay 候选列出动作、状态域和可观察字段。全部创建原局、核对字段、送入按键并重置。对这 78 项的普查仅保证能读到字段，不保证每项全部操作可用。主张可借的三组另查来源动作。`matrix.csv` 行是前一步，列是后一步，78 × 78 共 6,084 个有方向的格子。

|状态|格数|处理|
|---|---:|---|
|rule|2|一个既有场景加一条独立规则。接受两个简化动作后才能创建。|
|candidate|1|先征得同意，再换用 relay 候选。|
|reorder|3|只验证过反向。先询问是否改顺序，不自动互换。|
|rebuild|18|9 对明确缺少共享逻辑，两个方向都拦下。|
|same|78|两步相同，询问另一项。|
|stages|5,982|没有同局证据。仅建议分关，未证明不可能融合。|

用 `guestFor`、`budgetFor`、`aftermathFor` 在全部 78 个配置上直接探测。guest 覆盖回信、采果工坊、城市人口三项。budget 覆盖采果、城市人口、双料装箱。aftermath 覆盖报价商店、领地采花、三个卡组分支、采集返航。consequence 的独立券适用于回信与旅行委托。同一规则可以装在多种玩法上，并不意味着这些玩法已经互通。

**两个负对照。** 在 `deck.switch` 回收一张牌，牌局储备从 1 到 2，`workshop.switch` 储备仍为 1，整个作坊快照不变。连续两封信帮同一人，`story.sweep` 券从 1 到 0，`quest.sweep` 仍为 1。潜水采贝与榨汁工坊也缺卸货转原料的约定，不能把两份库存都叫 stock 就声称打通。

扩展新配对时，先在 `actions.mjs` 给出两边真实操作和快照。再为 `index.mjs` 的 proposals 指定一个场景所有者、前一步写入时机、共享状态、后一步读取条件、可观察结果与丢失项。最后用同帧输入加原局或撤回动作对照，验证资格、费用或可走路线至少有一个发生真实改变。只改名字、背景、提示、并列提供两个按钮或先后开两个游戏均不合格。第二项规则若要叠加，也须先证明首项不丢失。

## 接口与复验

```js
import {overlapFor} from './library/decision-overlap/index.mjs'
import {createPairTrial} from './library/decision-overlap/trial.mjs'
const a = 'workshop.switch'
const b = 'idle.switch'
const suggestion = overlapFor(a,b)
// 给作者看 suggestion.ask、proposal.verbs、proposal.effect 和 proposal.loss。
// 仅在明确接受该配对、场景和损失后执行下段。
const scene = createPairTrial(a,b,{
  engine:'workshop', pattern:'switch', world:'alpine', feel:'flow',
  difficulty:'normal', target:5, seed:128
},{accept:'reinvest',owner:'workshop.switch',acceptLimits:true})
```

- `overlapFor(first,second,options)` 接受精确的 `engine.pattern` 或 `{engine,pattern}`。`full:true` 表示必须保留所有规则。可限定 `owner`、`challenge`、`allowCandidate:false`。查询不启动场景。代码和顺序来自作者选择，不读取标题、编号或用户数据。`confirmedPair` 校验明确接受。创建候选还需 `allowCandidate:true`。未核对的附加参数、场景不符、不同挑战或未同意均拒绝创建。
- 仅查矩阵需要 `index.mjs` 与 `actions.mjs`。`trial.mjs` 使用本机独立组件并返回真实场景。`probe.mjs` 只供观测。创建器沿用原组件支持范围，**同输入对照只验证目标 5**。没有验证其他目标、分享、节奏叠加、导出协议、正式页面或原作证据。独立页面可离线携带。
- `observations.json` 含 36 组四世界 × 三手感 × 三难度，每组用不同种子，三项共 108 次对照。每次甲乙共用相同后段，其他两组另去掉规则从零复播，重开检查一致。另存展示样例的完整按键字符串和分支结果。`verify.mjs` 只按公共状态寻找合法操作，不依作品或种子改规则。主线摘要漂移时提醒并保留既有结果。
- `browser.json` 记录隔离 Chrome 159、1280×900 点击和 352×800 触屏模拟。三组对照、回退、两组关闭规则、反序、重复、无支持及重新选择走通。无外部请求或页面异常。非真人或实体机验收。

从项目根目录运行。前 3 项只有 Node 内置依赖。浏览器复验需已装 Chrome 与本机 Playwright，运行时不依赖它们。全部测试不启动服务器。

```powershell
node --test library/decision-overlap/pair.test.mjs
node library/decision-overlap/verify.mjs --strict
node library/decision-overlap/pack.mjs
$env:PW=(Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node library/decision-overlap/browser.mjs
```
