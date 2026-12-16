# 守芽 · 棋盘回合组件

第 11 轮，2026-12-15。基线 `1f2755b`，独立目录 `production/forge/tactics/`。原创 Canvas 2D 与本机合成验证。没有引用上游图片、字体、角色或第三方运行时，也没有改动公共入口和服务。

## 给工作台接线

只需加载 [index.mjs](index.mjs) 的 `createScene`。离线也可把完整源码去掉函数前的 `export ` 后放入独立闭包，返回该工厂。外壳启用四方向与一个 **确认** 按钮，负责按键、触屏、计分、提示、暂停、结束和重来。建议统一说明为「方向键选格，空格确认。每次确认走一回合，红圈是下一步威胁」。

|pattern|适合承载的核心动作|建议说明|本版不含|
|---|---|---|---|
|`switch`|走格战术、位置预判、守点|选青点移动，站到红圈截住影兽|多单位编队、装备、职业成长|
|`pulse`|固定路径防守、回合布置、覆盖时机|在路边青点布灯，照亮上下左右的路格|自由建路、即时塔防、升级商店|
|`sweep`|领地扩张、连通布局、争夺资源|沿青地摘金花，抢红圈或夺回紫格断藤|完整 4X、经济生产、外交和多人对局|

本地 `library/steam-index.json` 的 2,738 条记录中，按第 7 列标签分别统计到回合战略 115、回合制战术 87、塔防 52、棋盘游戏 36。标签会重叠，只用于判断共性，没有按标题逐个承诺支持或改动内容映射。没有读取固定或保留评测题。

```js
import {createScene} from './production/forge/tactics/index.mjs'
import {makeDriver} from './production/forge/tactics/tests/replay.mjs'
const config = {
  engine:'tactics', world:'ink', feel:'flow', pattern:'switch',
  difficulty:'normal', seed:29, target:5
}
const game = createScene(config)
const play = makeDriver(config)
for (let tick=0; tick<3600; tick++) {
  const state = game.snapshot()
  if (state.status !== 'playing') break
  game.step(1/60, play(state,tick))
}
console.log(game.snapshot().status)
game.reset()
```

实际试玩用 `game.draw(ctx)` 绘首帧和每次更新后的画面。Canvas 2D 逻辑尺寸 960 × 540，外壳自行缩放。手动控制时用 `{left,right,up,down,action}` 五个布尔值替代脚本输入。只按方向键能查看全盘，不扣行动。两轴同时按优先水平，同轴相反键抵消。操作按下沿立即结算，按住不连发，非法格不耗回合。走格在原地确认、另外两种在种子格确认可主动等一回合。空输入只改变动画时钟。

`snapshot()` 提供 `status / score / target / hint / tick / turn / hp / maxHp`。`cursor / home / unit / legal / waitCell` 用从左上开始的 0 到 34 格号，列为 `i % 7`，行为 `Math.floor(i / 7)`。`foes[].next` 是下一回合按顺序经过的格。`path / lamps / cool / lit` 表示道路、亮灯和剩余寿命、恢复期、受光路格。`land / buds / shadow / vinePath / intent` 分别为连通领地、未摘花、红藤现状、可见虚线路线、下一格。`preview` 是当前落点能覆盖的预告目标数，可能和已有灯重叠。用 `turn` 变化识别有效决策，`last` 保留落点、动作、得分、受损、断藤和断连结果。布灯可一回合得两分，实际分数不超过目标。

## 规则与实测差异

每次确认只用一个行动。蓝色守卫在横纵距离和以内改站位，影兽按预告前进，站到它的落点就能拦截。影兽若到达种子会扣一心。布灯在敌人移动前生效，持续时间包含当回合。困难的两步沿道路逐格判定，第一格被照亮就不能跳过。灯耗尽后该格暂时无法使用，画面用灰环提示。

拓地从种子出发，只能取得横纵邻接的格。已摘花永久记分。抢先取得红圈会阻止一次蔓延，夺回紫格会剪掉该格起的整段红藤。红藤侵入已占土地时，失去与种子连通的土地一起熄灭。红藤抵达种子扣一心并退回根部。达到 3、5 或 7 分即胜，生命归零失败，终局冻结。

|难度|生命|走格范围|布灯亮 / 冷却回合|影兽每回合走路格|红藤从根到种子|
|---|---:|---:|---|---:|---:|
|easy|3|3|3 / 1|1|10 步|
|normal|2|2|2 / 2|1|8 步|
|hard|1|2|2 / 3|2|6 步|

同样从中央按右 24 帧，`weight / flow / snap` 分别移动 1 / 2 / 3 格。首次重发等待 24 / 17 / 11 帧，之后每 12 / 8 / 5 帧一格，光标过渡 10 / 6 / 3 帧。主题切换只换地貌、光影、纹理和环境动画，同一输入的回合结果一致。

## 可复验样本

普通难度、种子 29、平顺、5 分，每次把光标移动到下列格号并点一次确认，包括重复格号。[逐帧按键记录](evidence/turns.json) 含独立失败对照和困难七分拓地。

|模式|依次确认的格号|通关帧|只主动等待的失败回合|
|---|---|---:|---:|
|走格|9、10、10、10、24、24、24、24、10|412|5|
|布灯|10、8、15、3、10|261|10|
|拓地|15、8、22、23、30、9、2|350|16|

- [公开回放](tests/replay.mjs) 只读快照，按离种子剩余步数站位、比较路灯覆盖和有效期、推演到下一朵花的短路。不会给场景写状态或得分。初次只看最近目标时有漏拦和重复争格，这两处改为按抵达顺序和可见红藤路线规划。
- 10 项 Node 测试通过。4 世界 × 3 手感 × 3 模式 × 3 难度 × 3 目标 × 3 种子（1、29、9999）共 972 组，逐帧驱动 972 胜，持续主动等待 972 负。普通布灯样本第三回合从 2 到 4 分。拓地另测断四节和被切断后失去两格。
- [七分扩展检查](evidence/seeds.json) 遍历 1 到 9999 的所有种子和三难度。走格后续增援也取决于种子，逐一执行 29,997 局。布灯和拓地按相同布局去重，每难度分别跑 16 和 256 种。合计实际执行 30,813 局均胜。扩展检查只用水墨和平顺，省略回放停顿，调用相同的落点评估并短按方向和确认。没有把重复种子计成新地图。
- 全部是内部合成演练。可解样本不代表新手胜率。短局布灯可能两回合完成三分。未验收整站接入、实际导出文件、真机触控、真人体验或任意原作的完整复现。

## 视觉证据

[隔离浏览器记录](evidence/browser.json) 含源码及截图摘要、实际回合序列、重开、耗时。桌面为原模块，352 × 198 为去掉导出关键字的闭包。测试读取工作台已有 CSS，在内存模拟计分和提示层，没有调用服务或修改外壳。四组初始画布原始内容逐组相同，8 条浏览器运行均核对通关、等待失守及重开。352 像素宽时提示底边折算到逻辑画布约 93.88，首排棋格顶边约 96.5。

|世界与规则|桌面 960|手机宽度 352|桌面 P95|
|---|---|---|---:|
|水墨江山，走格|[起局](evidence/ink-960.png) · [中局](evidence/ink-mid-960.png)|[起局](evidence/ink-352.png) · [中局](evidence/ink-mid-352.png)|1.7 ms|
|暖色沙海，布灯|[起局](evidence/dusk-960.png) · [中局](evidence/dusk-mid-960.png)|[起局](evidence/dusk-352.png) · [中局](evidence/dusk-mid-352.png)|1.7 ms|
|雪岭，拓地|[起局](evidence/alpine-960.png) · [中局](evidence/alpine-mid-960.png)|[起局](evidence/alpine-352.png) · [中局](evidence/alpine-mid-352.png)|2.3 ms|
|夜色都市，困难布灯|[起局](evidence/neon-960.png) · [中局](evidence/neon-mid-960.png)|[起局](evidence/neon-352.png) · [中局](evidence/neon-mid-352.png)|1.6 ms|

耗时为 Edge 无头关闭 GPU、预热后 36 次移动光标、绘制并同步读取一个像素。没有测冷启动、真机或整个工作台帧率。项目根目录可复跑，浏览器验证使用本机已安装的 Playwright 与 Edge。各核验脚本默认不重写证据，需要更新时单独附加 `--record`。

```powershell
node --check production/forge/tactics/index.mjs
node --test production/forge/tactics/tests/tactics.test.mjs
node production/forge/tactics/tests/seeds.mjs
node production/forge/tactics/tests/audit.mjs --record

# 以下在独立 PowerShell 窗口执行
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
$env:TEMP = (Resolve-Path "production/forge/tactics/tests").Path
$env:TMP = $env:TEMP
node production/forge/tactics/tests/browser.mjs
```
