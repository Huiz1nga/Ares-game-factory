# 首次反馈验收接口 · AD 批

仅作内部开发诊断。在项目根目录用 Node 24.16.0 运行，无需服务、浏览器、图片或第三方包。只新增本目录。读取公开场景和上级 `signals.mjs` 的定义，未读取旧题、重跑旧评测或变更原有指标。

## 给制作者

先看 `guide.controls` 怎么按，再看 `guide.feedback` 和 `guide.point` 分别观察什么。正常按键流长度由调用者决定。短局没得分时，先看有没有入库、补给、换牌等前置结果。

```powershell
$p = 'checks/phase6/first-feedback/harness'
node "$p/cli.mjs" --list
Get-Content "$p/example.json" -Raw | node "$p/cli.mjs"
node "$p/matrix.mjs" --case 36
node "$p/matrix.mjs" --input 36 | node "$p/cli.mjs"
node --test "$p/harness.test.mjs"
node "$p/matrix.mjs" --verify
```

`cli.mjs` 从标准输入接收单个 UTF-8 JSON 对象 `{config,inputs,options?}`。成功写 JSON 到标准输出，参数错误写标准错误并以 1 退出。`--list` 列出 75 个分支的操作、动作键用途、反馈、计分和单位。`matrix.mjs --case N` 展示完整输入与报告，`--input N` 仅给可重放的输入，编号为 0 到 299。

```js
import {measure,createProbe,describe,listGuides} from './checks/phase6/first-feedback/harness/index.mjs'
const config = {
  engine:'workshop', pattern:'pulse', world:'neon', feel:'weight',
  difficulty:'hard', seed:4731, target:7, tempo:'relaxed'
}
const tap = key => [{[key]:true}, {frames:25,keys:{}}]
const inputs = [...tap('action'), ...tap('right'), ...tap('action'), ...tap('right'), {action:true}]
const result = measure(config, inputs, {tailFrames:36})
console.log(describe(config), result.active.firstFeedback, result.active.firstPoint, result.idleAlso)

const live = createProbe(config)
live.step({action:true})
live.step({})                 // 松手，生产播放器仍会消费已缓存的短按
console.log(live.snapshot(), live.report().active.firstFeedback)
live.reset()
```

- `config` 直接传公开玩法配置。引擎限公开 25 类，分支为 `sweep/switch/pulse`。必填画面 `ink/alpine/neon/dusk`、手感 `flow/snap/weight`、难度 `easy/normal/hard`、整数种子 1 至 9999、目标 3/5/7。可附 `tempo`、已有 `decision` 进阶目标、`look`、`grade`、`reducedMotion`。外观参数只透传，不校验绘制效果。
- `measure` 接收有限同步可迭代序列。每个元素为单帧布尔按键对象或 `{frames:正整数,keys:按键对象}`。按键限 `left/right/up/down/action`，未写即松手，允许同时按键。连点之间插入 `{}`。不接受直接改分、状态或场景路径。`tailFrames` 默认为 0，可明确追加松手观察时间。
- `createProbe(config,{clock})` 支持实时逐帧输入，`step(input)` 返回当前状态。`snapshot()` 返回操作局公开快照副本，`report()` 随时返回累计报告副本，`reset()` 回到初始状态。例子和矩阵控制器收在 `examples.mjs`，通用接口不导入控制器。
- 默认 `clock:'player'` 按 60 Hz 采样，复用生产 `advanceClock`、`clockRate`、`edgeBuffer`、得分顿挫、`decorate(wrapGoal(createScene))`。`clock:'simulation'` 下每行单帧正好推进一步 1/60 秒，适合已有引擎步流。暂停帧、加载和界面点击不在输入中。常规运行无图像与 DOM 调用。

## 如何读报告

| 字段 | 含义 |
| --- | --- |
| `frames / seconds` | 输入与追加空帧的完整窗口。帧从 1 起算，时间取帧末。终局后各场景独立停步 |
| `active.firstSample / firstInput` | 首次采到按下、首次模拟真正消费按下。慢速下可能不在同一帧 |
| `active.firstFeedback` | 已有被消费按键，出现有效状态变化，且同模拟步静置对照没有同步触发。单靠得分的事件还要领先同一步的静置分数 |
| `active.firstPoint` | 首次出现 `score` 相比上一步上升，保留跳分和后续回退的可能 |
| `active.win / loss` | 以场景真实状态判定。附加条件不满足时，基础局可已赢而完整局仍失败 |
| `idle / idleAlso` | 同配置、相同外部帧数始终松手。前者记录原始触发时间和状态，后者逐项给是否出现。空白输入也可能自然失败 |
| `relation / leadSeconds` | 同步发生、先反馈、只有反馈、先得分、只有得分或均未观察到。两项齐全才计算首分时间减反馈时间 |

未观察到的里程碑为 `null`，不推定失败。记录附 `frame / seconds / tick / simSeconds`、实际按键 `keys`、该帧采样 `sampled`、最近一次按下 `latestPress`、变化说明和 `before/after`。反馈还附 `idleAtTick`。延时生产或长音松手时，当前键可以为空。最近一次按下只是线索，不能单凭它归因。

同播放时长的静置局能揭示被动得分。另用一局全松手按操作局的模拟步同步推进，防止 `think/watch` 下只因玩家时钟走得快就认作反馈。该对照若已终局则冻结。两个对照仍无法穷举所有替代操作。复用的 `signal/facts` 按相邻快照比较，允许先错后改。额外识别实付双产、卖晶、扩仓、有效补体力及采得星果。纯光标、回信预览、自然到账、无料加工、单纯掉血和失败结算都不触发。判据不靠提示字符串、指定种子、固定得分或固定达成时间。

## 本次实测

每支 4 个独立自造配置，合计 300 个 10 秒窗口，覆盖 4 画面、3 手感、3 难度、3 目标、6 种节奏。每支至少观察到一次实质反馈。矩阵以第一次得分为止控制，此后松手，保留控制未奏效的样本。以下分类按机制是否可能先产生中间结果划分，不以耗秒划线。

| 机制 | 窗口 | 反馈与得分同步 | 反馈早于首分 | 只见反馈 | 均未见 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 同一事件 · 25 支 | 100 | 93 | 0 | 0 | 7 |
| 可分段观察 · 50 支 | 200 | 32 | 76 | 89 | 3 |
| 合计 | 300 | 125 | 76 | 89 | 10 |

297 局实际消费过按键，290 局观察到实质反馈，201 局有首分。主动局 36 次失败，静置局 48 次失败。矩阵里两侧通关均为 0，静置触发反馈或首分也均为 0。短窗控制器不追求通关。只看首分会遗漏 89 次已发生的中间变化，不能将其解释为留存率、玩家满意度或自然命中率。

- `example.json` 在第 1 帧采到确认，第 2 帧苹果入库 2 个，第 105 帧交单得分。`--case 36` 蓝泉补油在第 152 帧，点灯在第 448 帧，提前 4.933333 秒。
- `--case 48` 第 79 帧拾盾并扩大吸收范围，同时得分。`--case 55` 第 80 帧获得提速并缩短闪避冷却。`--case 244` 第 207 帧纸坊入库，尚未装箱交付。
- 未观察到的 10 局全部在 `evidence.json`。164、167、209 的示范控制器等待路线或引导，全程没有按键。77、229 操作后终局失败。3、156、159、166 在窗口内未完成过门或投递。179 在满体力时选了休息，进入下一阶段但没有实际补给。未据此判定引擎不支持。
- 另跑完整局。`harness.test.mjs` 的经营三分支普通目标 3 都在第 1 帧入库、第 49 帧首分，第 349、187、337 帧分别通关。相同流打开进阶，三局都达到原分数并因未达附加目标判负。困难目标 7 的三个普通版也通关。节奏长按、双轨、点按完整局分别在第 738、504、504 帧通关，对应静置失败在第 369、225、225 帧。
- 11 个 Node 测试全部通过。`--verify` 重新生成普通按键流并逐份比对流式与整段调用，300 组完整报告相同，再核对已留的来源和结果。`evidence.json` 含逐局配置、输入摘要、来源摘要、里程碑帧和状态摘要。`--record` 只允许首次创建，旧文件不会被覆盖。后续生产变更若只影响来源摘要，也会单列提醒。

边界为公开场景状态生效时刻，无法证明动画播完、文字可读、玩家理解或真实设备延迟。尚未穷举全部配置，未为每支验证通关，也没有把全部有效移动或所有潜在策略变更都计作进度。适合本地有限流，调用方应自行限制输入规模。
