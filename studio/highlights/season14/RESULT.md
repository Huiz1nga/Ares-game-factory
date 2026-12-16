# 第十四季 · 一步之差

造场出品。编辑部用公开原生组件、正式配方和 60 Hz 按键录制，仅用于内部演练。成片 1280×720、30 fps、无声，三个 MP4 合计 5,249,655 字节。入口为[本机独立回放](http://127.0.0.1:47361/studio/highlights/season14/replay.html?clip=clip-92)。点片号切换，接手后在同一刻重试。回放依赖同版本造场平台。

| 片号 · 栏目 | 零起算帧 / 原局步数 | 接手后的两种走法 |
| --- | --- | --- |
| 92 · 就差这格 | 2.00 秒 · F60 / T148 | 在选好的青梨上按右再确认，七轮消 23 个果子，1 分到 3 分。改按左也能交桃子，只消 3 个，到 2 分。 |
| 93 · 查无此猫 | 1.70 秒 · F51 / T126 | 在屋脊等右灯灭，按住右跑到金箱投信。改成在 T167 多迈一步，T178 最后一颗心掉了，T179 灯才灭。 |
| 94 · 慢了半拍 | 3.60 秒 · F108 / T264 | 先按左完成第三跳，光圈亮时点回弹，正中节拍。改按右，T317 踩错台失去最后一颗心。 |

92 右侧小图是引擎的交换示意，实际操作看棋盘上被选中的青梨。93 的灯光周期由编辑手选 `~stealth.pulse`，保留「作者改编」标记。94 可在接手待机时用方向键直接起跳，录制中剩一颗心。对照只替换同一段方向输入，败局按引擎终局截断。

接入时由总控合入 `catalog.mjs` 与 `moments.mjs`，资源基址为 `./season14/`，上层片库与全局检查未改。录制清单见 `reels/metadata.json`，回放、按键、两路快照、配方分别在 `links.json`、`timeline.json`、`choices.json`、`recipes/`。

## 在平台根目录复验

```
node studio/highlights/season14/verify.mjs --state-only
node studio/highlights/season14/verify.mjs
node studio/highlights/season14/episode.mjs
node studio/highlights/season14/hands.mjs
```

第一条只需要 Node，核对配方、按键、状态和文件哈希。第二条用本机 Chrome、ffmpeg、ffprobe 全片解码对照，第三条核对元数据，登记后可加 `--registered`。第四条从 127.0.0.1:47361 打开独立回放，使用正式播放器与受控步进。Chrome 可用 `CHROME_PATH` 指定。

- `acceptance.json` 和 `precision.json` 记录 529 帧接手再走一步、三份完整状态轨迹和 221 次不同按键时机，错误签名与空轨迹均被拒绝。复演按快照和交付文件校验。重新编码时两条试片的字节曾变化，最终文件已重新全片核验，不承诺跨机器重编码字节相同。
- `hands.json` 为 390×844 触摸模拟与 1366×845 键盘的 12 条路径，含接手暂停、重试和终点哈希。只验独立回放，未测实体手机与主站登记。对照见 `contrast.jpg`，实机抽帧见 `review.jpg`，手机截图见 `mobile-clip-*.jpg`。
- 仅重制时运行本目录 `build.mjs --record`、`verify.mjs --record`、`episode.mjs --write`、`board.mjs`、`contrast.mjs --record`、`hands.mjs --record`。源码或按键指纹变化时停止重录，先核对画面和状态。
