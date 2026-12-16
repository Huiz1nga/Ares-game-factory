# 造场出品 · 第十二季《这一步，谁先走？》

仅在本目录交付，未登记主站。用 Chrome 直接打开 `index.html`，可选片、从当前画面或指定点接手、比较两种选法、下载工作台配方。三段均为编辑部脚本操控的原生实机。未使用原作角色、美术、真人身份、用户存档或互动数字。

## 先试青豆这一局

打开 `index.html#clip-87`，点「带青豆」。早跳后少一颗星，页面出现「我来重跳」和「看晚跳半拍」。从青豆线 T220 接手，按住右，吃完这颗果子再等一下，到黄标再跳。这次仍是青豆，也能过。

这段有三条可查的结果。原片与换招只改了邀请时的左右选择，第一次、第二次跳都在 T157、T262。伙伴会同时影响跳高和节点排布，不能把结果全归给跳高。两队均在 T302 经过第三处，泡芙线拿星，青豆线吃果。重做保留青豆、路线和其他输入，只把第二跳从 T262 推至 T280，晚 18 步即 0.3 秒。重做功能属于本地试片，常规片库只需主片和定点。

## 三段选择

| 片号、栏目 | 时长与接手 | 原片首步 | 换一步的后果 |
| --- | --- | --- | --- |
| 86 摘星小卖部 · 溪畔水车 | 5.63 秒，F71 / T236 | 按住右，贴地捡果。2 星 2 果交付 | T317 再跳一次。3 星 1 果，缺果出局 |
| 87 落脚点名册 · 高架星站 | 7.53 秒，F16 / T32 | 右选泡芙再确认。按住右，第一、三处跳，2 星到站 | T79 左选青豆，仍在相同时机跳，1 星出局 |
| 88 灯油报销处 · 双桨灯会 | 6.27 秒，F82 / T260 | 上换阿栗，右走三格。下换团团，再走一格，刚好点灯 | T307 先让团团向右一步，踏板松开，阿栗过不了桥，脚力见底 |

F 从 0 起，视频每秒 30 帧，T 从开局计 60 Hz 模拟步。每组仅有连续三步的掩码差异，结局提前触发就停。三段原片都到 1 分，仍可玩。片外续玩各自达到 5 分通关，见 `continuation.json`。片外结果没有包装成短片内进度。

## 接入提醒

1. `catalog.mjs` 提供 creators 和 posts，沿用编辑栏目。片库基址为 `./season12/`。定点数据可直接取 `moments.mjs` 中的 moments，媒体和原操作分别在 `reels/`、`timeline.json`。元数据见 `reels/metadata.json`。未改共享索引或公共测试。
2. **接手也要绑定自选构图。** 本次检查时，公开 `studio/highlights/feed.mjs` 的从头试玩使用了 withQuestArt，定点接手仍直接传原始 createScene。建议总控将接手处的工厂同步为 `decorate(withQuestArt(createScene),false)`，否则 86、87 逻辑得分仍匹配，水车和车站会在接手时消失。保持后期修饰关闭。当前签名已含 waterwheel 或 station，缺少构图会被拒绝。正式工作台和 HTML 导出使用各自正常修饰，从新局开始。
3. 86、87 的玩法来自可核对的规则候选，水车与高架站是造场自选构图。88 明确标注「作者改编」，玩法键 `~relay.sweep`，不声称来自参考作品。三项参考和角色依据见 `recipes.json`，每条可导入的文件在 `recipes/`。登记前没有伪造分享地址。注册后可加 `--registered` 跑 quick.mjs 和 episode.mjs，再由总站实际验证片库接手。
4. 用本地 HTML 试看片段时，模拟分支和手动控制均走同一原生组件。原速视频只有每条主片。换招和青豆重做按实时输入重新绘制，未复制额外视频。浏览器需支持 OffscreenCanvas 和 Path2D 才能使用两幅自选构图，录制时逐帧要求成功绘制，禁止降级后继续录制。

## 复验依据

- `review.jpg` 每行依次为解码得到的首帧、接手、精选、片尾。`contrast.jpg` 展示两路结果。`mobile-clip-*.jpg` 是接手时 390 × 844 视口。所有操作提示均在游戏画面外。
- `origins.json` 保存组件、构图函数和媒体摘要。`precision.json` 记录 Node 和 Chrome 逐步状态比较，本次三条差异计数均为零。对比公开其余 85 片，没有相同视频或整条重复输入。旧片 48 的旅伴主题是默契双星，新片 87 关注选人和起跳时机。
- `acceptance.json` 比较全部 583 帧的解码亮度和原生重绘，最大单帧平均绝对亮度差 1.5091 / 255，且每一帧都复原状态并再走一步。错误签名、空按键、移除指定构图均有反例。`choices.json` 给出两路动作和状态，附原始按键的 `tapes.mjs` 从开局记录。
- `local.json`、`keyboard.json` 记录本地实际播放、触屏模拟和桌面六路键盘画布核对。`reprise.json`、`retry-test.json` 记录青豆重做，键盘与示范终点画布一致，模拟双指另核对成功到站。触控仅在无头 Chrome 里模拟，没有实体手机或真人试玩数据。
- `imports.json` 来自原版工作台文件导入、改路线、撤销。`exports.json` 记录三份正式 assemble 导出的身份、配方和摘要。每份导出在隔离空白页从 T0 以真实键盘事件走到片尾，开局、接手点、片尾共九处与独立修饰绘制逐像素相同。HTML 按需重建，未重复存储。上游源码迭代可能改变摘要，请先查差异。

## 运行

项目根目录用 Node、Chrome、FFmpeg 和 ffprobe。可用 CHROME_PATH 指定浏览器。以下命令读取已交付证据，不重写媒体。

```powershell
$dir = 'studio/highlights/season12'
foreach ($check in 'quick','episode','verify','original','local-check','keyboard-check','retry-test','continuation','contrast','import-check','export-test') {
  node "$dir/$check.mjs"
  if ($LASTEXITCODE -ne 0) { throw $check }
}
```

要重新出片，应先保留这版证据，在独立副本中依次运行 build.mjs --record、verify.mjs --record、episode.mjs --write、board.mjs、contrast.mjs --record、local-check.mjs --record、keyboard-check.mjs --record、retry-test.mjs --record、continuation.mjs --record、import-check.mjs --record、export-test.mjs --record。构图和引擎指纹有变化时先核对，未启动服务或执行外发。
