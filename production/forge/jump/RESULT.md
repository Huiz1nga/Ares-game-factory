# 跳跃组件 · 云端信使

2026-12-14 · 基线 `6c57f04` · 内部合成验证，待总控集成。

在一座浮台上向下一枚亮星助跑，按住跳跃越过缺口，松开跳跃压低高度。空中能左右修正。按顺序收齐星印即胜，错过可以回头。走出画面或跌入深处失败。黄色光环标出正在收集的星印。收集、落地和失足都由角色实际位置决定。

## 接入

运行时只需要 [index.mjs](index.mjs)，唯一命名导出 `createScene`。支持作为模块导入，亦已测试去掉 `export` 再置于离线闭包。没有外部素材、第三方代码、网页资源请求或音频，角色、场景和动画全部用 Canvas 2D 程序绘制。可用时以 OffscreenCanvas 缓存远景和中景，缺少该 API 时直接绘制。标题、操作面板、分数、暂停、结算、打包均由外壳管理。新版本更换参数时重新调用工厂。

```js
import {createScene} from './production/forge/jump/index.mjs'

const scene = createScene({
  engine: 'jump', world: 'alpine', feel: 'flow', pattern: 'sweep',
  difficulty: 'normal', seed: 173, target: 5
})
scene.draw(ctx) // 起始静帧，ctx 已映射至 960 × 540
// 每次逻辑更新读取持续按下的布尔值，按下沿由组件处理
scene.step(1/60, {left:false, right:true, up:false, down:false, action:false})
scene.draw(ctx)
const state = scene.snapshot()
scene.reset() // 同一配置和种子
```

- `action` 和 `up` 共同控制跳跃，持续按住不会自动连跳。`left/right` 移动，两者同按为松开方向。`down` 保留为空操作。落地前可提前按跳，离台后有短暂宽限。按难度和手感两者约有 5 至 10 帧容错。
- 位置以脚底为原点，`x/y` 为世界坐标，减 `cameraX/cameraY` 得屏幕坐标。`vx/vy` 为逻辑像素每秒。`platform` 从 0 开始，空中为 -1。`platforms` 提供台面左边、顶高、宽度、星印横坐标和已收集标记。起台没有星印。`nextX/nextY` 指下一星印的横坐标与台面高度。`grounded / jumps / landings / jumpKind / coyote / buffer / tick` 便于复核，`jumpKind` 区分 ground、coyote、buffer。
- `status` 取 playing、won、lost。另有 `score / target / hint`。星印悬在台面上方，空中触及时即可得分，因此最后一枚可能在落地前结束本局。终局后固定画面，`reset()` 立即恢复。暂停时外壳停止调用 `step` 即可，`draw` 不推进逻辑。
- **首跳复现**。上述配置下，连续向右 10 帧，向右并按住跳跃 28 帧，继续向右 16 帧，再全部松开 30 帧。第 84 帧得分 1，脚底约为 (443.44, 310)，停在第 1 座目标台。只向右走 145 帧则已失败。可直接用 [tests/replay.mjs](tests/replay.mjs) 的 `controls(scene.snapshot())` 生成下一帧输入，验证整个流程。该辅助脚本不进入交付运行时。

## 参数实测

`sweep` 的高度沿弧线上下变化。`switch` 逐级上升，必须左右折返。`pulse` 长短缺口交替。`difficulty` 共同改变台宽、间距、碰撞边沿、起跳容错和星印触及范围。`seed` 生成台宽、落差与间距扰动。外壳传入约定枚举、1 至 9999 的整数种子、3 / 5 / 7 的目标数。切换世界不暗改物理与布局。

| 手感 | 第 5 帧右移速度 | 右移 17 帧后松开滑行距离 | 短按 3 帧 / 完整跳高 |
| --- | ---: | ---: | ---: |
| snap 灵敏 | 332 | 9 | 59 / 140 |
| flow 平顺 | 188.33 | 18 | 58 / 143 |
| weight 厚重 | 97.5 | 46 | 58 / 143 |

速度单位为逻辑像素每秒，其余数值为逻辑像素。角色随移动方向转身，耳朵、围巾、步幅和手臂跟随速度，落地时压缩、回弹并扬起尘点。得分反馈为星芒和扩散光环。两层远景与近景错速滚动，纵向镜头跟随最后落脚点。

## 证据与复验

在项目根目录执行，无需正在运行的站点。浏览器脚本需 Chrome，默认用 Windows 标准安装路径，可设 `CHROME`。传入 `--save=新名称` 会创建独立证据目录，省略时不写截图。

```powershell
node --test production/forge/jump/tests/jump.test.mjs
node production/forge/jump/tests/seeds.mjs
node production/forge/jump/tests/browser.mjs
```

- 7 项 Node 专项通过。世界、手感、地形、难度、目标交叉 3 个种子，共 972 条输入获胜、972 条步行跌落，逐条复核重置。另测制动、松手短跳、离台宽限、提前输入、连按拒绝和星印去重。
- 额外 29,997 条困难 7 星回放均通关，耗时 322 至 508 逻辑帧。种子 1 至 9999 每个跑三种地形，按种子轮换一档手感，固定雪岭。该批未遍历所有参数组合。
- [Chrome 159 原始记录和图片摘要](evidence/run-03/checks.json) 对应 `index.mjs` 的 SHA-256 为 `fb1a3eb453a7bf91cdf942365a1e0522e30c3362f94e9f80b5105a16297281ea`。临时回环端口、独立浏览器目录，四条桌面键盘路径和一条 390 像素模拟多点触控路径均完成失败、重置、再通关，无脚本错误或外部页面请求。桌面以 ES 模块加载，触控用剥离导出的内联闭包。测试页只将实际键盘或触点映射到输入，批量驱动固定逻辑帧并抽帧绘制。
- 早期 `checks-01` 的截图文件哈希对比未通过。复验改为完整快照及 Canvas RGBA 通道逐一对照，最终 5 次重置状态完全相同，通道最大差值 1。`look-01`、`checks-02`、`look-02` 为过程资料，仅 `run-03` 对应最终完整验证。

| 世界 | 首帧 | 跳跃 | 收集落地 | 结果 |
| --- | --- | --- | --- | --- |
| 雪岭 · 冰川、松林与冰锥 | [起点](evidence/run-03/alpine-start.png) | [腾空](evidence/run-03/alpine-jump.png) | [回弹](evidence/run-03/alpine-land.png) | 5 星，325 帧 |
| 暖色沙海 · 风蚀拱门、沙丘与砂岩层 | [起点](evidence/run-03/dusk-start.png) | [腾空](evidence/run-03/dusk-jump.png) | [回弹](evidence/run-03/dusk-land.png) | 7 星，437 帧 |
| 夜色都市 · 塔楼、高架与悬浮机台 | [起点](evidence/run-03/neon-start.png) | [腾空](evidence/run-03/neon-jump.png) | [回弹](evidence/run-03/neon-land.png) | 3 星，146 帧 |
| 水墨江山 · 远塔、云瀑与帆影 | [起点](evidence/run-03/ink-start.png) | [腾空](evidence/run-03/ink-jump.png) | [回弹](evidence/run-03/ink-land.png) | 5 星，325 帧 |
| 触控模拟 · 夜色都市折返 | [起点](evidence/run-03/touch-start.png) | [腾空](evidence/run-03/touch-jump.png) | [回弹](evidence/run-03/touch-land.png) | 3 星，146 帧 |

**边界**。本轮只交付引擎组件。实际外壳键位、按钮布局、暂停重开、最终下载件、实体手机性能与真人难度体验仍需独立复核。自动输入利用公开坐标控制，通关数字只证明这些路线可达。
