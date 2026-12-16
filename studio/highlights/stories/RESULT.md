# 同一局，换个选择

第 11 轮 E 批，基线 `1f2755b`。从四季 42 条原片中选出 13 对，覆盖 13 种玩法。交付 26 段 960 × 540 实机 MP4 和 26 张同名 JPG。每侧 2.67 至 4.77 秒，两侧同步观看共约 45 秒。每组从同一原片帧、同一个已得分局面出发，截到能看清差别的位置。26 条分支都还在进行中。

[原片与对照图一](compare-1.jpg) · [原片与对照图二](compare-2.jpg) · [页面清单](manifest.mjs) · [按键重放记录](replays.json) · [验收数据](checks.json)

## 页面接入

`manifest.mjs` 只导出 `stories`，每项含原片 `id`、`prompt` 和 `a`、`b` 两条路径。每条路径只有 `title`、`outcome`、`video`、`poster`。媒体路径以清单目录为基准。页面可先展示问题和两个选择，等视频播到结果再显示各自的结果文案。

以下示例适用于位于 `studio/highlights/` 的调用模块。

```js
import {stories} from './stories/manifest.mjs'
const base = new URL('./stories/', import.meta.url)
const pair = stories.find(item => item.id === 'clip-30')
const videos = [pair.a, pair.b].map(side => ({
  ...side,
  video: new URL(side.video, base).href,
  poster: new URL(side.poster, base).href
}))
```

两条 MP4 各自完整，可并排播放。首帧为同一原片接手画面，两张海报各取自分叉后的同一相对帧，便于静态比较。切入原游戏时，使用 `replays.json` 的 `pairs[].seconds` 或 `frame / 30` 调用现有 `takeOver`。若用媒体播放器定位海报，可把时间设为 `(posterFrame + 0.5) / 30`，避免定位落入前一帧。原片时间和分支视频时间从各自的 F0 计算。

## 片单与选择

F 为原片零基帧号，T 为从整局开始累计的 60 Hz 逻辑步。首差为从接手后第几步开始输入不同。单步组整段只有一个逻辑步的按键不同，路线组分别演示一套可行操作。

| 原片 | F / T | 首差 | 秒 | A | B | 结果核对 |
| --- | --- | ---: | ---: | --- | --- | --- |
| 30 | 128 / 354 | 48 | 3.10 | [向上再右](reels/clip-30-a.mp4) | [连拧左边](reels/clip-30-b.mp4) | 都转三次、余六步。四盏灯对零盏灯 |
| 16 | 6 / 832 | 1 | 4.77 | [右绕补油](reels/clip-16-a.mp4) | [左抄近路](reels/clip-16-b.mp4) | 右侧撞岩后绕去蓝泉，2 分余油 57.77。左侧点灯到 3 分，余油 33.43 |
| 33 | 8 / 180 | 28 | 3.50 | [停在亮格](reels/clip-33-a.mp4) | [连续过暗格](reels/clip-33-b.mp4) | 退回右边，1 分 2 心。左侧寄出第二封，2 分 3 心 |
| 41 | 97 / 224 | 1 | 3.63 | [公园](reels/clip-41-a.mp4) | [再盖两栋](reels/clip-41-b.mp4) | 都住四人，前者余 12 份材料，后者余 9 份 |
| 31 | 122 / 611 | 51 | 2.87 | [左回球](reels/clip-31-a.mp4) | [右回球](reels/clip-31-b.mp4) | 单步。挥拍时刻一致，左边被接住，右边得分 |
| 23 | 116 / 590 | 12 | 3.10 | [灯换壶](reels/clip-23-a.mp4) | [书换蛋糕](reels/clip-23-b.mp4) | 都从 1 到 3 分，新增礼盒位于第三、四列或最外两列 |
| 09 | 27 / 198 | 1 | 4.30 | [常速调整](reels/clip-09-a.mp4) | [加速切弯](reels/clip-09-b.mp4) | 各得 2 分且无漏环。路线 B 早 69 步穿第二环，结尾已对准第三环 |
| 35 | 5 / 116 | 32 | 3.33 | [照字面找白羽](reels/clip-35-a.mp4) | [反着找金羽](reels/clip-35-b.mp4) | 单步。西窗耗尽最后一点油，东窗拿到第二条线索。此时尚未结算回合分数 |
| 29 | 104 / 310 | 38 | 3.10 | [转右](reels/clip-29-a.mp4) | [继续向上](reels/clip-29-b.mp4) | 单步。都是 4 分、两颗心，两次截藤保住八格，另一边只剩起点 |
| 38 | 78 / 408 | 10 | 3.93 | [学双收后跳摘](reels/clip-38-a.mp4) | [野炊后优先吃果](reels/clip-38-b.mp4) | 同时改变补给和起跳安排。3 星 1 果 3 体力，或 1 星 2 果 6 体力 |
| 13 | 59 / 402 | 1 | 3.13 | [穿群拿金盾](reels/clip-13-a.mp4) | [斜绕吃青光](reels/clip-13-b.mp4) | 同为 4 分 3 心有盾。前者多挡一下，后者移速从 166 提到 176.79 |
| 32 | 76 / 173 | 1 | 3.63 | [添炉](reels/clip-32-a.mp4) | [单炉](reels/clip-32-b.mp4) | 都卖到第四块。添炉早 36 步卖完，账面余 18 币，单炉余 20 币 |
| 21 | 63 / 962 | 26 | 2.67 | [向右迎铃](reels/clip-21-a.mp4) | [向左转身](reels/clip-21-b.mp4) | 单步。回弹在同一拍按下，右转四连，左转断连掉心 |

数值来自场景公开快照。无常驻数值显示的场景保留原画面，油量、穿环时间和移速等细节由片外结果解释。路线对照仅描述这两次复演的局面，无法由此断言单个按钮在所有时刻都能产生相同收益。

## 怎么选、怎么验

1. [screen.mjs](screen.mjs) 沿 42 份时间轴扫描有分且未结束的帧，在按键变化处试改一个逻辑步。每条至多取八个位置，随后继续原输入至多一秒。1,110 次试改，29 条出现过计分、资源、局面或事件变化。见 [screen.json](screen.json)。这只是候选线索。短窗口看不出差异的玩法也可手动探索路线。
2. [takes.mjs](takes.mjs) 保存接手步、片长、海报时刻和两条实际操作。单步组还核查两条轨迹仅一次按键不同。路线组重点比较同分不同代价、同时间不同进度。双产与升炉、蓝莓收三颗与收五颗两组预览的差异主要在小字和局部数字，未纳入页面清单。
3. [source.mjs](source.mjs) 逐条核对来源 ID、原始配方、原片、生产模块、签名和输入轨迹。原片 F 帧对应 T = firstTick + 2 × F。两次调用共享接手函数后与从零输入到 T 的公开快照完全一致。从新输入开始只向场景传五键状态。掩码 1、2、4、8、16 分别代表左、右、上、下、确认。重放记录中的每对数字为掩码与持续逻辑步数。
4. [build.mjs](build.mjs) 在离线 Edge 里从相同原局输入驱动两份场景。共同操作前缀共用一次场景绘制，首次不同按键后分别输出。未改存档、调分、拼接剧情或叠加结局画面。30 fps、H.264、yuv420p、BT.709、faststart，无音轨。MP4 共 22,778,238 字节，JPG 共 6,077,436 字节。
5. [replay.mjs](replay.mjs) 重演两路合计 5,356 个接手后逻辑步，核验每一步的快照摘要、得分变化、结果和重开。每路都有实际按键，全部仍为 playing。[verify.mjs](verify.mjs) 逐帧检查封装、帧率、时间戳、媒体哈希与画面，并在离线浏览器中成对启动、定位和检查两路媒体。
6. 全量解码 2,704 帧，与独立重画逐帧比较。两侧统一到 160 × 90 全范围亮度，满值为 255。单帧平均绝对误差最高 1.72，分支首帧对原片最高 0.64，首差前两条视频之间最高 0.37，海报对分支对应帧最高 0.92。并排播放实际呈现帧号全部符合目标，完整尺寸 RGB 对海报平均绝对误差最高 5.38。另将原片接手帧与两张海报并排缩看，逐组核对动作和结果。

## 从项目根复验

前两条命令只需 Node，第三条检查 42 份原片。最后一条需要本机 Edge、Playwright、FFmpeg 和 FFprobe。可用环境变量 `PW` 提供本地 Playwright 路径。

```powershell
node studio/highlights/stories/replay.mjs
node studio/highlights/stories/replay.mjs clip-29
node studio/highlights/stories/screen.mjs
node studio/highlights/stories/verify.mjs
```

如要重制本包，按以下顺序执行。中间数据只在 `.local/clip-stories/` 内。若原片、签名、按键或生产模块变更导致复验失败，应重新核对画面和文案后再更新交付文件。

```powershell
node studio/highlights/stories/screen.mjs --save
node studio/highlights/stories/build.mjs
node studio/highlights/stories/verify.mjs --save
node studio/highlights/stories/board.mjs
node studio/highlights/stories/replay.mjs
```

**边界**　仅内部程序按键复演，无真人数据、付费、发布或站外请求。录制时剧情模块有并行更新，已用更新后的版本重录，白羽故事切点与现有原片也通过比对。验证覆盖本地双视频播放和精确帧定位，未做真实手机触控、长时间双路同步、用户偏好或发现页实装测试。页面注册、交互和通用播放器由总控负责。
