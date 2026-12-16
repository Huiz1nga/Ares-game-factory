# 这局你来破 · 造场出品

第十九季 107–109 均由编辑部编排按键，按常速运行造场原生游戏。三款不同规则的正式配方均能回放和改版。本目录没有修改公共入口。总控完成登记后，已复核片库、挑战、配方和接手点。以下为本机合成演练，没有真人评价或实体设备结论。

[107 水墨弯道](http://127.0.0.1:47361/studio/highlights/season19/replay.html?clip=clip-107) · [108 夜城航门](http://127.0.0.1:47361/studio/highlights/season19/replay.html?clip=clip-108) · [109 雪山跳台](http://127.0.0.1:47361/studio/highlights/season19/replay.html?clip=clip-109)

点视频下的「接手」，等画面停住。点「接手游戏」再动手。想看另一种结果就点「重试这一刻」。方向键控制移动，空格或绿色动作键负责加速和跳跃。

|片号与栏目|接手帧 / 原局步 / 定位秒|新手先试这一步|原片与反选在同一时刻的结果|
|---|---|---|---|
|107 副驾闭嘴 · 这弯还没拐完，油门先急了|F67 / T150 / 2.250|向右按半秒，松开，再按住加速穿过绿门。|T308，先往右打已过门，时速 144。先踩油门冲上左路肩，时速 64，距门还差 3.90 米。|
|108 散装塔台 · 飞机点个头，这环就算过了？|F94 / T228 / 3.150|按住下约一秒，金环变青就松手。|T342，长按连穿两环。轻点从第二环上方擦过，漏一环，余下容错为零。|
|109 落脚点名册 · 落地挺稳，就是忘了接星星|F44 / T96 / 1.483|往左挪一小步，碰到星就松手。第二颗是加分项。|T260，两路都在第二块冰台。左挪后再跳拿到两颗，原地跳再往右跳还是零颗。|

## 只改一次输入

`takes.mjs` 的 tapes 按 107–109 顺序给出 lead、main、other、cut。每对同一原局，lead 从零开始，main 和 other 从接手点起分别播放，时长相同。掩码 0 为松开，1/2/4/8 为左、右、上、下，16 为动作。每对数字是掩码和 60 Hz 步数。F 为片内零起始帧，T 为原局累计步数，T = 切入步 + 2 × F。定位时取帧中心。片头 JPG 取录制首帧。

|片号|切入 / 接手 / 精彩 / 剪出|两路唯一不同的按键|达成 / 错失|逐步判定，s 为当前，b 为接手快照|
|---|---|---|---|---|
|107 · bend|16 / 150 / 286 / 308|T181–212，右或加速，随后均再加速|T296 / T244|成功 `s.score>=1 && !s.offRoad`，错失 `s.offRoad`|
|108 · ring|40 / 228 / 314 / 342|都先压低 14 步，T269–308 继续压低或松开|T328 / T328|成功 `s.score>=2 && s.misses===0`，错失 `s.misses>0`|
|109 · ledge|8 / 96 / 246 / 260|T121–132，向左或原地跳，随后均右移、跳跃、继续右移|T132 / T121|成功 `s.score>=1 && s.platform===b.platform`，错失 `s.platform!==b.platform`|

首次达成或错失后保留判定。109 必须在离开接手冰台前捡回星，不能只看终局。六个剪出点都仍在游戏中。107 反选已错失小挑战，后续留给纠偏的时间很短。切换预览不会算作玩家过关。

## 复验

本机已安装 Node、Chrome、FFmpeg 和 ffprobe。浏览器交互测试使用现有 127.0.0.1:47361。默认命令复查原始文件、生产登记、输入、判题和对照证据。完整命令另起隔离的无头浏览器逐帧复演。

```powershell
Set-Location -LiteralPath './studio/highlights/season19'
node check.mjs
node check.mjs --full
```

- `catalog.mjs`、`manifest.mjs`、`moments.mjs`、`timeline.json`、`branch.json`、`goals.mjs` 和 `reels/metadata.json` 沿用本地片库接口。完整三参考与来源在 `requirements.json`、`recipes.json`、`origins.json`。九项均选中原档案，保持 5 分目标，难度标准。实录为 1280×720、30 fps、无声 H.264。底图由 `decorate(createScene,true)` 渲染，和工作台共用 960×540 画布。
- `choices.json` 和 `branch-proof.json` 对照两路完整按键、状态摘要、实际挑战凭据及命中步。经过正式 forkKit、batonKit、challengeKit。拒绝空输入、改种子、第二处改键、同一路重复、超长标签。三段共 426 帧，每帧可接手并继续一步，见 `acceptance.json`。主片与离线内嵌组件在录制画布上逐像素一致，MP4 解码另按缩图亮度核验。
- `first-try.json` 在原局接手点把第一步延后 0–60 步，三局共 183 条简化输入达成指定目标。另保留只踩油门导致离路失败、下键过短漏环、原地跳漏星和空等反例。`pad.json` 验证模拟手柄方向键和摇杆，移除交接前输入无法还原原局。
- `hands.json` 覆盖 390×844 触摸和 1366×845 键盘模拟。交接前实等 550 毫秒确认暂停，再按受控 60 Hz 时钟实按，含重试和返回。共 12 条路径，六处终点画布与离线组件一致。`editor.json` 核对实际下载的三份 HTML，离线打开均带原接手点和挑战，目标改成 3 后重新下载，复开从 0/3 起步且旧题与旧接手点清空。临时 HTML 已清理。`loop.json` 记录本机播放循环，不推断设备掉帧率。
- [原片抽帧](review.jpg) · [逐段同局对照](panel.jpg) · [六个终点](contrast.jpg) · [解码对照离线画面](alignment.jpg) · [手机接手 107](mobile-clip-107.jpg) · [108](mobile-clip-108.jpg) · [109](mobile-clip-109.jpg)

## 失败和限制

1. 驾驶首次按原始摘要比较，Chrome 与 Node 在浮点末位不一致。主线最大差约 8.88×10⁻¹⁶，反选终点最大差约 2.84×10⁻¹⁴。`compare.mjs` 沿用录制时非整数误差界 10⁻¹²，整数、判题和同浏览器状态仍严格比对。原始值见 `precision.json`、`failures.json`。
2. 首次下载与同时生成的 HTML 哈希不一致，具体原因未确认。新进程核验及正式带题下载重测已一致，保留哈希断言和首次差异。
3. **108 有一处可复现的绘制差异。** 每三步合绘且只在采样点读画布时，主线 T342 的触摸和键盘输出与直接绘制各有 3,880 / 518,400 像素不同，最大通道差 33。接手帧、状态、判题一致。逐步绘制并逐步读回时像素一致。单独离屏改变绘制间隔未复现，根因未定。见 `grouped.json` 与 `cadence.json`，复验用 `node hands.mjs --grouped`。常规复验会单列这项差异。

如需重建，只在独立副本依次执行 `node build.mjs --record`、`node verify.mjs --record`、`node episode.mjs --write`，随后对 panel、board、contrast、pad、first-try、hands、editor、alignment、branch-check、loop、cadence 的 .mjs 执行 `node 文件名 --record`，另执行 `node hands.mjs --grouped --record`。公共组件、Chrome、字体或编码器升级都可能影响摘要，先复验差异。
