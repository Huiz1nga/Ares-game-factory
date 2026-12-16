# 再贪一口？ · 造场出品 · 第二十季

[本机接手](http://127.0.0.1:47361/studio/highlights/season20/replay.html)　[十二帧选镜](review.jpg)　[同一局面换一次按键](panel.jpg)　[两路终点](contrast.jpg)　[接手与离线对照](alignment.jpg)

造场编辑部脚本操控正式游戏，内测用。未改公共登记。没有玩家数据、真人反馈、实体手机或手柄验收。每局都是中途挑战，两种结果都可继续，均不代表整局通关。

|片号与栏目|片内接手帧 F / 原局步 T|挑战第一步|只换一次操作的得失|
|---|---|---|---|
|[110 小店对账单](http://127.0.0.1:47361/studio/highlights/season20/replay.html?clip=clip-110) · [手机视口](mobile-clip-110.jpg)|F60 / T166|看预算，点 ↓ 改报四币，再确认|T197–201 按 ↓ 或 ↑。T229 成交后有 13 币，照旧报七币则剩 9 币和一块蛋糕，扣 4 秒。|
|[111 灯油报销处](http://127.0.0.1:47361/studio/highlights/season20/replay.html?clip=clip-111) · [手机视口](mobile-clip-111.jpg)|F103 / T246|往左一秒再向前，到金圈就松手|T273–332 按 ← 或 ↓。主线 T449 点灯，余油 42.56。回头 T290 补给，终点余油 59.59，灯未亮。|
|[112 尾巴别跟了](http://127.0.0.1:47361/studio/highlights/season20/replay.html?clip=clip-112) · [手机视口](mobile-clip-112.jpg)|F58 / T126|按 ↑ 吃到青色双箭头就松手|T149–184 按 ↑ 或 ↓。T172 拿提速，反选 T177 拿第二面盾。两路都两分、三颗心，各挡一次，盾没叠加。|

## 证据

- 三支静音 H.264，1280×720，30 fps，取正式 `decorate(createScene,true)` 的 960×540 画布等比放大。实际采样首帧做 JPG，无遮挡字幕。原局 60 Hz，以零起始帧定位，播放寻址取 `(frame+.5)/30`。三个切点区间 T46–292、T40–484、T10–244。精彩帧分别 F99、F211、F89。山路取景缩短前行，让角色和身后蓝泉同框。视频到尾回片头，保留完整过程，未做无缝转场。三份 MP4 共 4,400,353 字节。
- `recipes.json` 三组共九项来源均固定且验证为 pass。`takes.mjs` 保留非空 lead、等长 main/other 和 cut。`choices.json` 保存前后状态，`branch-proof.json` 保存首次判定、实机差异和终点摘要，`examples.mjs` 可按引擎追加。两路只改一个连续区间，额外改动、重复路径、空输入和超长标签均拒绝。
- `acceptance.json` 的 465 帧全部解码并校验接手及下一步，逐片平均亮度误差 1.3807、1.0935、1.6524（0–255）。`precision.json` 记录的主线 Chrome 与 Node 状态摘要完全相同。`loop.json` 记录 1 倍速实际回环。三段共测试 84 种报价时机或方向按键时长。另按提示延后 0–60 步共通过 183 次。错按、空等均未获挑战胜利，见 `first-try.json`。
- `hands.json` 用原生播放器，模拟 390×844 触摸、1366×845 键盘，暂停 550 毫秒并重试，两路共 12 次。接手后按可控 60 Hz 时钟推进。`pad.json` 只测构造的按键与摇杆映射。`editor.json` 三次从页面下载本地 HTML、离线接手、把目标 5 改成 3、再次下载复开，均从 0/3 开始并清空旧接手点。独立版只携带接力点，挑战留在回放页，未冒用主站任务票。
- **差异保留**　112 的 T244 在每三步合绘时，触摸与键盘两路分别有 44 和 31 个像素与直接绘制不同（全画布 518,400 像素，最大通道差 20 和 29）。离屏连续绘制也能复现主线差异，根因未定。逐步绘制并读回、接手帧、状态和判题均对齐。见 `grouped.json`、`cadence.json`，不承诺不同绘制节奏逐像素相同。

## 总控接入

以下均未写入共享文件。

1. 在 `studio/highlights/series.mjs` 导入 `import * as season20 from './season20/catalog.mjs'`，向 `seasons` 末尾追加 `{...season20,base:'./season20/',layered:true}`。保持 `layered:true`，保证远景一致。
2. 在同级 `moments.mjs` 导入 `import {moments as episode20} from './season20/moments.mjs'`，在 Map 的数组末尾追加 `...episode20`。`checks/phase6/episode-index.mjs` 的季号正则追加 `|20`，三片季号数组追加 `'20'`。
3. 在 `studio/highlights/portable/choice/examples.mjs` 添加以下导入和追加逻辑。若由生成器维护数组，可用同样的三组数据合并后生成，保留旧例。

```js
import {additions} from '../../season20/examples.mjs'
// 放在已有 examples 定义之后
for (const [engine, rows] of Object.entries(additions)) {
  examples[engine].push(...rows)
}
```

4. `node studio/highlights/season20/integration.mjs --snippet` 打印 `portable/choice/challenge.mjs` 的 allowed 新增键与 candidates 的三个 case。该命令只在内存中试接，按正式候选、接力点校验、两路和空操作验证。入口登记后用下方最后两条正式复验。

## 复验

从平台根目录运行。Node 24、FFmpeg 和 ffprobe。全检另需本机既有 47361 站点与 Chrome（可设置 CHROME_PATH）。默认复验与 --full 串行全检均退出 0，未重新录制。--registered 需等总控接入后再验。

```powershell
node studio/highlights/season20/check.mjs
node studio/highlights/season20/check.mjs --full
# 仅登记之后
node checks/phase6/episode-index.mjs --season=20
node studio/highlights/season20/check.mjs --registered
```

仅在独立副本重建时，进入本季目录按顺序执行 `node build.mjs --record`、`node verify.mjs --record`、`node episode.mjs --write`。然后依次对 panel、board、contrast、pad、first-try、hands、editor、alignment、branch-check、loop、cadence 运行 `node 文件名.mjs --record`，另跑 `node hands.mjs --grouped --record`。浏览器、字体、组件与编码器版本差异可影响图片或文件哈希，复验时保留原始凭据。
