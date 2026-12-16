# 球场花活 · sport

交付范围仅为 `production/forge/sport/`。本批是单人短局组件，所有成绩和画面来自本机合成输入。未改共享播放器、推荐映射、工作台或导出器。全套造型、场线、观众和特效由 Canvas 2D 几何绘制，无外部素材和运行依赖。

## 接入

```js
import {createScene} from './production/forge/sport/index.mjs'
const config={engine:'sport',world:'alpine',feel:'flow',pattern:'sweep',difficulty:'normal',seed:29,target:5}
const game=createScene(config)
game.draw(ctx)                 // 960 × 540，创建后可立即画
const initial=game.snapshot()
game.step(1/60,{left:true,right:false,up:false,down:false,action:false})
game.draw(ctx)
game.reset()
```

- 外壳保留左右键和动作键即可。`action` 逐帧传递按住状态，网球允许同时按方向和动作。`up/down` 未使用。初始静止无分，按目标累计 3、5 或 7 次成功获胜，失误扣一颗心，归零失败。结果冻结到 `reset()`。
- `snapshot()` 提供 `status,score,target,hint,phase,tick,attempt,shots,hp,maxHp,last`。`attempt` 每次判定递增，`shots` 只计已出手，网球可能因漏接空耗一颗心。`last` 包含本次原因、位置和按键效果。`ball` 的 x 向右、z 朝远端、y 离地。`aimTarget,aligned,velocity,brake` 可观测移动、制动和瞄准状态，`green,landing` 是蓄力区间和无阻挡预测，`goal,hole,receive` 各自公开障碍、洞位或接发窗口。
- 测试时共享 `controlScheme` 的通用文案仍为“方向键选择，空格确认”。建议总控按下表补标签和操作说明，三项都不需要上下键。

| pattern | 建议按钮 | 让玩家怎么操作 | 成败由什么决定 |
|---|---|---|---|
| sweep 足球 | 蓄力 | 左右瞄球门亮圈，按住到绿区松开 | 横向加速度形成弧线，过人墙后回弯。按相交高度、门框内外和守门员移动结算。 |
| switch 网球 | 击球 | 左右跑到接球圈，变绿时按击球。按提示加左右键打到星标侧 | 来球落地反弹，按距离和时间判接球。松开方向默认打斜线，同时按方向可打向指定半场，对手会追球。普通和困难每三次有一次空当在同侧。 |
| pulse 高尔夫 | 蓄力 | 左右把虚线末端对准旗杆，按住到绿区松开 | 坡度使球偏转，滚动逐渐减速，过快会越洞，陷沙即失误，球段接近洞心且滚速够低才算进洞。 |

足球、高尔夫的点线在瞄准时按推荐力度显示，蓄力时按当前力度更新。绿段低速通过，超出可继续按住等指针折返。推荐区本身不加分。网球只在方向或动作触发后发球，下一回合重新等输入。单次成功有挥手、飞星、纸花，球场看台旗帜升高，足球入网有网面回弹。分数、结算层、暂停和音效交给外壳。

`world` 的雪岭山脊、暖色台地与棕榈、城市高塔灯阵、水墨剪影和纸纹提供不同场景，物理规则保持一致。`feel` 改变运动与蓄力，flow 放宽接球时空范围，snap 起停最快，weight 松手惯性最长。`difficulty` 的 easy / normal / hard 各有 4 / 3 / 2 颗心，足球收窄门框、加宽人墙并加快扑救，网球加快来球、缩短接球窗口，高尔夫收窄洞口与推荐力度。`seed` 为 1 至 9999 的整数，改变开局方向、距离、位置或球速，重开复原。

## 回放证据

[Node 轨迹](evidence/replay.json) 可查每次结果和按键持续帧数。`tests/replay.mjs` 的 `makeDriver(config)` 只读公开快照，输出布尔键。`tests/audit.mjs` 生成每组正向和去方向对照，用同样的 `step` 结算。没有私有状态注入。下表使用 seed 29、flow、normal、5 分，耗时为固定 60 Hz 的模拟秒。

| 玩法 | 首分实际输入帧 | 首分事件 | 五分胜局 | 无方向但时机正确 |
|---|---|---|---|---|
| 雪岭足球 | 左 29，空 14，蓄力 67，松手 | 172 帧 goal | 18.45 秒 | 7.12 秒，撞墙三次，0 分负 |
| 夜城网球 | 左 34，空 101，右和击球同按 1 帧 | 202 帧 winner | 20.80 秒 | 8.78 秒，距离不足三次，0 分负 |
| 暖色高尔夫 | 左 38，空 14，蓄力 62，松手 | 213 帧 cup | 21.27 秒 | 11.92 秒，偏出三次，0 分负 |

- 共 12 项 Node 测试通过。4 场景 × 3 玩法 × 3 手感 × 3 难度 × 3 目标 × 3 种子（1、29、9999）产生 972 组，正向全部获胜且无失误，去方向全部 0 分失败。5 分组最长 25.45 模拟秒。三个代表局无操作 60 秒均 0 分且无判定，持续按住确认也无分，只连按确认均 0 分失败。
- 另用 720 次试投核对足球和高尔夫在瞄准范围两边、绿区首尾松手能得分。测试还包含太轻、太重、偏出、陷沙、早击、晚击和打向守方的失败路径。早期边缘测试发现困难足球可能撞墙、高尔夫可能停在洞前，现已收紧辅助提示区并修正穿过绿段边缘那一帧的计时。
- [浏览器画面和判定](evidence/browser.json) 由隔离 Edge 跑 4 组 × 2 尺寸，桌面直接装载模块，352 宽用去掉 export 的闭包，均复现首帧、胜负、重开与冻结。使用共享 CSS 叠加分数提示。首帧后桌面每组 36 个带像素读回的更新样本，p95 为 1.4 至 2.1 毫秒，未计首帧生成和真实设备开销。
- [播放器输入结果](evidence/controls.json) 另用未修改的 `studio/forge/runtime.mjs` 和 CSS，内存装载，无服务。按上述三局通过浏览器键盘及 352 宽触屏事件各跑一遍，含网球双指，6 局均 5 分获胜，重开归零、暂停后帧数不变。该测试固定播放器时钟，未修改组件或注入分数。

| 视觉样本 | 桌面 960 × 540 | 手机模拟 352 × 198 |
|---|---|---|
| 雪岭足球 | [蓄力](evidence/alpine-ready-960.png) · [球绕人墙](evidence/alpine-flight-960.png) | [首帧](evidence/alpine-352.png) · [进球](evidence/alpine-cheer-352.png) |
| 夜城网球 | [接发](evidence/neon-ready-960.png) · [回球](evidence/neon-flight-960.png) | [首帧](evidence/neon-352.png) · [变绿](evidence/neon-ready-352.png) |
| 暖色高尔夫 | [果岭](evidence/dusk-960.png) · [推杆](evidence/dusk-flight-960.png) | [蓄力](evidence/dusk-ready-352.png) · [进洞](evidence/dusk-cheer-352.png) |
| 水墨足球 | [首帧](evidence/ink-960.png) · [球路](evidence/ink-flight-960.png) | [首帧](evidence/ink-352.png) · [喝彩](evidence/ink-cheer-352.png) |

## 复验

在项目根目录使用 PowerShell。Node 测试只用内置模块。浏览器证据需本机已装的 Playwright 和 Edge，脚本不下载安装、不启动服务，测试浏览器使用临时目录。省略 `--record` 可仅校验，保留现有证据文件。

```powershell
node --test production/forge/sport/tests/sport.test.mjs
node production/forge/sport/tests/audit.mjs --record
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
$env:TEMP = (Resolve-Path "production/forge/sport/tests").Path
$env:TMP = $env:TEMP
node production/forge/sport/tests/browser.mjs --record
node production/forge/sport/tests/controls.mjs --record
```

## 边界

本组件只支持定点弧线球、单次接发反打、带坡度的果岭推杆。每次出手独立重置，不包含整场足球、连续多拍网球、全场多杆高尔夫、双人联网或真实职业规则。方向辅助、洞口半径和物理参数服务于短局可读性。以上为合成演练，未做真人、实体手机或实体手柄验收，未验证工作台内的推荐映射及最终导出链路。
