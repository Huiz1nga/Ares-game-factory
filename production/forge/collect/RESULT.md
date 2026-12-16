# 檐下小集 · 微缩桌面组件

第 11 轮 B，2026-12-15，基线 `1f2755b`。本批仅新增 `production/forge/collect/`。上一批棋盘组件保持原状。所有摆件、窗景和桌面均为本地生成的原创建模轮廓与 Canvas 2D 绘制，未引入外部素材、脚本或第三方运行时。验证为内部合成演练，未采集真人数据。

## 给工作台接入

[单文件入口](index.mjs) 仅命名导出 `createScene`。外壳启用四方向和一个 **确认** 键，建议说明为「方向键选位置，空格拿取或放下，再选原位可取消拿取」。外壳提供计分、提示、暂停和结算。此处没有独立产品页。直接使用 ES 模块或去掉函数前的 `export ` 后把整份代码嵌入返回 `createScene` 的闭包。

```js
import {createScene} from './production/forge/collect/index.mjs'
import {makeDriver} from './production/forge/collect/tests/replay.mjs'
const config = {
  engine:'collect', world:'alpine', feel:'flow',
  pattern:'sweep', difficulty:'normal', seed:29, target:5
}
const game = createScene(config)
const start = game.snapshot()
// 在浏览器取得 Canvas 2D 上下文后，可立刻 game.draw(ctx)
const play = makeDriver(config)
for (let tick=0; tick<7200 && game.snapshot().status==='playing'; tick++) {
  game.step(1 / 60, play(game.snapshot(),tick))
}
console.log(start.status, game.snapshot().status)
game.reset()
```

- 逻辑画布 960 × 540。绘制不推进状态，不改变画布尺寸。手动输入为 `{left,right,up,down,action}` 布尔值，动作键只认按下沿。横纵同时按优先水平，同轴相反抵消。空输入只更新动画时钟，失败与胜利均冻结。没有强制倒计时。
- `snapshot()` 提供 `status / score / target / hint` 和生命 `hp / maxHp`。`board` 从左上角 0 开始，逐行编号，宽 `cols` 高 `rows`。`cursor` 为当前格，`selected` 为拿起格，`held` 为手中类别，`available` 为可落位空格或可拿取格。摆放的 `request.at` 指本次发光家具，`decor` 记录已配好且可挪位的物件，`adjust` 指正在挪动的组，`loose` 是失配后暂留的物件。配对用 `frontOnly / album`，归位用 `samples / done`。
- `turn` 只在有效决策、主动取消或错误尝试时递增。`event` 含最近反馈，`last` 记录上次实际决策、起点、落点、得分与完成列。`blocked` 表示所选格不可操作，不扣爱心。确认时直接结算，单次交换最多完成两列，外层应以实际 `score` 为准。不同操作的计分单位如下表。

|pattern|核心动作与计分|玩法边界|
|---|---|---|
|`sweep` 小屋搭配|在指定发光家具上下左右放一件相配摆件得 1 分。软垫配猫、扶椅配灯、茶桌配壶。布好后出现地毯和灯光。同一布局可有不同完成位置。|7 × 3 格内有限布置。已配对的物件在本局结束前可以再次确认并移到原家具旁的另一空位，不重复得分。没有任意建筑结构、地块编辑或无限模式。|
|`pulse` 前排配对|每列从下往上拿取，同一时刻露出的同款两件得 1 分。解除遮挡后后排可选，收集顺序显示在桌沿。收齐后按对陈列到玻璃罩里。|静态摆件配对，没有捕捉、养成、交易和生物生态。|
|`switch` 归位整理|参照每列底牌，拿起错件，到与手中物品同款的列换走另一件错件。两件都正确就整列消除并打包，得 1 分。|底牌固定，带勾的正确件锁定。没有物理堆叠、自由柜体改造或跨局库存。|

本地索引 `library/steam-index.json` 共 2,738 条记录。第 7 列包含沙盒 266、放松 217、建造 189、收集马拉松 70、整理 41、装饰 17 条，标签可重叠。本组件对应其中的有限空间摆放、收取和整理动作。标签频次不能直接换算成实际支持作品数量。未读取固定题或保留题，未改动内容映射。

## 参数和用时

|难度|爱心|摆放引导|配对|五目标归位初始错件|
|---|---:|---|---|---:|
|easy|3|所有合适空位有光圈|五列均可拿取，选中后提示同款|5|
|normal|2|移到正确位置显示光圈|五列，须先取露出的物件|8|
|hard|1|以发光家具和对勾判断|四列，最深可到四排|10|

摆错会留在桌上，下一次可移到正确空格。配错和换错保持原物品。三种失误均扣一颗心，耗尽结束。选到锁定格可以继续调整。目标 3、5、7 分按模式改变家具组数、成对物件数量或样板列数。种子改变位置、出场顺序、种类和初始排列。

相同按右 24 帧，`weight / flow / snap` 从布置区中心分别移动 1 / 2 / 3 格，首次自动重发等待 25 / 18 / 11 帧，重发间隔 13 / 9 / 5 帧，光标过渡 11 / 6 / 3 帧。单次点按都只走一格。四世界共享决策和判定。

**五目标时间核验** 使用[慢速脚本](tests/pacing.mjs)。开局留 3 秒，每个方向点按 0.6 秒，每次确认 1.5 秒。雪岭、平顺、全部 9,999 个种子 × 3 难度 × 3 模式，共 89,991 局，使用同一公开落点算法逐键短按，按上述间隔计算耗时。每个模式最慢轨迹另按 60 Hz 补足间隔逐帧复跑。相同布局可能来自不同种子，以上统计为配置数。[原始用时和最慢轨迹](evidence/pacing.json)

|模式|五目标测试局数|最慢轨迹按键数|最慢用时|
|---|---:|---:|---:|
|摆放|29,997|26|23.1 秒|
|配对|29,997|32|31.2 秒|
|归位|29,997|47|47.4 秒|

这些用时基于无误操作的合成节奏，只能说明按键量有机会控制在一分钟内。尚未实测真人理解、搜索和试错时间。

## 结果与复验

9 项 Node 测试通过。四世界 × 三路线 × 三难度 × 三手感 × 三目标 × 三种子（1、29、9999）共 972 组，分别验证 972 次通关、972 次故意失配失败、972 次持续空输入 3,600 帧未得分未扣心。[胜负和无操作记录](evidence/replay.json)保留按键帧序号与每次决定。

普通难度、平顺、种子 29、目标 5。从左上角 0 起逐行编号，按表中顺序选到相应格并各确认一次。

|模式|确认的格号|常规回放完成帧|
|---|---|---:|
|摆放|8、5、12、11、3|412|
|配对|9、8、7、5、0、2、4、6、1、3|712|
|归位|1、2、7、8、7、6、5、1、3、5、3、9|868|

另按观察到的场景手选摆放顺序 16、13、20、5、9。隔离 Edge 的桌面键盘与 352 像素宽触摸模拟各点按 20 次，均满心通关，和默认回放形成不同布置。[另一路桌面](evidence/alpine-alternative-960.png) · [另一路手机宽度](evidence/alpine-alternative-352.png)

### 画面核验

[浏览器记录](evidence/browser.json) 含源码与图像 SHA-256、逐次操作、胜负、空输入、重开及采样耗时。桌面直载模块，窄屏使用去掉导出关键字的内嵌闭包。隔离页面只在内存装入画布、现有提示层 CSS 和测试用按键转接，拦截全部请求，未启动或访问服务。原始画布在四组首帧分别同哈希。截图保留结算前的场景最终布置，未叠加产品结算遮罩。

|世界与模式|桌面 960|窄屏 352|
|---|---|---|
|雪岭木屋 · 摆放|[起局](evidence/alpine-960.png) · [中途](evidence/alpine-mid-960.png) · [完成](evidence/alpine-end-960.png)|[起局](evidence/alpine-352.png) · [中途](evidence/alpine-mid-352.png) · [完成](evidence/alpine-end-352.png)|
|沙海露台 · 配对|[起局](evidence/dusk-960.png) · [中途](evidence/dusk-mid-960.png) · [完成](evidence/dusk-end-960.png)|[起局](evidence/dusk-352.png) · [中途](evidence/dusk-mid-352.png) · [完成](evidence/dusk-end-352.png)|
|水墨窗景 · 归位|[起局](evidence/ink-960.png) · [中途](evidence/ink-mid-960.png) · [完成](evidence/ink-end-960.png)|[起局](evidence/ink-352.png) · [中途](evidence/ink-mid-352.png) · [完成](evidence/ink-end-352.png)|
|霓虹夜景 · 困难七列|[起局](evidence/neon-960.png) · [中途](evidence/neon-mid-960.png) · [完成](evidence/neon-end-960.png)|[起局](evidence/neon-352.png) · [中途](evidence/neon-mid-352.png) · [完成](evidence/neon-end-352.png)|

窄屏复查了[前后四排遮挡](evidence/depth-352.png)、[选中后目标列](evidence/guide-352.png)和[七组家具](evidence/nook-352.png)。初版配对完成仅桌沿小图可见，已改为成对陈列。352 像素宽时计分提示位于桌面上方。浏览器为无头 Edge、关闭 GPU，本机 36 次预热后步进、绘制及同步读一个像素的 P95 为 1.5 至 5.6 毫秒。移动端为浏览器模拟，未测真实手机、实体手柄、工作台接线或实际导出文件。

从项目根目录执行，规则用 Node 自带模块，浏览器测试使用本机已装 Playwright 和 Edge。带 `--record` 会更新对应证据文件。

```powershell
node --check production/forge/collect/index.mjs
node --test production/forge/collect/tests/collect.test.mjs
node production/forge/collect/tests/audit.mjs --record
node production/forge/collect/tests/pacing.mjs

# 以下在独立 PowerShell 中执行
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
$env:TEMP = (Resolve-Path "production/forge/collect/tests").Path
$env:TMP = $env:TEMP
node production/forge/collect/tests/browser.mjs
```
