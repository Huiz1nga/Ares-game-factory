# 换个规矩 · 三个自选挑战

[先园后宅](samples/settle.html) · [合批榨汁](samples/workshop.html) · [送信连选券](samples/story.html) · [单文件模块](index.mjs)

三份 HTML 可直接离线打开。默认目标 5、普通、平顺、水墨。三项均按原玩法操作，开局前可读规则，按「开始试玩」才走时钟。只在本目录生成模块、样品和验证，没有改动首抽、引擎、进阶目标、工作台、保存格式或正式导出器。

## 总控接入

```js
import {guestFor, wrapGuest} from './production/variants/guest/index.mjs'
import {wrapGoal} from './production/goals/index.mjs'

const offer = guestFor(config)
const factory = wrapGuest(wrapGoal(createScene))
// 仅在用户选择了「换个规矩」且 offer 非空时生成此配置。
const selected = {...config, challenge: 'guest'}
const scene = factory(selected)
const {goal, hint} = scene.snapshot()
```

- `guestFor(config)` 返回 null 或 `{title,description,conditions}`。只传 engine、pattern 可预览，目标缺省按 5。conditions 依次列原目标与新条件。建议开局前展示 description，尤其是带倒计时的工坊。切换玩法时重新查询，不影响首抽。
- `wrapGuest(createScene)` 仅识别严格相等的 `challenge: 'guest'`，其他配置都用相同对象调用原工厂并直接返回其原实例。原进阶继续使用 `decision`，不能同时选两项。wrapGuest 与 wrapGoal 两种顺序均实测。显式 guest 但引擎、分支、种子、世界、手感、难度或目标无效时拒绝创建，避免不支持的要求变成普通局。没有单独解析旧存档。
- `snapshot().goal` 含 summary、progress、complete、baseStatus。只在挑战和原局一起胜利时 complete 才为 true。用顶层 status 判结算。hint 给出当前动作、缺口或失败原因，预算另有 budget，券另有 consequence 和每个选项的 consequence。保留原分数、原计时与绘制。超支不可撤销，可以继续完成原局或重开。原局完成但超支时 baseStatus 为 won，顶层为 lost。连选被拦时仍为 playing，松开再选，不能视为失败或过关。
- 对接公共播放器仍传 `mountPlayer(host,factory,selected,createGestures)`。外壳会自动显示已有目标栏，通用前缀目前是「进阶」。模块不另画重复提示条。若工作台需要显示「换个规矩」，可在选项标题标明。送信沿用连选券的画布券条与锁标，原触点不变。原工厂音效回调存在时保留接收者和参数，缺省时保留播放器自带音效。
- 独立导出可将完整 index.mjs 当作一个 ES 模块内嵌，导入 wrapGuest 包在原始场景外。若拼接闭包，保留整个文件并移除两个命名 export，不能只复制导出函数。原装饰层使用独立私有闭包。模块无导入、无 DOM、无网络，无自动操作、样本或参考作品选择。对外只公开两个函数。正式导出器须由总控显式接入这一层，单传 guest 字段不会自动注册。

|适配点|目标 3 / 5 / 7 的规则|可以怎样玩|
|---|---|---|
|settle.sweep|5 / 7 / 9 格。住宅落地时贴着已有公园花 1 格，否则 3 格。其他建筑和拆除各 1 格，改建按新建筑计|水塔和公园错开一格放在斜对角，中间住宅横竖相邻二者。看清材料与预算，拆除只退材料|
|workshop.pulse|8 / 14 / 18 格。开机 2 格，精酿、交单各 1 格，采果免费|先卖一杯，用 6 币升级。再攒四份果榨两杯，分两单卖。大单用两杯却只记一单。即使未超支，按可见库存和剩余单数算出的最低费用超过余额时也会提示|
|story.sweep|初始 1 券，连续选同一人用 1 券，换人补满。以回信确认提交为准，改口不记券|缺券时看同伴名字，选另一边。换人有险且原路安全时原路免券。若此前的选择已使两边都危险，提示重来保留灯油和同伴，不承诺换人就能过|

## 证据与边界

- [适配矩阵](matrix.json) 每种玩法 3 难度 × 3 目标 × 3 手感 × 4 种子，四世界轮换，每种 108 局。通过公开触点转换和按键走到真实结算，324/324 通关、重来后原按键重放一致。与独立预算或连选券版本比较，除新增提示及 goal 外业务快照一致。324 组普通和 324 组 decision 逐组同键与原工厂对照，均无差异。另保留[提示细化前首轮记录](matrix-initial.json)。
- 营造先建宅再补公园、工坊一直不升级，各 108 局原局完成但预算失败。营造有 90 局终局布局相同，另 18 局早达原分数，未算同布局。送信优先花油仍有 12/108 局赢，其余 96 局原局失败。生命和灯油风险仍由原剧情决定。
- [读秒对照](timing.json) 对工坊额外取 13 个分散种子、困难、三手感和三目标，每组 117 局。逐键移动及确认间隔至少 1.5 秒。开局读 5 秒，稳速 117 胜、快速 114 胜。读 10 秒，稳速 111 胜、快速仅 9 胜。全部超时反例在普通版同键复现，超时前均未超支。稳速、困难、三目标的实例在收市时花 7/8 格，只完成 2 单。另测直接点选，每次点选间隔 1.5 秒，读 5 秒或 10 秒的稳速工坊和营造共 468/468 胜。直接点一次会由原手势层完成移动和确认，两种用时不可混作一种。六个节奏值的空输入读秒与普通版一致。
- 10 项 Node 测试通过。含坏配置、错误场景、旁路身份透传、独立 ES 内嵌、音效回调、最后一单超支、余额见底、拆改、长按锁定、改口、换人、救急免券、两边有险、空输入和重置。未按具体种子修改规则。
- 隔离 Chrome 以本地交付文件验证桌面三场键盘过关和三场失败、352 像素触屏模拟完整通过三局，验证暂停、重来、音效开关及换人脱困。[营造](samples/settle-352.png) · [工坊](samples/workshop-352.png) · [送信锁定](samples/story-352.png) · [超支结算](samples/settle-over.png)。已查看四张实绘图。音效只核对回调、开关和振荡器触发，浏览器静音，未做听感验收。无实体手机、真人、工作台保存或旧版本迁移结论。
- **主线样式变化已隔离。** 样品生成后播放器 CSS 第 111 行样式选择器和最小宽度发生变化。三份原样品保留原字节。严格复建摘要比较不相同，[差别记录](sample-diff.json) 显示样式以外内容一致。另以现行源在内存生成新单文件，再跑上述浏览器对照。[已留样品](samples/browser.json) 和 [现行构建](samples/browser-live.json) 的验收记录逐字节一致。主线后续变化须另核，不能声称两版 HTML 相同。

## 复验

进入 `production/variants/guest/`。需要 Node 和本机 Chrome，Chrome 路径可用 CHROME 指定。无需服务器。浏览器只在本目录临时新建隔离配置。

```powershell
node build.mjs --check
node --test tests/guest.test.mjs
node tests/matrix.mjs
node tests/timing.mjs
node tests/samples.mjs
node tests/browser.mjs
node tests/browser.mjs --live
```

`node build.mjs --write` 用预算、连选券两个公开模块和 guest.template 生成本目录 index.mjs，默认 --check 只比对。样品生成器导出 `sampleFor(engine)` 返回完整 HTML 字符串，`node samples.mjs --write` 只在样品文件不存在时首次创建。额外的 `node samples.mjs` 会严格对比当前主线与首版 HTML，因上述 CSS 变化预期返回非零。使用 tests/samples.mjs 可分别核对首版摘要、当前摘要、样式差别和样式以外的一致性。
