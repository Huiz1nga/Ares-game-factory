# 第七季 · 海边收发室

造场出品，六条作者改编。第 59 至 61 条为掌心礼岛，第 62 至 64 条为潜湾归航。四地均有实机画面。编辑部使用脚本操作原创独立组件，无真人战绩、外部游戏图像或热度数据。

## 先试一局

直接双击 `studio/highlights/season7/index.html`。页面用本目录的游戏函数、视频、配方和按键轨迹，在本地文件模式运行。点「从选择点接手」会停在下表对应的起点，点「从当前画面接手」则从短片当前时刻还原。还可以先看两种走法，再自己试。

方向键移动，空格搭拆或采集。手机可按住方向按钮。接手后首次输入才开始计时，潜水时也可点「继续计时」原地等潮。每条的「下载工作台配方」可在正式工作台选择「导入配方」继续改版，配方从开局开始。

| 片号 | 选择 | 时长 | 接手帧 / 游戏步 | 片中结果 | 同一局换个操作 |
|---|---|---:|---:|---|---|
| 59 | 新码头接力 | 6.40 秒 | 133 / 290 | 新码头发货，第 2 件送到 | 退回邮局发不了这一件，仍为 1 分 |
| 60 | 拆掉多铺的一格 | 5.40 秒 | 85 / 186 | 方块合图，保住三颗心 | 没移开就再确认，扣一颗心 |
| 61 | 把右边的堤石往内移 | 6.63 秒 | 105 / 354 | 含花正好三格，送礼成功 | 直接添一块，石料已用完，池水仍有四格 |
| 62 | 停稳卸货后再潜 | 7.27 秒 | 44 / 164 | 浅贝一珠，扩包后深贝再得两珠 | 只碰船就折返，背包没卸空，还是放不下 |
| 63 | 两枚日贝等月贝 | 7.77 秒 | 49 / 334 | 右侧两枚月贝配齐，入账 2 分 | 只取一枚也能得 1 分，余下一枚日贝寄存 |
| 64 | 等左边潮亮 | 7.90 秒 | 69 / 180 | 亮贝值两珠，借气泉回船 | 提前撬也能回来，耗两秒氧，只得一珠 |

反例在 `choices.json`，每条保留接手前按键、之后的两种按键和两条路径的真实结果。两侧从相同快照出发，允许选择不同路线和不同时长。本季只比较这些决定的短段结果。两种走法都能继续，没有声称通关、最优路线或原作还原。

## 总站对接

- `catalog.mjs` 导出 `creators=[]` 和六条 `posts`，沿用编辑部栏目。可按第六季在父级片库登记 `base: './season7/'`。本批未修改父级目录、生产引擎或服务。
- `manifest.mjs` 导出 `season`、`cuts`、`clips`、`manifest`。其中 `handoff.seek` 取帧中心，传给 `takeOver` 可避免毫秒舍入。原片从第 0 帧开始，游戏每秒 60 步，短片每秒 30 帧，轨迹从游戏开局开始。每条 `timeline.json` 的 `ids` 与 `sig` 均已绑定。
- `requirements.json` 给出三项真实来源、三项完整选择键、世界、手感与种子。59、60、62 为编辑部手动确认的规则候选，保留 `tentative: [0]`。61、63、64 为带 `~` 的作者自定变体。六条均明确标「作者改编」。`recipes.json` 留有依据类型、确认状态和完整配置，`recipes/clip-xx.json` 是可直接导入的独立配方。
- 当前接入条件是父级片库登记并识别新片号。登记前正式分享接口会拒绝这些编号，未提供伪造直链。登记后运行 `verify.mjs`，它会通过正式 `toPath` 和 `fromParams` 校验改版链接，再把本机当前结果写到 `.local/season7/links.json`。原片、接手点和工作台配方可以单独使用。
- `reels/` 下六条 H.264 无声 MP4 合计 11,619,430 字节，1280 × 720，30 帧/秒，同名 JPG 取自首帧。`stills/` 保存关键帧和接手点 PNG。抽检可看 `contact.jpg`，每行依次为开场、接手、关键帧、片尾。合集无需携带临时目录。

## 验收

1. `origins.json` 记录组件、轨迹、原生亮度摘要、成片与静帧哈希。录制时直接调用各自的 `createScene`、`step`、`draw`，使用原画布。没有加装远景或额外画面。当前组件 SHA-256 前缀分别为 `f68db46d7c0a` 与 `cffdc848c4bf`。
2. `acceptance.json` 对照正式 `takeOver(decorate(createScene,false), ...)`。逐帧重建 1,241 帧，核对状态及下一帧操作。六个接手点分别验证两条路径和重置。视频逐帧解码，分区平均到 128 × 72 后核对原始亮度，帧均绝对误差阈值 4 / 255。压缩视频不承诺无损。
3. `imports.json` 记录真实工作台文件导入与改版。新浏览器环境使用本地文件直接应答页面请求。六条配方均通过文件选择输入导入，路线 42 改至 43 后撤销，三项来源和实机配置复原。
4. `mobile.json` 为本地文件模式 Chrome 390 × 844 触控模拟。验证 MP4 解码、定位接手、重开、方向输入、定点接手和 12 次走法回放。第 64 条额外检查原地等潮后点采集。窗口截图见 `.local/season7/clip-xx-mobile.jpg`。未做实体手机、公网或外部平台测试。

## 复验

使用项目根目录、Node 24、Chrome 和 FFmpeg / ffprobe。可用环境变量 `CHROME_PATH` 指定 Chrome。全部串行，无需启服务器。

```powershell
node studio/highlights/season7/verify.mjs
node studio/highlights/season7/mobile.mjs
node studio/highlights/season7/import-check.mjs
```

如果只有源码和成片而没有本地亮度参考，先运行 `node studio/highlights/season7/build.mjs --references`。只在与原参考哈希一致时写入本窗口的临时目录。组件或规则漂移时保留旧片并报告差异。

有意从同版组件重新制作时才使用下列命令。重录会更新本季媒体文件和验收表。

```powershell
node studio/highlights/season7/build.mjs --record
node studio/highlights/season7/verify.mjs --record
node studio/highlights/season7/board.mjs
node studio/highlights/season7/mobile.mjs --record
node studio/highlights/season7/import-check.mjs --record
```
