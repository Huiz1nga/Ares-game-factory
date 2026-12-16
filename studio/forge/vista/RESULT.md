# 第 11 轮 I 批 · 远景适配

基线 `1f2755b`。只新增本目录和 `.local/vista/` 内部实绘记录，未改引擎、调色、工作台或导出。采用原创 Canvas 路径。仅做本机合成验证，未完成人工用户验收。

## 建议先看

- [手机视口 390×844，四张 352×198 画布](evidence/checks/mobile.png)。从上到下为水墨解谜、雪岭战棋、沙海推杆、夜城收集。
- 同帧上下对照均为 960×1080，上半原画，下半加远景，单幅原生 960×540。[战棋开局](evidence/render/tactics-ink-sweep-0.png) · [战棋行动](evidence/render/tactics-alpine-switch-44.png) · [解谜开局](evidence/render/logic-neon-sweep-0.png) · [解谜顶排](evidence/render/logic-ink-switch-84.png) · [推杆蓄力结束](evidence/render/sport-alpine-pulse-44.png) · [球道滚动](evidence/render/sport-dusk-pulse-84.png) · [收集展柜](evidence/render/collect-ink-pulse-44.png)。
- [完整实绘清单](evidence/render/checks.json) 含每帧边界、输入配置和图片 SHA-256。[动态与性能数据](evidence/checks/verify.json) 含触控、冷暖缓存及原始计时。两轮实绘的引擎、调色和远景源文件哈希一致。

## 接入顺序

`index.mjs` 仅有命名导出 `vistaFor(config)`。每个场景用完整配置创建一次，返回 `null` 或 `{summary,draw(ctx,snapshot)}`。只在参数改变时重建。`summary` 是当前可见地标的中文描述。用原画布的逻辑坐标，沿用外壳已有变换。无顶层 DOM、外部资源、读屏、噪声、时钟、额外动画或事件监听。透明缓存用 OffscreenCanvas，旧浏览器回退到原 canvas 所属 document 的独立 canvas。两者都没有时保留原图。

```js
import {vistaFor} from './vista/index.mjs'

// 示例放在 finish.mjs 所在层级。wrap 作为现有 decorate 的参数。
const wrap = core => {
  const original = createScene(core)
  const view = vistaFor(core)
  if (!view) return original
  return {
    ...original,
    draw(ctx) {
      original.draw(ctx)
      view.draw(ctx, original.snapshot())
    }
  }
}
const createWithVista = decorate(wrap)
```

此顺序兼容 `!look` 的直接返回。若直接改调色函数，要在原画之后、grade 和 look 之前各场景只调用一次。在线预览、两版对照和本机导出需各自实例化。下载版可内联整个单函数并移除 export。引擎、工作台入口与下载接线由总控决定。

## 可用范围与避让

建议优先接战棋和解谜，随后推杆。收集只增强窗外小景，在窄屏上属于次要细节，不宜承诺大场景切换。驾驶保留原有运动透视。共 34/60 个玩法、世界、路线组合返回远景，另 26 个主动跳过。各组合的种子、手感与难度仍由原引擎处理。

| 玩法 | 支持 | 可写区域和实际避让 |
| --- | --- | --- |
| tactics | 12/12 | 只取一侧 96×488。水墨悬泉梯田和夜城车站在左，雪岭冰崖和砂岩拱门在右。边列中心离画面边缘至少 182.4，爆闪星光最多横伸 71。棋盘、单位、光线与标记留在中间。 |
| logic | 12/12 | 仅 y < 78。棋盘起于约 y=89，首排中心 y=140。顶部廊桥、索道、引水渠、弯轨各有不同透视。顶排点亮后从公开 last.activated、tick 计算 42 帧星光的包围圆并逐个裁掉，全屏胜利彩纸时保留原画。 |
| sport | 4/12 | 仅 pulse 推杆，y < 94。旗顶最低坐标为 y=102。按最长滚动越界和最短球道计算，球心扣去 36 像素光晕仍在 y=110 以下的画面区域。成功 result 阶段整帧停绘以保护彩纸，下一次瞄准恢复，背景在这次切换时可见变化。足球和网球涉及高球与看台，均返回 null。 |
| collect | 6/12 | 水墨全部路线在 192 ≤ x < 768 绘飞檐缆车。另三世界只在 pulse 的 160 ≤ x < 800 内绘小型索道、拱渠或城际列车。摆放与换位 y < 44，两排展柜 y < 68，其余展柜 y < 54。按抬起、灯晕与抛物线高度留空。其余组合的棚沿与灯串占用可用高度，跳过。 |
| drive | 0/12 | [原版三时点](evidence/render/drive-before-352.png)。转弯时道路两侧近树、塔楼、门架和路牌会进入天际，快照没有可还原全景的遮挡信息。建议以后只在引擎内天空与路面之间加远景，此批固定返回 null。 |

适配依赖当前引擎的投影常数，变更棋盘坐标、特效轨迹、灯晕、球速或画布逻辑尺寸后应重核。远景只覆盖原画中的部分背景，例如山雾、天际建筑、雪花和树梢。未重排游戏对象或修改输入。原始透明缓存最大 960×94，RGBA8 约 353 KiB 每实例，浏览器自身额外开销未计。

## 本机结果

- Node 单测 4 项通过。Chrome 159.0.8154.58 独立临时环境，5 类 × 4 世界 × 3 路线 × 3 时点共 180 对。缓存取自同一帧原图，保护区所有像素原值不变。102 对有远景，78 对完全相同。输入模拟固定按 60 Hz，帧号为 0、44、84。各 `*-before-352.png` 与 `*-352.png` 分列 sweep、switch、pulse，行序 ink、alpine、dusk、neon，每格 352×198。驾驶只保留原图。
- 真实按键点亮顶排，28 个星光可能接近上方的时点检查通过。按键推杆进洞后 56 个 result 帧与原图完全相同。48 组接入现有 decorate 的对照覆盖四玩法、四世界以及三组不同目标、难度、手感和外观，运动后与重置后游戏公开状态一致。未改产品入口。
- 同一缓存、同一底图复绘逐像素一致。独立重建缓存时，48 组中沙海推杆一组有 2 个像素单通道最大差值 1/255。整张画面重开与初绘比较，未加远景的版本 38 组、有远景的版本 39 组存在像素差异，各自最多 173 和 210 个像素。记录保留在 driftBase、driftDecorated 和 affected 字段，不以重开的图片哈希代替状态验证。
- 390×844、DPR 1 的 Chrome 触屏模拟，4 张画布分别收到一次真实浏览器触控指针事件。无产品触控按钮、真机 GPU、下载版或真人可用性验收。
- 16 组 pulse 设定，每组 7 批取中位数。每批 3 次冷建、110 次热绘、5 次原引擎绘制。使用 willReadFrequently 的 2D 主画布，每批结束读取一个像素。下表为本次同机各世界中位耗时范围，毫秒每次。热绘包含公开 snapshot 和远景合成，未计原引擎、最终调色及设备合成，不代表真实手机帧率。

| 玩法 | 冷建含首绘 | 缓存后 | 原引擎绘制 |
| --- | --- | --- | --- |
| tactics | 0.60–0.74 | 0.008–0.011 | 0.44–0.56 |
| logic | 0.70–0.97 | 0.006–0.008 | 0.34–0.38 |
| sport | 0.60–1.04 | 0.006–0.010 | 0.34–0.38 |
| collect | 0.60–0.77 | 0.006–0.008 | 0.60–0.62 |

## 复验

在项目根执行。浏览器脚本用 Node 自带模块、已安装的 Chrome 和调试管道，默认使用 Windows Chrome 标准路径，可通过环境变量 CHROME 指定。不会监听端口。下列命令的复绘证据放入 `.local/vista/`，使用新目录名防止覆盖既有证据。

```powershell
node --test studio/forge/vista/tests/*.test.mjs
$runId = Get-Date -Format yyyyMMddHHmmss
node studio/forge/vista/tests/survey.mjs --save=before-$runId
node studio/forge/vista/tests/render.mjs --save=render-$runId
node studio/forge/vista/tests/verify.mjs --save=checks-$runId
```

`survey.mjs` 独立采样最初构图，`render.mjs` 对同一原帧复制后叠画、逐像素核对，并生成各世界对比。`verify.mjs` 核查动态避让、调色顺序、重置、触摸与计时。后两项可附加 `--final` 将精简证据写入本目录 evidence 下的新目录。
