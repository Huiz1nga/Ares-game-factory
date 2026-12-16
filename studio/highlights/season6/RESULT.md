# 造场出品 · 第六季

六条横屏原生实机，使用既有栏目。交付范围为第 53 到 58 条。与「换我选」配套的两组对照在 `../branches3/`。全部来自内部自动按键回放，无真人数据、配乐或外部画面。

`catalog.mjs` 导出 creators 和 posts。沿用已有栏目，creators 为空。发现页根目录下的资源基址为 `./season6/`。首帧 JPG、静音 MP4 都在 `reels/`，整局按键在 `timeline.json`，原始三选在 `recipes.json`，分角色出处在 `origins.json`。如需单独消费，`manifest.mjs` 提供 season、clips、manifest 和 cuts。每个 clips 条目附有转折图、接手提示、定点帧和秒数。

## 选片

F 由片首第 0 帧开始，T 由开局第 0 个逻辑步开始。每秒 60 步，每 2 步取 1 帧。进度定位用 handoff.seek 取帧中点，精确重放用 handoff.frame。

|片号|规则来源|入镜 T|转折 F|接手 F / T|看点与接法|
|---|---|---|---|---|---|
|53|dispatch.sweep|168–540|16|33 / 234|双艇送到东港，选中西港按派艇，再向右给云桥派另一艘。|
|54|dispatch.switch|422–892|23|122 / 666|礼盒先发一单，果园满仓等纸。按 ↓ 把果园的艇调去装箱。|
|55|@dispatch.pulse · 作者改编|602–1018|161|103 / 808|多派一艘反而挤掉一颗心。在起风前按 →、↓ 给云桥腾位，能多得一分。|
|56|deduce.switch|612–890|117|94 / 800|月扣的两道纹对不上照片。核对云顶的四道纹星扣。|
|57|@deduce.pulse · 作者改编|326–648|137|115 / 556|茶山经月湾、竹里回到茶山。核对最后一段海线。|
|58|@deduce.sweep · 作者改编|284–564|117|94 / 472|站钟快五分钟。核对星街的车，08:05 发，08:40 到。|

- 三个普通选项均由工作台当前规则判定通过。带 @ 的三项均使用工作台的主动改编入口，第一项仍需有同引擎的通过依据。改编项用「作者改编」话题和 manifest.note 标明。原始依据单列为 baseRule，改编玩法本身没有原作证据。两条推理片共用同一份玩法档案，三项组合各不相同。
- 每条固定三个候选键，普通难度、种子 42、目标 5。画面与手感选自原始手工档案。由 decorate(createScene,false) 保持原生画面，不另加远景。按键脚本只读取快照并逐步操作。第 55 条刻意多派一艇，保留掉心。推理片增加两次按键之间的等待，每片从头到尾保持同一题面。
- `contact.jpg` 横向对照开场、转折、接手。`mobile-1.jpg` 是从 MP4 解码出的 12 组动作前后图，按 320 × 180 审片。`stills/` 保留转折和接手的原生截图。

## 调度定向重录

本轮用生产模块 `production/forge/dispatch/index.mjs` 的 SHA-256 `5848718919bc407166791e3173acfa7841d5b10267d89e36eaea7e1527c2ef45` 重录第 53–55 条及第 54 条两路分岔。保留原按键、来源、帧号和接手点。第 55 条画面内容未变，重录后 MP4 同哈希。第 54 条的双果冷箱只能停一艘艇，分岔现在是顺利发货和冷箱拥堵。对照图见 `../branches3/compare-1.jpg`。

`preserved.json` 从更新前备份取得基准值。对照 21 份文件，其中有第 56–58 条所有原始媒体、定点截图、第 57 条分岔媒体、全季配方、文案和时间轴。另核对保留条目的生产记录、分岔输入和第二集正式 MP4。旧版保留在本机 `.local/cuts-before/`，共 69 份，附 sha256.json。旧版不参与站内运行。此次离线页面验收的 16 张小屏实测截图保留在 `capture-RerenderP/`，可按 start、scored、choice、takeover 检查预览、得分、分岔与定点接手。

```powershell
node studio/highlights/season6/refresh.mjs
node studio/highlights/season6/refresh.mjs --check
node studio/highlights/season6/refresh.mjs --record
```

这三条命令依次为哈希和轨迹复验、增加媒体及实际已合入页面的离线复验、仅重录调度后执行全套验证。依赖本机 `.local/directors2/造场-别被第一眼骗了.mp4` 用于第二集保护校验。只有定向采集的生产源码最近两分钟无修改才启动重录，结束时再核对源码。临时工作目录在本目录内，脚本退出即清理。保留推理素材时使用 refresh，避免调用全季重录。

## 全季复验

在仓库根目录运行。默认仅读取交付文件。重录会更新本目录成片、证据与审片图，之后需复验分岔。

```powershell
node studio/highlights/season6/rebuild.mjs
node studio/highlights/season6/rebuild.mjs --media
node studio/highlights/season6/rebuild.mjs --record
```

媒体复验和重建使用 Node、Playwright、Edge、ffmpeg 与 ffprobe。可通过 PW 指定本机 Playwright 模块路径。临时画布和浏览器工作区放在 `.local/highlights-s6/`。采用 1280 × 720、H.264、30 fps、BT.709、静音。六段 MP4 共 7,093,978 字节。

`acceptance.json` 汇总 1,075 帧接手核对、9 次片内得分、30 处续打及重置、96 次延迟操作后续打获胜。媒体对照在 `reels/checks.json`，逐帧用 160 × 90 亮度采样核对，定点再对照浏览器解码颜色与游戏画布。所有结论限于本季精选轨迹。站内页面触控复验与限制见 `../branches3/RESULT.md`。
