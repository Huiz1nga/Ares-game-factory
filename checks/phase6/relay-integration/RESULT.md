# 双桨灯会 · 第 26 个自选模板的接入验收

AB 批候选，只新增本目录。三个分支能用生产场景和原生手势完成，建议放在手动选动作里。默认可先展示「渡口交灯」，两条可行路线的步数和路钱可以分开比较。「双桥相会」适合教换手，「合拍点灯」适合短轮流。仅同屏共用一套控制，一人可操作。没有并发双人输入、联网、自动匹配或参考作品来源认定。

## 总控接线

**每个逻辑步取一次键时用 [replay.mjs](replay.mjs) 的 winScript。** 也可从 [index.mjs](index.mjs) 导入。同步纯函数返回普通对象数组，每个元素是五个布尔值，空帧五项均为 false。未写作者场景，内部用全新实例的公开快照选键，每帧仅调用 step，无读档、无状态或分数注入。新实例用相同配置即可播放。目标没达到会抛出错误，不返回截断的“通关带”。也可用 makeDriver(c) 取得按快照逐步选键的函数，所有操作在本机执行。

```js
// 从项目根目录发起 Node ES 模块
import {createScene} from './production/forge/relay/index.mjs'
import {winScript} from './checks/phase6/relay-integration/replay.mjs'
const c = {engine:'relay',pattern:'switch',world:'ink',difficulty:'normal',feel:'flow',target:5,seed:41}
const game = createScene(c)
const keys = winScript(c)
for (const input of keys) game.step(1/60,input)
console.log(keys.length, game.snapshot().status, game.snapshot().score) // 668 won 5
```

**每个显示帧只取一次键时**，若验收器固定以 60 Hz 送屏幕输入，另用 [display.mjs](display.mjs) 的 `screenScript(c)`。它使用工作台公开的 clockRate、edgeBuffer、advanceClock，生成逐显示帧按键。可用 `replayScreen(c,screenScript(c))` 重放。显示时钟可在一帧中走零到多个逻辑步。不要在逻辑步内再次应用 tempo。真实可变帧率的浏览器应在逻辑步内消耗 winScript，或根据实时快照操作。不要把固定 60 Hz 的显示帧数组按任意刷新率投递。

[adapter.mjs](adapter.mjs) 按工作台公共调用形状提供候选数据，无 DOM 依赖。总控可抽取经审阅的文案与接口到应用侧，保留对原始 relay/adapter.mjs 的委托。生产端不需要引用 checks、测试驱动或回放策略。

- `game` 提供 label、short、variants、omits。`describeMechanism(c)` 提供 verb、visible、choice、cost、limit、tags、scope。三个分支都是创作者手选设计。不要用「多人」「聚会」「合作」等题材自动填玩法或变更首抽，也不要让标签进入来源证明。
- `gestureFactory(c)` 取原生自包含函数，供单文件导出取函数源码。`createGestures(c)` 可传入 mountPlayer 第四参。只取原生工厂的源码，分发函数依赖模块作用域。`controlScheme(c)` 返回原动作名、键盘短句、是否四向，动作名分别为换人、接力、划桨。控制同时支持方向键与 WASD，空格行动。五键按下沿由场景处理。
- `firstStep(c)` 说明同屏轮流。`inputGuide(c,{direct})` 区分直点、屏幕按键、键盘和标准手柄。未装手势时传 direct=false。`decisionFor(c)` 直接使用真实模块三条取舍。`feedbackFor(c,s)` 可补撞门、梯费加回程、低体力断连提示。错局、暂停或没有提示返回空串。
- `makeDemo(c)` 与 `explainFeel(c)` 用于同操作 A/B。`feelChoices(c)`、`measureFeel(c,createScene)`、`chooseFeel(c,feel)` 与 `choicesFor(createScene,c)` 对应工作台手感选项和实测读数。预览手选保留原 tempo，未变化返回 null。
- 分发层只支持 relay 的 sweep、switch、pulse，3/5/7 分及三个手感、三个难度、四世界和种子 1 至 9999。其他引擎、未知模式、guest 或 decision 交给上游。单独调用底层 winScript 时沿用真实场景的整数目标范围 3 至 7，本批集中验证工作台的三个目标。

| 手选分支与融合标签 | 关键取舍 | 复用 AA 的同局 A/B |
| --- | --- | --- |
| sweep 双桥相会 · 踩踏板、开门接应、轮流换人 | 先踩盘，还是先把同伴送到门前。没过门前别离盘，撞门耗一步。 | 同样 10 步，首灯分别换手 3 次和 5 次。 |
| switch 渡口交灯 · 物品接力、路费、路线规划 | 靠近灯亭能少走接应路，但要加送灯路和梯费。 | 左右两渡口分别走 7 和 5 步，都花 15 枚。中间需 20 枚，仅有 19 枚。 |
| pulse 合拍点灯 · 轮流行动、共用体力、休息换手 | 等金心接上前一桨，或休息补体后重新连划。 | 同样先失手，接着划余 3 点，休息后多中一桨余 4 点。 |

## 验收结果与反例

1. [stress.json](stress.json) 覆盖 3 分支 × 4 世界 × 3 难度 × 3 手感 × 3 目标 × 7 个对称分布种子，共 2,268 组。标准五键、真实直点、直点按 338×190 显示像素取整复播各 2,268 次成功，复位回到新局，按键与触控逐关账本相同。同种子换世界的按键和触点相同，三档手感下的成功路径逐关收支相同。每局观察 2,100 逻辑帧，2,268 次空输入和 11,340 次五种单键长按均零分。
2. [seeds.json](seeds.json) 对困难、目标 7、灵敏、水墨逐个跑了 1 至 9999 全种子，三分支 29,997 局均通过 winScript 并在新实例完整重播。每分支含 69,993 段。开桥和交灯的起始上路、下路分别 34,964 和 35,029 段，向右、向左分别 35,026 和 34,967 段。开桥每段都留 4 步，当前走法全局固定 836 帧，换种子会改变机关位置，解法结构相近。划桨首桨金心在左、右半区分别 34,930 和 35,063 段。这里验证可达和分布，没有穷举全种子与所有配置的笛卡尔积。
3. 交灯有路线偏向。困难每段最低费用都比预算少 2 枚。12,794 段只够走一座渡口，57,199 段可走两座。以送灯起点到灯亭为方向，三座渡口各自唯一最低价出现 12,555、14,250、27,341 段，另有 15,847 段并列最低。若全程固定相对位置，从公开价格核算能付完七关的种子数分别是 55、398、1,033。固定位置是预算推算，实跑策略按各局价格选择。
4. 合拍有容错和碰巧过关两种风险。每 36 帧按一次动作，去除换景重复后，简单 15/63、普通 0/63、困难 0/63 通关。目标 7 的脚本在每次准备瞄准金心出手后再等 2、4、6 帧，简单为 21、21、21 局成功，普通为 21、21、0，困难为 21、12、0，每档分母 21。保留成功的固定周期种子、延迟失败种子和得分。此处是刻意偏晚且不休息的脚本，不能推导真人胜率或设备延迟。
5. [lens.json](lens.json) 对 1,008 个同输入三档对照组计算 3,024 条真实读数。单步从按下至落地分别为 7、12、19 个逻辑帧，约 117、200、317 毫秒。划桨从按下至判定分别为 0、4、9 帧，约 0、67、150 毫秒。镜头原版在 think 的 96 组读数重合，在 watch 的另 96 组结束时尚在移动。候选只把两条步行镜头从 55 延到 112 个屏幕帧，保留原按键与指标，三档都已落地且读数可区分。划桨沿用原 56 帧镜头。
6. [timing.json](timing.json) 用目标 7、四种子、三手感、三难度、三分支、七种 tempo 总计 756 局。专用屏幕帧数组全部通过。反向把 winScript 当成显示帧传入，即便末尾追加 540 个空帧也只过 346 局，410 个误用反例已逐局列明。standard、steady 下两条输入轨迹逐帧一致。三种整体较慢或松手变慢的时钟下直接误投均未通过。
7. [index.test.mjs](index.test.mjs) 的 6 项断言组通过，复验本窗口 AA 留存的 12 条胜负记录与六条 A/B 路径。AA 的 [独立文件浏览器记录](../../../production/forge/relay/samples/browser.json) 可供对照。本批只跑了逻辑和公开时钟复验，没有运行主线打包、改动旧记录、复核原有 25 类的全部回放、验证主页面渲染、实体手机或真人体验。

## 复验

从项目根目录执行，Node 自带模块即可，无服务器。各命令默认重算并与保存的证据逐字段比对。全种子检查单进程逐条跑，耗时最长。可先用 `node seeds.mjs --small` 跑前 36 个种子，`node stress.mjs --small` 跑一组种子的全部配置。

```powershell
Set-Location -LiteralPath 'checks/phase6/relay-integration'
node --test index.test.mjs
node lens.mjs
node timing.mjs
node stress.mjs
node seeds.mjs
```

证据首次生成参数为 `--record`，用独占创建拒绝覆盖。生产组件或公共时钟变更后请另行比较，保留当前反例与条件。
