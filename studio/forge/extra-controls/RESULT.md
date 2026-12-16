# 第 12 轮 M 批 · 直接点岛和车票

范围为 `studio/forge/extra-controls/` 与隔离浏览器临时目录 `.local/extra-controls/`。基线 `d82e151` 加两组正在交付的本地原场景。未修改原场景、外壳或下载器。本次只验收组件直连，没有验收母页面或真实用户。

## 总控接入

以下路径相对 `studio/forge/`。只对 `dispatch` 和 `deduce` 选用这组函数。四个运行文件都是纯 ES 模块，无 DOM、依赖或网络。下载版只需要第一个文件，将其与旧版同名导出分开，按引擎选择，避免两份 `createGestures` 在同一作用域重名。

```js
import {createGestures as extraGestures} from './extra-controls/index.mjs'
import {makeDemo as extraDemo} from './extra-controls/lens.mjs'
import {explainFeel as extraFeel, controlScheme as extraKeys, firstStep} from './extra-controls/guidance.mjs'
import {decisionFor as extraDecision} from './extra-controls/tips.mjs'

const extra = c => c.engine === 'dispatch' || c.engine === 'deduce'
// 将 gesturesFor 作为 mountPlayer 的第四个参数。
const gesturesFor = c => extra(c) ? extraGestures(c) : createGestures(c)
```

- `extraGestures(config)` 返回 `{tap(x,y,s),step(s),pending(),clear()}`。传 960×540 逻辑坐标和原场景快照。每个逻辑帧调用一次，保留松键帧。空点或新点替换旧意图，键盘、手柄、方向按钮、暂停和重开由原外壳调用 `clear()`。不送入引擎的待确认缓存。
- `extraKeys(c)` 给出含上下键的三项控制说明。`firstStep(c)` 是按玩法与难度生成的首局提示，可在开始前显示。对照时走 `extraDemo(c)` 的 `name/guide/frames/keys/metric` 和 `extraFeel(c)` 的 `label/how/limit`。制作单可用 `extraDecision(c)` 的 `prompt/move/cost/alternative` 展开第二种玩法。
- 直点仅翻译目标，最多一次换位和一次公开指令，不根据线索算答案，不分配最佳队员。错误照常生效。按键或场景状态突变、跳帧、换题或结算会丢弃待执行指令。派艇或核对已发出后不会替玩家反悔。

## 新手操作和边界

|玩法|可以直接点|仍需玩家判断|
|---|---|---|
|[分线调度](evidence/dispatch-sweep-352.png)|点屋身或岛牌派一艘，第一艘出发后可再派。没有闲艇时先选目的岛，核对调出来源，再点亮着的岛才会改派。点驻艇从该岛撤回一艘|撤回按岛处理，具体队员由原玩法决定。另有艇正飞入同岛时不接收驻艇点按，手动 ↑ 仍可撤在途艇。返航中不能直接改派这艘艇|
|[失物推理](evidence/deduce-switch-352.png)|点车票只提交当前一步。点笔记两行切到前两步，金箭头对应 ↓。已记录的步骤先切回，再点原票，可撤回|核对错票仍扣印泥。普通票先排除不符项，路线票每次只走一段。困难路线从终点倒查。盖章过渡不接收跨题点按|

两组均保留键盘与五键。小屏驻艇、笔记和金箭头比票面小，可改用上下键。点错后没有自动更正。新点在上一次指令发出前会替换旧点，因此合抬要看到第一艘起飞再点。

## 证据与复验

从项目根目录执行。Node 自带测试，浏览器测试另用本机 Edge 与 Playwright，可通过 `GAME_CHROME` 和 `PW` 指定路径。

```powershell
node --test studio/forge/extra-controls/tests/controls.test.mjs
node studio/forge/extra-controls/tests/matrix.mjs
node studio/forge/extra-controls/tests/branches.mjs
node studio/forge/extra-controls/tests/browser.mjs
```

- [逻辑矩阵](evidence/matrix.json) 覆盖两引擎、三模式、四世界、三难度、三手感、目标 3/5/7、种子 1/5000/9999。1,944 局通关，25,236 次点按翻译成 40,576 次按键。按原帧重放按键，1,944 局完整快照一致。测试程序借助原组件公开回放器决定点哪里，运行模块没有回放器。
- 对照演示另跑 1,512 段，固定目标 5、种子 42，覆盖默认时钟与六种节奏。1,134 组只换世界的逐帧指标全部一致。126 组同节奏下的三档手感末读数互异。派艇比较第一艇的实际横移，翻票比较选中的票位。只比较这两段动作，不能外推整局难度。
- [18 组同局分歧](evidence/branches.json) 来自六种玩法与三难度。两条路径均经点按完成及逐帧按键重放。以普通、平顺、目标 5、种子 42 为例，先合抬急件用 1,011 帧留两心，先送轻件用 948 帧留一心。两艇先采果一度囤到三果零纸，分工开局先攒齐一果一纸。候风预派和留港的闲艇数不同，末帧同为 1,449。推理可换核对顺序，路线可撤第二步或整条重查。题目答案不变。
- [浏览器记录](evidence/browser.json) 含原组件、外壳及适配器摘要和 12 张截图。隔离 Edge，原外壳挂载两场景，动画时钟由测试步进。960 像素鼠标与 352 像素模拟触屏各六局，目标 3，全胜。另测按键抢占、暂停、重开、撤艇、笔记换步和金箭头。查看了 [候风](evidence/dispatch-pulse-352.png)、[双线备料](evidence/dispatch-switch-352.png)、[校钟](evidence/deduce-sweep-352.png) 和 [倒查](evidence/deduce-pulse-960.png) 等实机画面。未用实体手机，未测试真人理解程度。
- 矩阵与分歧脚本默认比对留存记录，浏览器默认实跑不写文件。原场景、回放器或题目生成规则变动后，需先检查真实差异，再用对应脚本的 `--record` 更新证据。
