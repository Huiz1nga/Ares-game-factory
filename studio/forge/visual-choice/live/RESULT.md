# 伙伴背景选择 · AD 接入交接

只新增本目录。现有游戏、工作台、配方与导出器都没有改动。测试读取公开引擎、后期和输入模块。在本机隔离 Chrome 的现有空白页绘制，没有起服务、开启可见窗口或联网。

## 接作者界面

[index.mjs](index.mjs) 导出 `mountVisualChoice`、`questChoice` 和 `withQuestArt`。仅支持 quest 水墨、夜城。需要传入本次微调后的完整 config、当前玩法工厂和真实 decorate。调用时使用专用空容器。让宿主在换稿、离开、取消时执行 `panel?.destroy()`。销毁不会回传选择。

```js
import {mountVisualChoice,withQuestArt} from './visual-choice/live/index.mjs'

const raw = wrapGoal(createScene)
const token = revision
const panel = mountVisualChoice(slot, {
  config: p.config, create: raw, decorate,
  valid: () => token === revision,
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
  onConfirm({composition}) {
    if (token !== revision) return
    const next = {...p.options}
    if (composition === null) delete next.composition
    else next.composition = composition
    set(p.ids, next, '已确认背景。')
  }
})
slot.hidden = !panel
```

- 预览创建一局临时游戏。第 1 步按行动，第 4 步起向右，固定至第 37 个模拟步，先后画两次。两次绘制前后校验快照。此处比较同一模拟时刻，不承诺相同墙钟时间。没有动画循环。宿主不应传入原局实例或已经包过美术的工厂。
- 无支持、缺画布能力、渲染失败、两版无有效变化、缺确认回调或版本过期，返回 null，不插入半成品。起始选项取 config.composition，缺省为原画。点击、键盘点按只改变 `panel.pending`，不回调、不重绘游戏。确认会移除界面并且只回传一次单字段对象。
- 水墨选中水车回传 `{composition:'waterwheel'}`，夜城高架站回传 `{composition:'station'}`，保留或恢复原景均回传 `{composition:null}`。宿主还需在计划重建、微调后重算、历史读回及打包时保留兼容的值。错配、未知值和缺字段走默认。不要把字段附在参考作品的色样上。

## 接运行时和单文件导出

只把 [draw.mjs](draw.mjs) 的单个命名函数放进游戏。完整函数可以直接序列化，没有闭包依赖、导入、样例、检查器或外部资产。几何复用 [原水车和高架站](../../scene-selection/index.mjs) 中伙伴玩法的两段，已去掉故事、雪岭和沙海。两者未实时链接，原美术有变化时应复跑下方像素核对。

```js
// 工作台。把同一个 create 也传给需要实际成品画面的对照和预览。
const create = decorate(withQuestArt(wrapGoal(createScene), {still}))
player = mountPlayer(host, create, p.config, createGestures, null, openingPrompt)
```

**工厂顺序很重要。** 在当前 `app.mjs` 调用 `mountPlayer` 前包住原玩法工厂。当前 `finish.mjs` 会把 composition 传给内层工厂。withQuestArt 消费这个字段，其余配置继续沿用。不能同时启用上批比较页的地景替换，也不要在装饰完成后再包此函数。当前 runtime 无须改控制、时间或绘制循环。

在 `embed.mjs` 的 `gameSource` 中，等目标工厂处理完，再在现有 `decorate(...)` 拼接前插入如下逻辑。这里只给接线位置，不改共享文件。导入函数可用 `import {withQuestArt} from './visual-choice/live/draw.mjs'`。如果离线工作台需要运行时任意改选，两世界的 quest 也应包含这份函数。

```js
const custom = config.engine === 'quest' && (
  (config.world === 'ink' && config.composition === 'waterwheel') ||
  (config.world === 'neon' && config.composition === 'station')
)
if (custom) {
  module += '\n' + Function.prototype.toString.call(withQuestArt) + '\n'
  factory = 'withQuestArt(' + factory + ')'
}
// 后面继续用现有 factory = 'decorate(' + factory + ')'
```

默认画面可完全省略此函数。上例假设当前源码直接运行，函数名未被重新压缩。若构建器重命名函数，使用局部变量接收函数表达式。宿主可在所有端统一传 `{still,quality,onFallback}`。still 或 config.reducedMotion 固定新增背景，低档 low 降采样并停用新增动效，off 直接用默认。enabled 和 onDraw 供本模块预览同步使用，产品正常运行不需要传。

### 成本与回退

|文件或片段|UTF-8 字节|gzip 字节|
|---|---:|---:|
|作者界面 index.mjs|5,921|2,847|
|绘制源 draw.mjs|11,120|4,721|
|单独序列化，含 export 前缀|10,965|4,614|
|原四地双玩法图层，供对照|16,950|7,766|

字节数来自 [本次实测](evidence/matrix/pairs.json)，不含导出容器编码。没有第二份游戏逻辑。默认背景仍由宿主绘制，在同一局的 1540 × 415 天空缓存完整绘制后覆盖上部，再由引擎绘制人物、目标、文字和后期。这样保留同帧默认底图，代价是选中时会多画一层天空。正常档新增缓存最多约 1.87 MiB。单局只构建一次。设备能力缺失、缓存创建失败或首次天空绘制边界不符时，继续显示默认，onFallback 可通知宿主，后续不会反复尝试。依赖当前缓存边界，未来若将可操作目标烘入同尺寸天空，应先停用再复验。

## 手动验收

1. 打开伙伴水墨，观察 [桌面茶阁和水车](evidence/live/1250-ink.webp)。点水车，确认仅标签与按钮改变，关闭不保存。重新打开、点水车、确认，再切回原画确认字段为 null。
2. 打开夜城，对照 [320 宽飞鲸与高架站](evidence/live/320-neon.webp)。星标在两幅画位置一致，最下面的确认按钮完整可见。选中高架站后启动，核对 [同款背景中的活动角色](evidence/live/320-neon-play.webp)。
3. 保留纸本和进阶目标，切换水墨。对照 [390 宽选择](evidence/live/390-ink.webp) 与 [390 宽试玩](evidence/live/390-ink-play.webp)。上批独立样例不参与此流程。

[六次界面交互](evidence/live/live.json) 覆盖 1250、390、320 宽和两个世界，桌面鼠标键盘与模拟手机触控。选择前后计数保持一局、37 步、2 绘制，确认及恢复默认只回传预期对象。关闭、过期、非法配置、缺回调不提交。实际 runtime 与 playerSource 导出播放器的开场快照和画布一致，随后全部进入 run。未做实体机或真人验收。

[162 个截帧](evidence/matrix/pairs.json) 覆盖两世界、三分支、三手感、三组难度和第 0、37、77 步，交叉种子 1、5291、9999，目标 3、5、7，含黑白、纸本叠加取色、进阶目标与减少动画。默认、自选、序列化玩法快照和重置相同。候选原始图与上批同世界美术逐像素相同，序列化与模块绘制相同，默认与自选自 y=388 起无差别。保留不匹配世界、未知值、关闭效果、禁用 OffscreenCanvas 和错误缓存尺寸的反例。像素一致不代表真人偏好。

[真实微调链路](evidence/refined/refined.json) 通过公开 plan 和 revise 获得两份配置，手感从 flow 改为 weight，保留 deep 或 tech、截图取色、steady 节奏、进阶目标。额外嵌套字段通过透传检查，不推断其玩法语义。只验证模块及导出播放器组合，主站历史、实际配方回读和正式成品打包仍由总控接入。

在项目根目录运行下列本地验证，使用新的证据目录名。需要 Node 和 Chrome，不占端口。

```powershell
node studio/forge/visual-choice/live/tests/pairs.mjs --cpu --save=repeat-pairs
node studio/forge/visual-choice/live/tests/live.mjs --cpu --save=repeat-live
node studio/forge/visual-choice/live/tests/refined.mjs --cpu --save=repeat-refined
```
