# 第七轮独立验收 · 首抽三款能否直接做成一局

**从“开始创作”能走完，前提是选中新增的简化项。** 直接锁定三个原标签仍停在需求核对。三项简化选择中，第一项开启方格玩法，第二项改变配色，第三项与默认节奏相同。新用户可能在百科详情先选错项。

取[原抽签](evidence/phase4c/draw.json) `b96c0e15fc0c` 的 `all` 三款，未用 `guided`，未重抽。原记录三个时刻 ID 均为空，以下原标签按本次 `library/transfer.mjs` 返回的 `basis` 确定。与[上轮另一次独立抽样](review-06.md)分开。仅内部合成操作，无真人任务完成率证据。

## 首次操作和发现路径

从[本机首页](http://127.0.0.1:47361/)进入“开始创作”，不写文字，不选分类，不开筛选。点“添加游戏参考”，依次用完整标题搜索。前两款各一条结果并自动展开。《无人》有五条，2024 年对应作品排第一，需自行展开。桌面 1440 × 980 将三项都选为“必须”，390 × 844 触控模拟另起空白会话选“想要”。不添加快捷条件，继续挑细节 → 核对需求 → 带入创作室 → 对照参考的影响 → 逐项预览移除并取消 → 核对设计单 → 确认带入工作台 → 开始试玩。

| 作品和原标签 | 新增选项 | 实测贡献 |
|---|---|---|
| 《罪业烙印》探索 | 把探索简化为方格寻路 | 去掉后没有核心动作，不能开局。实际在固定格子中绕开裂石、收集晶石。 |
| 《Our Life: Now & Forever》治愈系 | 把温馨氛围转成柔和薄荷色 | 去掉后配色从薄荷回到暮色。只取色彩，不引入原作角色或场景。 |
| 《无人》步行模拟 | 提取从容行进的节奏 | 去掉后仍是舒缓。设为“必须”会禁用改版的明快选项，“想要”允许调整。不能把默认值再算作一次手感变化。 |

- **引导可找到。** 三款展开后简化项均排第一，六次选择控件都在当时可见区域内。原标签也同时可点。对照组全部锁定“探索、治愈系、步行模拟”，预览列出三项缺口，无试玩按钮，下载的设计单未通过 `edition`。页面要求去掉原标签，没有提供对应替代项的直接入口。[桌面展开](tools/review07-flow-desktop-before-0.jpg) · [手机首屏](tools/review07-flow-phone-home.jpg) · [手机《无人》](tools/review07-flow-phone-before-2.jpg) · [原标签阻断](tools/review07-flow-raw-preview.jpg)
- **百科较难发现。** 另从首页进“翻翻游戏百科”，点开三款详情。桌面和手机共六次原标签按钮都直接可见，六次简化项的选择控件都在弹窗当前可见区下方。手机《罪业烙印》原标签距视口顶 559 像素，可试玩选项的按钮在 1,080 像素处，正文可见区到 783 像素。需滚动弹窗。此处只测到发现选项，未宣称从百科完成交付。[桌面详情](tools/review07-desktop-library-detail-0.jpg) · [手机详情](tools/review07-phone-library-detail-0.jpg)
- **确认前的差异提示不够近。** 引导和对照页有“与默认值相同”的说明。手机确认弹窗初始位置只展示前两款的内容，第三款结论在下方，确认按钮已经可点。[桌面确认](tools/review07-flow-desktop-confirm.jpg) · [手机确认](tools/review07-flow-phone-confirm.jpg) · [手机完整核对页](tools/review07-flow-phone-review.jpg)

## 改一项、带走和复玩

唯一手动变更为目标晶石 **5 → 3**，相应起始步数由 18 变 14。两版均为薄荷、舒缓、可重试两次。保存第 2 版后从“我的作品”重开目标为 3，切回首版再下载与初版完全一致。桌面和手机的优先级及可改范围不同，当前相同设置产生的 HTML 一致。

| 版本 | 桌面实下载 | 手机模拟实下载 | HTML 摘要前八位 |
|---|---|---|---|
| 初版 | [试玩](tools/review07-flow-desktop-v1.html) · [设计单](tools/review07-flow-desktop-v1.json) | [试玩](tools/review07-flow-phone-v1.html) · [设计单](tools/review07-flow-phone-v1.json) | `846912d4` |
| 改版 | [试玩](tools/review07-flow-desktop-v2.html) · [设计单](tools/review07-flow-desktop-v2.json) | [试玩](tools/review07-flow-phone-v2.html) · [设计单](tools/review07-flow-phone-v2.json) | `d9f2334c` |

四份设计单均经 `edition` 核验，`build` 重建文件均与对应下载件逐字节一致。四份下载与四份重建分别在独立、断网的浏览器环境中按核验器胜局路线点击方向键或触控按钮。八次均收齐晶石，再开一局，向上两步重新拾取一颗。可手动复现改版，向上四次、向右四次、向下两次。初版再向下两次、向左两次。

[桌面试玩](tools/review07-flow-desktop-play.jpg) · [手机试玩](tools/review07-flow-phone-play.jpg) · [桌面重建通关](tools/review07-flow-desktop-rebuilt-win.jpg) · [手机重建通关](tools/review07-flow-phone-rebuilt-win.jpg) · [手机断网复玩](tools/review07-flow-phone-download-replay.jpg)

## 修正归属

| 优先级 | 交给谁 | 修正和验收 |
|---|---|---|
| P1 | 总控负责百科详情，引导组负责选项提示 | 把可玩项移到设计标签前，原标签旁显示对应简化选项。选错后提供“改用方格寻路”等明确操作，保留原稿及优先级，由作者确认。两种尺寸下三款都能在详情首屏看到可玩入口。 |
| P1 | 融合对照组 | 确认按钮附近常显“开启玩法 1 项、改变参数 1 项、与默认一致 1 项”，并说明锁定舒缓会限制后续改版。手机无需滚动到第三行即可读到。 |
| P2 | 总控协调创作室与离线导出维护者 | 工作台标题为“方格拾光”，下载文件和离线页标题为“花影迷宫”。统一显示名称或在下载按钮旁说明对应文件名，保留版本摘要。 |

## 证据和复验

2026-12-14 北京时间 20:19–20:20，工作区 HEAD `70fe513`，包含并行工作。浏览器收到的 SHA-256 前十位为 `transfer.mjs aedc3ce6b6`、`intake.mjs 655b44fe92`、`studio.mjs 78d171c3a2`、`planner/editor.mjs 208d38c5cd`。两批监测文件各自起止一致。本次没有改应用。手机为 Edge 159 尺寸及触控模拟，选择器使用自动化选择。已拦截外网与百科封面代理请求，不评价真实手机和真人发现率。

[百科测量](tools/review07-live.json)仅采用 `desktop-library`、`phone-library`。首批引导脚本误收起已经自动展开的单条结果，已纠正该操作，旧超时不计产品故障。[引导及交付取证](tools/review07-run.json)含原标签对照和两条完整路径。[核验记录](tools/review07-verified.json) · [核验脚本](tools/review07-verify.mjs) · [本机实测脚本](tools/review07-live.mjs)

从项目根目录执行第一条可只读检查已留文件。重新走页面才需后两条，要求本机 47361 服务、Edge、Playwright。新批次用独立文件名前缀，避免覆盖旧记录。

```powershell
node docs/pm/tools/review07-verify.mjs
$env:PM07_LABEL = 'review07-' + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
node docs/pm/tools/review07-live.mjs
```
