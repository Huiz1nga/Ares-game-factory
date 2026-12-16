# K 批 · 改版来源、对照和两代离线文件

**J 批的三项原问题在本次路径中均未复现。** 独立配方与一句话新建均未继承赛车来源，入口能区分“尝试另一组参数”和“对比刚改的那一项”，第一代与第二代 HTML 不再重名。仍有两项低优先级问题，未发现操作阻断。

## 复验路径

| 检查 | 实际结果 |
| --- | --- |
| 来源与导入 | [首页](http://127.0.0.1:47361/)分别选光遇、极限竞速 地平线 5、无人深空，目标从 5 改为 3，下载《飞过金沙》JSON。再从发现首条赛车片段接手 1/5 分，转向、加速、暂停，做我的版本，换雪岭并[保存《雪脊回线》](evidence/main-saved.png)。此时[导入滑翔配方](evidence/main-imported.png)，三项及 3 分目标恢复，无赛车署名、“还原原版”或“保存改版”。撤销恢复赛车关联，恢复与刷新回到独立滑翔。 |
| 损坏文件 | 先改手感再撤销，留下可恢复的下一版。截断 JSON 末尾 33 字节和替换首个作品编号为不存在的值分别被拒绝。[错误提示](evidence/main-invalid.png)后标题、版本计数、来源、设置不变，点恢复还能回到改过手感的版本。 |
| 写一句新建 | 改版页隐藏了顶部“写一句想法”。返回首页点“说一句想法”，输入“做一个在夜色都市里左右跑、跳上平台的小游戏，操控灵敏。”仅用本地匹配，确认蔚蓝、赛博朋克 2077、传说法师2。新作无原片署名，撤销回到赛车，恢复回到新作。 |
| 另开独立版 | 从已保存的赛车实点[另开独立版](evidence/main-standalone.png)，按钮解除关联，工作台保留三款和设置。脱离前后的 JSON 逐字节相同。撤销、恢复后把独立稿目标改为 7 分并试玩。 |
| 隔日回访 | 隔离进程恢复本次合成本机存储，页面日期加一天。从首页进工作台看到[独立稿 7 分](evidence/revisit-draft.png)，发现页[我的改版](evidence/revisit-mine.png)仅有此前保存的赛车，仍为 5 分。重新下载的赛车配方与初存时相同。再次导入滑翔，撤销、恢复、刷新和打开列表均未产生错误来源。 |
| 对比 | 仅改目标后标为[试两版画面或手感](evidence/main-short.png)，B 仍是其他操控，未宣称比较 5 与 3。单改画面和手感后分别显示“对比上版画面”和“对比上版手感”。打开后 B 分别是[原霓虹都市](evidence/main-artPair.png)和原灵敏操控。 |
| 断网两代 | 首代 `zaochang-remix-drive.html` 在空白断网环境中打开，把标准改成轻松，试玩后导出 `zaochang-remix-drive-5eec0114.html`。另一个断网进程打开[第二代](evidence/offline-child-child.png)，重载仍是雪岭、灵敏、轻松，只有一个播放器。首代重载仍为标准。首代在复原后另存得到后缀 `36fc9fdb`。 |

## 剩余问题

- **低 · 两份不同的首代赛车仍同名。** 雪岭与[水墨配色](evidence/styled-style.png)分别在独立浏览器下载，SHA-256 前缀 `8fd7a066` 与 `bbefeefe`，断网重开验证不同场景，建议文件名均为 `zaochang-remix-drive.html`。未观察到覆盖。可在[首代命名处](../../../../studio/highlights/portable/index.mjs#L42)也加入版本标记。二代命名已经能区分本次修改。
- **低 · 长色调标签挤出孤字。** 选“宣誓”和“要塞十字军东征：决定版”做画面，320×568 和 390×844 均把四字标题的末字挤到第二行，见[现场](evidence/layout-item0w390.png)。667×375 仍是一行。六个布局无页面横向溢出。[窄屏对照](evidence/layout-pairitem1w320.png)会省略超长英文名，特征和按钮可见。附[仅候选的 CSS](title.css)，限制标题收缩并让色调按词换行。在单独隔离页面重测，四例均为[标题一行、标签两行](evidence/balanced-candidate.png)。未写入产品。

## 范围和复跑

内部合成演练，Edge 159.0.4402.55，主流程 390×844。北京时间 2026-12-15 03:13–03:15，Git 基线 `1f2755b`。并行期间主脚本变更，已重跑。入表版本 `app.mjs ab85ee04`、`compare.mjs bb726f80`、`forge.css 51344f18`。初次测试直接找隐藏的写一句按钮，已改走首页。仅样式候选单独注入，正式验证无候选样式。回访通过浏览器时钟模拟，未验证真机或等待实际一天。旧记录无法据此自动纠正，本轮没有接触用户历史数据。

[完整证据](evidence/trace.json)记录各步骤、文件哈希、按钮文本及资源版本。原始材料存放于 `.local/visual-release/k/`，入表文件夹以 `-final` 或 `-final-child` 结尾。项目根目录运行首行核验留证，第二行走主流程，末行重跑全套到带时间戳的新目录。后两行需要已运行的本机 47361、Edge 与本机 Playwright，支持 PW 环境变量。

```powershell
pwsh -NoProfile -File checks/phase5c/visual-release/k/run.ps1 -Verify
pwsh -NoProfile -File checks/phase5c/visual-release/k/run.ps1 -Quick
pwsh -NoProfile -File checks/phase5c/visual-release/k/run.ps1
```
