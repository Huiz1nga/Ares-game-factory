# 制作收据可选复核 · AG 批

只新增 `production/feedback/`。生产入口为 `index.mjs`，同目录 `commit.mjs` 限定哪些变化算实质反馈。两者都不依赖测试、历史结果、录制答案、浏览器或外部软件包。没有接管原制作、导出和收据流程。

## 接收据

在制作端拿到已复算的 `next` 后可单独赋值。保留现有 `proof` 的重置和重复性诊断。以下示意从 `production/authoring/` 调用。

```js
import {reviewFeedback} from '../feedback/index.mjs'

receipt.feedback = await reviewFeedback(next.config)
// 若需复核导出的当前配方和指定按键，则独立记录这一局
receipt.recordedFeedback = await reviewFeedback(fixed.recipe, recordedKeys)
```

`reviewFeedback(configOrRecipe, inputs?)` 为异步函数。第一个参数接受已确定的生产配置，或工作台导出的 v1 配方对象。配方只取 `version / ids / options`，交由公开 `readRecipe` 重算。忽略自报的 `applied`、标题、原话和收据内容。仅手选接力的有效配方通过 `isRelayPlan`，直接传固定配置时引擎须在允许列表中。这里不做历史 HTML 指纹核验。

- 省略第二个参数才使用 `source: 'demo'`，按现有制作端同一份 `makeDemo` 短动作输入。`source: 'provided'` 只使用指定按键。空数组表示未操作，坏输入不切换到示范。没有自动求解、补按或延长等待。
- 默认每帧 1/60 秒，传 `[{action:true}, {}, {frames:20,keys:{right:true}}]` 或 `{inputs:[…]}`。按键限 `left/right/up/down/action` 布尔值。也支持 `{clock:'player',hz:60,runs:[[16,1],[0,20]]}` 位图和 `{samples:[{elapsedMs:14,keys:{right:true}}]}` 实际间隔。位图按上述顺序取 1、2、4、8、16。超过 108000 个样本直接返回未知。
- `levels.response` 对比同模拟步静置局的公开手感读数和状态事件。`levels.feedback` 检验主动、实际的资源、局面或任务改变，再取公开 `observedEffect` 解释。耗时、移光标、刚出发的飞艇、单纯失误、被动收入均不充当实质反馈。`levels.point` 记录实际分数首次上升，`levels.win` 仅记录场景返回的 `won`。进阶目标未达标时可能满分仍失败。
- 观察到的项含 `status: 'observed'`、屏幕帧 `frame`、模拟步 `tick`、屏幕秒 `seconds` 和 `change`。其余项为 `status: 'unknown'` 并给原因。最外层 `status` 为原场景状态或技术未知，`idleAtTick` 是同步到操作局模拟步数的空输入对照。没有计算玩家满意度或交付通过率。
- 屏幕时钟使用生产 `advanceClock / edgeBuffer / clockRate`，包含未到模拟步的短按缓存和得分后的顿挫。起算点是开局第一帧，终局立即停止。`quest` 两个可选构图复用 `decorate(withQuestArt(wrapGoal(createScene)))`。接收 `ink + waterwheel` 和 `neon + station`，其他错配拒绝。Node 不绘图，`visualCheck: 'unknown'`。

## 验证和限制

在项目根目录运行 `node --test production/feedback/feedback.test.mjs`。本次 6 项通过。每支一个公开自造配置，种子 4328，ink、snap、普通、目标 3。没有调用其他测试或历史样本。

- 25 类加手选接力，共 78 个分支。默认演示和显式传入同一按键流逐项一致。78 局有响应，6 局出现实质反馈，0 局得首分或通关。短动作刻意展示切换和移动，不能推断其余玩法无法得分。
- 指定操作下，接力 sweep 第 9 帧踩盘开门，switch 第 27 帧到同列渡口，pulse 第 16 帧有效落桨、第 53 帧首分、第 229 帧真实通关。错桨仅响应，静置超时失败不会记作成功。
- 工坊默认短动作只切换工位。指定确认后第 1 帧苹果入库，分数仍为 0。完整小单流原局通关，同一输入的进阶版同分失败。4、14、450 毫秒三帧样本累计 468 毫秒，仅推进 7 个模拟步。
- 两个远征构图在同输入下与标准场景四项结果一致。支持配置和玩法复核，未验证画面、物理触控、真实用户或整包安装。

## 打包边界

收据只需复制本目录 `index.mjs` 和 `commit.mjs`，保留制作端既有公开生产依赖及动态引擎路径。特别确认包内有 `studio/forge/observed-effects/index.mjs`，它也会加载 `production/forge/relay/author/index.mjs`。固定配置还使用 `fusion/weave/components.mjs`、`studio/forge/lens/index.mjs`、`runtime.mjs`、`finish.mjs`、`visual-choice/live/draw.mjs`、`production/goals/index.mjs` 和 `production/forge/relay/bridge/index.mjs` 及其导入。配方模式另按需引入 `studio/forge/all.mjs` 和目录数据。可选功能若按需加载，收据端应显式处理模块缺失，不能把装包失败标成已观察。
