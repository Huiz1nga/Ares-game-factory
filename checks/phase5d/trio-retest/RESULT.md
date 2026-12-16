# R 批 · 百科回访和手机副本复测

**五条首用及回访均通过，手机副本双向隔离通过。** 本次未复现三款丢失、重做丢失、作者补选被归为原作、沿用时节奏丢失。建议本轮收口，留下一个手机可见性优化项。

2026-12-15 北京时间 04:30:16 至 04:32:15，Git 基线 `d82e151`。隔离 Chrome 159.0.8154.58，1 个桌面视口和 4 个触控模拟视口，逐个运行。留存的五条路径加载了同一组 17 份受观察文件，响应 SHA-256 与各次采集时的磁盘版本一致，`app.mjs` 前缀 `c882f514941f`，`forge.css` 前缀 `83c9b34b16eb`。采集中途版本变更前的两次预跑另存于 `.local/trio-retest/early/`，不计入结果。Q 批原目录 77 个文件的名称、哈希与复测前完全一致。

## 实际闭环

从空白浏览器打开游戏百科，按 Q 批同一组公开候选逐个搜索、打开详情、分配角色。到工作台后视缺项补选，开始试玩、输入、暂停，改一项画面，撤销、重做、再撤销。下载离线文件并在断网新上下文执行。再从导航回百科，点「继续草稿」，下载配方、点「恢复」、再撤销。五组均重新得到同样的三款顺序、来源、自选键、运行参数和对应导出摘要。44 次配方下载经过解析比对，5 个离线 HTML 的整文件哈希与原配方匹配，均开始、输入并暂停。

| 公开候选情形 | 首次访问实际观察 | 回访及重做 | 记录 |
|---|---|---|---|
| 桌面 1366×850，三项可直接试 | 详情「玩法为联想」与工作台一致，展开问题后首项可见 | 1/2 → 2/2 | [详情](direct-detail0.jpg) · [到达](direct-arrival.jpg) · [记录](direct.json) |
| 手机 390×844，缺玩法 | 保留三款，自己选「选人配阵容」 | 2/3 → 3/3 | [筛选外](fix-exact0.jpg) · [接回](fix-firstResume.jpg) · [记录](fix.json) |
| 手机 360×740，玩法需确认 | 两处均标创意联想，展开后第一个回答位于纵坐标 128 至 190 | 1/2 → 2/2 | [问答](check-question.jpg) · [记录](check.json) |
| 手机 320×640，缺玩法和手感 | 第二个回答选定后，确认按钮完整位于 580 至 624，中心点直接可用。提交提示和试玩入口可见 | 2/3 → 3/3 | [两项选中](double-replied1.jpg) · [提交后](double-committed.jpg) · [记录](double.json) |
| 手机 375×812，缺玩法，手感可沿用 | 提示保留响应和节奏，实点「沿用 · 平顺 · 观察」，导出 `~flow.watch`，含 `tempo=watch`，来源为自定 | 2/3 → 3/3 | [沿用](mixed-replied1.jpg) · [记录](mixed.json) |

三个受角色筛选排除的作品，各测精确标题、公开英文名、短别名和中文别名。**12/12** 直接点「仍用这款」得到匹配的详情标题，均无需清空筛选。包括 Tom Clancy's Rainbow Six Siege、R6、彩虹六号围攻、Armored Core VI Fires of Rubicon、AC6、装甲核心6、Mobile Legends: Bang Bang、MLBB、决胜巅峰手游。探针从公开字段取值。详见 `fix.json` 与 `double.json` 的 `aliases`、`actions`。全程 223 个点击或触控目标中心命中，另有两次桌面键盘输入。按钮在视口外时脚本会先滚动，`before` 与 `at` 分开记录。两个合并补选按钮及上述 12 个入口在点击前都无需脚本额外滚动。

## 手机主稿和副本

1. 再次回访，主稿仍为 2/3，点[另开副本](fix-secondResume.jpg)。[副本](fix-freshCopy.jpg)从 1/1 开始，玩法待选，没有继承主稿重做栈。
2. 副本改选「占格扩领地」，设为挑战、7 分，刷新后保持 4/4，摘要 `7e73a02d342c`。[回主稿](fix-backMaster.jpg)仍为普通、5 分、原回答，2/3，摘要 `4ea776bfa3fc`。点「恢复」变成[改画面后的 3/3](fix-masterRedo.jpg)，摘要 `2248b2fae825`。
3. 浏览器后退[再进副本](fix-copyAgain.jpg)，仍是 4/4 与 `7e73a02d342c`。在副本换路线，种子 42 变成 43，摘要 `ae9accc53bd9`。再次[回主稿](fix-masterFinal.jpg)仍为 3/3 与 `2248b2fae825`，撤销回 `4ea776bfa3fc`。完整摘要与配方字段在 [fix.json](fix.json) 的 `receipts`。

**低风险观察**　在副本滚到配方按钮后刷新，Chrome 恢复到 `scrollY=495`，[这一屏](fix-copyReload.jpg)看得到存配方及导出，但「独立副本」与回主稿链接在屏幕上方（纵坐标 −277 至 −188）。上滑回页首可正常返回。建议在存配方旁保留短标记「副本」，兼作回主稿入口。另可把「还有 1 个版本可以重做」与操作按钮「恢复」统一用词。

## 复核

项目根目录执行下列第一行即可只读核对记录。第二行还要求本机保留五个导出的 HTML。

```powershell
node checks/phase5d/trio-retest/verify.mjs
node checks/phase5d/trio-retest/verify.mjs --require-html
```

如需重采，使用已运行的本机站点 `http://127.0.0.1:47361` 和已安装的 Chrome、Playwright。以下命令会刷新本 R 目录同名记录和截图，保留 Q 批不动。检查器要求同一轮产品版本一致、公开候选与 Q 批相同。

```powershell
$env:PW=(Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
foreach ($caseName in 'mixed','check','direct','fix','double') {
  node checks/phase5d/trio-retest/walk.mjs $caseName
  if ($LASTEXITCODE -ne 0) { throw "采集失败 $caseName" }
}
node checks/phase5d/trio-retest/verify.mjs --require-html
```

仅内部合成流程，未用真人账户、实体手机或设备软键盘。副本限同标签页，未验证关闭后找回。仅验证启动和操作、暂停、配方与摘要一致性，不推算真人成功率、通关率或全库命中率。
