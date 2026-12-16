# 星灯工坊 · circuit 组件交接

2026-12-15，基线 `1f2755b`。本批仅在 `production/forge/circuit/` 内新增文件。所有结果均来自内部合成演练。运行时只需 [index.mjs](index.mjs)，测试驱动和截图无需进入用户包。

## 玩法与接线

目标是在步数用完前让所有灯同时亮起。方向键移动不耗步，动作键每次按下才执行一步，持续按住只执行一次。高亮端点提示断口，红叉提示光源不匹配。固定格不耗步。停住没有计时惩罚，也不会得分。最后一步接通判赢，否则用尽步数判负。终局冻结，`reset()` 恢复原题。

| pattern | 布局与关键取舍 | 外壳建议 |
| --- | --- | --- |
| `sweep` | 3 行 5 或 6 列的曲折单路。顺时针转动一格 90°，接通上游才能点亮下游。 | 四方向选格，动作叫“转动” |
| `switch` | 4 行 5 列的树状分支，有两对齿轮。选中的齿轮顺转，橙框搭档逆转。选择搭档可以反向调整这一对。 | 四方向选格，动作叫“转动” |
| `pulse` | 3 行 5 至 7 列的双光源。整列向下循环一格，灯也随列移动。要兼顾两条线路，金光接星、蓝光接月。 | 左右选列，动作叫“移列”，上下无效 |

`score` 是当前同时正确点亮的灯数，可减少或一次增加多盏。外壳应显示当前数，用 `status` 判断结局。`peak` 记录历史峰值。例子见 [错色和红叉](evidence/final/neon-desktop-light.png) 与 [通关](evidence/final/neon-touch-won.png)，这局亮灯数依次为 0 → 1 → 0 → 2 → 4 → 5 → 7。

从项目根目录导入的最小重放示例

```js
import {createScene} from './production/forge/circuit/index.mjs'
import {makeDriver} from './production/forge/circuit/tests/replay.mjs'

const config = {engine:'circuit', world:'neon', feel:'snap', pattern:'pulse',
  difficulty:'hard', seed:907, target:7}
const scene = createScene(config)
const driver = makeDriver(config)
for (let tick = 0; tick < 1400; tick++) {
  const s = scene.snapshot()
  if (s.status !== 'playing') break
  scene.step(1/60, driver(s, tick))
}
console.log(scene.snapshot().status) // won
```

实际游玩时传入 `{left,right,up,down,action}` 五个布尔值，以 1/60 秒固定步进。第一帧可直接 `scene.draw(ctx)`，使用 960×540 逻辑坐标和支持 `roundRect` 的 Canvas 2D。无顶层 DOM、外部资源、网络、依赖或运行时求解器。可去掉唯一的 `export` 再包入闭包。静态风景在支持时用 OffscreenCanvas 缓存。外壳负责按键、提示、分数、暂停与结算，场景自绘当前动作和剩余步数。

- `snap / flow / weight` 的方向长按首次重发为 11 / 18 / 25 帧，此后间隔 4 / 7 / 11 帧，动作过渡 6 / 11 / 17 帧。轻点方向立即移动。
- `target` 为 3 / 5 / 7 盏实灯。`seed` 在 1 至 9999 之间。生成器先构造连通局面，再打乱机关。难度决定打乱数量，`easy / normal / hard` 在可逆还原成本上额外留出 8 / 4 / 1 步。还原成本是可行解的上界，未求全局最短解。
- `world` 分别绘制雪峰缆车、暖沙峡谷、霓虹城市和水墨山塔，切换景物保持同一道题。题型由 `pattern` 决定。
- `snapshot()` 返回 `status, score, target, hint, peak, tick, time, moves, limit, remaining, serial, event, pattern, cols, rows, x, y, cursor, tiles, repeatDelay, repeatInterval, turnFrames, animating`。格索引从 0 开始按行排列。`ports / leaks` 用 1、2、4、8 表示北、东、南、西。`source / goal / power` 用 0、1、2、3 表示无、金、蓝、混光。`partner` 为配对索引，无搭档为 -1。`lit` 表示正确点亮。整列模式的光标位于所选列中间行。
- [重放驱动](tests/replay.mjs) 只依据公开棋盘、剩余步数和按键状态执行操作。按端口互通筛选旋转、齿轮对或列位移的组合，再校验光源可达性。驱动求完整闭合解，实际过关只需同时亮灯。用于新局重放，任意人工改动后的残局不保证能接手，重开时建议重新创建驱动。

## 复验

从项目根目录执行，使用 Node 自带模块。浏览器脚本使用已安装的 Chrome，可通过环境变量 `CHROME` 指定路径。脚本在组件内创建临时隔离配置，走调试管道，无需启动服务或占用端口。默认不保存截图，追加 `--save=second-run` 可另存到新的证据目录。

```powershell
node --test production/forge/circuit/tests/*.test.mjs
node production/forge/circuit/tests/seeds.mjs
node production/forge/circuit/tests/browser.mjs
```

7 项测试通过，含 4 世界 × 3 机制 × 3 手感 × 3 难度 × 3 目标 × 3 种子共 972 局，48 至 550 帧通关并复位。另测全部种子，每个种子跑 3 种机制，世界、目标、难度、手感按种子轮换，共 29,997 局全部通过。两种覆盖有重合，未穷举全部配置组合。不同种子可以生成相同开局。

| 机制 | 通过局数 | 不同初始棋盘数 | 驱动动作数 | 驱动帧数 |
| --- | ---: | ---: | ---: | ---: |
| sweep | 9,999 | 9,957 | 5–31 | 80–726 |
| switch | 9,999 | 9,249 | 3–24 | 64–652 |
| pulse | 9,999 | 7,941 | 3–12 | 43–278 |

[Chrome 159 实测记录和截图哈希](evidence/final/checks.json) 中 8 组均完成静置 600 帧、重复误操作失败、重开、驱动通关、再重开。桌面用 ES 模块和键盘，352×198 用闭包和模拟触控。每个通关帧都与 Node 的公开状态一致，页面异常和外部请求均为 0。定稿 32 张 PNG 和源码 SHA-256 已逐项复核。源码摘要为 `c85662ba7f0b7f5dd89a005aacffd821661c3e37ce295cf352356ed9226e61ea`。`preview`、`probe` 是早期检查，验收以 `final` 为准。

| 世界与种子 | 题型 / 目标 | 两端动作数 / 限额 | 桌面 960×540 | 模拟触控 352×198 |
| --- | --- | ---: | --- | --- |
| alpine 137 | sweep / 5 | 16 / 20 | [首帧](evidence/final/alpine-desktop-start.png) | [点亮](evidence/final/alpine-touch-light.png) |
| neon 907 | pulse / 7 | 8 / 9 | [接错](evidence/final/neon-desktop-light.png) | [通关](evidence/final/neon-touch-won.png) |
| dusk 222 | switch / 7 | 15 / 16 | [首帧](evidence/final/dusk-desktop-start.png) | [齿轮](evidence/final/dusk-touch-light.png) |
| ink 519 | switch / 3 | 5 / 15 | [点亮](evidence/final/ink-desktop-light.png) | [首帧](evidence/final/ink-touch-start.png) |

## 边界

本批交付有限步数的单局空间机关。已测画布缩放和五区合成触控输入，尚无实体手机或真人首玩数据。实际工作台按钮、内容映射、通用运行时和完整导出包由总控接入并联测。组件实测不能推算随机三款的全库命中率。
