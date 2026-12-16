# 风翼 · 自由滑翔组件首版

本批只新增 `production/forge/fly/`。验收使用合成输入及独立画布，未操作站点、旧运行时、真人作品或线上服务。

## 接入和观测

```js
import {createScene} from '/production/forge/fly/index.mjs'
const config = {
  engine: 'fly', world: 'alpine', feel: 'flow', pattern: 'sweep',
  difficulty: 'normal', seed: 73, target: 3
}
const scene = createScene(config)
scene.draw(ctx)  // 静态首帧
scene.step(1 / 60, {left:true, right:false, up:true, down:false, action:false})
scene.draw(ctx)
const frame = scene.snapshot()
scene.reset()
```

- [单文件入口](index.mjs) 仅导出 `createScene`，无导入、外部素材、网络、时钟和事件监听。打包时移除函数前的 `export ` 后连同完整源码放入独立闭包，返回 `createScene`。不应打入 tests 或 evidence。
- 外壳按固定步长推进，暂停时停止调用 `step`。Canvas 2D 逻辑尺寸 960 × 540，外部负责缩放、按键、触屏、分数及结算。绘制不改尺寸，不推进时间。重开后调用 `draw` 刷新。
- 自动向前，左右横移，上下调高度，可斜向同时按，松键有惯性。按住 `action` 加速到巡航速度的 1.44 倍，视角拉宽，翼尖和尾流响应。白点是当前机身在下一道门平面的投影。对准时金环转青，过门依实际穿越瞬间的机身中心判定。穿过时有光粒，错过时边缘变红。
- `snapshot()` 中 `status` 为 `playing / won / lost`。`score` 到 `target` 即赢，`misses` 超出允许次数即输，`retries` 是还能错过几次，`hint` 给出方向。用 `gateIndex` 增量识别一次过门，`event` 保存最近一次 `pass / miss`，初值空串。不要逐帧重复计数。
- `gate` 提供下一道门的 `x,y,z,radius`，结算后为空。`dx,dy,distance` 是目标相对偏移和前向距离，`aligned` 表示当前是否对准。`x,y,z,vx,vy,speed,time` 使用米、秒，`bank` 为弧度，`pitch` 是归一化俯仰，`boost` 为加速量。结算冻结，`reset()` 恢复同种子初态。

## 实际差异

`seed` 取整数 1 至 9999，改变门位、高度和间距，`target` 支持 3、5、7。首门 72 至 79 米，随后 `sweep` 长弧间距 84 至 95 米，`switch` 左右折返间距 88 至 97 米，`pulse` 在 56 至 62 米和 103 至 109 米间交替。`easy / normal / hard` 巡航速度分别为 19、23、27 米每秒，基础半径 6.5、5.3、4.4 米，允许错过 2、1、0 次。错过后有备用航门补足目标。

下表使用普通难度，按右 0.5 秒后松开 0.5 秒。速度与侧倾分别在按下 0.2、0.5 秒取样。

|手感|横向速度 m/s|侧倾角|松开后滑行 m|有效半径 m|
|---|---:|---:|---:|---:|
|flow 平顺|12.549|21.17°|1.422|6.0|
|snap 灵敏|21.670|31.20°|0.927|5.3|
|weight 厚重|9.752|27.16°|4.169|5.3|

同一航线切换世界不改变判定。以下是同种子五门首帧，以及左上加速 48 帧后对准的画面。

|世界|主要几何和光照|首帧|转向|中位 / P95 毫秒|
|---|---|---|---|---:|
|alpine|雪峰冰川、针叶林和冰河反光|[雪岭](evidence/alpine.png)|[转向](evidence/alpine-bank.png)|10.9 / 12.0|
|dusk|层状台地、风蚀石柱和暖光沙谷|[沙海](evidence/dusk.png)|[转向](evidence/dusk-bank.png)|8.4 / 9.9|
|neon|多层天际线、立体楼群和发光网格|[都市](evidence/neon.png)|[转向](evidence/neon-bank.png)|9.2 / 10.9|
|ink|纸纹雾峰、江面、松林和朱日古塔|[江山](evidence/ink.png)|[转向](evidence/ink-bank.png)|10.5 / 21.9|

## 可复现验收

在项目根目录执行，规则测试仅用 Node 内置模块。

```powershell
node --check production/forge/fly/index.mjs
node --test production/forge/fly/tests/flight.test.mjs
```

5 项均通过。4 世界 × 3 路线 × 3 手感 × 3 难度 × 3 目标 × 3 种子（1、73、9999）共 972 组。每组分别常速和全程加速，使用[公开状态转向脚本](tests/replay.mjs)合计 1,944 次无失误通关，972 次无操作对照均判负。五门样本常速 18.58 秒，加速 12.97 秒。另验普通难度故意漏首门后补穿三门获胜，终态冻结，非法配置拒绝。此组样本未覆盖全部种子。

开头三门配置可直接用固定按键重放，全程不加速。每步 1/60 秒，依次左上 48 帧、松开 168 帧、左下 24 帧、仅下 27 帧、松开 189 帧、右下 24 帧、松开 176 帧。第 197、436、656 帧得分，10.93 秒零失误获胜。重开后始终不操作，第 436 帧第二次漏门判负。[按键及逐门记录](evidence/replay.json) 另含厚重手感、困难折返加速五门样本。

浏览器验证需要本机已安装的 Playwright 与 Edge，仅测试使用。以下是本机 PowerShell 路径，浏览器产生的临时文件限制在本组测试目录。默认只核验，增加 `--record` 才重新生成截图与浏览器记录。

```powershell
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
$env:TEMP = (Resolve-Path "production/forge/fly/tests").Path
$env:TMP = $env:TEMP
node production/forge/fly/tests/browser.mjs
```

[隔离浏览器记录](evidence/browser.json) 包含模块 SHA-256、截图哈希、判定和耗时。Edge 159 无头、关闭 GPU，页面请求全拦截，未启动服务。原模块、重开及剥除导出关键字的内嵌闭包在四个世界的首帧均逐一同哈希，三门胜负轨迹一致。耗时每次计两次 step、一次 draw 和同步读取一个像素，预热后采 36 次。水墨 P95 超过 16.7 毫秒，无法据此保证稳定 60 帧。

## 边界

本版是限定前向航道内的连续二维操纵和透视投影。地貌与建筑承担视觉引导，未做地形碰撞、自由掉头或开放世界。总控仍需在统一外壳核验触屏组合键、暂停恢复、实际下载文件及真机帧率。本记录不含真人试玩结论。
