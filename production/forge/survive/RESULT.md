# 逐光 · 俯视生存组件交接

2026-12-15，基线 `58d10b7`。只在 `production/forge/survive/` 新增本批文件。画面为本地 Canvas 程序绘制，验证使用合成输入和隔离浏览器。没有新增产品页面、计分外壳、服务或第三方运行时。

## 总控接入

[入口](index.mjs) 仅命名导出 `createScene`。直接作为 ES 模块加载，或去掉函数前的 `export `，将完整文件包入返回 `createScene` 的闭包。无需把测试和截图打包。

```js
import {createScene} from '/production/forge/survive/index.mjs'
const config = {
  engine:'survive', world:'alpine', feel:'flow', pattern:'sweep',
  difficulty:'normal', seed:73, target:3
}
const scene = createScene(config)
scene.draw(ctx)
scene.step(1 / 60, {left:false, right:true, up:false, down:false, action:false})
scene.draw(ctx)
const state = scene.snapshot()
scene.reset()
```

- 外壳开启上下左右四个方向和一个 **闪避** 按钮。推荐说明为「方向键移动，靠近金光得盾、青光提速，空格闪避」。初始 `playing`，每步固定 1/60 秒。暂停停止推进，恢复时清理失焦输入。角色脚下青弧表示闪避恢复，爱心为剩余生命。
- `action` 只读按下沿，朝当前方向或上次移动方向突进 10 帧。静止初始朝下。长按不会重复，冷却期间的按下不排队。松开后重新按即可再用。外壳负责按键和触屏、暂停、分数、结算、重开与导出。画布 960 × 540，坐标原点在左上。
- `snapshot()` 提供 `status / score / target / hint`，另有 `hp / maxHp / shield / gold / wind`、位置速度、`radius / speed / cooldown / recharge / dash / inv`、`foes / cores` 及命中、挡伤、闪避计数等。距离单位为逻辑像素，时间单位为秒。`serial` 每次事件递增，`event` 只保留最近事件。同帧拾取和接触可能同时发生，计分别依赖事件名，直接比较 `score`。`dodges` 是闪避窗口内实际穿过的敌人次数，`dashes` 是触发闪避次数。
- 运行时没有内置监听、存储、时钟和网络，配置异常会抛错。使用同一配置 `reset` 可重建初始状态，`draw` 不推进游戏。共享外壳和配方识别由总控接线，本目录未改动它们。

## 玩法与可观察差异

每轮出现两枚能量，接近其一自动吸收并加一分，另一枚立即熄灭。金光补一层护盾，可挡一次受伤，不累叠层数，每次另加 5 像素吸收半径。青光每次将移动速度提高基础值的 6.5%，下一次闪避的冷却减少基础值的 6.5%。目标 3、5 或 7 分。体力耗尽即失败，达到目标即胜利，终态冻结。

影兽追着角色当前位置转向，彼此避让。翼兽先锁定红线，再沿既定方向突进，结束后停顿。接触半径 32 像素，受击或挡伤后有 1.18 秒保护。普通局初始 3 心、4 只怪、突进预警 0.72 秒。简单为 4 心、3 只、0.88 秒，困难为 2 心、5 只、0.58 秒。敌人会随得分和时间提速，最多同时 9 只。

- `sweep` 从首次选择的一侧出发，沿上下边和左右边轮换，形成环形长弧。
- `switch` 每次在对侧提供高低两个落点，需要穿越追逐群。
- `pulse` 短程靠拢与长程折返交替，每两次拾取成对增援。另两种路线在奇数次拾取后单只增援。
- `seed` 取整数 1 至 9999，控制能量位置和种类分配、敌人初值及环境。画面随机序列相互独立，世界切换保留碰撞边界、布局规则和得分。

下表在同样按右 0.5 秒再松手 0.5 秒的条件下测试，速度采样于按下后 0.2 秒，尚未获得成长。

|手感|实测横向速度 px/s|松手滑行 px|吸收半径 px|闪避冷却 s|保护窗口 s|
|---|---:|---:|---:|---:|---:|
|flow 平顺|138.56|11.29|42|1.62|0.32|
|snap 灵敏|186.54|4.61|35|1.42|0.26|
|weight 厚重|109.23|33.05|38|1.76|0.30|

## 验证和证据

在项目根目录执行。规则测试只用 Node 自带模块。`--record` 会重新生成对应证据，常规核验可省略矩阵生成指令。

```powershell
node --check production/forge/survive/index.mjs
node --test production/forge/survive/tests/survive.test.mjs
node production/forge/survive/tests/matrix.mjs --record
```

[8 项测试](tests/survive.test.mjs) 全通过。[回放明细](evidence/replay.json) 保留首败、改道及同方向去掉闪避的对照。自动转向只读公开快照，固定输入只读帧序号，均使用五个布尔按键。没有直接写入游戏状态。

- 243 组规则组合为 3 路线 × 3 手感 × 3 难度 × 3 目标 × 3 种子（1、73、9999），同一按键轨迹在 4 世界分别回放，共 972 组。无操作全部判负。首次以金光为目标的策略通过 928 组，另 44 组为 11 条困难折返规则在四世界的重复。改变择路顺序后这 44 组全部通过。此为有限样本的可达性验证，不代表新手通过率。
- 困难折返、平顺、种子 1、目标 7 的第一条轨迹在 4 分时判负。改为第二枚选青光，其余选金光，在第 1080 帧取得 7 分，剩 1 心。首败 `hardFirst` 与改道 `hardDetour` 均收录。记录中 `mixed` 为金青交替，数值为从最低位起选择青光的回合掩码，2 代表第二轮选青光，16 代表第五轮。
- 可按开头示例参数和[固定脚本](tests/replay.mjs)验收。护盾路线依次向右 70 帧、左上 26 帧、上 24 帧、左下 78 帧、左下加闪避 1 帧、左 100 帧。第 69、117、283 帧得分，4.72 秒通关。仅去掉第 199 帧的闪避，最后停住后在第 481 帧以 2 分失败。
- 提速路线依次向左 71 帧、右上 32 帧、上 17 帧、右 67 帧、右加闪避 1 帧、右 80 帧。第 70、118、230 帧得分，第 190 帧实际闪过一只追兵。去掉闪避则第 192 帧受伤，第 250 帧才通关。完全不操作在第 257、328、399 帧受伤失败。

### 隔离浏览器

本机核验使用已安装的 Playwright 与 Edge，无头、关闭 GPU。页面只含画布，请求全部本地拦截，未启动或访问服务。以下 PowerShell 在独立终端执行，添加 `--record` 才会更新截图和浏览器记录。

```powershell
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
$env:TEMP = (Resolve-Path "production/forge/survive/tests").Path
$env:TMP = $env:TEMP
node production/forge/survive/tests/browser.mjs
```

[浏览器记录](evidence/browser.json) 包含源码与截图 SHA-256、重开差异、四条轨迹和采样耗时。原模块与内嵌闭包四世界首帧哈希分别一致，三分两条通关、两分失败和零分失败的状态、分数时间线均一致。额外混入外层平移绘制后立即恢复坐标，首张重开图有 75 / 518,400 个像素不同，最大通道差 33。快照完全相同，下次常规绘制与初始哈希一致。该差异已单独量化，未声称所有绘制顺序逐像素相同。

|世界|表现|绘制采样中位 / P95 毫秒|
|---|---|---:|
|[雪岭](evidence/alpine.png)|冰川裂纹、雪松和雪花纹章|1.2 / 1.5|
|[沙海](evidence/dusk.png)|砂岩台地、棕榈与日晷纹样|1.3 / 1.6|
|[都市](evidence/neon.png)|分层楼群、发光管线与楼顶格栅|1.4 / 1.6|
|[江山](evidence/ink.png)|山水松枝、纸纹墨圈与朱印|1.3 / 1.4|

[突进预警](evidence/warning.png) · [吸收护盾](evidence/shield.png) · [闪避穿越](evidence/evade.png)

每个世界预热后测 36 个样本，含一次步进、绘制、快照与同步读取一像素。没有覆盖首次缓存成本、九只怪物峰值、统一外壳或移动真机。按本机研究摘要使用固定时步与实得分后反馈，未导入外部代码或素材。本批未验收真实触屏、整站下载、真人体验或全部种子。
