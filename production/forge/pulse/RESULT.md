# 星潮乐章 · pulse

独立场景，基线 `1f2755b`。首帧展示世界、光轨、来音和目标圈。外壳提供开始、总分、提示、暂停、结算、方向键和动作键。所有场景、动画、谱面和声音均由本模块生成。没有网络、外部依赖、用户内容输入或第三方资产。

## 怎么玩

四拍预备后，等底部判定圈发亮并看提示再按。顶部日轮指示下一个方向、击打质量和早晚。左侧小格为本句进度，右侧菱形为剩余生命。错过、错轨、抢拍、松早或松晚扣 1 格并清连击，保留已得乐句和句内进度。每连续正确 4 音可补 1 格，单局最多两次，生命为 0 失败。命中一整句得 1 分，完成 3、5 或 7 句获胜。

| pattern | 传给场景的布尔键 | 一句 | 核心判断 |
| --- | --- | ---: | --- |
| pulse | action，桌面空格，按钮建议“击拍” | 3 音 | 实心音符进圈时点一下，每次需有新的按下沿 |
| switch | left / right，方向键或 A / D | 3 音 | 读左右箭头并仅按对应方向，最多连续两音同侧，双按不算 |
| sweep | action，空格或“按住” | 2 音 | 菱形到圈按住，跟随亮带至空心尾环到圈松开，首尾都合格才记音 |

过早的试键仅提示等拍，进入前半拍后抢拍会扣一格。持续按下不能自动完成下个点拍。掉帧时按固定模拟步判，实际输入受外壳采样精度影响。停止调用 step 即停止走谱。中途接手要同时保存按键持续状态，尤其长音不能在恢复第一帧无故松开。

## 总控接入

- `index.mjs` 唯一导出 `createScene(config)`。输入同通用合同，校验 engine、world、feel、pattern、difficulty、整数 seed 1..9999 和 target。使用 1/60 秒固定步，draw 绘制完整 960×540 画面，不改变画布尺寸。整文件去掉函数的 export 后可放进闭包，验收页已这样运行。
- `snapshot()` 提供公共的 tick、next、holding、hits、misses、lives、repairs、combo、bestCombo、perfect、accuracy、lastDelta、earlyTicks、lateTicks、tightTicks、progress、phrase 和状态等。next 的 ticksUntil / releaseInTicks 是相对当前模拟帧的有符号距离，0 表示本帧到点。外部驱动为下一步提交，所以在 1 时触发。准确度分母为已判音数，开局返回 null。score 只表示完整乐句。
- 默认静音。用户明确打开声音后，宿主负责创建并恢复 AudioContext。播放期间调用 `scene.audio(ctx,true)`，已绑定时可重复调用。返回 true 表示接受绑定，若上下文暂停，要待其恢复后发声。静音、暂停、切走、定位回放前用 `scene.audio(ctx,false)` 或 `scene.dispose()` 释放。恢复或接手后按需重新绑定，避免静默快进时排音。dispose 可重复调用，不关闭宿主上下文。
- reset 清空局面、连击与旧声部，若绑定则从第 0 帧重排。重置后要停在准备页时应先关闭场景音频。终局有不足一秒的尾奏，建议禁用外壳的重复结算音，切走时清理。声音从不回写局面。失焦停帧若未通知组件，已经排好的音仍可能短暂响起。
- 切换画面不会改谱。雪岭的极光和冰面、夕照的砂岩与气球、霓虹的楼群与倒影、水墨的雾峰与飞檐分别绘制。世界改变调式起点、旋律轮廓、音色和舞台，seed 控制半拍网格的间距、时值和方向偏好。画面随机流独立。tap / switch 的通关音数为 9、15、21，长按为 6、10、14 组头尾。

## 研究到代码

| 原始原则 | 本组件的独立实现与限制 |
| --- | --- |
| [osu! 的判定半窗](https://github.com/ppy/osu/blob/1f25c1647e4798712e9b7a7c0fb98e761a696905/osu.Game.Rulesets.Osu/Scoring/OsuHitWindows.cs#L12-L19) | index.mjs 的 step、resolve 按有符号帧差判断，边界含等号。普通 snap 参考 ±45/100 ms，60 Hz 下保守量化成精准 ±2 帧、有效 ±6 帧。长音两端分别判定 |
| [Bemuse 的权重](https://github.com/bemusic/bemuse/blob/4bf3e7d98a44841b323741cc403ecb7b41618ade/bemuse/src/rules/accuracy.ts#L9-L24) | snapshot 的准确度为精准 1、合格 0.6、失误 0。失误保留已完成进度，容错由有限生命和补充次数控制 |
| [Web Audio 前置排程](https://github.com/cwilso/metronome/blob/28a6e49d9dd75985d67d94fa9f45327d7310d62f/js/metronome.js#L6-L13) | createBand 的 advance 每模拟步检查未来 90 ms，按有序游标消费。超过 105 ms 的时钟偏差重定位。声音时钟不决定得分 |
| [分拍网格](https://github.com/cwilso/metronome/blob/28a6e49d9dd75985d67d94fa9f45327d7310d62f/js/metronome.js#L6-L13) | chart 用整数半拍网格。难度简单 / 普通 / 困难每拍 42 / 36 / 30 帧，约 85.71 / 100 / 120 BPM，初始生命 4 / 3 / 2，基础半窗 8 / 6 / 4 帧 |
| [从严到宽与全窗区别](https://github.com/amirmushichge/pixel-plays/blob/b2202ba144cf013ddef0f7f310034197961996b0/tie-break/index.html#L74) | 本局采用稳定难度，未启用连击缩窗。flow 的早晚余量在基础上 +2/+1 帧，snap +0/+0，weight −1/+2；输入防重间隔各为 4、2、8 帧。画面收圈和热区均读同一判定状态 |

上游只作机制研究，原始版本、授权与素材限制详见工程内 `research/opensource/scale/records.json`。未使用其程序、曲目、谱面或图形。

## 复验

在工程根目录执行，浏览器测试使用本地已安装的 Playwright 与无头 Edge，断网、无本地服务。仅 `--record` 写截图与证据。

```powershell
Set-Location -LiteralPath '.'
node --test production/forge/pulse/tests/*.test.mjs
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node production/forge/pulse/tests/browser.mjs
```

- 23/23 个 Node 用例通过。tests/replay.mjs 的 makeDriver(config) 返回无状态驱动，只看公开快照。972 组矩阵覆盖四景、三档手感、三种操作、三种难度、三目标和三个种子。全部可胜，空手或持续按键失败，支持重置。另验错拍、恢复上限、换向、长音接手、阈值边界与音频启停。
- [浏览器记录](tests/evidence/browser.json) 绑定源码及驱动哈希，含 38 张不同文件名的 PNG。初版曾将下次按住与前次爆点记录到同名文件，现已分开并逐一回读核验 SHA-256。4 组桌面键盘与 4 组模拟触控静音通关，实际按键由合成测试按帧发出，每次重置核对首帧与快照，空手等待验证失败。早期默认 Canvas 后端重复绘制时个别通道有 1 级量化差，验收改用 willReadFrequently 的 CPU 读回路径后逐像素一致。生产端无需更改 Canvas。
- 分别对 switch、pulse、sweep 在 Edge 中启用真实 Web Audio 图，由公开快照驱动完成。静音与开启音频各自于第 558、558、702 帧获胜。采样峰值约 0.163、0.156、0.193，关闭 145 ms 后采样皆为 0。无头浏览器静音输出，仅分析合成器总线，不代表耳听、扬声器延迟或帧率测试。墨景音频仅做 Node 逻辑和启停测试。
- 手机静帧复核后，远端预告改成“等进左圈”等提示，长按音头与空心尾环分开，进度点移到连击下方。未在实体手机测温、测延迟或验证盲玩。工作台、映射、通用外壳、生产导出、接手录像与最终主观审美仍由总控验收。

| 观察点 | 桌面 960×540 | 手机模拟 352×198 |
| --- | --- | --- |
| 霓虹换轨 | [接近](tests/evidence/neon-switch-960-approach.png) | [到点](tests/evidence/neon-switch-352-ready.png) |
| 沙海点按 | [爆点](tests/evidence/dusk-pulse-960-burst.png) | [爆点](tests/evidence/dusk-pulse-352-burst.png) |
| 雪岭长音 | [按住](tests/evidence/alpine-sweep-960-hold.png) | [按下](tests/evidence/alpine-sweep-352-ready.png) · [持续](tests/evidence/alpine-sweep-352-hold.png) · [松开](tests/evidence/alpine-sweep-352-release.png) |
| 水墨换轨 | [首帧](tests/evidence/ink-switch-960-start.png) | [接近](tests/evidence/ink-switch-352-approach.png) |
