# 造场出品 · 第十六季「这一步我想重选」

[本机接手回放](http://127.0.0.1:47361/studio/highlights/season16/replay.html?clip=clip-98) 可切换三条片，点「接手」先停住，点「重试这一刻」重选。下方可下载带原局操作的可编辑 HTML。这里用造场编辑部的按键脚本运行生产引擎。仅供内部演练，未登记到发现页，无真人反馈、真机测评或联机数据。

| 栏目与原局 | 接手帧 / 原局步 / 定位秒 | 这一手 | 只改一个决定 |
| --- | --- | --- | --- |
| [098 摘星小卖部](http://127.0.0.1:47361/studio/highlights/season16/replay.html?clip=clip-98) · 配队 | F40 / T416 / 1.35 | 已请到泡芙。右选青豆和泡芙，确认，往右跑。前两处点「行动」跳，后面吃果。2 星 2 果，交第二单。 | 换成左选栗宝和青豆。同样两跳只有 4 果，缺星失败。路线和跳力都变了，不代表老搭档一定会输。 |
| [099 松手研究所](http://127.0.0.1:47361/studio/highlights/season16/replay.html?clip=clip-99) · 停靠 | F82 / T212 / 2.75 | 已装满两颗浅贝。向左游约一秒，船下松手。圈内停足 48 步，两珠入库，扩到三格。 | 多按左半秒，只在圈内待了 32 步，补氧却没卸货。接着右游 33 步再松手，能回船卸货。 |
| [100 这招留着](http://127.0.0.1:47361/studio/highlights/season16/replay.html?clip=clip-100) · 用牌 | F65 / T138 / 2.183333… | 潮鲸已选中。按下再确认回收，能量补到三格。左选星焰，确认点灯，余两点光。 | 改按上再确认打出潮鲸。仍选星焰，但能量不够，自动回收，灯光留在 5/6。 |

F 从零计，30 fps。T 为 60 Hz 已执行步数，定位取画格中点。三个切入点到接手点之间都已有非空输入，接手后距第一键分别留出 42、42、46 步。#99 是编辑手选确认的玩法。配方锁定三个角色，无新增组队规则或手动接力。

## 交接与取证

- 接入沿用上一季。片库追加 `catalog.mjs` 的 `creators/posts` 与 `base: './season16/'`，接手表合入 `moments.mjs` 的 `moments`，总索引允许季号 16。内部 ID 为 `clip-98`、`clip-99`、`clip-100`。本目录没有改共享入口。
- `reels/` 有三组原生 1280×720 无声 H.264 + JPG 和 `metadata.json`。共 590 帧。见 `review.jpg` 的开场、交接、动作或反馈、收尾，以及 `contrast.jpg` 的六个实机终点。97 条既有原片中未检出相同 MP4 或相同完整按键序列。
- `takes.mjs` 保存两路编排，`timeline.json` 从开局记至剪出，`choices.json` 有交接前按键、两路后续按键、差异区间和原始状态摘要。每对只改一个连续输入区间。左、右、上、下、行动依次为 1、2、4、8、16，0 为松手。配方和来源见 `recipes/`、`recipes.json`、`origins.json`。
- `acceptance.json`、`precision.json` 核对完整轨迹、每帧接手后再走一步、解码画面与绘制亮度差。错误签名、空轨迹、错种子和纯等待接力点应被拒绝。`rejected.json` 保留 #98 初拍双键在触控模拟同时松开后到达时间变化的反例，正式接手后均能单指操作。#100 重编码时压缩文件哈希发生变化，源画面亮度摘要及全部状态未变，验收以最终文件为准。
- `hands.json` 记录 Chrome 390×844 触控模拟与 1366×845 键盘输入，暂停 550 ms 后用受控时钟逐步测试，两端共 12 条路径。`links.json` 保留可逆的原局操作片段。`editor.json` 记录三次真实本机下载、离线打开、改目标至 3、再下载并复开为 0/3，新版无继承的操作。#98 和 #100 的正式离线编辑器会额外绘制远景，见 `editor-clip-*.jpg`。离线与原片的接手和正反终点快照均一致，各自画面按对应渲染路径核验。

## 在项目根目录复验

```powershell
Set-Location -LiteralPath './studio/highlights/season16'
node verify.mjs --state-only
node verify.mjs
node episode.mjs
node board.mjs
node contrast.mjs
node original.mjs
node hands.mjs
node editor.mjs
```

第一项仅需 Node。完整检查使用本机 Chrome、ffmpeg 和 ffprobe，最后两项还需既有 47361 服务。登记后再运行 `node episode.mjs --registered` 与 `node verify.mjs --state-only` 检查主站配方路径。重新制片请只在单独的工作副本内依次运行 `node build.mjs --record`、`node verify.mjs --record`、`node episode.mjs --write`，再为 board、contrast、hands、editor 加 `--record` 生成新凭据。常规验收不带写入开关。
