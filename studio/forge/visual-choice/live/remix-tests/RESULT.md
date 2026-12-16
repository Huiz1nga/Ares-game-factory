# AE · 伙伴玩法可改分享版

生产 `makePortable` 已在同一套工作台源码下跑通。只改 [index.mjs](../../../../highlights/portable/index.mjs) 和 [editor.mjs](../../../../highlights/portable/editor.mjs)。本目录只含内部自造用例、测试和复核材料。未改宿主、旧文件或封存资料。

## 分享文件怎么用

在伙伴玩法的“场景”下选择“背景构图”。水墨江山可在默认茶阁与水车之间选，夜色都市可在默认飞鲸与高架站之间选。选择立即重新开局，下方“改了什么”标出自选背景。换世界先回到新世界默认背景，换回来也不偷偷复用。想找回前一份选择用“撤回上一步”。

- 撤回最多保留本次打开后的 24 步设计修改。复原回到本文件收到时的设计，复原本身也能撤回。两者都会重新开局。
- 难度、操控、玩法、配色、节奏与进阶目标沿用分享版已有规则。关闭再打开附加项后，配方相同则文件名相同。
- 下载只记录当前生效的设计。新文件以该版本为复原基准，不带游戏进度、撤回栈或重复控件。缺省不写 `composition`。
- 雪岭、沙海、不兼容构图、绘图能力不足，均按默认背景处理。设备不支持时隐藏选择器、告知回退，重新下载会去掉无法画出的构图。原始文件不会被改写。

## 复核

| 实测 | 结果与材料 |
| --- | --- |
| 1366 桌面与 320 触控模拟，带目标、配色和节奏进入 | [水车](evidence/complete/received-ink.webp) · [高架站](evidence/complete/received-neon.webp) |
| 390 触控模拟，未选时显式提供选项 | [默认茶阁](evidence/complete/default.webp) · [改成水车](evidence/complete/fresh.webp) · [缺少 OffscreenCanvas](evidence/complete/fallback.webp) |
| 两个方向换世界，游玩中下载，再打开 | [夜城重开](evidence/complete/reopened-neon.webp) · [水墨重开](evidence/complete/reopened-ink.webp) |
| 生产文件逐次打开、切换、复原和下载 | [逐步状态与原始画布 SHA-256](evidence/complete/results.json) 中两个 `chosen.hash` 均等于 `reopened.hash`，`inProgress.state` 为 `playing`，重开为 `ready`。改回默认再下载，第三代的 `third.hash` 均等于 `swapped.hash`。未见网页 HTTP(S) 请求或未捕获异常。 |
| 24 个其余公开引擎，每类一份合成配方 | [改前](evidence/before.json) 与 [改后](evidence/after.json) 的 HTML 字节数、SHA-256、文件名和原编辑器函数 SHA-256 全部一致。 |
| 再加仅手动选择的 relay | [25 类隔离核验](evidence/isolation.json) 逐个递归检查内嵌模块。每类分别额外传入水车、高架站，50 份 HTML 和文件名分别与同版干净输入完全相同。relay 无改前基线。 |

在项目根目录用 Node 和本机 Chrome 复跑。测试不启服务器。`--save=repeat` 须指定未使用的新目录名，避免覆盖证据。

```powershell
node studio/forge/visual-choice/live/remix-tests/bytes.mjs
node studio/forge/visual-choice/live/remix-tests/isolation.mjs
node studio/forge/visual-choice/live/remix-tests/roundtrip.mjs --cpu --save=repeat
```

只取公开选项按能力组装，配方固定种子和目标。以后目录、画法、引擎变更都可能令旧摘要失配，先核对依赖再判断。浏览器测试使用 Windows Chrome 159 无头软件绘制、隔离临时配置和本地 HTML。按钮走鼠标或触摸事件，键盘走空格，选项走表单 change。未做实体手机、系统原生弹出菜单、Safari 或真人验收。`complete` 为最终证据，早期记录仅供追溯。

## 总控接入与边界

- 本轮 `readRecipe` 已回传 `config.composition`，`gameSource` 对允许换世界的 quest 已含 `withQuestArt`，本机生产路径无需补接。保持这两项即可。分享版只接受 `ink/waterwheel` 和 `neon/station`。
- 仅 quest 按需生成带选择器的编辑器，当前较原编辑器多 4451 字节，绘制模块由宿主另计。首次遇到一组世界、画法、取色和玩法组合时，临时画两张开局静帧做像素差检查，缓存布尔结果，无第二个常驻玩家。无法读像素时回退默认。检测范围是开局画面，无法预判后续设备丢失绘图上下文。
- 为保持其他引擎导出逐字节稳定，`questEditorSource` 在原编辑器的渲染入口和下载克隆清理处拼入固定本地函数。若更名、压缩或重构这两个位置，唯一性检查会阻止生成有问题的 quest 文件，需同步更新并复跑。配方值只进入 JSON。
