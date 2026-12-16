# 造场出品 · 实机短片第三季

第 11 轮 C 批，基线 `1f2755b`。仅在 `studio/highlights/season3/` 生成。10 条短片覆盖五个玩法、十组玩法变体、四种场景。每条 4.77 至 6.77 秒，合计 58.77 秒，含 10 张开场封面和 20 张实机直出图。优先试看 [选错茶壶再配灯](reels/clip-28.mp4)、[向左跳、向右弹](reels/clip-21.mp4) 和 [红藤三换三](reels/clip-29.mp4)。

[审片总图](contact.jpg) 按开场、英雄帧、可接手画面并排展示。每行按用途排列，真实先后见帧号。

## 交给工作台

- [catalog.mjs](catalog.mjs) 按第二季接口导出 `creators` 和 `posts`。四个内部栏目为慢了半拍、先别按快门、摆件打包站、就差这格，沿用外壳“造场出品”署名。
- [recipes.json](recipes.json) 以片号为键，每个值可直接传给 `studio/forge/all.mjs` 的 `readRecipe`。所有配方均为 `version=1`、`difficulty=normal`、`seed=42`、`target=5`，无自定义选择。并行更新改变了两条早期候选的默认玩法，最终以本表和配方文件为准。
- 发现页相对目录为 `./season3/`，成片和封面分别是 `reels/clip-XX.mp4` 与同名 JPG。[timeline.json](timeline.json) 按片号记录整局五键轨迹、原始 IDs、工作台签名和采样范围。使用现有 `takeOver`，建议位置取下表接手帧号除以 30。请保留精确帧号，审片总图显示秒数做了四舍五入。
- 第一项按 `fusion/weave/catalog.mjs` 当时的默认玩法生成。20 项画面与手感全部来自 `extended.mjs` 的 320 份原始档案，均通过 `editorial` 与相应 `available[i][0].mode === 'dossier'` 校验。30 个来源 ID 各不重复，配置不带 `look` 和 `tempo`。

| 片号 | 玩法来源 | 画面来源 | 手感来源 | 场景 / 手感 |
| --- | --- | --- | --- | --- |
| clip-21 | `A4` | `west-cyberpunk-2077` | `SKY` | neon / flow |
| clip-22 | `console-new-pokemon-snap` | `east-genshin-impact` | `steam-870780` | ink / snap |
| clip-23 | `G2` | `steam-866140` | `steam-1608230` | alpine / flow |
| clip-24 | `D4` | `phase4c-journey` | `steam-1924170` | dusk / flow |
| clip-25 | `west-portal` | `steam-746850` | `steam-323190` | neon / weight |
| clip-26 | `east-black-myth-wukong` | `console-ghost-of-tsushima` | `jp-mh-world` | ink / flow |
| clip-27 | `A5` | `G7` | `A1` | dusk / snap |
| clip-28 | `steam-4380490` | `GTA` | `steam-1332010` | neon / snap |
| clip-29 | `D1` | `A3` | `F2` | ink / flow |
| clip-30 | `steam-1927720` | `F4` | `steam-683320` | alpine / flow |

## 选段与动作

F0 为成片首帧。分数列按快照逐次记录，含片首已有分。英雄帧可以是失手瞬间。接手列指可当场改变局面的时刻，21 按右，其余按确认。

| 短片 | 玩法 / 变体 | 秒 | 片中分数 | 英雄帧 | 接手帧 | 实机看点 |
| --- | --- | ---: | --- | --- | --- | --- |
| [clip-21](reels/clip-21.mp4) | duel / switch | 5.97 | 3→4 | [F118](stills/clip-21.png) | [F70](stills/clip-21-play.png) | 向左连跳两格，原地向右对准，完美回弹拿到第四分 |
| [clip-22](reels/clip-22.mp4) | aim / switch | 6.07 | 0→1→2→3→4 | [F31](stills/clip-22.png) | [F165](stills/clip-22-play.png) | 叶片挡住第一次快门，精灵现身后连拍四次 |
| [clip-23](reels/clip-23.mp4) | collect / switch | 6.43 | 0→1→3 | [F165](stills/clip-23.png) | [F156](stills/clip-23-play.png) | 台灯与右侧茶壶交换，同时打包两列 |
| [clip-24](reels/clip-24.mp4) | tactics / pulse | 4.87 | 0→1→2→4 | [F89](stills/clip-24.png) | [F83](stills/clip-24-play.png) | 上一盏灯同时照到两只小怪，一回合拿两分 |
| [clip-25](reels/clip-25.mp4) | circuit / switch | 4.77 | 0→1→2→3→4 | [F53](stills/clip-25.png) | [F49](stills/clip-25-play.png) | 上格顺转、下格反转，接通第二盏 |
| [clip-26](reels/clip-26.mp4) | duel / pulse | 6.77 | 1→2 | [F149](stills/clip-26.png) | [F146](stills/clip-26-play.png) | 漏掉第二拍失去一颗心，跳上左台正中下一拍 |
| [clip-27](reels/clip-27.mp4) | aim / sweep | 6.07 | 1→2→3→4 | [F46](stills/clip-27.png) | [F109](stills/clip-27-play.png) | 从左侧追到右侧，片内三次命中续上四连拍 |
| [clip-28](reels/clip-28.mp4) | collect / pulse | 6.07 | 0→1→2 | [F80](stills/clip-28.png) | [F160](stills/clip-28-play.png) | 台灯配茶壶丢一颗心，重新选中两端的灯 |
| [clip-29](reels/clip-29.mp4) | tactics / sweep | 5.53 | 2→3→4 | [F152](stills/clip-29.png) | [F148](stills/clip-29-play.png) | 先丢三格，再从花下截回三格，留最后一朵可摘 |
| [clip-30](reels/clip-30.mp4) | circuit / sweep | 6.23 | 0→1→2→3→4 | [F169](stills/clip-30.png) | [F162](stills/clip-30-play.png) | 第八次转动才亮第一盏，随后三盏在两秒内依次点亮 |

**剪辑判断**　两轮交替展示动作、追焦、整理、棋盘和连线。首轮讲清一次关键选择，次轮加入失误、换边、反截和连续反馈。22 留下叶片上的红叉，28 留下茶壶的红框和只剩一颗心的画面。23 和 24 展示一键得两分的不同原因。29 的三格属地变化不计入分数。30 的转动次数从整局起点计算。全片连续正常速度，未插过场、补分、加速或合成界面。

## 验收结果

1. **录制与内容**　控制器只读公开快照，只输入左右上下与确认。两类摆件按手选格序操作。回弹与拍摄保留有意失误，连线和下棋在两次输入间留出观察时间。以 60 Hz 正常推进原场景，按 30 fps 调用场景绘制，离屏编码为 960 × 540 H.264、BT.709、yuv420p、faststart、无音轨。Edge 159.0.4402.55，FFmpeg 8.1.1。十局共 7273 个逻辑步，全部 5 分获胜。封面取首个采样帧。MP4 共 10700260 字节，封面共 2442962 字节。
2. **逐帧画面**　FFprobe 核查全部 1763 个时间戳，FFmpeg 全量解码。另开场景从零重画全部采样帧，两侧统一到 160 × 90 的 BT.709 全范围亮度。以 255 为满值，单帧平均绝对误差最高 1.648，首帧封面最高 0.926，英雄帧最高 1.487，接手图最高 1.505，均低于 4。离散操作留有思考时间，另查各帧对比度、相邻帧变化及整段平均变化。离线 Edge 真实播放、跳至片长 64% 并与对应场景比较全尺寸 RGB，十处平均绝对误差最高 6.225，低于 9。
3. **接手与重来**　使用项目原版 `../takeover.mjs` 从每一帧重新接手，1763 个快照都与整局轨迹一致，且均为 `playing`。从每条片首、英雄帧、建议接手帧、浏览器实测定位帧、末帧分别沿原输入续打，共 50 次通关、重开、复演到原点位。另从建议帧提前操作，与松手对照，再分别延迟 1 至 15 个逻辑步按下，全部 160 次均能触发对应的转向、回弹、得分或截藤。延迟后回弹可能从完美变为普通成功。
4. **取证**　[metadata.json](reels/metadata.json) 载有源模块与媒体哈希、得分变化、选段事件、完整终局摘要。[checks.json](reels/checks.json) 载有每条的误差、实际播放位置与接手证据。离线场景未发出外部请求。

## 本地复验

从项目根执行。快速复验只需 Node，读取现有成片哈希、配方与轨迹，调用实际场景重演。完整验收还需本地 Edge、Playwright、FFmpeg、FFprobe。脚本默认使用当前机器的 Playwright，可用环境变量 `PW` 指向本地安装目录。

```powershell
node studio/highlights/season3/replay.mjs
node studio/highlights/season3/verify.mjs
```

需要重新录制时再依次执行下列命令，只会更新本目录内产物。临时目录为本目录的 `.local/`。重录时浏览器栅格化与编码可能导致媒体字节和哈希变化，应以当次完整校验为准。

```powershell
node studio/highlights/season3/build.mjs
node studio/highlights/season3/verify.mjs --save
node studio/highlights/season3/board.mjs
node studio/highlights/season3/replay.mjs
```

**边界**　这批为本地生产场景上的内部合成输入与编辑选题。吸引力来自逐条审片判断，未做真人试玩、留存测试、实机设备掉帧统计或公开发布。仅验证独立媒体播放、工作台配方和接手函数。未改共享播放器、索引、服务或前两季素材，发现页实际入口及其交互由总控接入后验收。
