# 只换一款 · 造场出品

第 11 轮 F、G 批，基线 `1f2755b`。用 Edge 直接打开 [本地放映室](index.html)，无需启动服务。9 组同步对照，18 条静音 MP4，18 张同秒海报，18 份离线试玩 HTML 和配方 JSON。单侧依序播放约 45.83 秒。

[桌面截图](desktop.jpg) · [手机尺寸截图](mobile.jpg) · [角色证据、按键和导出清单](replays.json) · [逐帧校验](checks.json) · [放映室校验](gallery-checks.json)

## 从样片继续创作

在项目本机站点打开 `/studio/highlights/tasting/`。每组上方有返回发现页的入口，两条实机各自提供「用这版创作」。例如 [08 飞行](index.html#taste-08) 的 A 和 B 分别打开 `/studio/forge/?sample=t08a` 与 `/studio/forge/?sample=t08b`。工作台会在新的标签页载入完整配方。改完可点「存配方」，独立试作存于本标签页。直接双击 HTML 时保留试玩、原片、下载配方，隐藏依赖站点的链接。

[站点桌面截图](create-desktop.jpg) · [站点手机尺寸截图](create-mobile.jpg) · [白名单](launch.mjs) · [字幕时间表](captions.mjs) · [配置复验](config-checks.json) · [工作台带入检查](launch-checks.json)

- `launch.mjs` 仅导出纯数据 `samples`，类型为 Map，取值为 `{version:1,ids,options}`，短码从 `t01a` 至 `t09b`。18 版均保留原始三个键和原序。所有视频、原配方及离线游戏保持原样。
- `captions.mjs` 以短码索引逐段字幕，条目为 `[显示帧号,文本]`。每句最长 14 字。两条视频分别按自己的动作和反馈写字幕，拖动回放时也会随帧更新。署名统一为「造场出品」。
- `check-config.mjs` 以原 `replays.json` 为基准，核对原始三个 ID、角色次序、每项候选、原始选项和工作台实际结果。仅比较精确配置，忽略说明文案和导出代码的变化。当前 18 版一致，漂移清单为空。若后续出现差异，`drift` 按短码列出字段、原值和现值，脚本返回非零。重新生成放映室时对变化项保留原片与原配方并标记，暂停该版创作链接。不自动换参考。
- `check-launch.mjs` 在隔离的 Edge 中以离线路由读取项目实际网页和脚本，不启动服务。拦截访问时仅将封面索引置空，避免载入外部画面。逐条点击「用这版创作」，核对三个显示标题、导出的 ID 和实际参数。各自预置 25 个版本、当前选择第 13 版和后方 12 个恢复版本。编辑路线编号、刷新、再导出、撤销，核对原工作台和改版存储。另用两个空白浏览器上下文和 320、390、768、1024、1280 五种视口检查入口。
- 首次接入的 [历史截断记录](history-before.json) 显示，主工作台已有 25 版时直接载入样片会只剩 13 个原版本和新样片。工作台改用独立会话后，18 版全部保住了主历史。第二次的 [返回路径记录](return-before.json) 保留了两个同路径返回时仍显示样片的复现案例。最新验证见 [工作台带入检查](launch-checks.json)。

### 当前复验结果

正式工作台 18 版均按原序带入，独立会话修改、刷新、撤销全部通过，主历史和恢复位置均未改变。放映室与发现页往返、三种非白名单请求、两个空白存储用例也都通过。

**尚有一项跨目录复验未通过。** 工作台内的「回到我的工作台」指向当前同一路径。Edge 在 `t01a`、`t08b` 上点击后仍保留样片的 `history.state`，显示种子 42。隔离测试中原稿第 13 版的种子为 112，主历史完整。此项记录在 `launch-checks.json` 的 `returnRisks`，因此完整入口验收会以非零状态退出。工作台接收端修复后可先运行 `node studio/highlights/tasting/check-launch.mjs --smoke` 核对这两例，再全量复验。放映室均直接打开正式工作台，无额外编辑页。

## 先看哪一组

所有组合均为普通难度，种子 42，目标 5 分。每对同一引擎、从开局第 0 帧录制。画面组与手感组共用墙钟按键。玩法组的变体从开局生效，两边分别按各自规则操作。海报帧号从 0 开始。

| 组 | 只换的参考 | 时长 / 海报帧 | 直接可见的变化 |
|---|---|---|---|
| [01 夜路](index.html#taste-01) | 画面 · 星露谷物语 → 潜水员戴夫 | 4.83 秒 / 91 | 同一条像素夜路，车身与路灯从暖橙转冷蓝。仅 `grade` 改变。 |
| [02 跳台](index.html#taste-02) | 画面 · 骰子地下城 → 吞食鱼 2 | 4.40 秒 / 77 | 暖纸纤维变成水光、气泡。四次落点和得分时刻完全一致。 |
| [03 滑翔](index.html#taste-03) | 画面 · 盒子面包坊 → 三伏 | 5.00 秒 / 119 | 漫画网点、放射线换成旧片颗粒和暗角，第二次穿环发生在同一刻。 |
| [04 追逐](index.html#taste-04) | 画面 · 孤岛惊魂 4 → 甜甜圈都市 | 4.50 秒 / 108 | 冷色极光与糖霜飘心，猫和影兽走位一致。 |
| [05 巡灯](index.html#taste-05) | 画面 · 幽灵行者 → 英灵神殿 | 6.67 秒 / 156 | 同一条补给路线，霓虹城换成雪山。仅 `world` 改变，未加取色和画法。 |
| [06 球场](index.html#taste-06) | 玩法 · FC 26 → TOPSPIN 2K25 | 8.13 秒 / 67 | 一个瞄准蓄力后松开，一个跑位看绿圈回击。片尾均为 2 分。 |
| [07 建城](index.html#taste-07) | 玩法 · 城市：天际线 → 帝国时代 II 决定版 | 4.23 秒 / 111 | 水塔、住宅、公园带来 4 人入住，风塔和矿场带动 3 间工坊开工。 |
| [08 飞行](index.html#taste-08) | 手感 · 超级舞动瓦力欧制造 → 超越光速 | 4.03 秒 / 111 | 4 秒同键输入，一边过两环，一边漏掉首环。响应与游戏时钟均变。 |
| [09 闪避](index.html#taste-09) | 手感 · 传说法师 2 → 侠盗猎车手 V | 4.03 秒 / 93 | 同速同键，转身方向一度相反。第二次闪避只有 A 生效。 |

01–04 每一侧都从本地 `library/photometry` 取一张商店截图已测得的三色、亮度、饱和度指标、对比度和色温。每项均核对来源、摘要和测量数。画法独立取自画风线索，按工作台原始 `finish.mjs` 绘制。02–04 改变取色与画法，保持世界不变。页面仅显示色块与本局实机，未放入商用画面、角色或剧情。未联网重新采样或核实商店网页。

## 证据和接入

- [manifest.mjs](manifest.mjs) 导出 `tastings`。每项有 `id, kind, index, title, effect, frames, posterFrame, a, b`。`index` 是改动位，0 玩法、1 画面、2 手感。两侧有 `label, ids, options, video, poster, game, recipe`。路径相对本模块，用 `new URL(side.video, manifestURL)` 解析。原始工作台入参为 `{version:1, ids:side.ids, options:side.options}`。
- 18 组入参全部固定三个原始候选键。每份配方三个 ID 不同，检查仅一个参考位不同，并限制生成配置的差异字段。54 个角色位核对实际候选、工作台 `proof` 和资料库独立 `assess`，均为 `pass`，无自选、待确认或缺项。下载文件由 `assemble` 原样导出，允许省略默认档案项，14 个推断项在压缩导出后仍显式保留。回读核对所有配置与候选。
- [replays.json](replays.json) 的 `pairs[].takes` 顺序为 A、B。每侧保存导出配方、证据、每步状态序列的摘要、输入和比分变化。`video.runs` 是墙钟按键区间，`video.rates` 是游戏时钟区间，`video.logical` 是实际送到引擎的按键区间。均为 `[值,持续步数]`，左右上下空格位值为 1、2、4、8、16。第 F 帧为 2F 个墙钟步之后的原始画布，每步 1/60 秒。第 0 帧还没有输入。时长包含片尾帧的 1/30 秒显示区间。按键与分数显示在放映室，MP4 保留完整原始画布。
- 06、07 的 `solution` 保存完整通关轨迹，`crossed` 保存交换输入后的结果。两种球场分别在 1125、1246 步达标，互换按键均以零分落败。两种建城分别在 257、452 步达标，交换输入并在较短序列结束后松键至 452 步，两边仍在进行，分别 4、1 分。短片只放前段，每条片尾均可继续游戏。放映室的「试玩」打开独立导出文件并从开局开始。
- 08 的 `clockRate` 分别为 1.12、0.82，240 个墙钟步对应 268、196 个逻辑步，含响应差异。09 两边均为 1 倍且 240 个逻辑步逐步同键，0.80 秒时横向速度为 −94.82 和 +90.60，第二次按闪避前冷却分别为 0 和 0.24 秒。数值只描述造场本局。
- [build.mjs](build.mjs) 离线打开每侧独立 HTML，用固定墙钟和键盘事件驱动实际工作台播放器，按 30 fps 读取 960×540 画布。无跳段、拼接、调速、共享画面或后期调色。两边在页面上均以 1 倍速播放。若解码堵塞使时差超过两帧，播放器会暂停回到共同帧。
- [verify.mjs](verify.mjs) 用保留按键经工作台时钟重演，再从独立场景模块重绘全部 2,750 帧，逐帧与解码画面做 160×90 RGB 面积平均比较。最大单帧平均绝对通道误差小于 4/255。另查时间戳、时长、海报帧、颜色差异、H.264 启播与双路定位。取色组额外比较同一时刻保留画法去掉取色、再去掉画法的差异，检查两者均实际参与绘制。两种检查图均不进入成片。

## 复验

在项目根目录使用 Node 24、FFmpeg / ffprobe、Edge 及 Playwright。需要替换本地依赖位置时设置环境变量 `PW` 指向 Playwright 模块。以下命令不改成品。

```powershell
node studio/highlights/tasting/check-config.mjs
node --test studio/highlights/tasting/test.mjs studio/highlights/tasting/test-config.mjs
node studio/highlights/tasting/check-launch.mjs
node studio/highlights/tasting/replay.mjs
node studio/highlights/tasting/verify.mjs
node studio/highlights/tasting/check-gallery.mjs
```

若只更新工作台接入，先运行配置复验和测试。只有原始视频需要重制时才运行以下两条录制和画面检查命令。首行可追加组号如 `taste-08`，只重录该组并先核对其余组。只有生成和带 `--save` 的检查命令会更新本目录产物。

```powershell
node studio/highlights/tasting/build.mjs
node studio/highlights/tasting/verify.mjs --save
```

刷新放映室和接入报告时，以下命令不会重录视频。日常配置检查只需第一条。`--links-only` 可仅检查样片链接及布局。

```powershell
node studio/highlights/tasting/check-config.mjs --save
node studio/highlights/tasting/gallery.mjs --save
node studio/highlights/tasting/check-launch.mjs --links-only --save
node studio/highlights/tasting/check-launch.mjs --save
node studio/highlights/tasting/check-gallery.mjs --save
```

仅限内部脚本演练。桌面 1280×1024、手机尺寸 390×844 均为 Edge 离线检查。未测物理手机、实际玩家体验或其他浏览器。独立放映室可直接打开，未修改工作台、发现页或既有录制。
