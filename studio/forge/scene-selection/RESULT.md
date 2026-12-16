# 山海剧场 · 伙伴与故事的四地构图

双击 [index.html](index.html) 即可同时试玩和比较。B 为备选画面，A 为现版。左侧或上方是实际操作区。切换画面保留进度，切换下拉选项重新开局。页面内只有一局逻辑和一套输入，两次绘制共用同一时刻，原版与候选各有独立的后期缓存。运行时、游戏、已有地标都没有改动。

**建议先试伙伴的水墨与夜城，故事保留现有地景为默认。** 伙伴出发后，原先偏高对比的楼台、飞鲸和望远镜会与空中的星星重叠。新构图把水车放到一侧，将星港的回旋站抬到星星行上方，中段保留大片平静的水面、山谷或街道。故事中信使和角色占去了大部分空间，冰洞、陶城有清晰外形，但现版的望远镜和鲸船也各有特色。两者都值得让作者自行选用。

## 肉眼复核

- [现版检查](evidence/baseline/scope.webp) 和 [第一稿](evidence/draft/scope.webp) 按行排水墨、雪岭、沙海、夜城。每组同时看原画和黑白，实际按下出发、向右、跳起或回信。
- 成稿同帧图左 A 右 B。看 [营地](evidence/release/quest-0.webp)、[黑白空中分岔](evidence/release/quest-61mono.webp)、[摘星后](evidence/release/quest-112.webp)、[回信](evidence/release/story-54.webp)、[黑白回信](evidence/release/story-54mono.webp)。首帧以外的画面均有输入。对照页默认把 B 放在操作位。
- 实际试玩截图包括 [桌面竹溪](evidence/shots/1320-quest-ink.webp)、[桌面黑白陶城](evidence/shots/1320-story-dusk.webp)、[390 宽冰洞](evidence/shots/390-story-alpine.webp)、[320 宽星港](evidence/shots/320-quest-neon.webp)。
- 留存反例包括 [早期水车支架悬空](evidence/early/story-54.webp) 与 [第三道亮边贴近星星](evidence/play-b/320-quest-neon.webp)。水车已加自己的渠、支撑、木台和水线。伙伴的星港去掉最下层亮边并压低上方两层的高度。早期对照页用鼠标点互换会让原生播放器失焦暂停，独立页现已防止这次鼠标焦点转移。

## 两套相机下的做法

|世界|结构与运动|取舍|
|---|---|---|
|水墨|斜竹、悬渠、舀板水车、雾谷和瀑布。轮盘独立缓转，故事中移到人物间隙。|转轴不对应奖励，静止或低档时并入底图。|
|雪岭|近处悬冰形成向右打开的洞，洞口深处是暖边峰、冰舌、松林和湖。|原缆车继续运动。故事中补上被背景替换的车缆。|
|沙海|赭陶拱廊、通风塔与青釉穹顶，近处棕榈压住错层沙丘。|伙伴从空旷的日落沙谷经过，原画风车更抢眼。|
|夜城|高楼向内收拢，斜向回旋站和夜间轨道分层。|保留原列车、星标、果实，未增加发光收集物。|

## 接入

仅 [index.mjs](index.mjs) 是候选模块，零依赖、单导出。每局创建一次。选用时在现有 `finish.mjs` 的 `decorate` 内选择地景，套用已有 `vista.drawScene(ctx, scene, elapsed)` 分支。只选一层，后续的可读性保护、取色与画法顺序不变。示意代码中的选择由接入方持有。

```js
const selected = enabled && layered === true && selectScene(config, { quality, still })
const vista = selected || placesFor(core, layered)
```

- `selectScene(config, options = {})` 返回 `null` 或 `{ summary, drawScene }`。只支持 quest 和 story。缺少 OffscreenCanvas、Proxy 或 Path2D，或质量为 off，返回 null。
- `drawScene(ctx,scene,seconds)` 用原生 960 × 540 坐标，调用一次原始 draw，返回是否成功插入。依赖原始首张背景缓存。伙伴要求 1540 × 415、整数横移，跨边时等待同一张贴图补齐。故事要求 960 × 340、原点。缓存尺寸不符、创建失败或只收到半张，仍已绘制原生游戏，不能再叠画一次。下一帧可交还现有地景。若未来将交互物件烘进同尺寸底图，请停用并重验。
- 伙伴的横移从原背景位移求周期偏移，故事为固定相机。没有读题、读取玩家选项、添加碰撞或更改命中。使用原版天气、角色、目标和文字。水车转角由传入秒数决定。
- 模块 16,950 字节，gzip 7,766 字节。普通档最大缓存为 1168 × 388 加 192 × 192 轮盘，RGBA 约 1.87 MiB。low 档比例 0.625 并关闭候选运动。high 档比例 1.5，最大约 4.21 MiB。still 或 config.reducedMotion 固定新增画面，保留游戏自身运动。不要把双绘调试页打进游戏。

## 验证与局限

[384 组实绘记录](evidence/frames/frames.json) 覆盖两引擎、四世界、三分支、原画 / 黑白 / 纸本 / 幽夜、开场及第 31 / 61 / 112 步。固定 734 种子、普通难度、5 目标。所有候选均成功插入，绘前绘后与独立运行的快照相同，重置一致。实测包含摘到第一颗星、送出第一封信。故事自 y=315、伙伴自 y=388 到画面底部差异为零。

另把原生背景略去，在透明画布绘制其余内容，检查上部不透明前景。在 96 组无后期帧中，伙伴 3,871,845 和故事 6,090,462 个前景像素分别有 1,044 和 2,875 个存在单通道最多 1 的差值。记录保留了差异，不把圆整、透明混合或边缘当作逐像素相同。此检查不能排除半透明光晕附近的注意力竞争。

[12 次真实控件操作](evidence/shots/runs.json) 覆盖 1320 桌面键盘与 390、320 模拟触屏。进入跑动或回信、互换、暂停时互换、继续和重开均通过，无横向溢出，网页没有联网。浏览器为隔离 Chrome 软件绘制。40 次水墨伙伴整场绘制的普通档均值约 6.44 ms，含原始引擎，只是本机观测。没有测实体机、全屏、全流程通关或真人偏好，不能据此宣称所有人能认出世界。

## 复验

在项目根目录运行。需要本机 Node 与 Chrome，使用新证据目录名。默认命令复测当前双击页。若要重新组装本机公开源码，可先运行 `node studio/forge/scene-selection/tests/assemble.mjs --recheck` 并给 check、live 添加 `--recheck`，不改存档页。原始页面 SHA-256 为 `644a8168b2c368e9d9fcd0721ece9668fc363f3cdf9686700e67565f535c35f3`。逐模块摘要见帧记录。

```powershell
node studio/forge/scene-selection/tests/check.mjs --cpu --save=repeat-frames
node studio/forge/scene-selection/tests/live.mjs --cpu --save=repeat-play
node studio/forge/scene-selection/tests/sheets.mjs --cpu --save=repeat-sheets
```
