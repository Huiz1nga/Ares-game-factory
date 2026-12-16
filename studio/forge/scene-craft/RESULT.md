# 四地场景候选 · 第 13 轮 Z

双击 [review.html](review.html) 可离线拖动同帧对照，共 4 类 × 4 世界 × 2 种画法。选择项下面可打开手机触控、桌面键盘和弃用稿。原画为本次读取的公开生产绘制结果，候选仅在测试进程内替换地景选择。没有改主线、旧资料或现有外壳。图形全部由本目录 [index.mjs](index.mjs) 以 Canvas 2D 绘制，沿用原引擎的角色、交互物件、文字与效果。

**建议先把候选作为可选的第二套构图。** 优先看收集的桌面与远征的水下，再看故事与伙伴的中景。探索继续沿用原有 horizons。本轮保留原有玩法，不向玩家暗示新地标有机关、碰撞或奖励。

## 选择依据

先用公开的 25 个 createScene 组件、三模式、四世界、clean 画法、相同种子和每类相同操作，在第 56 步截了 [300 个正常游玩画面](evidence/scan/records.json)。不是玩家样本。五张总览按以下顺序，每类从上到下为 sweep / switch / pulse，从左到右为水墨、雪岭、霓虹、沙海。

- [总览一](evidence/scan/group-1.webp) 含故事、伙伴、探索、收集、调度。
- [总览二](evidence/scan/group-2.webp) 含推理、搭建、远征、放置、建城。
- [总览三](evidence/scan/group-3.webp) 含牌组、工坊、合并、战术、解谜。
- [总览四](evidence/scan/group-4.webp) 含光路、摄影、对决、潜行、运动。
- [总览五](evidence/scan/group-5.webp) 含节拍、生存、跳跃、飞行、驾驶。

故事和伙伴的旧地标在四世界已经能区分，近处人物和卡片却会挡住部分建筑。收集的空桌面占比高，原先大都靠布底颜色。远征的世界主要集中在最上方一小段天际线，下水后视觉重心仍是相近的蓝色空间。展示窗很小的棋盘和竞技玩法没有继续叠层。

|玩法及同帧图|候选的实际变化|保护与取舍|
|---|---|---|
|[故事](evidence/final/story.webp)|在船与头像背后组织花枝、莲叶、晶峡、引水渠或夜港。信使的横向位置随送信进度与回复阶段变化。|保留原信船、表情、资源和选项。候选不读取哪项得分。部分世界原建筑轮廓更突出，宜并列供选。|
|[伙伴](evidence/final/quest.webp)|在营地两人之间打开水面或谷地。出发后按实际横坐标与终点距离缓移景片。|星星、果实、角色平台、路线和选项在候选之后绘制。部分夜景辨识仍依赖原有发光图标。|
|[收集](evidence/final/collect.webp)|漆面莲叶、裂冰纹、织毯与斜面反射嵌在桌面内。窗外飞行物按已完成数量换位置。|桌上物品、星点、真实落位、心数由原引擎绘制。switch 的托盘挡住大半桌布，收益较低。|
|[远征](evidence/final/expedition.webp)|增加沉水旧楼、冰洞、沉渠、海底弧廊。远处鳐鱼随离船、玩家横移、载货状态改变位置与大小。|位于水底渐变之后、原生光束、礁柱与贝壳之前。未更改边界、耗氧、目标与方向提示。|

四地从水墨花坞与折鹤、蓝冰峡与风铃、日轮城与悬翼到海月街与发光水母。画法分成普通、纸艺和夜景三组。纸艺用切纸云，夜景用月缺、云锋和极光。明暗与原调色仍交给 finish。没有把每个 look 做成一套世界，纸艺与普通画法在窄窗中的区别较小。

- [后期前的三组画法](evidence/sheets/paint.webp) 在相同输入、第 120 步和相同背景时间下，从左到右为 clean、paper、deep。
- [实际进度前后](evidence/sheets/progress.webp) 从起点到第 120 步，候选时钟同为 0.6 秒。故事从零到两封，伙伴从营地到跑动，陈设从零件到一件，远征从船边到水下。角色变化由原引擎产生。
- [三模式](evidence/sheets/three-modes.webp) 和 [套用后期的四类对照](evidence/final-styles/) 可单独打开。后者按行分别使用 paper、noir、mono、deep。同一行两边画法、世界、玩法与输入完全相同。

## 反例

[探索试画](evidence/trail-final/walk.webp) 的右边在地平线后增加一条横向水岸，切断雪岭和沙海道路尽头，也缺少第三人称远景的镜头跟随。保留左边，交付函数对 traverse 返回 null。试画通过独立测试脚本将同一套场景压到真实探索引擎的第一张天空缓存中，仅供比对。

第一版 [沙海桌布](evidence/plates/collect.webp) 的大尖角接近可放置提示，改成低对比织物。第一版 [雪岭海底](evidence/plates/expedition.webp) 亮冰晶与两块可碰撞礁柱太相似，改成暗远景冰洞。初稿只作负例，不混入最终页面主图。

## 接入方式

只需移植 index.mjs 的 `sceneCraft(config,options={})`。自包含单导出，没有运行时导入、请求、素材、定时器或输入处理。每局创建一次，返回 null 或 `{summary,drawScene(ctx,scene,seconds)}`。以完整 config 创建，否则丢失 look。在公开 finish.mjs 的 decorate 中，可将选择地景的一行替换为以下结构。enabled 及 options 由接入方持有，测试传入默认值，未改任何配方字段。

```js
const candidate = enabled && layered === true && sceneCraft(config, options)
const vista = candidate || placesFor(core, layered)
```

保留现有的 `vista.drawScene(ctx,scene,elapsed)` 分支，后续 capture、grade、brush、finish 顺序保持原样。**不要把函数叠加到已完成的游戏画布，也不要在返回 false 时再画一次。** drawScene 内只调用一次原场景，布景插入标志以布尔值返回。若缺少 OffscreenCanvas、Proxy、Path2D，工厂返回 null 可直接沿用现有地景。缓存分配失败或背景签名不匹配时仅留下原始引擎画面。重置时沿用缓存并将外壳时间归零。

|依赖的现行背景绘制边界|实际保护|
|---|---|
|story 首张 960 × 340，原点|只画至 y=314，正文从 315 起|
|quest 首张 1540 × 415，整数横移|遇跨界重复时等待同一贴图补齐再画，之后仍由引擎画车厢、前景和界面|
|collect 首张 960 × 540，原点|窗口和梯形桌面内绘制，保留原桌腿、侧面及心数|
|expedition 先画 960 × 125 天空再画 (0,118,960,422) 海底底色|仅在这两次绘制后插入，最下行 467，状态栏从 468 起|

这几处依赖当前的 Canvas 调用结构。引擎若重排先后或在相同尺寸缓存中烘入交互物件，应关闭此层并复核。没有依赖题目、具体作品或选项答案。

## 成本、静止和高分屏

单文件 22,773 字节，gzip 9,883 字节。只打包这一份运行时，测试和 evidence 不进成品。每个活跃实例缓存一张局部底图，最大为伙伴，默认 1240 × 388，约 1.84 MiB RGBA。正常使用保持 960 × 540 逻辑坐标。低档 `{quality:'low'}` 缓存比例 0.625，最大约 0.72 MiB，关掉新增的连续动效与鳐鱼。静止可用 `{still:true}` 或 config.reducedMotion，画面仍反映真实回合变化，原引擎和后期动画由各自管理。`{quality:'off'}` 直接跳过。高档 `{quality:'high'}` 只把底图采样提高到 1.5 倍，最大约 4.13 MiB。没有扩大游戏画布、改变触控映射或自动追随任意 DPR。高分屏仍建议从默认档开始。

[软件绘制测量](evidence/cost/records.json) 使用 Chrome 本机禁 GPU，完整场景含 clean 画刷，固定同一游戏状态，交错测 12 组、每组四次绘制与单像素同步读取。表内为组平均耗时的中位数 / P90，单位 ms。首帧耗时另存。仅反映本次测试环境。

|玩法|公开版|候选默认|低档|高档|
|---|---:|---:|---:|---:|
|故事|6.700 / 6.950|6.662 / 6.925|7.075 / 7.400|7.163 / 7.450|
|伙伴|6.750 / 8.500|6.288 / 8.325|7.162 / 8.450|7.512 / 9.200|
|收集|4.188 / 4.425|4.275 / 4.425|4.925 / 5.850|4.938 / 5.125|
|远征|7.737 / 9.275|7.963 / 9.000|8.850 / 10.975|8.725 / 11.875|

低档节省内存，软件缩放开销反而较大。CPU 紧张优先默认分辨率加 still，必要时关闭。不要把表中少量反向差值视为提速结论。未实测独立显卡、实体手机或高分屏设备。

## 核验

- [288 帧同输入对照](evidence/checks/proof.json) 覆盖四类、三模式、四世界、低中高三档，分别在首帧及第 93 步取样，轮换目标、手感、难度、种子与画法。每次判断是否插入成功、原局与候选快照相等、绘制不改快照、重置还原。2,213 次文字绘制内容、字体、位置与变换一致。对比两侧像素，变化的最下行依次为 314、388、430、467，约定的底部操作区无差异。没有穷尽所有关卡和动画。
- [实机播放器记录](evidence/live/records.json) 使用公开 runtime.mountPlayer 和 player.css。候选接收真实浏览器按键或 CDP 触控按钮，原画接收每帧相同的输入与 dt。8 次操作均成功且暂停可用。手机为 368 视口、352 × 198 场内。故事进入回复，伙伴进入跑动并前进至约 310，收集首次摆放得 1，潜水员 y 从 148 到约 231。桌面画布为 960 × 540。每帧比较公开快照，无分叉。[手机故事](evidence/live/touch-story.webp) · [桌面伙伴](evidence/live/keys-quest.webp) · [手机收集](evidence/live/touch-collect.webp) · [手机远征](evidence/live/touch-expedition.webp)
- [对照页](evidence/review-final/records.json) 本机 file 打开，1120 和 368 两个视口各切换 32 组，无横向溢出。页面显示静态实绘截图，实际游戏不依赖页面。
- 无服务器。只从白名单公开文件和本目录读取，基准在浏览器直接导入公开源码。候选由内存副本替换一次地景选择，继续执行同一后期处理。记录包含文件摘要和浏览器版本。初筛与最后一轮之间公开 runtime 和 CSS 有并行更新，留存原图不回写。最终对照使用 finish 摘要前缀 5610ba7a7、runtime 334762472、player.css acd58dfbe。仅内部合成验证，未获用户美术验收。

## 复验命令

在本目录执行。依赖现有 Node 24、Chrome，使用自建临时配置和调试管道。浏览器可由环境变量 CHROME 指定。每次另选新的 --save 子目录，脚本拒绝覆盖已有图。

```powershell
node --test tests/contract.test.mjs
node tests/scan.mjs --cpu --save=repeat-scan
node tests/plates.mjs --cpu --save=repeat-pairs
node tests/plates.mjs --cpu --styles --save=repeat-styles
node tests/check.mjs --cpu --save=repeat-check
node tests/live.mjs --cpu --save=repeat-live
node tests/cost.mjs --cpu --save=repeat-cost
node tests/storyboard.mjs --cpu --save=repeat-state
node tests/trail.mjs --cpu --save=repeat-rejected
node tests/review.mjs --cpu --save=repeat-review
```
