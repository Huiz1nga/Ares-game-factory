# M 批 · 街区与地标

[本机同步对照](http://127.0.0.1:47361/studio/forge/landmarks-plus/?engine=quest&world=alpine)使用两份全新的局面。可改玩法、地域、变体、画法，播放或拖动进度。A 走原有 `legacy` 画面，B 只替换远景再应用相同画法。没有接入产品、修改 L 或更改引擎。

## 从画面决定范围

复看 L 之外 13 类，各三种变体、四个世界，同操作同一时刻，共 156 帧。每类另看一组四世界画法，共 52 帧。下表每张原画总览从左到右为水墨、雪岭、沙海、夜城。各类先依次三行，末尾追加每类一行画法样本。[清单及读取源码的 SHA-256](evidence/survey.json) 可核对来源。

|原画总览|初见判断和决定|
|---|---|
|[解谜、收集、潜行](evidence/review-0.jpg)|收集的桌面、盆栽和两组窗帘很抢眼，解谜的棋盘几乎占满画幅，潜行的远处是一排近似屋脊。优先给这三类留出不同街区轮廓。|
|[运动、冒险、换台](evidence/review-1.jpg)|足球和网球的灯架看台很像。冒险和换台已有不同地貌，但街屋简单、视野较宽，适合加入钟楼、风车等能被说出名字的地标。|
|[生存、瞄准、节奏](evidence/review-2.jpg)|生存场地已有地表差别。瞄准的微小光点需要留白。节奏的轨道固定，天际和水岸已有变化。三者均保留。|
|[驾驶、跳跃、滑翔](evidence/review-3.jpg)及[探索](evidence/review-4.jpg)|已有明显坡面、道路、台地、山体或街道视差。额外压一层静景容易与镜头冲突。均保留。|

未看到整类四个世界只靠滤镜切换。最容易被误认成同一地点的是收集、解谜、潜行和两种球场。棋盘和操作区域的相同布局仍然存在。保留它们有助于换世界后按原位置操作。

## 成品

[解谜与收集](evidence/logic-collect.jpg) · [潜行与运动](evidence/stealth-sport.jpg) · [冒险与换台](evidence/quest-duel.jpg)。每张图左右各一组，每组先 A 后 B，单格 352 × 198。

- 鲤灯埠的马头墙和黛瓦分出临水巷口，鱼灯悬在街上。白松谷用尖顶钟楼、覆雪坡屋和冷杉勾出谷地。
- 赤陶坡的分层陶屋靠在风车下，街角是布市和棕榈。弧光街用两道玻璃拱顶、斜向站台和楼群形成电车街。
- 冒险中沿用原卷轴和缆车、电车、飞鸟等动态前景。潜行采用暗调月夜。运动场左端看台随地域变成灯檐、雪棚、帐篷或灯带。解谜和收集在两侧增加近景。四种街区均由 Canvas 路径绘制，不访问外部资源，不新增动画时钟。

|引擎|原尺寸 A 上 B 下|四世界与画法|边界，坐标为 960 × 540 逻辑像素|
|---|---|---|---|
|`logic`|[夜城](evidence/logic-neon.png)|[16 帧](evidence/logic.jpg)|挖空圆角棋盘及两排铰链，保留 y ≥ 485。|
|`collect`|[水墨](evidence/collect-ink.png)|[16 帧](evidence/collect.jpg)|按展桌透视和两盆植物的轮廓挖空，保留 y ≥ 431。|
|`stealth`|[雪岭](evidence/stealth-alpine.png)|[16 帧](evidence/stealth.jpg)|仅覆盖 y < 114，屋面、格子、灯和提示全部保留。|
|`sport`|[沙海](evidence/sport-dusk.png)|[16 帧](evidence/sport.jpg)|足球、网球、高尔夫分别保留 y ≥ 131、113、145。|
|`quest`|[雪岭](evidence/quest-alpine.png)|[16 帧](evidence/quest.jpg)|随 1540 × 415 底图同步平移，保留 y ≥ 351，轨道、人物和收集物由引擎后画。|
|`duel`|[水墨](evidence/duel-ink.png)|[16 帧](evidence/duel.jpg)|水墨保留 y ≥ 204 的灯笼，其余保留 y ≥ 238。雪岭补回原缆车行经的线。|

手机触控模拟 [390 × 844](evidence/page-390.png)、[844 × 390](evidence/page-844.png) 与桌面 [1440 × 900](evidence/page-1440.png) 的播放键均在首屏，能播放至重播，页面无横向溢出。每类 12 个基础组合及 4 个纸面、像素、暗调样本共 96 帧，[两边读数相符](evidence/page.json)。窄屏下潜行和解谜的地标较小，暗调沙海的细节较弱。属于内部 Chrome 模拟和截帧观察，没有真人、真机或盲评结论。

## 接入约定

[单文件 index.mjs](index.mjs) 无导入。`supports('quest')` 或 `supports(config)` 判断支持范围，实际创建还需要四个有效世界之一。`worldLayer(config)` 返回 `null` 或 `{summary,draw,drawScene}`。与 L 同名，集成时分别取别名。一个场景创建一个图层，复用至配方变化。示意如下。

```js
import {supports, worldLayer as plus} from './landmarks-plus/index.mjs'

// 在选择 L 或旧 vista 的现有逻辑前尝试 M，保留关闭与原画分支。
const extra = layered && layered !== 'legacy' && supports(core) ? plus(core) : null
if (extra) extra.drawScene(ctx, scene, elapsed)
else drawAsBefore(ctx, scene, elapsed)
// 两种情况都继续原来的画法处理。
```

也可以创建时绑定 `const extra = plus(core, scene)`，每次只调用 `extra.draw(ctx, snapshot, elapsed)`。两种绑定方式均会调用一次原 `scene.draw`，返回布尔值表示是否插入新景。**返回 false 时原场景已绘制，无需重画**。未绑定的 `draw` 仅按 `destination-over` 画在透明区域，无法替换已画实的底图。不要叠加同类旧 vista。

用上下文代理转发原调用，识别第一张底图的位置与尺寸，在底图之后、动态内容之前插入按需缓存的透明局部画布。卷轴第二张图还需同一对象与整幅偏移。缺少 OffscreenCanvas、Path2D、代理或不匹配时保留原绘制。依赖现有绘制顺序和底图尺寸，若同尺寸底图改变了布局须重测。单实例新增 RGBA 像素约 0.41 至 2.06 MiB，未计浏览器内部副本。

## 复验和开销

- [默认](evidence/default.json)和[禁用 GPU](evidence/software.json)各取 6 × 3 × 4 组、三时点共 216 帧。固定 `seed=2804, feel=flow, difficulty=normal, target=5`，使用同一公开回放输入。每种模式检查 71,109,144 个保护区像素样本，图层在这些位置的非零透明度计数为 0。分离原缓存和新增缓存后，动态前景逐像素差异为 0，完整快照及重置一致。3、7 目标另有创建和回退测试。
- 禁用 GPU 时合成后保护区逐像素一致。默认路径原画重绘自身有 4,121 个不同像素，加入图层后与原画相比有 7,181 个，二者最大单通道差均为 29。不能保证默认路径合成后逐字节一致。分离前景和透明度检查未发现遮挡。
- 另用合成缓存验证 28 个卷轴位置和 32 个错位、错尺寸等保护分支。[记录](evidence/guards.json)与[接缝图](evidence/wrap.png)中绿色矩形是跨接缝前景探针，正式场景没有该物体。
- 每类四世界取第一种变体，共 24 组。原场景首次绘制并读回后，再计新图层第一次完整绘制。默认中位 3.20 ms、最高 10.4 ms，禁用 GPU 中位 6.45 ms、最高 11.8 ms。原始解谜的一次冷绘制单独达到 133 ms。预热后原场和候选交替各 7 轮，每轮 6 次，比较各组每帧中位耗时差。默认中位增加 0.05 ms，最高 0.13 ms，禁用 GPU 中位增加 0.13 ms，最高 0.23 ms。这是本机绘制计时，不能推断手机整局帧率。

从工程根目录执行。第一行离线核验模块与本批留档，后续各行重新启动独立无头 Chrome，结果写到 `.local/landmarks-plus/` 的新目录。只有最后一行需要已有 47361 本机预览服务，不启动服务。

```powershell
node --test studio/forge/landmarks-plus/tests/landmarks.test.mjs
node studio/forge/landmarks-plus/tests/survey.mjs
node studio/forge/landmarks-plus/tests/render.mjs
node studio/forge/landmarks-plus/tests/guards.mjs
node studio/forge/landmarks-plus/tests/check.mjs
node studio/forge/landmarks-plus/tests/check.mjs --cpu
node studio/forge/landmarks-plus/tests/page.mjs
```
