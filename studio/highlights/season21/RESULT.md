# 第二十一季 · 别信肌肉记忆

造场出品，编辑部用正式工作台配方和脚本按键实录。仅本机内测。未登记主站。未采集真人数据，未测实体手机或手柄。

[打开本机回放与试选](http://127.0.0.1:47361/studio/highlights/season21/replay.html) · [原片十二帧](review.jpg) · [同局两路](panel.jpg) · [终点对照](contrast.jpg) · [视频与离线接手](alignment.jpg)

先点「这一步怎么选？」预演两种按法，再点「从这一步亲自玩」。预演在两个临时游戏副本里跑，亲自玩会回到选择前并暂停。也能直接点接手按钮，或下载带接手点的可编辑 HTML。独立页的小挑战留在本页，下载不附尚未登记的任务票。

## 一次只换一段按键

|片号及栏目|接手帧／原局步|正选|反选|不操作到同一终点|
|---|---|---|---|---|
|[113 鼓点急救室](http://127.0.0.1:47361/studio/highlights/season21/replay.html?clip=clip-113) · [试选](pair-clip-113.jpg)|F138 / T370|第六拍进左圈再点左。T414 精准，六连、三心。第七拍才轮到右手。|同一拍点右，错轨，连击清零、剩两心。|T422 漏拍，五次命中、剩两心。|
|[114 查无此猫](http://127.0.0.1:47361/studio/highlights/season21/replay.html?clip=clip-114) · [试选](pair-clip-114.jpg)|F60 / T224|先上两格，往右到信箱，再投信。T357 送到，三心。|照第一盏灯的走法往下，T319 被照回起点，剩两心。|原地等，零封、三心，挑战仍待操作。|
|[115 场边捡球处](http://127.0.0.1:47361/studio/highlights/season21/replay.html?clip=clip-115) · [试选](pair-clip-115.jpg)|F147 / T624|脚下变绿，按住 → 同时点回击。T735 打穿右边，三分、三心。|只点回击，斜线被接住，两分、两心。|T683 没挥拍，错过来球，两分、两心。|

- 模拟 60 Hz，成片 30 fps，帧号从 0 起算。寻址取 `(frame + .5)/30`。原局切入至剪出依次为 T94–462、T104–398、T330–772，精彩帧为 F164、F133、F205。两路只在 T414–418、T263–284、T669–673 不同，其他按键完全相同。115 的前两球由原局完整按键复现，镜头从第二球开始。
- 三段正片合计 555 帧、18.5 秒、4,987,976 字节。原生 `decorate(createScene,true)` 960×540 画布等比输出 1280×720，H.264，静音，首帧原图做海报。`reels/` 含 MP4、JPG、metadata.json，`stills/` 为接手及精彩帧，`thumbs/` 另给 480×270 首帧小图和来源摘要。小图不替换主站 720p JPG。
- [113 接手图](mobile-clip-113.jpg) · [114 接手图](mobile-clip-114.jpg) · [115 接手图](mobile-clip-115.jpg)。三组配方九个来源选项均经 plan 验证通过。`recipes/` 可导入，`manifest.mjs` 给 clips、cuts，`moments.mjs` 给接手提示，`takes.mjs` 给按键，`branch.json` 与 `examples.mjs` 给试选。原局每帧状态、接手后下一步、两路及重置见 `acceptance.json`、`choices.json`、`branch-proof.json`。

## 实测和反例

1. `first-try.json` 对每局从同一接手点分别重放正选、反选、全程松手。另附从开局就不按键的记录。固定后续走法，扫描接手后首次按键前等待 0–60 步，113 的成功等待区间为 35–50 步，114 为 0–60 步，115 为 31–57 步。区间外失败已保留。这里只测了上述时机，不能据此推断玩家成功率。115 需双指或键盘，方向早于回击 1–6 步也逐项通过。
2. `hands.json` 与 `grouped.json` 使用实际播放器和可控时钟，在 390×844 触控模拟及 1366×845 键盘模拟下分别完成 18 条路径，含 6 条不操作。等待 550 毫秒、重试、两路和松手均验证。手柄只构造标准映射。两种绘制间隔的接手与终点均与当次原生绘制一致。
3. `preview.json` 记录在正式试选弹窗里按 A→B、B→A 两种顺序预演，返回原局后核对画布。首次校验误把弹窗隐藏的两个历史画布也算在内，已限定为恢复后可见的主画布。`editor.json` 验证三份本地 HTML 接手、改目标 5→3、重新下载并打开为 0/3，原接手点清空。
4. `precision.json` 记录 114 摆灯横坐标在 Node 与 Chrome 的一处浮点末位差，最大 2.22×10⁻¹⁶，判定和接手点未变。成片有损压缩，逐帧亮度均差约 1.584、1.401、1.340（0–255）。`loop.json` 记录本机 1 倍速自动回环，循环时从片尾直接回到片头。

完整复验首轮在对照图处中断。加入不操作取证后，状态比较函数误将第三路设为必填。已让两路对照图与三路播放器分别校验各自的轨迹，单独重跑对照图的六个终点通过。随后从头运行 `node studio/highlights/season21/check.mjs --full`，退出码 0。`--registered` 留待共享登记后执行。

## 总控接入

本次只写本季目录。下列步骤由总控在共享入口接入。

- `studio/highlights/series.mjs` 导入 `import * as season21 from './season21/catalog.mjs'`，向 seasons 追加 `{...season21,base:'./season21/',layered:true}`。同级 moments.mjs 导入 `import {moments as episode21} from './season21/moments.mjs'`，数组末尾追加 `...episode21`。
- `portable/choice/examples.mjs` 在现有 examples 定义后合并下列数据。三种引擎本次需要初始化各自的样例数组。
  
```js
import {additions as s21} from '../../season21/examples.mjs'
for (const [engine, rows] of Object.entries(s21)) {
  (examples[engine] ??= []).push(...rows)
}
```

- `node studio/highlights/season21/integration.mjs --snippet` 输出 `portable/choice/challenge.mjs` 的 allowed 增量与 candidates 内三个 case。该命令只在内存中验证。三个任务键为 sixth、post、line。
- `checks/phase6/episode-index.mjs` 季号匹配增加 21，三条一季的数组追加 '21'。未改全局计数和打包。

## 从平台根目录复验

默认复算需 Node、ffprobe 和 FFmpeg。全检另需 Chrome（可设 CHROME_PATH）及已有 47361 站点。无须另启服务器。

```powershell
node studio/highlights/season21/check.mjs
node studio/highlights/season21/check.mjs --full
# 仅共享入口和任务登记后
node checks/phase6/episode-index.mjs --season=21
node studio/highlights/season21/check.mjs --registered
```

在独立副本中重建时，进入本季目录按顺序运行以下命令。原封面、成片及证据会被重新生成，场景源码变化会触发录制保护。

```powershell
node build.mjs --record
node verify.mjs --record
node episode.mjs --write
node branch-check.mjs --examples-only --record
foreach ($task in 'thumbs','panel','board','contrast','pad','first-try','hands','editor','alignment','branch-check','preview-check','cadence','loop') {
  node "$task.mjs" --record
  if ($LASTEXITCODE) { throw $task }
}
node hands.mjs --grouped --record
node check.mjs
```
