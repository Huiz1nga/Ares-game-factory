# 共用可玩预览 · 第一阶段交接

三种预览共用 `production/index.mjs` 的挂载、状态事件、重玩与销毁接口。宿主传入方案即可试玩。未增加独立游戏页，未改动原游戏。所有演练均为合成输入，不计入访谈、盲测人数或自动生产成功率。

## 接入

从工作台的浏览器模块调用。需要为容器留出可见空间，建议宽 320 至 1100 像素，高 420 至 620 像素。仅加载本目录相对路径的模块和样式。页面应允许同源脚本与样式。

```js
import { mount } from '../production/index.mjs'

const el = document.querySelector('#game')
const onState = ({detail}) => {
  const {type, action, state} = detail
  console.log(type, action, state.status, state.score, state.target)
}
el.addEventListener('zc:state', onState)
const preview = mount(el, {
  engine: 'route',
  params: {palette: 'dusk', pace: 'brisk', forgiving: false, target: 3}
})
console.log(preview.getState())
// 重玩时调用 preview.reset()
// 离开页面时调用 preview.destroy()，并移除宿主注册的监听器
// el.removeEventListener('zc:state', onState)
```

- `mount` 同步返回控制器。同一容器再次合法挂载会先销毁旧实例。`engine` 为 `null` 或未知值时抛出 `TypeError`，保留旧实例。上游应先处理冲突和能力缺口。
- `params` 只读取约定的四项白名单，其他字段不参与执行。缺省或不合法的值分别回到 `dusk`、`calm`、`true`、`5`。`engines` 和 `options` 是可导入的枚举。
- `getState()` 提供普通对象副本。`status` 从 `playing` 进入 `won` 或 `lost`，结束后停止计分。`round` 从 1 开始，重玩递增。`seq` 是本实例事件序号。`running` 仅指飞行或订单时钟正在运行，方格按回合操作。页面或画布不可见时暂停时间推进。
- `destroy()` 可重复调用，会移除本实例的 DOM、样式、监听、观察器和动画帧。已销毁实例的快照保留最后的胜负状态，`destroyed` 为真。键盘只作用于获得焦点的预览，宿主无需接管按键。

## 直接复现通关

以下为 Chrome 本地合成演练中实际走过的操作。统一使用 `dusk / brisk / forgiving=false / target=3`。按 Tab 让预览获得焦点，或直接点控件。按 R、点右上角回转箭头或结算后的“再来一局”可重玩。

| 玩法 | 桌面键盘 | 触屏 | 实测结算 |
| --- | --- | --- | --- |
| 航线 | 默认慢行，按 ← 出发。计数到 1 后按 →、↑。计数到 2 后按 ←，保持快行等第三环。 | 点画面左半边，过环后点右道、快行，再过环后点左道。 | 4 次操作，3 环 |
| 果园 | `1 2 空格`，`2 3 3 空格`，`1 1 3 空格`。1、2、3 分别为莓果、雪梨、葡萄。 | 点果篮或同名按钮。第一单莓果和雪梨各一，第二单雪梨一颗、葡萄两份，第三单莓果两颗、葡萄一份。每单点发货。 | 11 次操作，3 单，32 枚金币 |
| 方格 | `↑ ↑ → → → → ← ← ↑ ↑` | 点相邻格或下排方向键，同序移动。 | 10 步，3 颗晶石，余 1 步 |

触屏回归还在果园和方格各多做了一次画面点选和一次撤销。严格模式下，第一环走右道、空篮发货、方格起点向右再向上踩裂石，都能复现失败。宽松模式前两次失误可恢复，第三次结束。果园和方格可用 Z 放回或退一步。

## 参数对玩法的影响

| 参数 | 生效位置 |
| --- | --- |
| `palette` | `dusk / mint / neon / ink` 改变天空、远山、水面、光照、主角或道具的配色以及控件。霓虹另有条纹日轮，水墨为纸色背景与朱红高光。 |
| `pace` | 航线单环慢行和快行在舒缓档分别为 5.1、3.4 秒，在紧凑档为 3.2、2.05 秒，途中可变速。果园从每单第一次采收计时，舒缓 18 秒、紧凑 8.5 秒。放回不重置计时。方格以最短可达路径为基数，舒缓多 4 步，紧凑多 1 步，移动动画也相应变快。 |
| `forgiving` | 宽松档错过光环后回到同一环起点，订单配错或超时后清空当前篮子，踩裂石退回原格，步数耗尽追加 4 步。严格档任何上述失误立即判负。 |
| `target` | 分别放入 3、5 或 7 颗晶石，或依次完成对应数量的光环或订单，最后一次真实计分才结算。 |

## 状态事件

`zc:state` 由挂载容器派发并冒泡。`detail` 为 `{type, action, state}`。按动作或判定发事件，不按帧广播。高频进度可读取 `distance` 或 `remainingMs`。`action` 为操作名，时间推进触发时为 `null`。`type` 覆盖 `mount`、`steer`、`pick`、`full`、`move`、`undo`、`score`、`retry`、`won`、`lost`、`reset`、`destroy`。

以下为本地浏览器合成演练中键盘过关事件的字段节选，三个实例均先失败再重玩。方格编号从左上 0 到右下 24，逐行递增。订单和篮子的数组次序为莓果、雪梨、葡萄。

```json
[
  {"type":"won","action":null,"state":{"engine":"route","status":"won","round":2,"score":3,"target":3,"lane":"left","speed":"fast","distance":1}},
  {"type":"won","action":"ship","state":{"engine":"garden","status":"won","round":2,"score":3,"target":3,"coins":32,"order":[2,0,1],"basket":[2,0,1]}},
  {"type":"won","action":"up","state":{"engine":"grid","status":"won","round":2,"score":3,"target":3,"cell":2,"crystals":[],"steps":1}}
]
```

## 本地复现

从项目根目录运行，不安装依赖。浏览器脚本使用临时回环端口、自建空白测试配置和本机已安装的 Chrome 或 Edge。可用 `ZC_CHROME` 指定浏览器文件路径。

```powershell
node --test production/tests/*.test.mjs
node production/tests/play.mjs
node production/tests/play.mjs --long
```

- 第一条检查规则与公开 `fusion.compile` 输出。14 项测试通过，覆盖 3 种引擎 × 4 套配色 × 2 档节奏 × 2 档容错 × 3 种目标共 144 种组合的规则胜路。
- 第二条将三条合成文字编译成方案，再通过真实挂载接口接入浏览器。以按键与触控事件操作，不改分数。使用 `--captures` 另存测试截图，`--layout` 可单独复查布局。
- 第三条用 320 × 420 模拟触控跑 7 个目标、紧凑节奏、严格模式。水墨方格 14 步、薄荷果园 30 次操作、霓虹航线 14 次操作全部零失误通关，每局均先收到 6 次普通计分，再收到第 7 次胜利结算。
- 运行时图形均为本组 Canvas 2D 和 SVG 几何绘制，字体来自系统。无外部素材、脚本、音频、持久化或数据上报。测试仅绑定本机地址，不访问工作台运行中的服务。

## 浏览器验证边界

在 Node 24.16.0、Chrome 159.0.8154.58 下完成本地合成演练。测试尺寸包含 320 × 420、844 × 390 横屏、900 × 540、1100 × 620 和宽 430 的自动高度容器。已验证模拟触控与桌面按键各三局失败后重玩通关，四套配色画面存在差异，隐藏暂停与恢复、缩放保留状态、事件快照独立、同容器重新挂载、多实例隔离、运行中销毁及重复销毁通过。

| 本地合成截图 | 试玩画面 | 胜利画面 |
| --- | --- | --- |
| 航线 | [左道飞行](tests/test-route-flying.png) | [全程通过](tests/test-route-won.png) |
| 果园 | [薄荷配色，目标 7 单](tests/test-garden-mint.png) | [暮色配色，完成 3 单](tests/test-garden-won.png) |
| 方格 | [水墨配色，目标 7 颗](tests/test-grid-ink.png) | [暮色配色，收齐 3 颗](tests/test-grid-won.png) |

浏览器脚本只使用临时挂载页和公开编译接口。完整工作台及研究页的最终联调、实体手机、Safari、独立审美验收和真人盲测均未验证。未测持续帧率和设备发热。当前实现按固定规则与顺序重玩，支持约定的四项参数，不包含新规则生成、音效、存档或发布。
