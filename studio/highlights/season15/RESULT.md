# 第十五季 · 我在这一步选错了，你来

造场出品，内部演练。三段都是正式引擎从开局按键运行后录下的无声画面，1280×720、30 fps，MP4 合计 4,897,021 字节。编辑部编排输入。没有真人反馈、实体手机测试或公开发布。

| 本机独立回放 | 接手秒数 / 帧 / 原局步 | 同一处改一个操作 |
| --- | --- | --- |
| [095 查无此猫](http://127.0.0.1:47361/studio/highlights/season15/replay.html?clip=clip-95) | 2.53 / F76 / T160 | 第一次按口供划掉花桥，损失一颗心。换看照片，要求奇数道纹，左选花桥按核对，再按左选鹤汀核对，交接成功。第一下改按右，错划三道纹，T231 出局。 |
| [096 小店对账单](http://127.0.0.1:47361/studio/highlights/season15/replay.html?clip=clip-96) | 2.37 / F71 / T214 | 五块矿、零颗晶。按 ↓ 给熔炉，两颗晶齐了按确认，T375 建楼。按 ↑ 给矿井，同一刻还缺一晶。等货到再试，T452 建成。该生产线分配玩法由编辑确认选用，来源标记为 confirm。 |
| [097 散装塔台](http://127.0.0.1:47361/studio/highlights/season15/replay.html?clip=clip-97) | 2.33 / F70 / T226 | 已漏一环。按左 1.35 秒，白点快到圈边就松，靠惯性穿过。多按 0.35 秒等白点居中才松，T434 从左边滑出局。 |

接入用 `catalog.mjs`、`moments.mjs`、`timeline.json` 和 `reels/metadata.json`。基址为 `./season15/`，文件编号为 `clip-95` 到 `clip-97`。帧从零计，原局时钟 60 Hz。未改主站索引及旧季。原始配方、按键和状态见 `recipes/`、`takes.mjs`、`choices.json`，视频与原生组件哈希见 `origins.json`。

## 复验

在平台根目录运行。前一条只需 Node，完整媒体复验需 Chrome、ffmpeg、ffprobe。按键复验使用已运行的 127.0.0.1:47361 和一次性本机 Chrome，可用 CHROME_PATH 指定。

```
node studio/highlights/season15/verify.mjs --state-only
node studio/highlights/season15/verify.mjs
node studio/highlights/season15/episode.mjs
node studio/highlights/season15/hands.mjs
```

- 自动核对 544 帧接手与下一步、289 种动作时机、6 次损坏轨迹或签名拒绝。全片亮度抽样与状态摘要分别见 `acceptance.json`、`precision.json`。画面抽查见 `review.jpg`、`contrast.jpg`、`flight.jpg`。
- 独立回放调用正式播放器。受控步进下，390×844 触摸模拟和 1366×845 键盘各复演三组正反操作，均核对暂停、重试、终点快照，096 两端都从反例继续建楼。证据见 `hands.json` 与 `mobile-clip-*.jpg`。未验主站登记或实体设备操作时延。
- 重建时依次运行本目录 `build.mjs --record`、`verify.mjs --record`、`episode.mjs --write`、`board.mjs`、`contrast.mjs --record`、`hands.mjs --record`。只换精彩帧可用 `build.mjs --references --hero` 替代首条，原 MP4 不变。
