# 浮灯小径 · 空间机关与次序规划

本批新增 `production/forge/logic/`，组件 `engine='logic'`。交接对象是单人短局。16 项 Node 测试通过，全部 269,973 个种子与规则组合都通过方向键复播获胜。证据为内部合成演练，无真人测试或实体手机性能结论。没有修改共享工程。

## 怎么玩

小狐狸站在 9 列 5 行的悬空棋盘。方向键走一格或滑一次，右下提示区说明撤销和重来。成功移动才花一步，撞墙、踩错顺序或被阻止的推法不扣步。点亮全部目标即胜，最后一步达标优先结算胜利。未达标且用完步数则失败。局中轻按动作键撤回一步，持续按住 48 个固定帧重开同一布局。胜负冻结后用外壳重来。

| 玩法 | 操作和空间规则 | 适用内容 |
|---|---|---|
| `sweep` 推箱点灯 | 蓝箱要从背后推，不能拉或同时推两只。任一箱进未点亮的金圈会被吸收，亮座可以通行。相邻可推方向有黄色小箭头。 | 有限方块、站位、推送顺序、目标覆盖 |
| `switch` 踏板换桥 | 金色编号是当前目标。后续灰色踏板封闭，旧踏板可走。每点亮一座，中央两座桥立即互换通断。青桥可走，红叉封闭。 | 按序开关、分段路径规划、动态通路 |
| `pulse` 冰面停点 | 虚线和青环预告本次可以停下的位置。一次滑到墙或边界为止，只在金圈停下才亮，滑过不算。菱形是后续灯位。 | 有限步滑行、落点预读、多格移动 |

- 推箱先从灯座反推可达箱位，检查余箱与余座能否逐一匹配，再检查推动后角色是否仍可走到至少一次可行推法的背面。回归样例为困难、5 目标、种子 11，尝试把 24 格的箱子推到 15 格，余箱会堵在 15/16 格，因此提示并保留原位。只做当前配对与下一推的防护，更深的困局仍可能需撤销。
- 踏板和滑道按每一阶段反向搜索，算出余下最少步数。若已绕远或滑到不可达分支，提示撤回。三个模式都保留完整走步栈，可连续撤销并恢复角色、箱位、灯座、开桥方向、得分及预算。动作键刚按下就撤一步，若继续按住至 48 帧则重开。
- 世界分别绘制雪岭和冰晶、赭色台地与棕榈、水墨松岩和纸纤维、霓虹塔楼与电光路障，场景不改规则。`snap / flow / weight` 的首次重发等待分别是 14 / 20 / 27 帧，间隔为 7 / 10 / 15 帧，滑行另加 5 帧。基础移动动画为 4 / 7 / 11 帧，滑行按跨格数延长。关闭按键后无自动进度。
- `target` 控制 3、5、7 个实际箱和灯座、踏板或滑点。难度提高会增加障碍、收紧预算。易、中、难对应的额外步数分别是推箱 20 / 12 / 7，踏板 16 / 9 / 4，滑道 9 / 5 / 2。推箱以一条经校验的直推顺序为基准，踏板和滑道以分段最少步数为基准。种子改变初始站位、路障、目标和路线。

## 复用

```js
import {createScene} from './production/forge/logic/index.mjs'
const config={engine:'logic',world:'alpine',pattern:'sweep',difficulty:'normal',feel:'flow',seed:29,target:5}
const game=createScene(config)
game.draw(ctx)  // 960 × 540 的 Canvas 2D，无需预热
game.step(1/60,{left:true,right:false,up:false,down:false,action:false})
game.step(1/60,{})
const state=game.snapshot()
game.reset()
```

`index.mjs` 只有一个命名导出，无导入、顶层 DOM、网络、脚本求值或外部素材。画面为原创 Canvas 几何。通用播放器使用四向加撤销，截图顶端的进度和提示由共享样式叠加。录制时已观察到播放器显示三种对应操作文案。内容映射、发现页入口和最终导出链路留总控验收。

`snapshot()` 的 `player / home / boxes / lit / goals / walls / current / gates / closed` 使用自左上角 0 开始的行优先格号。`budget / remaining / turn / canUndo / rewinds` 给出预算与回退状态。`minimumRemaining` 在踏板及滑行上为最少余步，-1 表示不可达，推箱返回 null。`previews` 给出四个方向的实际停格、推箱落点、触发目标或被挡原因。`last` 记录动作、帧号、起终格、跨格数、箱位、激活格和切换后的关闭桥。`tests/replay.mjs` 的 `makeDriver(config)` 仅从公开快照规划按键。推箱回放器搜索可直推到灯座的次序，足以覆盖生成初局，不承诺解任意手动改动后的残局。

## 可复验结果

代表配置均为种子 29、普通难度、flow、目标 5。箭头按次点按，每次松开再按下一次。下表是实际运行记录，完整键序和逐步位置见 [replay.json](evidence/replay.json)。

| 玩法 | 第一次亮灯 | 正向胜局 | 不同起手胜局 | 绕路失败 |
|---|---|---|---|---|
| 雪岭推箱 | ←↑，第 14 帧从 21 到 12，箱进 3 | 23 步 23 格，余 12 | 32 步 32 格 | 35 步，0 分 |
| 沙海踏板 | ←←↓，第 27 帧从 10 到 19，13 号桥格关闭 | 43 步 43 格，余 9 | 43 步，走不同格 | 52 步，0 分 |
| 夜城滑行 | ↓←，第 14 帧停在 39 | 12 步 40 格，余 5 | 14 步 50 格 | 17 步 84 格，0 分 |

- [全种子复播](evidence/seeds.json) 固定 ink 和 flow，遍历 1 到 9999、三种玩法、三个难度、三种目标。269,973 局都用公开输入重放，每步按一帧、松一帧，核对终局、得分和步数。最初有三个布局需要简化障碍，扩大常规生成重试范围后复验简化数为 0。这个统计按配置计数，允许不同种子产生相同布局。
- [常规回放](evidence/replay.json) 另用种子 1、29、9999 及全部世界、手感、难度、玩法、目标交叉验证，972 局全部获胜。三个代表局都可换起手获胜，静置或只按动作键 60 模拟秒均零步零分。自动输入用时不代表真人体验。
- [浏览器](evidence/browser.json) 独立 Edge 960 × 540 模块版和 352 × 198 闭包版各四组。通过首帧、位移、点灯、胜负、冻结、重置检查，画面叠加共享 CSS。桌面每组 36 个热缓存绘制样本，带单像素读回，p95 为 0.7 至 1.3 毫秒，不含首帧生成。
- [播放器输入](evidence/controls.json) 只读装载当前共享 `runtime.mjs` 和 CSS，固定合成时钟，通过浏览器派发键盘和触屏事件，三种玩法两种输入共 6 局全部得 5 分，另验轻按撤销、长按重开、暂停和重置。

| 视觉证据 | 桌面 | 352 宽触屏模拟 |
|---|---|---|
| 雪岭推箱 | [开局](evidence/alpine-960.png) · [中局](evidence/alpine-mid-960.png) | [开局](evidence/alpine-352.png) · [通关](evidence/alpine-finish-352.png) |
| 暖色踏板 | [开局](evidence/dusk-960.png) · [换桥](evidence/dusk-mid-960.png) | [开局](evidence/dusk-352.png) · [中局](evidence/dusk-mid-352.png) |
| 夜城滑行 | [停点预告](evidence/neon-960.png) · [滑行](evidence/neon-motion-960.png) | [开局](evidence/neon-352.png) · [滑行](evidence/neon-motion-352.png) |
| 水墨七箱 | [开局](evidence/ink-960.png) · [亮灯](evidence/ink-finish-960.png) | [开局](evidence/ink-352.png) · [通关](evidence/ink-finish-352.png) |

在项目根目录用 PowerShell 复跑。Node 校验只用内置模块，浏览器项需已安装的 Edge 和 Playwright，空白页和拦截资源在本地内存装载，不开服务。省略 `--record` 可保留已有证据。

```powershell
node --test production/forge/logic/tests/logic.test.mjs
node production/forge/logic/tests/audit.mjs --record
node production/forge/logic/tests/seeds.mjs --record
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
$env:TEMP = (Resolve-Path "production/forge/logic/tests").Path
$env:TMP = $env:TEMP
node production/forge/logic/tests/browser.mjs --record
node production/forge/logic/tests/controls.mjs --record
```

## 范围限制

仅支持上述固定大小棋盘上的三种规则。场景不提供任意地图导入、动态编程机关、联机、自由物理沙盒或通用解谜编译。全库标签只能用作发现线索，需核实具体玩法。实际手柄、真实手机、真人首玩时长、工作台三选映射和最终下载包未独立验收。
