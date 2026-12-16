# 造场出品 · 第四季实机选段

第 11 轮 D 批。交付目录 `studio/highlights/season4/`，基线 `1f2755b`。12 条短片，11 种玩法，4 个场景各 3 条。每条 4.93 至 7.07 秒，合计 74.20 秒。

**先看三条**　[月邮猫被退回](reels/clip-33.mp4) 用落点和扫光讲清失误，[白羽纸条](reels/clip-35.mp4) 可以当场改口，[双收术](reels/clip-38.mp4) 可以从出发前的选择改走另一条路线。

[开场、英雄帧和接手图](contact.jpg) · [手机尺寸审片 31–36](mobile-1.jpg) · [手机尺寸审片 37–42](mobile-2.jpg)

## 工作台接入

- [catalog.mjs](catalog.mjs) 提供 `creators` 与 `posts`。场边捡球处、小店对账单、查无此猫、鼓点急救室、这招留着均为编辑栏目，沿用“造场出品”标识。未添加真人身份、热度和评论。
- [recipes.json](recipes.json) 逐条保留原始 `{version:1,ids,options}`，可直接传给 `studio/forge/all.mjs` 的 `readRecipe`。统一用 normal、seed 42、目标 5。每条都显式传入 `picks:[玩法键,null,null]`。键为下表玩法和变体以点号连接，如 `sport.switch`。工作台压缩时会省略当前排首位的默认键，长期存档请保留本季原始配方。
- [origins.json](origins.json) 按角色记录 ID、标题、已有证据地址、提取线索、规则和证据判定。36 个 ID 互不重复，均未用于前三季。12 个玩法键都存在于相应条目的候选中，36 个角色判定均为 `pass`。24 项画面和手感同时满足原始 320 档案成员、`editorial`、本角色首项为 `dossier`，配置无 `look` 和 `tempo`。本地核对目录记录，未联网复核来源网页。
- 发现页相对目录为 `./season4/`，播放文件位于 `reels/clip-XX.mp4`，同名 JPG 取自成片第一采样帧。独立的 [timeline.json](timeline.json) 使用片号作顶级键。时间轴包含从开局到胜利的完整五键输入。按下表接手帧 F 除以 30 得到 `takeOver` 所需的片内秒数。不要使用预览图上取两位小数的秒数定位。

| 片号 | 玩法来源 | 画面来源 | 手感来源 | 场景 / 手感 |
| --- | --- | --- | --- | --- |
| clip-31 | `steam-1785650` | `east-qq-speed` | `console-gran-turismo-7` | neon / flow |
| clip-32 | `east-my-time-at-sandrock` | `steam-268910` | `E2` | dusk / flow |
| clip-33 | `steam-860510` | `steam-312520` | `steam-410340` | ink / snap |
| clip-34 | `east-muse-dash` | `west-nfs-carbon` | `console-sackboy` | neon / flow |
| clip-35 | `lore-outer-wilds` | `phase4c-sonic-superstars` | `B5` | dusk / flow |
| clip-36 | `F5` | `E6` | `steam-284160` | alpine / weight |
| clip-37 | `steam-1284410` | `steam-1030300` | `B2` | ink / flow |
| clip-38 | `console-gears-tactics` | `west-nfs-rivals` | `console-kirby-forgotten-land` | alpine / flow |
| clip-39 | `G4` | `east-kartrider` | `east-qq-speed-mobile` | neon / snap |
| clip-40 | `east-puzzle-dragons` | `steam-588650` | `console-yoshis-crafted-world` | ink / flow |
| clip-41 | `E3` | `console-forza-horizon` | `console-minecraft` | dusk / flow |
| clip-42 | `console-the-last-guardian` | `console-forza-horizon-4` | `phase4c-fez` | alpine / flow |

## 选段与接手点

F0 为成片第一帧。分数从片头已有进度开始列出。每条都保留目标尚未完成的局面。英雄帧和接手帧按用途选取，因此可能先接手再看到结果。

| 视频 | 玩法 / 变体 | 秒 | 片内得分 | 英雄帧 | 接手帧 | 实机经过 |
| --- | --- | ---: | --- | --- | --- | --- |
| [clip-31](reels/clip-31.mp4) | sport / switch | 7.07 | 1→2 | [F186](stills/clip-31.png) | [F142](stills/clip-31-play.png) | 先把球送到对手手里，下一拍打右侧空当得分 |
| [clip-32](reels/clip-32.mp4) | workshop / switch | 5.10 | 0→1→2→3→4 | [F112](stills/clip-32.png) | [F76](stills/clip-32-play.png) | 花六枚币添炉，一炉两块糕，分两次售出 |
| [clip-33](reels/clip-33.mp4) | stealth / sweep | 6.77 | 0→1→2 | [F43](stills/clip-33.png) | [F162](stills/clip-33-play.png) | 踩进光里被送回原处，绕过扫光投出第二封信 |
| [clip-34](reels/clip-34.mp4) | pulse / switch | 6.90 | 1→2→3 | [F124](stills/clip-34.png) | [F99](stills/clip-34-play.png) | 敲错轨丢一格能量，接连四次精准补回 |
| [clip-35](reels/clip-35.mp4) | story / switch | 6.97 | 1→2 | [F161](stills/clip-35.png) | [F98](stills/clip-35-play.png) | 白羽纸条要反着读，敲错西窗后改口找金羽 |
| [clip-36](reels/clip-36.mp4) | sport / sweep | 7.00 | 0→1→2 | [F192](stills/clip-36.png) | [F146](stills/clip-36-play.png) | 绕过人墙先中右侧，再从左侧进球 |
| [clip-37](reels/clip-37.mp4) | deck / pulse | 4.93 | 1→2→3→4 | [F108](stills/clip-37.png) | [F41](stills/clip-37-play.png) | 森冠回三格能量，接潮鲸和星焰打出三连 |
| [clip-38](reels/clip-38.mp4) | quest / pulse | 6.37 | 0→1 | [F125](stills/clip-38.png) | [F83](stills/clip-38-play.png) | 选择学习双收术，起跳后施放，星果同收 |
| [clip-39](reels/clip-39.mp4) | idle / sweep | 5.37 | 3→4 | [F88](stills/clip-39.png) | [F75](stills/clip-39-play.png) | 建好第四座楼，花尽八枚币，下一批产出两颗晶 |
| [clip-40](reels/clip-40.mp4) | merge / pulse | 6.60 | 0→1→3→4 | [F109](stills/clip-40.png) | [F103](stills/clip-40-play.png) | 先收三颗梨，再连五颗蓝莓，一次拿两分 |
| [clip-41](reels/clip-41.mp4) | settle / sweep | 5.83 | 0→1→2→4 | [F148](stills/clip-41.png) | [F139](stills/clip-41-play.png) | 两栋住宅共享一个公园，入住人数从二变四 |
| [clip-42](reels/clip-42.mp4) | logic / switch | 5.30 | 1→2→3 | [F95](stills/clip-42.png) | [F55](stills/clip-42-play.png) | 从上门到二号，换下门折返到三号 |

### 接手时能改什么

| 片号 | 试按 | 实测结果 |
| --- | --- | --- |
| 31 | 同时按右和击球 | 回到右侧空当得分，错过接球时间会扣心 |
| 32 | 确认添炉 | 12 枚币付 6 枚，炉级升至 1 |
| 33 | 在信箱前确认 | 当场投递第二封 |
| 34 | 按左 | 接住左轨箭头，得到第二分 |
| 35 | 确认改口 | 用掉唯一机会，回到可重选窗口的局面 |
| 36 | 松开蓄力 | 第二球飞入左侧，继续按住则暂未起脚 |
| 37 | 向下，松开，确认 | 换牌改成加牌，保留原牌 |
| 38 | 按右，松开，确认 | 从双收术改为野炊，体力增加后出发 |
| 39 | 确认双产 | 花光 8 枚币，启动双倍生产 |
| 40 | 确认收果 | 五颗蓝莓同时入篮，分数从 1 到 3 |
| 41 | 确认放公园 | 两户同时受益，入住从 2 到 4 |
| 42 | 按右 | 踩二号，关上门、开下门 |

## 题材盘点与本季取舍

| 季 | 已有题材和转折 | 这季如何区别 |
| --- | --- | --- |
| 一 | 车、跳台、滑翔。临时变向、惯性、穿圈和摘星，多用指路和吐槽 | 球场改看落点。网球有一次被接住和一次打空当，足球用蓄力和两次不同落点讲清操作 |
| 二 | 巡灯、生存。路线绕行、撞岩、缺油、护盾和冲刺 | 月邮猫踩亮格会被送回上一处信箱。文案借投递的“退回”写猫，第二封要看它沿暗格穿过去 |
| 三 | 回弹、拍摄、收纳、战术、连线。漏拍、误配后补救和一步多得 | 新节奏关用错轨后四连回能。经营分别拍添炉、买双产、住宅共享公园。故事留出读纸条和改口的时间，卡牌和冒险各能换掉片中的决策 |

剧情选择、棋盘和连果之间的等待来自实打的松键时间。故事、节奏、网球和月邮猫分别保留一次可恢复失误。全片按正常速度连续采样，没有冻结画面、补写计分或添加说明层。球场看击球、落点、庆祝与失误，迷阵看门变色和编号切换，手机审片另列动作说明。

## 内部验收

1. **真实场景与来源**　控制器从公开快照生成方向和确认输入，生产场景计算结果并直接绘制。11414 个原局逻辑步，12 局都达到 5 分并胜利。每段至少两次输入变化，片内共 25 次分数变化。每条都有正分且可操作的指定接手点。详见 [metadata.json](reels/metadata.json)。
2. **逐帧核对**　以 60 Hz 推进，按 30 fps 采样，960 × 540，H.264、yuv420p、BT.709、faststart、无音轨。FFprobe 验全部帧时间戳，FFmpeg 全量解码。重新开局绘制并将两侧统一到 160 × 90 全范围亮度。2226 帧逐帧平均绝对误差最高 1.725／255，首帧封面最高 0.884，英雄帧最高 1.647，接手图最高 1.626。均低于 4。离线 Edge 实际播放并跳到每条片长的 64%，与重画帧比较全尺寸 RGB，平均绝对误差最高 5.886／255，低于 9。无外部请求。
3. **续打和重来**　调用项目原版 `../takeover.mjs`。全部 2226 帧都能还原到与原局完全相同的 `playing` 快照。每条从片首、英雄帧、指定接手点、播放器实测定位和片尾续打，60 次沿原输入通关并重开、复演至相同点位。
4. **改变决策后再通关**　每个推荐点分别立即操作及延迟 1 至 15 个逻辑步再操作，覆盖 0 至 0.25 秒。每次另开对照局，足球保持蓄力，其余松开。新输入均产生了上表的实际变化。随后丢开原轨迹，根据新局面重选后续操作，192 次均达到 5 分获胜。[checks.json](reels/checks.json) 的 `takeover` 记录接手与重来，`newRuns` 记录每次延迟、后续步数、输入摘要和结果。
5. **手机尺寸复审**　从编码后视频解出 48 帧组成 24 组动作前后图，按 320 × 180 检看两组动作及其反馈。每组中 RGB 通道平均差大于 24 的像素占比最少为 3.13%。该数字仅筛查近似静帧。选题含义另用真实事件和逐组画面核对。[mobile.json](mobile.json) 记录帧号与比例。
6. **交付大小**　12 个 MP4 合计 15183711 字节，12 张 JPG 封面合计 2892707 字节。另有 24 张 PNG 实机直出图。验证环境为 Node 24、Edge 159.0.4402.55、FFmpeg 8.1.1。

## 本地复验

在项目根目录执行。快速复验只需 Node，核查配方、文件哈希、整局轨迹、逐帧接手、对照输入与重开。完整复验需要本地 Edge、Playwright、FFmpeg、FFprobe，另重画全部帧、解码成片、真实定位和复跑 192 次新分支。

```powershell
node studio/highlights/season4/replay.mjs
node studio/highlights/season4/verify.mjs
```

需要重录时才执行以下命令，全部生成物位于本目录内。脚本使用本机 Playwright 安装，也可用 `PW` 环境变量指定本地路径。工作中间图放在本目录已忽略的 `.local/`。浏览器重绘和视频编码可能导致重录文件的字节与哈希变化，以同次校验和实机对比为准。

```powershell
node studio/highlights/season4/build.mjs
node studio/highlights/season4/verify.mjs --save
node studio/highlights/season4/board.mjs
node studio/highlights/season4/mobile.mjs
node studio/highlights/season4/replay.mjs
```

**验收边界**　仅内部程序输入和编辑审片。小尺寸图用于检查画面辨识度，未在真实手机上测触控和掉帧，未做真人吸引力或留存测试。仅验证独立影片、本地工作台配方和现有接手函数。未改共享索引、播放器、服务或前三季，发现页注册和页面入口由总控接入。
