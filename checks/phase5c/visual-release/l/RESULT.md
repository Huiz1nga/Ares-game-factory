# L 批 · 手机分类栏和标题

**已修复手机分类栏纵向裁切。** 正式修改仅在 [forge.css](../../../../studio/forge/forge.css)，保留该文件已有改动。搜索与分类栏不再参与纵向压缩，分类按钮至少 44×44 CSS 像素。横向空间不足时可左右滑动分类，结果列表使用剩余高度。短横屏把上一步放入标题行，极矮的宽屏再把搜索移到同一行。互换时将分类位置交给确认说明。

## 现场证据

| 观察 | 写入前 | 写入后 |
| --- | --- | --- |
| 320×568 进入三选 | [分类字形可见 0 px](evidence/before-intro320x568.png) | [完整 16 px，列表可见 296.6 px](evidence/final-intro320x568.png) |
| 390×844 进入三选 | [字形只露 2.39 / 15 px](evidence/before-intro390x844.png) | [完整 16 px，列表可见 572.6 px](evidence/final-intro390x844.png) |
| 667×218 搜索框聚焦 | [分类字形和列表均未露出](evidence/before-keyboard667x218.png) | [一步就能点选，列表露出 78.2 px](evidence/final-keyboard667x218.png) |
| 390 宽纸白主题，画面选“宣誓” | [《松岚回线》的末字单独成行](evidence/before-long.png) | [四字同一行，地貌和色调分两行](evidence/final-long.png) |

前后现场抓取期间，另组更新了选择逻辑。为隔离样式影响，又在相同的 `app.mjs 56a6feb8` 和 `picker.mjs 4f6f4388` 下比较写入前样式和正式页面。旧样式 390 宽只露出 2.61 px，320 宽仍为 0，正式样式两档均为 16 px。只有标为 `control` 的隔离浏览器替换了一份 CSS 响应，未向产品写回旧版。

## 实际操作

- [工作台](http://127.0.0.1:47361/studio/forge/?guide=1)按初开、搜索聚焦缩高、更换参考三类场景去重共 21 组。分类按钮文字纵向完整，搜索和结果首项中心可达。最短 844×196 仍留 56.2 px 列表。分类多于一屏时要横滑，[已滑到最后一组](evidence/catalog-last.png)。
- 在 390 宽逐个点了 24 个玩法、7 个画面和 6 个手感入口，均切换选中态且有结果。另在 280、320、390、480、667、768、844、1440 八档宽度完成三步全库选取、返回上一步、修改、取消互换、切换特征及撤销。94 个界面状态均通过，106 次坐标点按命中中心。其中 6 档实测横滑，320 与 667 另做确认互换及撤销。[横滑分类](evidence/portrait-scrolled320.png) · [最后一步](evidence/portrait-pick320.png) · [换参考](evidence/final-replace390x844.png) · [互换](evidence/landscape-swap667.png)
- 以英雄联盟、极限竞速 6、卡坦岛宇宙依次[补答](evidence/answers-questions390.png)，三次重新进入特征面板均见一个[当前标记](evidence/answers-edit1320.png)。每槽另选后撤销，试玩并下载 JSON。实存自定项为 `?tactics.sweep`、`?ink`、`?flow`。选择和编译逻辑由其他组维护。
- [280 宽改版页](evidence/share-share280.png)导航没有拆字。[普通模式](evidence/share-normal320.png)与改版模式都能触发真实 HTML 下载。两种主题下检验了按钮和弹窗，未变更导出逻辑。
- 组牌开进阶后，320×568、390×844、667×375、844×390 的[对照](evidence/player-pair320.png)播放进度均有变化，进入[全屏](evidence/player-goal667.png)后画布、目标行、开始和退出均完整可点。844 宽另实测开局、方向、动作和暂停。游戏画布为 960×540，实测显示比例与 16∶9 的高度误差小于 1 px。未改播放器和对照布局。

## 复验与边界

[逐项记录及哈希](evidence/trace.json)包括 19 张证据图和 11 组原始报告索引。原始记录在 `.local/visual-release/l/`。2026-12-15 北京时间 03:17–03:26，现场 HEAD 为 `d82e151`，区别于任务说明中的早期基线 `1f2755b`，未切换提交。写入前后 CSS 的 SHA-256 前缀分别为 `51344f18`、`4f9bef75`。主流程载入 `app.mjs 0496d825`，补测为 `56a6feb8`。上述入表记录无控制台警告和页面错误。

使用 Edge 159.0.4402.55 隔离浏览器。软键盘以搜索聚焦后缩小视口近似，未覆盖实体设备、键盘悬浮遮挡或输入法候选栏。窄屏且高度不超过 420 px 时会收起次要提示，保留标题、上一步、搜索和结果。高度 260 px 以内的窄屏有匹配时还会收起数量提示。长条目说明可能需要在列表内滑动。此次检查覆盖选择流程和代表性试玩，不能推断所有参考语义或所有游戏都符合用户预期。

在项目根目录运行。首行验证留证，第二行快速检查当前几何布局，末行用现有 47361 服务完整重跑到新时间戳目录。需要本机 Edge 与 Playwright，可用 PW 指定模块路径。复跑不会改写历史报告或正式 CSS。

```powershell
pwsh -NoProfile -File checks/phase5c/visual-release/l/run.ps1 -Verify
pwsh -NoProfile -File checks/phase5c/visual-release/l/run.ps1 -Quick
pwsh -NoProfile -File checks/phase5c/visual-release/l/run.ps1
```
