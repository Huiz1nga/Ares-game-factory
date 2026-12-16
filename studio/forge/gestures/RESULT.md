# 画面点按适配器 · 第 11 轮 F

基线 `1f2755b`，本批只新增 `studio/forge/gestures/` 内的文件。运行时只需 [index.mjs](index.mjs)。单个命名导出，无依赖、无 DOM、无定时器、无引擎引用。适配器读取公开快照，将玩家指定的位置转成方向和确认按键，不做关卡求解，不直接更新游戏。

## 本轮交付

在上批八类上加入 `settle`、`logic`、`quest`，总计 11 类。新增 `pending()`，始终返回布尔值。点击被接收后为真，期间可能连续数帧不发按键，发出最后一个按键、失效或主动清空后为假。它只表示适配器是否还有后续按键，不能代替引擎的动画和结算状态。没有运行时新增依赖，未改动共享 UI、引擎或导出代码。

| 引擎 | 可点区域和结果 | 352 像素画面 |
| --- | --- | --- |
| `settle` | 先点可建地格，再点右侧可负担的建筑行。地块尚未选定时，右侧只显示报价。已有建筑点新项目或拆除只预览，再点高亮行才生效。点“←取消”可退出菜单。山岩、顶部资源和下方说明都不执行。 | [菜单](evidence/f-final/settle-sweep-touch-menu.png) · [拆除预览](evidence/f-final/settle-pulse-touch-preview.png) |
| `logic` | 推箱点可达邻格、可推箱或金色箭头，踏板点允许的一步，滑冰点轮廓圈出的停靠格。每次只发一个方向。不会规划路径或点击任意远处就多走。落定后可点底部“轻按撤销”退一步。动画中、滑行中间格、未开放机关和“长按重来”区域不接收。 | [推后](evidence/f-final/logic-sweep-touch-step.png) · [停靠点](evidence/f-final/logic-pulse-touch-start.png) |
| `quest` | 营地底部两张卡分别用于委托、邀请或整备。经验不足时不交给引擎。搭档页只点圆形箭头逐组切换，确认出发仍用原动作键。人物画像、报告文字和跑跳段不作为按钮。 | [招募](evidence/f-final/quest-switch-touch-start.png) · [整备](evidence/f-final/quest-pulse-touch-start.png) · [出发后等待玩家](evidence/f-final/quest-sweep-touch-run.png) |

`sport` 与 `aim` 仍返回 `null`，实时方向和时机由玩家控制。所有适配范围都需要保留手动按键。

## 可直接试用的开局

统一使用 `{world:'ink',feel:'flow',difficulty:'normal',target:5,seed:81}`，另填下表的 `engine` 和 `pattern`。每一例从新局开始，按 1/60 秒推进，点完后可以走 34 帧观察结果。所有坐标均为画布 960×540 逻辑像素。不要把这里的示例坐标当成跨种子的自动操作。

| engine | sweep | switch | pulse |
| --- | --- | --- | --- |
| settle | 13 | 13 | 13 |
| logic | 4 | 3 | 3 |
| quest | 2 | 2 | 2 |
| workshop | 1 | 1 | 1 |
| idle | 2 | 2 | 1 |
| deck | 3 | 3 | 3 |
| story | 2 | 2 | 2 |
| collect | 16 | 8 | 5 |
| merge | 30 | 30 | 30 |
| circuit | 13 | 11 | 15 格，对应 5 列 |
| tactics | 3 | 12 | 14 |

[开局坐标和逐帧按键](evidence/openings-81.json) 逐一复位并点击了 517 个候选格或卡片中心，265 处接受、252 处拒绝。按整列去重后对应 255 个目标。金色箭头与它指向的同一只箱只计一格。此表统计示例开局，不代表所有种子和阶段。不同配置实测可建地格有 12–14 个，解谜可走方向有 1–4 个。

- 建造三模式都可点 `(122,189)` 选择第 0 格，预期 `mode='choose'`、`placed=0`、材料未动。再点 `(814,333)` 分别建住宅、矿场、住宅。重新点该格再点 `(815,425)` 预览拆除，点 `(876,490)` 取消。仍保留建筑。点 `(554,189)` 的山岩不响应。
- 推箱点 `(644,284)` 或箭头 `(644,245)`，角色从 15 到 24，箱到 33。踏板点 `(644,212)` 从 16 到 15。滑冰点 `(152,212)` 从 14 到 9，共滑五格。三种都是一步。动作完成后点 `(473,508)` 退回，`turn=0`。局内格号从左上角按行从零开始。
- 远征点右卡 `(713,468)`，三模式依次选中果园采收、邀请绒绒、野炊补给。前两次发键分别为第 1 帧向右和第 3 帧确认，从第 0 帧计。此后停在起点，`x=149`、`jumps=0`。点卡片间隙 `(480,463)` 不响应。切换到另一种子时以画面上当前卡片为准。

## 总控接入

以工作台模块目录为例。下载版可去掉唯一的 `export`，在外壳闭包内调用同名函数。每次创建场景时创建对应实例。

```js
import {createGestures} from './gestures/index.mjs'

const gestures = createGestures(config)

// 仅从玩家的一次真实点击或轻触调用。由外壳排除拖动、多指、菜单、暂停和回放。
function onCanvasTap(event) {
  if (!gestures || state !== 'playing') return false
  const r = canvas.getBoundingClientRect()
  return gestures.tap(
    (event.clientX - r.left) * 960 / r.width,
    (event.clientY - r.top) * 540 / r.height,
    scene.snapshot()
  )
}

// 每个 1/60 秒逻辑帧调用一次，把实际生效的 input 同时交给录制器。
function tick(manual) {
  if (Object.values(manual).some(Boolean)) gestures?.clear()
  const input = gestures?.step(scene.snapshot()) ?? manual
  scene.step(1/60, input)
  return input
}
```

- `createGestures(config)` 对本页列出的 11 类以外的玩法或未识别的模式返回 `null`。坐标以 960×540 游戏画布为准。如外壳另加留白，按实际绘制矩形换算。
- `tap(x,y,snapshot)` 的布尔返回值表示点击是否被接收。点到背景、装饰、间隙、禁用项或结算画面返回 `false`。后来的点击会先清空上一条未完成指令，包括误触空白。
- `pending()` 可用于显示正在移动或等待松键。用 `gestures?.pending() ?? false` 读取，不能靠是否返回输入判断是否仍在排队。第一次点按后如果外壳才从暂停转入游玩，请确保这一触发动作只交给一种输入方式。
- `step(snapshot)` 每帧返回 `null` 或只含一个真值的按键对象。第一帧主动松键，同向按键之间留一帧松开。即使某帧是 `null` 也要继续走正常游戏帧。移动结束且选中位置仍与点击一致，才会发出一次确认。连线中的延伸和退回只发一个方向。
- 有效期最长 36 帧。发生跳帧、重复处理同一逻辑帧、光标偏离、页码或棋盘改变、所选交易条件变化时撤销。放置关会忽略无关工位的改价和不影响本次操作的自动入库。一次只保留最新目标。
- 请在键盘、原触控按钮、手柄接管及暂停、失焦、重开、切换配置、进入回放时调用 `gestures?.clear()`。不要把手动输入与适配器输入拼成同一帧。按下事件和点击事件不要重复绑定。原有上下键、动作键仍需保留。
- `clear()` 只撤销尚未发出的按键，不回滚已经交给引擎的操作。故事确认后短暂的改向窗口属于故事引擎，此时可由原方向键改向。适配器等待玩家下一次明确决定。

## 上批保留的操作

八类均覆盖 `sweep / switch / pulse` 和四种世界。下列中心点示例均为逻辑坐标。

| 引擎 | 点按作用及边界 | 352 像素示例 |
| --- | --- | --- |
| `workshop` | 点下方四个工位按钮，横坐标 130、362、598、830，纵坐标约 395。按当前订单和报价操作。装饰建筑及底部库存栏不提交。 | [采集](evidence/final/workshop-sweep-touch-result.png) |
| `idle` | 点底部四个按钮，横坐标 132、364、596、828，纵坐标约 468。每次蓄力需单独点按。交易跨过改价时刻会取消。 | [升级](evidence/final/idle-switch-touch-result.png) |
| `deck` | 点三张牌的实际牌面，中心横坐标 199、480、761。出牌与选牌页分开处理。保留当前回收或加牌选择，拒绝锁定牌。 | [出牌](evidence/final/deck-pulse-touch-result.png) |
| `story` | 点底部左右信笺，中心约为 (247,474) 和 (713,474)。第一次只进入回信页，改口或继续需另点一次。 | [回信](evidence/final/story-sweep-touch-result.png) |
| `collect` | 按实际托盘及远近透视定位。布置可点空位，点已摆好的物件可搬动，再点原位取消。配对和交换只开放可取物件。底牌、展示区和固定家具不触发。 | [拿取](evidence/final/collect-switch-touch-result.png) |
| `merge` | 交换和合并点第一格，再点相邻格；原格可取消。连线点起点后逐格点同种果，点前一格退回，点当前终点确认。短于三枚时按原规则取消。结算动画中不受理。 | [三枚已连](evidence/final/line-touch-selected.png) · [再点确认](evidence/final/line-touch-confirmed.png) |
| `circuit` | 直接点可转动格。整列模式点任一行都会选该列并下移一次。固定光源、不可转格和动作动画中不提交。 | [转动](evidence/final/circuit-sweep-touch-result.png) |
| `tactics` | 只确认公开合法落点。原地等待仍用原动作键，避免误点角色或种子就消耗一回合。 | [落点](evidence/final/tactics-switch-touch-result.png) |

不代玩家判断是否划算或能获胜。点到合法但错误的摆放位置仍会触发原游戏的失误。连续移动、跳跃、驾驶、实时瞄准等未启用。当前只支持点按，不提供滑动交换或拖拽连线。

## 复验

从项目根目录执行，Node 测试使用自带模块。浏览器演练使用本机 Chrome，可用环境变量 `CHROME` 指定。临时配置置于本目录，调试管道无需服务或端口。默认只复验，追加 `--save=repeat-run` 保存到新证据目录。

```powershell
node --test studio/forge/gestures/tests/*.test.mjs
node studio/forge/gestures/tests/openings.mjs --seed=81
node studio/forge/gestures/tests/matrix.mjs
node studio/forge/gestures/tests/extra-matrix.mjs
node studio/forge/gestures/tests/browser.mjs --extra-shots
```

- [新增六项测试](tests/discrete.test.mjs) 和原 11 项合计 17 项通过。覆盖 11 类队列、首帧松键、失效或按键打断、改建与拆除、滑冰与推箱撤销、训练资源和后续换队。[新增矩阵](evidence/extra-matrix.json) 包含 972 组配置、1,944 次点击。加上原矩阵共 3,564 组、7,128 次。每组两个明确操作。远征在两个独立新局各选一张卡，没有让适配器跑完关卡。
- [F 版浏览器轨迹与 28 张图](evidence/f-final/checks.json) 仅用本地 Chrome 159 隔离页面，11 类 × 3 模式 × 桌面鼠标和 352 像素模拟触控，共 66 组。桌面用 ES 模块，触控用移除导出的内联闭包。新增用例逐一检查非目标、手动接管、第二次操作、排队前后和无额外按键。`f-batch` 为文字和箭头点击范围调整前的检查。跨次截图字节不完全一致，截图哈希仅校验当次存档。
- 并行期间 `story` 更新，已用该版本[重跑 66 组并补 12 张剧情图](evidence/f-story/checks.json)，全部输入轨迹吻合。两次均为页面异常 0、外部页面请求 0。已核验 40 张截图各自的文件哈希，最后一轮 11 个引擎与适配器文件哈希均与运行记录吻合。F 版 `index.mjs` SHA-256 为 `6df2cb34f030296ae02a6bef886f206f94871d417b9f8368d2d1b01b569bee2b`。
- 仅是内部合成操作验证。尚未验证工作台、实际下载文件、实体手机或真人可用性。接入时请在播放、暂停和切换局面边界清空待发按键。

## E 批历史证据

以下哈希与截图仅对应此前八类版本，F 版以上面的记录为准。

- [单元及真实引擎测试](tests/gestures.test.mjs) 共 11 项通过，覆盖边界、停帧、跳帧、清空、替换点击、拒绝错位和菜单变化、手动优先、价格切换、剧情改口、卡牌升级、连线回退和误放判定。
- [矩阵](evidence/matrix.json) 共 8 引擎 × 3 模式 × 4 世界 × 3 难度 × 3 手感 × 3 目标，共 2,592 组配置、5,184 次点按。每组各两次独立点按，确认时都已到达所点选项。最迟在帧索引 19 发出确认。18 组剧情在第二次操作后进入结局，测试尊重引擎结果。此处统计操作响应，不统计通关率。
- [浏览器记录](evidence/final/checks.json) 包含 48 组实测，桌面 960×540 用 ES 模块加鼠标，352×198 用内联闭包加合成触控。每组验证背景点击不生效、方向键打断、两次点击及空闲后无追加动作。另在两端分别执行连线的选中、跨色拒绝、退回、扩展、确认及工位滑动途中接管。记录中的 `results` 有点按坐标、实际发出的逐键帧号和确认前光标，`details` 有额外连线与打断轨迹。
- 工位接管对照中，点击烤糕后仍剩 13 个移动帧，此时按右键，最终选中第三个工位且操作序号保持 1，没有执行烤糕。连线对照中，选满三枚后仍为 0 步，单独再点终点才变成 1 步。
- Chrome 159 页面异常 0，外部请求 0。已复核 36 张定稿截图、8 份场景源码和适配器 SHA-256。适配器摘要为 `38a0f2c5aaa93d7de8daaf55b38feae1b7be84916a9cf60d31961714bf71c7b2`。`probe` 为先行检查，定稿以 `final` 为准。

本批只在隔离画布中验证实际输入链路。未改动工作台、运行外壳或导出代码，未验收实际下载包和实体手机。若引擎布局或快照字段变化，请在总控接线后重跑上述命令。
