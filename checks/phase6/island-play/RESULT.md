# 掌心礼岛与潜湾归航 · 共享回放

两套组件、六条路线共 1,944 局。**原按键协议逐项一致，触点重放与原按键的计分帧、关键操作后果和通关帧全部一致。** 实际接入需要为直点单独排播放时间。礼岛光标滑动路径会不同，不宜直接拿键盘终局摘要校验点按终局。

[六组可重放样例](evidence/examples.json) · [矩阵与反例](evidence/matrix.json) · [键盘实绘](evidence/keys.png) · [画布直点实绘](evidence/touch.png)

## 可以直接接入

[index.mjs](index.mjs) 静态导入两套场景、各自的 `tests/replay.mjs` 和 `adapter.mjs`，另用公共时钟 `clockRate`。不读取工作台注册表，既有玩法映射无需修改。仅供内部建议操作与回放，实际游戏无需打包测试驱动器。接口例子在本目录执行。

```js
import {factory, makeDriver, tracePair, apply, applyTouches} from './index.mjs'

const c = {
  engine:'expedition', pattern:'switch', world:'ink', difficulty:'normal',
  target:5, feel:'weight', tempo:'think', seed:4967
}
const build = factory(c)
const g = build(c)
const suggest = makeDriver(c)
const s = g.snapshot()
const next = suggest(s, s.tick) // 仅返回普通五键输入，由调用端决定是否执行

const {keys,touch,match} = await tracePair(c)
apply(g, keys.runs)
g.reset()
if (touch) applyTouches(g, c, touch)
```

- `strategy(c)` 是 `makeDriver(c)` 的同名入口。两者和 `factory(c)` 同步返回，可直接沿用 `await strategy(c)`、`await factory(c)`。连续建议每个逻辑步读一次，手动改走后另开控制器，避免延用旧的手势或施工队列。
- `await trace(c,max=7200)` 返回原协议的 status、score、target、reset、end、events、runs、frame、ms。按键段为 `[mask,帧数]`，左、右、上、下、动作为 1、2、4、8、16，状态摘要采用规范化 JSON 的 SHA-256。可用 `fromRuns(keys.runs)` 直接取任意帧按键。Node 24 或可用 Web Crypto 的环境可计算摘要。
- `await tracePair(c)` 额外生成 `touch.taps`、`touch.activeRuns` 和等价性标志。`touchTrace(c)` 仅返回触点记录。帧数上限截断时保留原按键结果，触点为 null，未发生的采集和操作不做猜测。只支持两套原生玩法，无附加挑战。未识别配置、错误坐标、重叠指令、漏帧会明确报错。
- 触点以 `[frame,x,y]` 表示，帧号从 0 开始，在逻辑步前点下并松开，坐标系 960 × 540。自行驱动可用 `touchPlayer(c,touch.taps).step(snapshot,tick)` 返回的 `{active,input}`。每步都调用，手势和场景重置时一起重置。手势进行中即使这一帧只松键，也算 active。
- 浏览器复演用 `displaySchedule(c,keys)` 得 `[mask,steps,ms]`，或 `touchSchedule(c,touch)` 得 `[frame,x,y,steps,ms]`。x、y 非空时按画布实际宽高换算并点一次，再推进 ms。不要把键盘段直接当成触点时间。Node 入口 [playback.mjs](playback.mjs) 还复用原协议的 `virtualClock`、`runKeyboard`。具体接线见 [browser.mjs](browser.mjs)。

## 从原操作还原触点

礼岛按原操作器确认的格号取格心。直点每移动一格需要按下和松开各一帧，将点按时刻向前排，使最终搭拆、预约、发货的确认帧不变。目标、路线和材料取舍均来自原操作。每次公开操作后及终局比较整份快照，仅忽略两项光标缓动坐标 `cursorX/Y`。

潜湾将起游帧与实际发生的采集点或返船对应，用公开坐标重放原直点适配器。目标是在一次真实按键运行后还原的，不能用作提前预知潮窗的在线提示。在线走法仍为原组件的 `makeDriver`。此方法面向两套既有驱动器，不承诺能反解任意真人绕路和临时取消的轨迹。

## 数据与反例

下表每行 324 局，均为单次公开操作。例子为普通、厚重、水墨、目标 5、种子 4967、留白。示例时长按真实时钟规则累计，取整到毫秒。

| 路线 | 通关帧范围 | 样例帧 | 触点数 | 键盘毫秒 | 点按毫秒 |
|---|---:|---:|---:|---:|---:|
| construct.sweep 连桥送礼 | 363–921 | 678 | 24 | 27915 | 26746 |
| construct.switch 花岛拼形 | 249–1143 | 750 | 26 | 30393 | 28598 |
| construct.pulse 筑堤围池 | 351–1320 | 804 | 26 | 32517 | 30477 |
| expedition.sweep 深湾负重 | 367–1012 | 632 | 6 | 15455 | 15374 |
| expedition.switch 日月配对 | 793–2775 | 1789 | 15 | 39633 | 39117 |
| expedition.pulse 趁潮取珠 | 282–946 | 617 | 6 | 15205 | 15124 |

- 六路线 × 四世界 × 三难度 × 三手感 × 目标 3/5/7 × 种子 1/4967/9999。七种节奏轮换分配，另外以两局逐个节奏验证分段。全量检查原协议 `trace`、键盘与直点各自的完整摘要、实际按键计分帧、重置、触点经手势和 `advanceClock` 重放后的逐帧输入和终局。
- 潜湾 972 局两路的按键段和完整终局均完全相同。礼岛 972 局动作帧相同，方向输入时序不同。296 局终局摘要相同，676 局仅光标缓动坐标不同。矩阵内 `counterexamples` 保留了不同摘要的例子。
- 观察或留白节奏共 552 局的键盘、触点时长不同，最大差 3345 毫秒。另有 31 局同一触点时钟按段和逐帧累计后直接取整相差 1 毫秒，取整前最大差约 0.00209 纳秒。逐帧毫秒仍严格一致，分段累计检验误差小于 1 纳秒，每次屏幕推进检查实际执行的步数。
- 每局另做四种负对照，分别静置、移除动作、移除方向、漏掉最后一次直点。各 0/1944 胜。前三组全零分，漏最后一点最高到 6 分。全部只运行到原回放长度，状态仍是 playing，不能记为输局。
- 隔离 Edge 中，实际外壳的 960 像素键盘与 352 像素画布合成触点各 6/6 胜。核验各计分帧、完整终态、重开。图片截取每条路线的首次得分画面，标注全局帧数。模拟触点省略操作系统指针捕获，使用可控显示时钟。未核验真人操作、实体手机、完整工作台和网络环境。

## 从项目根目录复验

```powershell
node --test checks/phase6/island-play/playback.test.mjs
node checks/phase6/island-play/matrix.mjs
node checks/phase6/island-play/browser.mjs
node checks/phase6/island-play/browser.mjs --native
```

5 项单测和 1,944 局矩阵复跑通过。前两项只读既有样例与公开模块。浏览器检查需要 Windows、PowerShell 7 和 Edge，使用本目录内新建的隔离配置，无服务器。默认在内存选择各自适配器的控制说明，`--native` 额外核验当前共享外壳自带的两套按钮。首次留证时共享 runtime 摘要以 582755fb 开头，复验时已变为 612baa9d，出现双组件控制说明。保留原证据，实际矩阵未变，两种外壳方式均通过。后续遇到来源变化会提示，只有复验内容一致才通过，不据摘要变化改写数据。
