# H 批 · 进阶目标和两版对照

**建议先接入 [goals.css](goals.css)**。基础版的两处旧问题已修好。进阶模式的目标条增加了 32 px 高度，横屏全屏准备页的透明遮罩仍会拦下“退出”，844×390 的画布还被裁了 14 px。另有独立 [compare.css](compare.css) 改善手机对照的首屏可见性。两份样式都只在隔离测试页验证，未修改产品。

## 进阶横屏

在 [组牌](http://127.0.0.1:47361/studio/forge/?mode=deck) 或 [故事](http://127.0.0.1:47361/studio/forge/?mode=story) 点击“加个挑战”，再点全屏，保持未开始。667×375 点 (634,319)，844×390 点 (811,334)。工坊及断网 HTML 共 8 次点击中心，事件都落在 DIV 上，仍在全屏。开局后可正常退出。最新重导也在 667 复现中心被挡。

- 主矩阵含上述两类、[放置](http://127.0.0.1:47361/studio/forge/?mode=idle) 和 [工坊](http://127.0.0.1:47361/studio/forge/?mode=workshop)，各跑在线和导出离线版，尺寸为 320×568、390×844、480×320、568×320、667×375、844×390、1440×900。手机点全屏，桌面保留内嵌。56/56 中心启动、首次画面点选、暂停继续、重开回零成功。五个阶段的附加进度行都完整且不与控件重叠。横屏内嵌页进入全屏前仍可能要滚动。
- 其中 568、667、844 三档共 24 例准备态退出中心被挡，844 共 8 例画布顶部超出可见范围。候选仅调整带进度条的触屏横向全屏布局。对照点击 8/8 退出，四档横屏共 32 例启动、点选、暂停继续、退出和画布可见性通过。[原版](evidence/local-deck-844x390-ready.png) · [候选](evidence/candidate-deck-844x390-ready.png)
- 四个原版在工坊与断网 HTML 都用触控推进目标。首个主动输入距开局松手 52–56 ms，均被接受。进度更新和暂停保留一致，见 [故事交接](evidence/growth-offline-story.png)、[组牌替换 1/1](evidence/growth-offline-deck.png)、[放置双产 1/2](evidence/growth-offline-idle.png)、[工坊销售 5/35](evidence/growth-offline-workshop.png)。只验证首次进度变化，未做整局通关结论。

## 旧问题与重点击

普通故事全屏 320×568 和 360×780 在开始上沿内侧 4 px 连点，两次都没有误选。故事、组牌在 480、539、540 宽的准备页点重来，6/6 启动并可退出。离线故事两轮各测 5 个触点。约 120 ms 后，原位及偏移 11 px 的 pointerdown 被拦截，12、13 px 正常放行。间隔 305–322 ms 的原位触摸也放行。验证覆盖 235 ms 窗口内外，未精测 234 与 235 ms 的分界。

## 对比两版

开启进阶并开始原局后点“对比两版”。四种玩法各在 320×568、390×844、480×320、667×375、844×390 验证。20/20 A/B 两幅画面的像素采样均随播放变化，暂停时进度与两画面同时冻结。切换 B、退出保留原局、再次打开、采用 B 画面、撤销恢复原参考与进阶目标均通过。另在 320 和 667 上验证采用 B 手感再撤销，8/8 成功。下拉框实触后按方向键与 Enter 选择，未验证真机系统选单。

没有发现横向溢出或操作组件重叠，滚动后可达。初始 20 例仅 4 例同时看全 A/B，320 故事仅显示 B 画面的 47.1%。候选使 20/20 同屏显示并复测上述流程，底部操作仍需滚动。最短竖屏示例会缩小对照画面，建议结合审美判断采用。

[320 原版](evidence/portrait-v2-story-320-open.png) · [320 候选](evidence/testportrait-story-320-open.png) · [480 原版](evidence/land-v2-story-480-open.png) · [480 候选](evidence/testland-story-480-open.png) · [滚到暂停栏](evidence/land-v2-story-667-pause.png)

## 复验与边界

2026-12-15 北京时间 02:30–02:37，基线 `1f2755b`，Edge 159.0.4402.55 内部模拟。新建隔离上下文，打开后再刷新，实际点击导出并以浏览器断网模式重开。主矩阵 `player.css 7053125e`、`runtime.mjs d022affe`，并行工作期间运行时换成 `f6e1d87a`。已重导四份并补跑 320、667 共 8 例和重点击边界。样式文件指纹不变。首试直接读画布触发性能提示，改用独立画布采样后重跑，入表批次控制台警告、报错及页面异常均为零。

[完整摘要](evidence/summary.json) 和 [逐例表](evidence/matrix.tsv) 记录版本、触点、进度和哈希。已校验 422 张原始 PNG，保存在 `.local/visual-release/h/` 对应批次，目录名见摘要 meta。`exports` 与 `fresh` 是两轮离线文件。测试仅为合成操作，不含真机、安全区或用户验收。

在项目根目录运行。第一行校验随附 12 张图和两份候选，第二行快速复测退出与对照，第三行重跑完整批次到新时间戳目录。后两行使用已运行的本机 47361、Edge 和本机 Playwright，可通过 PW 环境变量指定模块路径。

```powershell
pwsh -NoProfile -File checks/phase5c/visual-release/h/run.ps1 -Verify
pwsh -NoProfile -File checks/phase5c/visual-release/h/run.ps1 -Quick
pwsh -NoProfile -File checks/phase5c/visual-release/h/run.ps1
```
