# 月邮猫 · 猫咪潜行送信

第 11 轮 C，基线 `1f2755b`。本批新增文件仅位于 `production/forge/stealth/`。内部合成演练，未进行真人试玩。运行时只需 [index.mjs](index.mjs)，测试和截图独立保留。

## 外壳接线

启用四方向移动，动作键建议用“投信”。首玩提示建议为“方向键走屋顶，避开睁眼的亮格，停在金色信箱上按一下投信”。藏身关补充“先在两枚青色爪印上松开方向键，等进度环填满”。

小猫从左边的屋顶出发，每送一封信，就去对面新亮起的信箱。目标为 3 / 5 / 7 封。没有倒计时。站着、只走路或提前按住动作键都不会送信，必须到达后再按下。亮格会令小猫犯困，超过容错会消耗一颗心，回到最近一次投信或盖印的落脚处。爱心用完判负，`reset()` 恢复原局。梦灯按既定节奏活动，即使小猫经过也不会追逐它。

| pattern | 关卡变化 | 要观察的信号 |
| --- | --- | --- |
| `sweep` | 两道三格长的屋脊挡住直路，两只梦灯分置屋顶两侧来回巡游。可选靠灯的缺口或到背光一侧绕行。 | 暖色睁眼格会随灯移动，屋脊后方有阴影。重放选择等近处缺口变暗再走。 |
| `switch` | 两座遮蔽物截断光扇。每封信要在两侧阴影中的爪印格各停稳一次，收齐后才能投信。 | 青色爪印、停步时的圆环、收齐后的勾号与底部印章栏。 |
| `pulse` | 中央屋脊只留一个落脚口，两侧梦灯交替明灭。可以在中间停步等下一段。 | 青色虚线表示暂时可走，黄色叹号表示还有最多 29 帧就亮，梦灯边环显示节奏。 |

判定单位是一格屋顶。斜光只擦过一角时，以格心和睁眼图案为准。行走动画过半换到下一格判定。灯光扇面和格心共用同一遮挡距离函数。猫咪有步态、抖尾、停步、困倦和投信反馈。四个世界分别绘制冰雪杉林、暖沙峡谷、霓虹夜城、水墨楼阁，屋面与障碍造型也随之变化。切换世界不改题目。

| 参数 | 实际影响 |
| --- | --- |
| `snap / flow / weight` | 每步 10 / 12 / 15 帧，连续步间隔 0 / 1 / 2 帧，方向输入缓冲 4 / 7 / 9 帧。移动插值随手感改变。 |
| `easy / normal / hard` | 爱心 4 / 3 / 2，困意上限 9 / 7 / 5 帧，盖印停步 13 / 18 / 23 帧。节拍关暗期 133 / 113 / 93 帧，亮期 77 / 89 / 101 帧。巡游周期也随难度变动。 |
| `seed` | 整数 1 至 9999，影响上下朝向、巡游与明灭初相、各封信目的地和景物。采用三类有限棋盘结构，不保证每个种子的地形唯一。 |

从项目根目录导入的最小重放示例

```js
import {createScene} from './production/forge/stealth/index.mjs'
import {makeDriver} from './production/forge/stealth/tests/replay.mjs'

const config = {engine:'stealth', world:'alpine', pattern:'sweep',
  difficulty:'normal', feel:'flow', seed:382, target:5}
const game = createScene(config)
const driver = makeDriver(config)
for (let tick=0; tick<4200; tick++) {
  const s = game.snapshot()
  if (s.status!=='playing') break
  game.step(1/60, driver(s,tick))
}
console.log(game.snapshot().status) // won
```

请给长局重放留 4,200 帧预算。已测最长 3,270 帧，约 54.5 秒。若套用 2,400 帧上限，部分 7 封信关会被截断。

- 生产模块无导入、顶层 DOM、真实设备或网络调用。仅导出 `createScene(config)`，可去掉唯一的 `export` 包入闭包。第一帧可直接调用 `snapshot()` 和 `draw(ctx)`。绘制为 960×540 Canvas 2D，需支持 `roundRect`，可选 OffscreenCanvas 静态缓存。
- `step(1/60, input)` 读取 `left, right, up, down, action`。每次单向点按走一格，长按连续走。投信只认按下沿。外壳负责启动、暂停、重开、分数、提示和结算。
- `snapshot()` 提供 `status, score, target, hint, tick, time, x, y, position, next, moving, steps, stepFrames, repeatPause, buffer, wait, idle`。`x, y` 为当前步起点，`position` 为正在判定的格，`next` 为移动目标和已走帧数。
- `cells` 按行排列，索引从 0 开始，9 列 5 行。格子取值为 `wall / safe / shadow / lit / dark / warning`。`covers, lamps, pads, mail, anchor, rest, restFrames, canPost` 反映障碍、节奏、印章与投信条件。`lives, alarm, limit, exposed, stunned, event, eventTick` 可观察误入、恢复与送达。`exposed` 统计本局落在亮格的帧数。
- [重放器](tests/replay.mjs) 仅用公开快照做单方向操作。巡游与节拍依据当前灯位和窗口等待，藏身在可走格间寻路并停步。驱动面向整局回放，未承诺接管任意偏离路线的残局。

## 复验与证据

项目根目录执行以下命令。Node 自带测试无外部依赖。浏览器脚本使用本机 Chrome，可用 `CHROME` 环境变量指定路径。临时隔离配置在组件目录内，调试使用管道，无需服务和端口。默认只复验，追加 `--save=another-run` 可另存到新的证据目录。

```powershell
node --test production/forge/stealth/tests/*.test.mjs
node production/forge/stealth/tests/seeds.mjs
node production/forge/stealth/tests/browser.mjs
```

8 项测试均通过。矩阵为 4 世界 × 3 机制 × 3 手感 × 3 难度 × 3 目标 × 种子 1 / 251 / 9999，共 972 局，431 至 3,202 帧。涵盖实体挡路、遮光、停步盖印、缺印拒投、提前按住、节拍预警、失误回退、终局冻结和同题重开。

[全种子轮换结果](evidence/seeds.json) 每种路线跑 9,999 个种子，其他参数按种子轮换。共 29,997 局通关，全部避开亮格。与 972 局矩阵有重合，未穷举全部配置组合。

| 路线 | 局数 | 最短至最长帧数 | 最长局种子 |
| --- | ---: | ---: | ---: |
| sweep | 9,999 | 441–3,050 | 6542 |
| switch | 9,999 | 677–3,270 | 6218 |
| pulse | 9,999 | 388–2,172 | 623 |

[Chrome 159 实测与哈希](evidence/final/checks.json) 覆盖 4 组配置 × 键盘和模拟触控两种输入。桌面按 ES 模块载入，352×198 画布使用内联闭包。每组都验证了首帧、静置 3,600 帧零分且不掉心、故意进入亮格直至失败、重开、公开状态驱动通关与再次复位。每次输入变化或最多间隔 6 帧与 Node 比较快照，浮点数取小数点后 6 位。页面异常 0，外部请求 0，48 张 PNG 和源码 SHA-256 已核对。定稿摘要为 `a9545c91aa7f2c319a2382fd5e0d6d67946e475e473be7407c374918db30a4ba`。`preview` 与 `probe` 为前期检查，定稿以 `final` 为准。

| 配置 | 送达 / 帧数 | 桌面 960×540 | 模拟触控 352×198 |
| --- | ---: | --- | --- |
| alpine / sweep / 382 | 5 / 1462 | [绕行](evidence/final/alpine-desktop-start.png) | [穿过缺口](evidence/final/alpine-touch-pass.png) |
| neon / pulse / 75 | 7 / 1961 | [等待](evidence/final/neon-desktop-warning.png) | [预警](evidence/final/neon-touch-warning.png) · [误入](evidence/final/neon-touch-light.png) |
| dusk / switch / 197 | 3 / 1113 | [藏身](evidence/final/dusk-desktop-stamp.png) | [投递](evidence/final/dusk-touch-mail.png) |
| ink / switch / 3391 | 3 / 899 | [首帧](evidence/final/ink-desktop-start.png) | [停步盖印](evidence/final/ink-touch-stamp.png) · [送达](evidence/final/ink-touch-won.png) |

## 边界

只提供游戏内抽象童话屋顶及梦灯规则。画布测试使用合成按键与五区触控事件，尚无实体手机或真人数据。工作台按键、通用运行时、内容映射和完整导出包由总控接线。组件演练不能推断随机三款的库级命中率。
