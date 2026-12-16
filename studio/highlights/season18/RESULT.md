# 换你会怎么选 · 造场出品

第十八季为本机内测素材。三段均由编辑部给出按键，调用造场现有规则实录。104 和 106 是手选改编，在栏目和配方里均已标注。105 使用配队规则。没有真人反馈、实体手机或实体手柄的测试结论。

[试 104](http://127.0.0.1:47361/studio/highlights/season18/replay.html?clip=clip-104) · [试 105](http://127.0.0.1:47361/studio/highlights/season18/replay.html?clip=clip-105) · [试 106](http://127.0.0.1:47361/studio/highlights/season18/replay.html?clip=clip-106) · [两路终点](contrast.jpg) · [成片与离线版接手画面对照](alignment.jpg)

## 怎么接手

点片下方的「接手」回到指定时刻，画布先停住。点「接手游戏」再操作，点「重试这一刻」换方向。手机可单指使用，键盘用方向键和空格。下表为原片和另一条路线在相同时刻的实际结果，两路都还可以继续。

|片号与场景|片内接手帧 / 原局步|只换一次方向|原片 main|对照 other|
|---|---|---|---|---|
|104 沙海倒查车票，5.40 秒|F86 / T180|T223–226，左或右，之后核对|左选陶街，海线到金谷，寄件站查明，2 心|右选沙塔，海线只到陶街，扣到 1 心|
|105 雪山派搭档，7.93 秒|F117 / T932|T975–978，右或左，之后同样跑跳|右选青豆和泡芙，两跳摘 2 星，体力 3/5|左选绒绒和青豆，两跳吃 2 果，0 星，体力 7/7|
|106 水墨灯牌，5.77 秒|F87 / T300|T347–350，左或右，之后出牌|左选日隼，花 2 返 2，第二盏灯亮，进选牌|右选潮鲸，花 1 剩 1，第二盏停在 5/6|

105 两路任务数均为 2/5，换搭档也会改变沿途节点位置。选好人点行动，向右跑约 0.4 秒，松右点行动，再向右跑约 1 秒，松右再跳，继续往右。原片试了 22 到 36 步共 15 种首次起跳延迟，都能摘到两星。试得更晚可能改变结果。

## 接入

- `catalog.mjs` 复用原有栏目，`manifest.mjs` 导出 season、clips、cuts。素材在 `reels/`，原图在 `stills/`，有逐片配方 `recipes/` 和本机回流 `links.json`。三段 1280×720、30 fps、无声 H.264，封面取首帧。主站登记和双路按钮由总控接入。
- `takes.mjs` 的 tapes、`branch.json`、posts 按 104、105、106 顺序对应。每项 cut 为原局 [切入, 接手, 精彩, 最后一帧] 步号。F 从 0 开始，T 表示累计执行的 60 Hz 步数，F 对应 T = 切入 + 2 × F。接手点由 `moments.mjs` 给出，视频定位用 `(frame+0.5)/30`。
- lead、main、other 各为 [掩码, 步数] 序列。0 松开，1 左、2 右、4 上、8 下、16 动作。用同一配置和 `decorate(createScene,true)`，对 lead 调 `batonKit().seal`。每次独立 open，按 choices 顺序执行 main 或 other。每片两条路线等长，三片依次为 150、240、170 步，唯一不同的按键持续 4 步。只在选完后展示 result。原片完整输入在 `timeline.json`。
- `branch-proof.json` 对照分支文案、原局输入、接手码及各自终点的状态和画面哈希。`choices.json` 记录逐步决策和原生快照。删除交接前的可见输入时，104 失去两条记录，105 仍在上一段路上，106 少亮一盏灯。空输入、配置不符、改动两处、过长标签均应被拒绝。

## 复验

使用本机现有 Node、Chrome、FFmpeg 和 ffprobe。浏览器交互检查使用已运行的 127.0.0.1:47361。以下命令读取交付证据，不重写片源。

```powershell
Set-Location -LiteralPath './studio/highlights/season18'
node verify.mjs --state-only && node branch-check.mjs && node episode.mjs && node pad.mjs
node verify.mjs && node board.mjs && node panel.mjs && node contrast.mjs
node hands.mjs && node editor.mjs && node alignment.mjs && node loop.mjs
```

- `acceptance.json`、`pixels.json`、`precision.json` 和 `origins.json` 记录 573 帧全段解码、逐帧接手和继续一步，以及原生画布和离线嵌入场景逐帧核对。录制源为 960×540，与工作台共用远景。压缩画面按 128×72 灰度缩图对照，三段平均绝对差为 1.3559、1.5541、1.4743。JPEG 与 MP4 有损，原生 RGBA 才做逐像素一致性校验。
- `hands.json` 中浏览器模拟 390×844 触摸和 1366×845 键盘，各片先静置 550 毫秒，再以受控时钟输入。12 次分支操作含原位重试。接手和六个终点的原生画面与离线版均一致。`editor.json` 记录三份实际下载的 HTML，离线打开后改目标从 5 到 3，重新下载并打开均从 0/3 开始，旧接手点清空。临时 HTML 已清理。`loop.json` 验证首帧附近、尾帧、循环和回看，不作掉帧率结论。
- 查画面可看 `review.jpg`、`panel.jpg`、`mobile-clip-*.jpg`。总控完成片库登记后，本目录已通过 `node episode.mjs --registered` 和 `node verify.mjs --state-only`，公共片号、配方和改版链接往返一致。全站双路按钮交互仍由总控验收。
- 如需在独立副本重建，先执行 `node build.mjs --record`、`node verify.mjs --record`、`node episode.mjs --write`，随后依次对 board、panel、contrast、pad、hands、editor、alignment、loop、branch-check 的 .mjs 执行 `node 文件名 --record`。组件、字体、Chrome 或编码器版本变化可能导致哈希不同，先核对来源再更新本季素材。
