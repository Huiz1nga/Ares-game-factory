# 造场出品 · 第十三季「走错一步也能救」

本地内测，编辑部在正式引擎用按键录制。三段无声 720p、30 fps，MP4 共 5,668,905 字节。入口 `/studio/highlights/?clip=clip-89`，换片号即可。帧从零计，T 是从原局开始的 60 Hz 步数。

| 片号与接手点 | 同一局面只变一次动作键 | 反向操作 |
| --- | --- | --- |
| 89 小店对账单 · 3.13 秒 F94/T526 | 确认升精酿，左两格榨汁，右一格交单。一次两杯，到账 14 币，余 17 币 | 不升级只榨一杯，交不了双杯单，余 9 币 |
| 90 风景受害者 · 3.53 秒 F106/T360 | 按住下退回金圈，松手点亮营灯 | 同时点冲刺，又冲过头，灯没亮 |
| 91 尾巴别跟了 · 2.00 秒 F60/T144 | 按住上再闪避，到顶边左转。保住一颗心，拿到第二枚加速 | 同时刻只往上跑，T189 失去最后一颗心 |

逐帧解码、接手再走一步 596/596。另测 297 条输入，89 延后 0–150 步升级，90 退 49–152 步，91 延后 0–41 步起跑再闪，均达成片中得分。这些是实测区间，其他输入保持对应测试节奏，非通关或真人体验统计。
发现页用隔离 Chrome 的 390×844 触摸模拟和 1366×845 键盘验证。每条暂停 550 毫秒，接手、重试、两路终点与原生画布同节奏比对。触摸组合键同抬，实际按法见 `hands.json`。未用实体手机，未发布。

项目根目录复验，需 Node、Chrome、ffmpeg 和 ffprobe。
```
node checks/phase6/episode-index.mjs --season=13
node studio/highlights/season13/verify.mjs
node studio/highlights/season13/hands.mjs
```
选镜见 `review.jpg`，结局见 `contrast.jpg`，触屏见 `mobile-clip-*.jpg`。原配方、输入、分歧和改版链接见 `recipes/`、`timeline.json`、`choices.json`、`links.json`。只在需要重录时依次运行本季 `build.mjs --record`、`verify.mjs --record`、`episode.mjs --write`。
