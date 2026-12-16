# 云朵果铺 · 合并、连消与连线

第 11 轮 D 批，基线 `1f2755b`。交付范围限于 `production/forge/merge/`。运行时只需 [index.mjs](index.mjs)。本批仅内部合成演练。

## 接入与操作

引擎名为 `merge`。外壳启用四个方向，动作键建议标为“确认”。每次按一下确认，长按不会连续提交。白框表示光标，青框表示选中。左侧兔子举着本轮请求，右侧显示余步和操作示意。停住不扣步、不增加得分。等待几秒会出现数字提示。

| 规则 | 建议首玩提示 | 有效操作与奖励 |
| --- | --- | --- |
| `sweep` | 选一枚，再选相邻格，横竖凑三枚。 | 交换后同种三枚及以上消去，上方果子下落并继续连消。一次操作消到请求果子得 1 份，发生连锁再奖 1 份。 |
| `switch` | 同种同级合到第二格，两个 2 级合成皇冠。 | 第一格变空，第二格升级。先想好落点，尽量靠近同种 2 级。每个皇冠得 1 分。空位保留到补盘，皇冠固定。 |
| `pulse` | 点选起点，方向键沿同种果子连线，再确认。 | 仅上下左右，至少三枚，原路可逐格退回。连到请求果子得 1 份，五枚以上再奖 1 份。只消选中路径，其余下落补齐。 |

**容错和可解性**

- 取消、隔格选择、未凑三枚的交换、合并不同种或不同级、过短连线均不扣步。交换失败会回弹。连线遇到其他果子时不会跳格。
- 合法操作即使没有完成请求也消耗一步。每步结算后检查下一请求。若本轮尚未完成而该果已无法消除或连线，重新补盘并保留请求。合并关检查能否在一至两次操作内合成皇冠，如果不能则补充非皇冠格，已获得的皇冠不移动。初始果盘按种子交错安排相连小组，保留落点规划空间。
- 交换关每步最多结算 12 波，达到上限且未终局时重新发盘，防止极端连锁无限持续。补盘和等待本身没有奖励。每个新局都有已验证的可行路线，浪费有限步数后仍可能失败。
- 达到 `target` 立即判赢，最后一步优先判赢。耗尽步数仍未达到目标判负。终局保持静止，`reset()` 恢复同一道题。

| 参数 | 实际变化 |
| --- | --- |
| `world` | 雪岭松林、暮色沙丘、霓虹街市、水墨山阁。景物、店铺与果盘装饰独立于棋局。 |
| `feel` | `snap / flow / weight` 的首次长按重发是 11 / 18 / 25 帧，此后间隔 4 / 7 / 11 帧。动画基准为 6 / 10 / 14 帧。结算最后 5 帧可缓冲一个方向。 |
| `difficulty` | `easy / normal / hard` 额外留出 6 / 3 / 1 步，提示在 115 / 172 / 228 帧后出现。简单关使用四种果子，普通关合并用四种、其他用五种，困难关使用五种。 |
| `target` | 3 / 5 / 7 份请求或皇冠。基础步数为目标数，合并关为目标数的两倍。 |
| `seed` | 整数 1 至 9999。控制初盘、落果、目标和装饰。切换世界不改题目。 |

## 调用方式

从项目根目录导入的最小重放示例

```js
import {createScene} from './production/forge/merge/index.mjs'
import {makeDriver} from './production/forge/merge/tests/replay.mjs'

const config = {engine:'merge', world:'alpine', pattern:'sweep',
  difficulty:'normal', feel:'flow', seed:137, target:5}
const game = createScene(config)
const driver = makeDriver(config)
for (let tick=0; tick<1800; tick++) {
  const s = game.snapshot()
  if (s.status!=='playing') break
  game.step(1/60, driver(s,tick))
}
console.log(game.snapshot().status) // won
```

- 实际输入为 `{left,right,up,down,action}` 五个布尔值。创建后可直接 `snapshot()` 和 `draw(ctx)`。Canvas 2D 使用 960×540 逻辑坐标和 `roundRect`，支持时缓存静态背景。源码单文件、无导入、无顶层 DOM、无网络，可去掉唯一的 `export` 后包入闭包。
- `snapshot()` 除 `status, score, target, hint` 还包含 `board, cols, rows, cursor, x, y, selection, wanted, wantedName, moves, limit, remaining, productive, suggested`。棋盘 6 列 × 5 行，按行从 0 编号。格值 0 为空，1 至 5 依次为桃、柠檬、梨、蓝莓、葡萄，6 至 10 为同顺序的 2 级果，11 为皇冠。`productive` 是当前能推进请求的候选数量，`suggested` 仅在提示出现后给出。
- `lastPick, destination, waves, chain, best, cleared, earned, refills, event, eventTick, serial, animating, animationLeft` 记录选择、落点和结算过程。得分与棋盘在合法确认时一次结算，动画依次回放各波结果，动画期间显示刚完成的请求。建议需要操作的自动程序等待 `animating===false`。
- [重放器](tests/replay.mjs) 只读公开棋盘、目标和光标，不读种子答案或提示。交换关用模拟交换计数，合并关选择可得皇冠或可为下一步准备的落点，连线关遍历不重复的同种路径。每次最多按一个键。

## 复验和证据

在项目根目录执行。测试仅用 Node 自带模块。浏览器脚本用已安装的 Chrome，可通过 `CHROME` 指定路径。隔离配置在组件目录内临时创建，使用调试管道，无需启动服务或占用端口。默认仅复验，追加 `--save=another-run` 可将截图保存到新证据目录。

```powershell
node --test production/forge/merge/tests/*.test.mjs
node production/forge/merge/tests/seeds.mjs
node production/forge/merge/tests/browser.mjs
```

8 项测试通过，含 4 世界 × 3 规则 × 3 手感 × 3 难度 × 3 目标 × 种子 1 / 251 / 9999 共 972 局，重放 59 至 687 帧。另测全部种子，每种规则 9,999 局，其他参数按种子轮换，共 29,997 局通关。[种子报告](evidence/seeds.json) 记录了奖励和补盘次数，两套覆盖有重合，未穷举所有参数组合。

| 模式 | 通关局数 | 重放帧数 | 双份奖励次数 | 自动补盘次数 |
| --- | ---: | ---: | ---: | ---: |
| sweep | 9,999 | 51–722 | 11,757 | 90 |
| switch | 9,999 | 154–707 | 0 | 0 |
| pulse | 9,999 | 61–488 | 7,108 | 2,816 |

[Chrome 159 实测与截图校验表](evidence/final/checks.json) 覆盖五个配置，每个配置分别用桌面模块键盘和内联闭包模拟触控。每组均验证直接首帧、静置 3,600 帧零分零消耗、故意低效操作、重置、成功重放及再次重置。逐帧比对浏览器与 Node 公开快照，检查绘制未改变状态、文字没有非法数值、剩余数字与公开状态一致。页面异常 0，外部请求 0，53 张 PNG 和源码 SHA-256 已复核。定稿源码摘要为 `2d2700dafcfc000bbed88e13708967b348f517175e74f3f8bd81588809fdbcbc`。

| 样例 | 两端实际用步 / 上限 | 低效操作对照 | 桌面 | 352×198 模拟触控 |
| --- | --- | --- | --- | --- |
| alpine / sweep / 137 | 3 / 8 | 3 分失败 | [数字提示](evidence/final/alpine-desktop-hint.png) | [连消奖励](evidence/final/alpine-touch-chain.png) |
| neon / pulse / 907 | 5 / 8 | 2 分失败 | [连线路径](evidence/final/neon-desktop-pick.png) | [三枚确认](evidence/final/neon-touch-pick.png) |
| dusk / switch / 222 | 6 / 9 | 0 分失败 | [选落点](evidence/final/dusk-desktop-pick.png) | [空位和皇冠](evidence/final/dusk-touch-progress.png) |
| ink / sweep / 519 | 3 / 9 | 3 分通关 | [首帧](evidence/final/ink-desktop-start.png) | [下落](evidence/final/ink-touch-motion.png) |
| ink / pulse / 519 | 4 / 11 | 4 分失败 | [首帧](evidence/final/ink-path-desktop-start.png) | [连线补果](evidence/final/ink-path-touch-motion.png) |

[低效操作对照](tests/miss.mjs) 优先选非目标颜色或普通合并，仍只发合法按键。水墨交换关因连锁和后面的可选动作通关，按实际结果保留。三种模式在两个输入端都有明确失败记录。

## 限制及集成项

验收以 `evidence/final/` 为准。`preview` 是发现剩余步数显示错误的前期截图，`probe` 是修复后的中间检查。模拟触控通过五个输入区发按键，未做直接拖动果子、实体手机或真人试玩。总控仍需接入工作台、内容映射、通用外壳和完整导出。自动重放结果不能推算真实首玩通过率或随机三款的全库命中率。
