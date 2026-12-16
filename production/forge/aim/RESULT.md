# 星图修复站 · aim 组件交接

2026-12-15，基线 `1f2755b`。本批仅新增 `production/forge/aim/`。内部合成演练，未开展真人试玩。运行时只需 [index.mjs](index.mjs)，测试驱动、说明和截图不进入用户包。

## 接入与玩法

外壳请启用四个方向，动作键叫“拍摄”。建议首玩提示为“方向键移动星标，绿环亮时按一下拍摄”。相机图标旁的菱形代表还能承受的误拍次数。等待和移动不扣机会，只有动作键从松开到按下的那一帧判定，长按不重复拍。最后一次误拍判负，`reset()` 恢复同题。单局没有倒计时，玩家可以等到合适的时机。

| pattern | 操作与规则 | 可见反馈 |
| --- | --- | --- |
| `sweep` | 跟随左右交替、多段起伏的金色飞鸟，保持对准直到聚焦完成，再按一下。 | 翅膀随节奏扇动，金弧蓄满变绿，提前拍摄提示先跟稳。 |
| `switch` | 精灵在三簇花草间移动。叶片挡住精灵中心时无法拍摄，需预判探头时机。 | 前景叶片摆动，闭眼标记显示被遮挡的位置。露头并对准后绿框亮起。 |
| `pulse` | 3、5 或 7 个星点同时漂移。只拍金色的当前编号，拍错顺序消耗机会。 | 已拍节点定住发光，实线连接已有记录，虚线引向下一个活动星点。 |

初始星标位于 `(480,270)`。画面上的绿色确认框吸附到主体，底层坐标仍由方向输入控制。拍摄按刚显示的帧判定，移动作用于下一帧。已对准后略微移出允许范围，最多额外保留 7 帧和 14 逻辑像素的反应余量，遇到遮挡立即失效。正确拍摄有星光与勾号，误拍有叉号和提示。连拍会计数，误拍或超过间隔会中断。`score` 始终等于已拍目标数，连拍仅作为反馈。

| 难度 | 可误拍次数，耗尽判负 | 基础容差 | 速度系数 | 飞鸟对准帧数 | 连拍间隔上限 |
| --- | ---: | ---: | ---: | ---: | ---: |
| easy | 9 | 56 | 0.76 | 8 | 5.5 秒 |
| normal | 6 | 46 | 1 | 12 | 4.5 秒 |
| hard | 4 | 38 | 1.23 | 15 | 3.6 秒 |

- `flow` 的最高移动速度为每秒 352 像素，容差额外增加 6 像素。`snap` 为每秒 397 像素，响应最快，松开迅速停下。`weight` 为每秒 373 像素，滑行惯性最长，容差额外增加 3 像素。三者接近主体时分别减速到最高速度的 63%、74%、49% 以便微调。
- `world` 独立控制雪岭极光与缆车、黄昏沙海与遗迹、夜色都市与列车、水墨江畔与楼阁。切换景色保留题目。`seed` 范围为 1 至 9999，影响轨迹、位置、连线顺序和景物细节。
- 对新手建议先用 `flow / easy`，等绿框后再拍。`hard / snap` 更考验时机。
- 组件使用 960×540 逻辑坐标的 Canvas 2D，需支持 `roundRect`，有 OffscreenCanvas 时缓存静态风景。零导入、零外部资源、无顶层 DOM，可去掉唯一的 `export` 嵌入闭包。创建后立即支持 `snapshot()` 和 `draw(ctx)`。外壳负责按钮、暂停、重开、分数、提示和结算。

从项目根目录导入的最小重放示例

```js
import {createScene} from './production/forge/aim/index.mjs'
import {makeDriver} from './production/forge/aim/tests/replay.mjs'

const config = {engine:'aim', world:'alpine', feel:'flow', pattern:'sweep',
  difficulty:'normal', seed:137, target:5}
const scene = createScene(config)
const driver = makeDriver(config)
for (let tick=0; tick<3600; tick++) {
  const s = scene.snapshot()
  if (s.status!=='playing') break
  scene.step(1/60, driver(s,tick))
}
console.log(scene.snapshot().status) // won
```

实际游玩传入 `{left,right,up,down,action}` 五个布尔值。测试驱动一次最多按一个键，只用公开状态。`snapshot()` 除 `status, score, target, hint` 还提供以下观测量。

| 观察项 | 字段 |
| --- | --- |
| 星标位置、速度与容差 | `x, y, vx, vy, speed, radius` |
| 主体、对准与时机 | `pattern, kind, subject, visible, aligned, ready, focus, focusFrames, graceFrames` |
| 反馈与进度 | `clicks, misses, allowance, remaining, event, eventTick, streak, best, comboLeft` |
| 场景与时间 | `points, covers, captured, time, tick, stageTick` |

`ready` 是此刻按下能拍到的视觉信号。`visible` 在叶片遮挡时为假。`points` 包含星点编号、位置和状态，`covers` 包含遮挡椭圆，`captured` 记录成功时的位置与帧号。`event` 包含 `ready / hit / miss / covered / early / order`。`time` 单位为秒，`comboLeft` 和各帧号按 60 Hz 计。

## 复验与证据

从项目根目录执行。Node 测试无第三方依赖。浏览器脚本默认使用本机 Chrome，可设置 `CHROME` 环境变量。临时配置仅在组件目录内，通过调试管道控制，无需端口。默认只复验，追加 `--save=second-run` 可以将截图保存到新的证据目录。

```powershell
node --test production/forge/aim/tests/*.test.mjs
node production/forge/aim/tests/timing.mjs
node production/forge/aim/tests/seeds.mjs
node production/forge/aim/tests/browser.mjs
```

8 项测试通过，包含四世界、三种机制、三种手感、三种难度、三种目标和种子 1 / 251 / 9999 的全部 972 种组合，通关用时 170 至 877 帧。另有[全种子轮换报告](evidence/seeds.json)，每种机制跑 9,999 个种子，其他参数按种子轮换，共 29,997 局全部通关，零误拍。两套覆盖存在重合，未穷举所有配置组合。

[五目标节奏与对照报告](evidence/timing.json) 包含三种机制的正常重放、无动作和连续误拍对照。在 `normal / flow / seed 37` 下，三种机制静置 3,600 帧均为 0 分且仍可玩，故意误拍 6 次均判负。标准重放在 387 / 412 / 497 帧时分别通关。

慢操作试验每个目标先观察 3.6 至 5 秒，每 200 毫秒才决定一次单方向操作。看见绿框后再等 100 毫秒拍摄。每种机制测试 3 手感 × 3 难度 × 30 种子，共 810 局，808 局在 60 秒内通关，成功局用时 25.9 至 37.9 秒。下表为五目标结果。

| 机制 | 简单 | 普通 | 困难 | 普通难度成功局中位数 |
| --- | ---: | ---: | ---: | ---: |
| 飞鸟跟拍 | 90/90 | 90/90 | 88/90 | 29.7 秒 |
| 叶间取景 | 90/90 | 90/90 | 90/90 | 29.9 秒 |
| 星图连线 | 90/90 | 90/90 | 90/90 | 29.3 秒 |

两局失败均为 `ink / sweep / hard / snap / target 5`。种子 13 完成 3 只，种子 18 完成 4 只，均耗尽误拍次数。标准驱动可重玩，慢操作仍可能失误。演练使用精确坐标，不能据此承诺真人或儿童的通关时间和成功率。

[Chrome 159 结果与哈希](evidence/final/checks.json) 覆盖 5 个配置 × 2 种输入。桌面 960×540 用模块加载和键盘，352×198 用闭包和模拟触控。10 组均通过首帧、静置 60 秒、误拍失败、重开、正常通关和再次重开。逐帧与 Node 的快照比较，浮点数取小数点后 6 位。页面异常 0，外部请求 0。42 张 PNG 和定稿源码 SHA-256 已逐项核对。定稿摘要为 `49b7b1413b61084718085ed7e97b453de1617696b9fff72907f7c114f2f977d5`，`preview` 和 `probe` 仅记录较早检查。

| 配置 | 两端通关帧 | 桌面 | 352 像素模拟触控 |
| --- | ---: | --- | --- |
| alpine / sweep / 137 | 541 | [飞鸟](evidence/final/alpine-desktop-start.png) | [绿环](evidence/final/alpine-touch-green.png) |
| dusk / switch / 222 | 351 | [取景](evidence/final/dusk-desktop-green.png) | [叶后](evidence/final/dusk-touch-covered.png) · [露头](evidence/final/dusk-touch-green.png) |
| neon / pulse / 907 | 402 | [连拍](evidence/final/neon-desktop-combo.png) | [编号](evidence/final/neon-touch-green.png) |
| ink / sweep / 519 | 450 | [江畔](evidence/final/ink-desktop-start.png) | [首帧](evidence/final/ink-touch-start.png) |
| ink / pulse / 415 / 七目标 | 604 | [完整星图](evidence/final/ink-7-desktop-won.png) | [首帧](evidence/final/ink-7-touch-start.png) · [连线](evidence/final/ink-7-touch-combo.png) |

## 支持边界

本组件只提供虚构飞鸟、花草精灵和星点的取景校准玩法，不接入真实相机或人物识别。浏览器实测使用隔离画布和五区模拟触控，未接触用户数据，未做实体手机、儿童或真人验收。工作台按键、内容映射、完整导出与随机三款命中率仍需总控集成验证。
