# 第 12 轮 L · 地域地标独立候选

[本机同操作对照页](http://127.0.0.1:47361/studio/forge/landmarks/) · [竖屏 390×844](evidence/page-390.png) · [横屏 844×390](evidence/page-844.png) · [桌面 1440×900](evidence/page-1440.png)

原画使用当前工作区 H 版绘制顺序。任务标注的 `1f2755b` 是当前 `d82e151` 的祖先，未切回、提交或改动已有文件。调查和终验共用的 21 份引擎、`finish.mjs` 和操作脚本哈希均一致。只写本目录与 `.local/landmarks/`。内部合成演练，未接入生产、改包、使用外部图像或接触真人数据。

## 建议验收顺序

先看 [建造 · 水墨](http://127.0.0.1:47361/studio/forge/landmarks/?engine=settle&world=ink&pattern=switch) 的远岸，再看 [故事 · 夜城](http://127.0.0.1:47361/studio/forge/landmarks/?engine=story&world=neon&pattern=switch) 的邮船和两位角色之间、[机关 · 沙海](http://127.0.0.1:47361/studio/forge/landmarks/?engine=circuit&world=dusk&pattern=switch) 的两侧，以及 [浮岛 · 水墨](http://127.0.0.1:47361/studio/forge/landmarks/?engine=idle&world=ink) 的岛间空隙。再切换雪岭或其余画法，拖进度对照。预览只在点击后播放，不读取存档。

下列四张对照图每组均为左 H、右候选。四行依次水墨、雪岭、沙海、夜城。每幅从 960×540 缩至 352×198。表内单项链接是同机位原尺寸，上 H 下候选。

| 同帧对照 | 实际变化与建议 |
|---|---|
| [故事和工坊](evidence/story-workshop.jpg) | [故事](evidence/story-neon.png) 保持头像、信件与回话原位。在中间的开口设置码头、灯塔或摩天轮，保留前层船只和列车。建议优先。[工坊](evidence/workshop-dusk.png) 以远处拱门和靠港帆船连接前方交易栈道，仍用原工位与炉火。换画面时主要变化在工位上方。 |
| [浮岛与卡牌](evidence/idle-deck.jpg) | [浮岛](evidence/idle-ink.png) 将三个悬岛放在河港、峡湾等地点上方，桥洞、船和岸线从中间露出，推荐。[卡牌](evidence/deck-neon.png) 牌面和三组数值几乎占满屏幕，地标只露出上半部分。作为可选候选，卡面本身未改变。 |
| [合并与建造](evidence/merge-settle.jpg) | [合并](evidence/merge-alpine.png) 变化延伸到取货兔脚下的渡船、雪橇、码头和悬浮舱，保留托盘、订单和兔子。[建造](evidence/settle-alpine.png) 将同样比例的地块放到不同港湾，岸线、坡度、屋顶和交通设施可以辨认，推荐。 |
| [战棋与机关](evidence/tactics-circuit.jpg) | [战棋](evidence/tactics-ink.png) 为同盘换近岸楼阁和高架，H 已有梯田和瀑布，建议默认保留现有 vista，候选供选景。[机关](evidence/circuit-dusk.png) 在留白较大的第二变体上最明显，帆船、海湾、石拱形成前后关系。7 目标宽盘露出的部分更少。 |

## 先看 H 版，看见了什么

依据 [截帧参数和原始读数](evidence/survey.json)。同一玩法变体复用一份 `makeDemo` 开场操作，种子 4317，普通难度，平顺，目标 5，60 Hz，无额外节奏，取片段 73% 处。各图从左到右均为水墨、雪岭、沙海、夜城。前 9 行按下表的引擎顺序，每类依次取 sweep、switch、pulse。最后 3 行按三个引擎顺序，分别取纸面、像素、暗调。总计 252 个基础截帧、84 个附加画法截帧，84 组四世界的所选读数相同。没有据此估算真实用户选择频率。

| 图组 | 缩至手机尺度后的第一印象 |
|---|---|
| [解谜、战棋、收集](evidence/review-0.jpg) | 解谜和战棋的格子占据视觉中心。旧 vista 已经让两侧远景区别明显。收集的展柜、盆栽和展品主导画面，保留原版，若还要拉开差距需改展柜造型。 |
| [合并、机关、卡牌](evidence/review-1.jpg) | 合并的相同灯串和兔子、卡牌的三张大画最容易盖住地域。机关底图已有山水、沙丘、都市，第二变体能看清两侧，最适合改左右岸关系。 |
| [故事、浮岛、工坊](evidence/review-2.jpg) | 人物、设施的轮廓固定。旧版并非全是调色，但小图中人物之间、操作区上方和岛间缺少可一眼识别的地标。 |
| [冒险、拍点、换台](evidence/review-3.jpg) | 四地的远山、楼群和岸线已经可辨。跑道、音轨和跳台必须清楚，未替换。 |
| [潜行、取景、运动](evidence/review-4.jpg) | 取景有显著景深。潜行以格子为主，遮蔽物本身已区分地域。运动场地大，远景窄，要进一步改场地需保留球、标线和球员关系。 |
| [探索、滑翔、跳跃](evidence/review-5.jpg) | 已有清楚的道路透视、山谷与城市纵深、平台侧壁和远处剪影，未叠加。 |
| [驾驶、生存、建造](evidence/review-6.jpg) | 驾驶和生存有可辨的场内地貌。建造的近岸地块和右栏固定，原先四地天际线高度、两侧岸边小树相近，且蓝绿色水面重复。 |

判断属于内部目视审查。布局固定有助于操作。候选保留玩法和交互位置，用户在小图里实际能感受的变化仍需实机确认。

## 接入方式

运行时单文件 [index.mjs](index.mjs)，无导入、网络、读屏、额外时钟或 DOM 初始化。`worldLayer(config)` 对其余 13 类和无效世界返回 `null`。增加的可选第二参数用于绑定原场景。地标使用静态绘制缓存，船、天气、列车、角色、工位反馈等动态元素仍按原引擎顺序绘制。

**接入点在引擎的底图之后、前景之前。** 最省事的方式是在选择候选时按 [预览接线](preview.mjs) 调用，`create` 为未调色的引擎工厂，`decorate` 为现有外层。普通路径继续使用原来的 `decorate(create)(config)`。

```js
function withLandmarks(create, config) {
  if (!worldLayer(config) || typeof OffscreenCanvas !== 'function' ||
      typeof Path2D !== 'function' || typeof Proxy !== 'function') {
    return decorate(create)(config)
  }
  return decorate(core => {
    const scene = create(core)
    const layer = worldLayer(core, scene)
    return {...scene, draw(ctx) { layer.draw(ctx, scene.snapshot(), 0) }}
  }, false)(config)
}
```

- 这八种引擎的第一张缓存底图是原点的 960×540，故事为 960×340。`drawScene(ctx, scene, time)` 用只交给本次绘制的上下文转发对象，保留原图，在匹配的首张底图之后立即画地标。其余绘制照常转发，未替换实际 Canvas 方法或读写玩家状态。若底图未命中，保留原引擎画面并返回 `false`。首次底图的语义或尺寸变更时应重跑检查。
- 未绑定场景的 `worldLayer(config).draw(ctx,snapshot,time)` 只向透明区域背后绘制。对已完成的不透明画面调用不会显出候选。也可以直接调用 `worldLayer(config).drawScene(ctx,scene,time)`。绑定场景后每帧只走一次 `draw`，无需先执行另一遍 `scene.draw`。地标不依赖快照和时间，可以省去额外快照。
- 候选使用 `decorate(...,false)`，保留最后的画法和色调。与 vista 实际重合的只有战棋，选用候选时不要再叠战棋旧远景。解谜、运动和收集沿用原路径。`landmarks/index.html`、`preview.mjs`、`tests/`、`evidence/` 仅用于验收，无需随游戏导出。
- 战棋和合并的底板、盘角本来就在底图里，已按外形留空。工坊保留从 y=240 起的栏杆与地板，卡牌保留从 y=228 起的桌面。故事在 y=340 截止。其余三个引擎把所有交互对象单独绘在底图之后。

## 证据与边界

- [预览页记录](evidence/page.json) 包含 8 类 × 3 变体 × 4 世界的 96 个基础画面和 32 个画法样本。两侧当前读数一致。三尺寸播放到重播入口，触屏为 Chrome 模拟。附加各引擎四世界三变体缩图在 `.local/landmarks/onsite/*.jpg`，可用下面的页面命令重建。 [同帧对照记录](evidence/frames.json) 保留输入时点和哈希。
- [Chrome 默认](evidence/default.json) 和 [禁用 GPU 的独立 Chrome](evidence/software.json) 各执行 96 个配置 × 3 个时点。包含开局、第 32 步、演示结束并追加一次动作后的第 7 步。去掉各自底图后，同一透明画布上的前景全部字节一致。两侧快照、重置状态和绘制变换通过。每轮共抽检 47,620,152 个保护区像素，地标在这些位置的非零透明度计数均为 0。
- 完整合成结果单独统计。纯软件模式保护区像素差为 0。默认模式下，重复绘制两份原场景也有 3,509 个像素不同，候选对照有 4,287 个不同，最大单通道差 26。原场景重复绘制与候选差异分别记录在 `repeat` 和 `region`。不能据此承诺所有设备合成结果逐像素相同。
- Chrome 159.0.8154.58，32 组，每组预热后交替采样 7 批，每批绘制同一帧 6 次并读一次像素完成同步。以未调色的原引擎为基准，各组两侧中位耗时之差的中位数约为默认 0.067 毫秒、软件 0.192 毫秒，最大分别约 0.167、0.267 毫秒。首次创建地标并画完整场景的中位数为 5.15、14.35 毫秒，最大 83、22.7 毫秒，含首次图形初始化。建议在静止首帧初始化并复用，避免频繁重建。每实例额外一张静态缓存，原始 RGBA 约 1.98 MiB，故事约 1.25 MiB。未实测低端手机内存、Safari、下载版和真人感知。

## 复验

项目根目录运行。浏览器测试用本机 Chrome 独立临时配置，默认给每次运行创建新目录。仅 `page.mjs` 访问已运行的本机页面，其余通过本地模块数据在浏览器内绘制。

```powershell
node --test studio/forge/landmarks/tests/landmarks.test.mjs
node studio/forge/landmarks/tests/survey.mjs
node studio/forge/landmarks/tests/render.mjs
node studio/forge/landmarks/tests/check.mjs
node studio/forge/landmarks/tests/check.mjs --cpu
node studio/forge/landmarks/tests/page.mjs
```
