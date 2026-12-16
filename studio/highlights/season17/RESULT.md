# 造场出品 · 第十七季「下一步才知道」

[本机回放](http://127.0.0.1:47361/studio/highlights/season17/replay.html?clip=clip-101) 可切换本季三段。接手先暂停，点「重试这一刻」能换个决定。下载可编辑版后用浏览器打开，原目标保留接手点，改目标会重新开局。仅供内部演练。片库已由总控登记，本目录不修改公共入口。

| 栏目、实录 | 接手帧 / 原局步 / 定位秒 | 从这一步开始 | 只换一处按法 |
| --- | --- | --- | --- |
| [101 灯油报销处](http://127.0.0.1:47361/studio/highlights/season17/replay.html?clip=clip-101) · 雪驿送信 | F44 / T270 / 1.4833 | 右选「暖小砚的翅」，确认两次。到雪驿右选「小砚引航」，确认预览「两盏灯，一条船」，余油 1。 | 先左选「暖阿柚的手」，其余相同。预览「灯油不够，船停了」，缺油 1。两边片尾都为 4/5，再确认收下结局才分别为 5/5 送达和 4/5 失败。 |
| [102 就差这格](http://127.0.0.1:47361/studio/highlights/season17/replay.html?clip=clip-102) · 水墨守芽 | F131 / T390 / 4.3833 | 左移一格再确认。新灯保住门口，下方的旧灯再亮一次，进度 1→3，剩一心。 | 右移一格再确认。两格都能布灯，右边离家门太远，影兽先到，进度 1，最后一心耗尽。 |
| [103 先别按快门](http://127.0.0.1:47361/studio/highlights/season17/replay.html?clip=clip-103) · 夜城连星 | F100 / T300 / 3.35 | 刚才跳过三号拍了四号。按右到金色三号，亮绿环再拍，三号点亮，剩 5 次。 | 等时往左，拍到四号，顺序仍错，只亮两颗星，剩 4 次。 |

交接使用帧中点，F 从 0 计，T 为从开局执行的 60 Hz 步数。主片 1280×720、30 fps、H.264、无声，依次为 213、208、176 帧。海报是首个采样帧。三个接手点到第一键分别留了 46、42、44 步。实际分歧在 T317–320、T433–436、T345–390。

## 登记与复核

- 片库沿用第十六季契约，追加本目录 `catalog.mjs`、`base: './season17/'` 与 `moments.mjs` 的 Map，总索引放行季号 17。片源见 `manifest.mjs`、`timeline.json`、`reels/metadata.json`、`reels/`、`stills/`。没有修改公共入口。
- `recipes.json`、`recipes/` 和 `origins.json` 锁定配方、模块与文件摘要。101 和 102 使用正式推荐。103 由编辑手选生产玩法 `~aim.pulse`，已标注作者改编。该规则不能归为参考作品自带的玩法。
- `takes.mjs` 与 `choices.json` 保留交接前、正反两路按键和结果。每段为按键位和持续步数，左、右、上、下、行动分别为 1、2、4、8、16，松开为 0。交接前片中已有 T247、T241、T130 和 T219 的有效确认或拍摄。移除片内交接前按键后进度分别从 3/1/2 变成 2/0/1，伪接力点被拒绝，见 `pad.json`。
- 原生逐帧接手并再走一步共 597 帧。见 `acceptance.json`、`precision.json`。103 的 Chrome 和 Node 全程比较中有 3 个星点横坐标差值，最大约 1.14×10⁻¹³，接手和两路终点状态哈希相同。另两条全程一致。错误签名、空轨迹、纯等待和换种子均有拒绝测试。
- `review.jpg` 按行展示视频首帧、交接、反馈和收尾，`panel.jpg` 展示两路过程，`contrast.jpg` 核对六个终点。Chrome 原速静音放完再循环，三条均回到 0 或 1 帧继续播放，见 `loop.json`。片尾直接回到上一个决定，未补帧。浏览器回调采样不用于判断掉帧率。
- `hands.json` 与 `mobile-clip-*.jpg` 对应 390×844 触控模拟和 1366×845 桌面键盘，检查接手暂停、换路重试与 12 条结果。101 还实际收下两个结局。`links.json` 记录接力编码，`editor.json` 记录三次下载 HTML、离线接手、改目标至 3、另存并复开为 0/3。101、102 的成片、接手和离线编辑器均使用工作台远景，见 `editor-clip-*.jpg`。两路状态与首次实录相同。
- 造场编辑按键实录和本地自动检查，手柄读数为标准按钮与轴模拟。未在实体手机或手柄上试用，没有真人反馈或审美评价。

## 复验

```powershell
Set-Location -LiteralPath './studio/highlights/season17'
node verify.mjs --state-only
node pad.mjs
node episode.mjs
node verify.mjs
node board.mjs
node panel.mjs
node contrast.mjs
node hands.mjs
node editor.mjs
node loop.mjs
node alignment.mjs
```

前两项只依赖 Node。完整验证使用已有 Chrome、ffmpeg、ffprobe，hands、editor、loop 需要本机 47361 服务。登记后执行 `node episode.mjs --registered` 和 `node verify.mjs --state-only`。需重建时请在独立工作副本执行 `node build.mjs --record`、`node verify.mjs --record`、`node episode.mjs --write`，board、panel、contrast、pad、hands、editor、loop 加 `--record` 重新取证。常规复验无需写入参数。

## 第十八轮第二次验收 · 工作台与实录同景

重录前把全季 59 个文件复制到 `.local/18-8/season17-before/`，再从该备份还原到 `.local/18-8/restore-proof/`。原目录、备份及试恢复目录逐文件 SHA-256 相同，清单保存在 `.local/18-8/sha256-before.json`。重录后 `alignment.json` 对照原清单锁定 14 个文件，含文案、命名、原配方、按键、时间线、接手和两路状态。仅更新回放页已失效的远景差异说明。

- 旧独立回放省略了工作台的远景。现在使用 `decorate(createScene,true)`，和工作台一样按 960×540 原生画布绘制后等比输出 1280×720。101 保留雪山天文台，102 保留水墨梯田，103 同路径重录，原场景没有额外远景。三条的 MP4、首帧 JPG、原图、录制收据和验收图已更新。
- `build.mjs` 在每个采样时刻同时推进工作台场景和正式可编辑 HTML 中的场景模块。编码前比较完整 RGBA，213 + 208 + 176 帧全部逐像素一致。`pixels.json` 记录绘制层文件散列及各片首帧、交接、精彩、末帧原生像素散列。T270、T390、T300 再与本机回放的触控、键盘及实际下载 HTML 的交接画布分别核对，散列全相同。
- `alignment.jpg` 左列为 MP4 解码接手帧，右列为离线模块同帧 JPG。两种压缩图的 8 位 RGB 平均通道绝对差依次为 5.91、5.27、5.16。压缩后的图像不要求字节相同。逐帧解码、交接、正反选择、循环、重新编辑和标准手柄模拟均通过，仍属本机自动检查。
- 复验按上方命令执行，另可运行 `node episode.mjs --registered`。仅刷新本轮备份对照时需要 `node alignment.mjs --record`，常规 `node alignment.mjs` 不依赖本机备份。
