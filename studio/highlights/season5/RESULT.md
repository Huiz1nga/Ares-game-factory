# 造场出品 · 第五季实机短片

本地内部演练，十条短片均由公开场景执行合成按键生成。每条从正常开局连续运行到胜利，取其中 4.37 至 7.17 秒的连续画面。每一条都与同玩法旧片的规则变体和场景不同。把这份目录与前四季合算，共 52 局，21 类各至少 2 局。这个统计仅指短片清单。

先看 [开场、转折、接手三列对照](contact.jpg)。再看从 MP4 解码的 [43 至 47 动作对照](mobile-1.jpg) 和 [48 至 52 动作对照](mobile-2.jpg)。两张图各取每条的两个动作，按 320 × 180 像素显示。未做真机、真人可读性或网络播放测试。

## 给发现页

- 与第四季一样，导入 `./season5/catalog.mjs` 的 `posts` 与 `creators`，将目录设为 `./season5/`。也可直接从 `./season5/manifest.mjs` 取命名导出 `season` 加入 `seasons`，两种接法择一。沿用四个已登记的编辑栏目，署名“造场出品”。未改共享索引或播放器。
- [manifest.mjs](manifest.mjs) 同时导出 `manifest` 与 `clips`，后者每行有完整配方、视频、首帧 JPG、转折 PNG、接手 PNG 与短提示。资源相对本模块。按原播放器约定从 [timeline.json](timeline.json) 取以片号为键的时间轴。采用原生产场景直接绘制，不加远景、调速、叠字或插帧。
- 片内帧号从零开始。推荐用 `clip.handoff.seek` 定位视频，该值落在接手帧正中。将播放器实际秒数传给 `takeOver`。无播放器时用 `clip.handoff.seconds` 即可。每条 `challenge` 描述完整动作，`handoff.prompt` 只提示接下来的一步。
- [recipes.json](recipes.json) 以原始三选为准。每组三个不同参考依次提供玩法、画面、手感。每项的 `picks` 都显式固定，统一普通难度、种子 42、目标 5。导出原配方请保留三项，工作台的 `compact()` 会省略部分默认项。所有画面与手感均取原始编辑档案，未使用 mechanism、pacing 或 scenery。证据见 [origins.json](origins.json)，沿用本地档案来源，未访问外部站点。

**来源限制**　30 个角色里 29 个判定为 `pass`。clip-49 的 `idle.switch` 取自《纪元1800》“平衡多条生产线”的间接线索，保留 `actions.balance / confirm / indirect`。卖晶建楼是造场这局的推演。若入口要求三个角色全部为 `pass`，应单列此片待确认。该限制不会改变这局已验证的实际动作。

## 接手表

| 片号 | 栏目 | 前作编号与变体 → 新玩法 | 前作场景 → 新场景 | 秒 | 转折帧 / 接手帧 | 接手第一步 |
| --- | --- | --- | --- | ---: | ---: | --- |
| 43 | 小店对账单 | 32 · switch → workshop.sweep | dusk → alpine | 5.67 | 158 / 119 | 仓库还差一枚才回本，花五枚币建厂。 |
| 44 | 查无此猫 | 33 · sweep → stealth.switch | ink → neon | 6.10 | 129 / 159 | 两枚爪印已盖齐，按确认投信。 |
| 45 | 鼓点急救室 | 34 · switch → pulse.pulse | neon → dusk | 6.43 | 164 / 158 | 等蓝点进圈，点出第九连。 |
| 46 | 查无此猫 | 35 · switch → story.pulse | dusk → neon | 5.77 | 144 / 132 | 确认继续送信，下一站用绳搭桥。 |
| 47 | 这招留着 | 37 · pulse → deck.switch | ink → alpine | 5.30 | 66 / 82 | 能量归零，打零费月贝补最后一点光。 |
| 48 | 这招留着 | 38 · pulse → quest.switch | alpine → dusk | 6.87 | 82 / 66 | 栗宝和泡芙向右起跳，拿默契双星。 |
| 49 | 小店对账单 | 39 · sweep → idle.switch | neon → ink | 6.03 | 153 / 33 | 按确认卖一颗晶，三枚币变九枚。 |
| 50 | 这招留着 | 40 · pulse → merge.switch | ink → alpine | 6.23 | 154 / 149 | 合并两颗二级柠檬，收第二顶皇冠。 |
| 51 | 小店对账单 | 41 · sweep → settle.switch | dusk → neon | 7.17 | 150 / 142 | 确认第四间工坊开工，再补风塔。 |
| 52 | 查无此猫 | 42 · switch → logic.sweep | alpine → ink | 4.37 | 56 / 52 | 向左推一步，点亮第三个圈。 |

## 复验与重录

在项目根目录用 Node 运行。第一条仅依赖本仓库与 Node，第二条增加解码和浏览器实测。最后一条会重录并更新本季产物。

```powershell
node studio/highlights/season5/rebuild.mjs
node studio/highlights/season5/rebuild.mjs --media
node studio/highlights/season5/rebuild.mjs --record
```

完整验证与重录需要 FFmpeg、ffprobe、Edge 与 Playwright。可用环境变量 `PW` 指向本机 Playwright 模块目录。脚本使用离线无头浏览器，临时文件放在 `.local/season5/`，不启服务。

1. [source.mjs](source.mjs) 核对候选键、规则来源及实际配置，使用各游戏公开的 `makeDriver`。合成、建城和推箱子在动作之间松键留出反馈时间。只向 `scene.step(1/60, input)` 提交方向和动作五键，没有写入快照或分数。时间轴保留从开局到胜利的按键游程。
2. [build.mjs](build.mjs) 使用原始 `createScene`，在 1280 × 720 画布按原逻辑坐标的 4/3 倍直接绘制。每两步采一帧，30 fps，H.264、BT.709、无音轨。记录首帧、两张直出截图、引擎与成片摘要，见 [metadata.json](reels/metadata.json)。
3. [verify.mjs](verify.mjs) 逐帧对照解码亮度和独立复演，检查时间戳、首帧、转折帧和接手帧。Edge 额外播放并在约 64% 位置比对 720p 视频，再在定点比对 960 × 540 接手画布。1,798 帧均处于可操作局中，片内共 26 次分数变化。每个定点都与松手对照，并分别延迟 0 到 15 个逻辑步再操作，之后由控制器按实时快照续打，160 次均通关。见 [checks.json](reels/checks.json)。
4. [replay.mjs](replay.mjs) 不调用控制器，直接按保存的时间轴逐帧调用现有 `takeOver`，另从片首、转折、定点、实测播放器位置和片尾各续打至胜利，重开并重放至相同状态，共 50 次。独立断言文案提到的动作与数值。最后 [pack.mjs](pack.mjs) 比对配方、当前角色、媒体摘要和前四季分布。汇总见 [acceptance.json](acceptance.json)。
