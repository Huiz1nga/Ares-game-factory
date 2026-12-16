# 云脊巡回 · 驾驶场景交接

本批只新增 `production/forge/drive/`。入口 [index.mjs](index.mjs) 仅导出 `createScene(config)`，无运行时依赖、网络请求、DOM 操作、外部素材或脚本执行。封装时保留模块完整函数体，移除命名导出的 `export` 即可。画布尺寸、按键映射、暂停、结算和下载由外壳接管。

## 接线与试玩

```js
import { createScene } from './production/forge/drive/index.mjs'
const scene = createScene({
  engine:'drive', world:'alpine', feel:'flow', pattern:'sweep',
  difficulty:'normal', seed:1, target:3
})
scene.draw(ctx)  // 逻辑画布 960 × 540，未步进时保持首帧
// 外壳每个有效逻辑帧调用
scene.step(1/60, {left:false,right:true,up:false,down:false,action:false})
scene.draw(ctx)
const state = scene.snapshot()
```

- 自动前进，左右短按修正，松开回正，同时按左右抵消。按住动作键加速，离开铺装路面后加速会衰减。上下键无额外动作。示例第一弯向右，跟随箭头调整，接近门架时准备向左。通过一道门得一分。终局冻结，调用 `scene.reset()` 原种子重开。
- 赛道按弧长积分，车尾轮轴、路缘和检查点共用轨迹投影。转向、抓地与道路曲率决定横向偏移。轮轴中心的可用范围等于半路宽减 1.20 米。短时压出边线可回到路面。超过宽限时间或中心越过路缘 2.3 米以外判 `offroad`，在路外穿过门线判 `missed`。护栏、树和灯牌为场景装饰，无独立碰撞体。
- `snapshot()` 除 `status/score/target/hint` 外，提供米制 `distance/offset/roadLimit/nextGate`，速度 `speed`（米每秒）与 `kmh`，转向量 `steering`、相对航向 `slip`、横向速度 `lateralSpeed`、曲率 `curvature` 及 `offRoad/offTime/boost/time/reason`。正偏移表示车在路面中线右侧。
- `flow/snap/weight` 分别调整转向响应、回正、抓地和转向幅度。平顺模式额外增加 0.22 秒路外宽限。`easy/normal/hard` 的巡航速度依次为 24、29、34 米每秒，路面半宽为 5.95、5.38、4.95 米，基础宽限 1.48、1.08、0.84 秒。
- `sweep/switch/pulse` 分别采用长弧、短折返及短长交替弯。种子 1 至 9999 改变转向、门距、起伏与景物。目标为 3、5 或 7 道门。世界改变起伏、远近景、照明和构图，同一路线不因换景而改变判定难度。

## 内部合成验收

用 Node 24.16.0、隔离无头 Edge 159.0.4402.55 验证。以下命令均在 PowerShell 运行。

```powershell
Set-Location -LiteralPath './production/forge/drive'
node --check index.mjs
node --test tests/drive.test.mjs
node tests/check-evidence.mjs
```

前两项检查语法和 6 个测试。324 组世界、手感、模式、难度和目标组合逐一验证反向失败、重开、外部控制通关与无输入失败。另测 162 组七门配置，分别用普通巡航与持续加速通关。种子为抽样。检查了路肩救回、漏门、双向抵消、回正惯性、同种子重现和无效配置。控制器在 [tests/driver.mjs](tests/driver.mjs)，只读公开快照，每六帧决定五键输入，未改运行时状态。

第三项用留存的 [evidence.json](tests/frames/evidence.json) 核对源码、八张 PNG 的 SHA-256，并按每段方向、加速和持续帧数回放。示例反向输入第 83 帧失败，零分。重开后第 838 帧通关，依次得到 1、2、3 分，终点约 461.19 米。两次结束均可恢复初始状态。

| 世界 | 首帧 | 行驶中 |
| --- | --- | --- |
| 雪岭 | [雪峰与针叶林](tests/frames/alpine-start.png) | [驶近检查点](tests/frames/alpine-gate.png) |
| 暖色沙海 | [红岩与沙丘](tests/frames/dusk-start.png) | [转向加速](tests/frames/dusk-turn.png) |
| 夜色都市 | [楼群与灯牌](tests/frames/neon-start.png) | [过门得分](tests/frames/neon-cross.png) |
| 水墨江山 | [雾山、远塔与水面](tests/frames/ink-start.png) | [长弧入弯](tests/frames/ink-bend.png) |

如需重新生成截图和按键证据，使用本机已有 Playwright 与 Edge。此命令会重写本目录的留证文件。

```powershell
$env:PW=(Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node tests/render.mjs
node tests/check-evidence.mjs
```

测试在断网新上下文中将源码去掉导出声明后装入函数闭包，以浏览器合成的左右、空格和测试用 R 键事件回放，逐段与 Node 结果核对。步进使用固定时钟，每次输入区间结束后绘制。另以连续 85 帧步进和绘制检查四个世界，首帧、重复绘制和重开首帧的像素通道差异均为零。另验无 OffscreenCanvas 的 480 × 270 缩放绘制、失败和重开，保留外部变换与尺寸。

## 待总控验证

本批为 Canvas 2D 透视模拟。未接触创作室、旧版运行时或服务。总控仍需验证正式外壳输入与暂停、离线下载包、手机触屏和实际帧率。脚本使用可观测的数值辅助转向，成绩只证明路线可达和输入生效，真人难度与视觉偏好尚无结论。
