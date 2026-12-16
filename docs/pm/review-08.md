# 第八轮独立验收 · 百科随机搭三款

**建议交付内部演练。** 2026-12-14 北京时间 20:50:04–20:50:35，两次独立随机均能在三项锁定下试玩、改版、保存、重开并带走指定版本。四对下载件全部匹配，四个 HTML 断网通关后都能重玩得分。此路径未见 P0 或 P1 阻塞。两次抽样只覆盖航线和方格，不代表全库任意三款、其他玩法或真人完成率。

## 桌面和手机分别随机一次

从[本机首页](http://127.0.0.1:47361/)点“翻翻游戏百科” → “随机搭三款” → 指定角色点一次“换一款” → “采用这组” → 融合预览 → 开始试玩。没有固定种子、检索手选、全部重抽或补写需求。两个隔离 Edge 159 会话，手机为触控模拟。

| 会话 | 换掉一张，保留两张 | 采用后的效果 |
|---|---|---|
| 桌面 1440 × 980 | 玩法从 MOLE 换到 FPV LOGIC，保留《沉没意志》和《柯尔特峡谷》 | 方格转航线，霓虹保留。同一手感的说明从步数 18 → 15 改成慢行 5.1 → 3.2 秒。开局实测慢行参数 3,200 毫秒。 |
| 手机 390 × 844 | 手感从《几何冲刺》换到《同步音律喵赛克》，保留《黑纱掠袭》和 A Place for Every Potion | 薄荷方格保留，零重试切换到明快节奏。实际可重试两次，初版开局 15 步，目标改为 3 后开局 11 步。 |

桌面 [抽出](tools/review08-desktop-draw.jpg) · [换玩法](tools/review08-desktop-swap.jpg) · [预览](tools/review08-desktop-preview.jpg) · [首版得分](tools/review08-desktop-first.jpg) · [改版得分](tools/review08-desktop-second.jpg) · [重开版本记录](tools/review08-desktop-versions.jpg) · [改版断网通关](tools/review08-desktop-win.jpg)

手机 [抽出](tools/review08-phone-draw.jpg) · [换手感](tools/review08-phone-swap.jpg) · [预览](tools/review08-phone-preview.jpg) · [首版得分](tools/review08-phone-first.jpg) · [改版得分](tools/review08-phone-second.jpg) · [重开版本记录](tools/review08-phone-versions.jpg) · [改版断网通关](tools/review08-phone-win.jpg)

## 锁定、两版与导出

两次采用后，页面和设计单均为换后那三项，优先级均为 `must`。面板禁用另外三种配色及舒缓，目标数和失误处理可选。首版先得 1 分，再分别下载试玩和设计单。仅将目标 **5 → 3**，点“用新版重玩”，再次得分后保存并下载。两个会话都从“我的作品”重开第 2 版，再切回第 1 版。两次切回后重新下载的 HTML 和 JSON 都与各自初版逐字节一致。

| 版本 | 下载原名主干，后缀分别为 .html 和 .json | 存证副本 | 断网胜局 → 重开 → 再得分 |
|---|---|---|---|
| 桌面 1 | 造场-极光航道-2aa17029 | [试玩](tools/review08-desktop-v1.html) · [设计单](tools/review08-desktop-v1.json) | 5/5 → 0/5 → 1/5 |
| 桌面 2 | 造场-极光航道-dd2a8b5b | [试玩](tools/review08-desktop-v2.html) · [设计单](tools/review08-desktop-v2.json) | 3/3 → 0/3 → 1/3 |
| 手机 1 | 造场-花影迷宫-9a58df27 | [试玩](tools/review08-phone-v1.html) · [设计单](tools/review08-phone-v1.json) | 5/5 → 0/5 → 1/5 |
| 手机 2 | 造场-花影迷宫-01bc0a90 | [试玩](tools/review08-phone-v2.html) · [设计单](tools/review08-phone-v2.json) | 3/3 → 0/3 → 1/3 |

四份设计单通过 `edition --atlas`，`build` 的四份重建件与实下载 HTML 逐字节相同。断网实玩只计四份下载件，按核验器给出的动作点击或触控，航线等待实际穿环。逐份比对工作台、JSON、离线挂载状态的玩法及参数，均一致。真人证据均为 false。

## 遗留与封存条件

- **P2 · 总控与导出维护者**。本次工作台显示“逐风航线”和“方格拾光”，下载名与离线页显示“极光航道”和“花影迷宫”。文件同版可用摘要配对，跨页面认名仍有风险。总控正在调整，封存前对照工作台、下载名与离线页，确保同名或明确显示对应关系。后续修改未在本报告验收。
- **封存边界**。工作区 HEAD `70fe513`，带并行修改。实收文件 SHA-256 前十位为 `studio/studio.mjs 301553fee1`、`studio/mixer/index.mjs f137856906`、`studio/mixer/selection.mjs 43393ae51e`、`lab/export.mjs 66dc03bab9`。本次监测到引导及能力库独立页文件变化，两者不在本路径的已记录响应中。拦截外网和封面代理，不评封面与真机效果。未测部分交付和指定首抽。

[浏览器记录](tools/review08-run.json) 的 `diff` 比较整卡文案，桌面含随玩法重算的手感说明。按作品与标签核对，仅玩法卡换源。[只读复核](tools/review08-verify.mjs) 在根目录执行 `node docs/pm/tools/review08-verify.mjs`，检查四对文件、版本状态、离线结果与 14 张截图。若另开批次，设置独立前缀 `$env:PM08_LABEL = 'review08-' + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()` 后执行 [实测脚本](tools/review08-live.mjs) `node docs/pm/tools/review08-live.mjs`，需本机服务、Edge 与 Playwright，结果将重新随机。
