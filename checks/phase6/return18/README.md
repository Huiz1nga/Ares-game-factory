# 造场 R18 复测

只在独立造场项目根目录执行。本轮为本机内部演练。浏览器命令读取 PW 指定的 Playwright 安装与 GAME_CHROME 指定的浏览器，ZC_BASE 可指向已有的本地站点。离线文件用空白浏览器上下文打开。不要把浏览器自动化或通关脚本当成用户评价。

## 只读核验

```powershell
node --test checks/phase6/return18/test.mjs
node library/decision-links18/build.mjs
node checks/phase6/return18/practice.mjs
$env:ZC_REVIEW_EDITION='18'
node checks/phase6/strict-intent15/audit.mjs
```

- test.mjs 核对中文来源、固定五处变动、历史配置、七字段手机输入和二次交接。原始描述只用作本地校验，不装入单局下载。
- coverage.mjs 与 census.mjs 分别统计逐项明确选择后能跑的路线和不重复抽取的 1,019 组。前者不授予直接命中，后者只给出逻辑结果。锁定的报告在 docs/pm/evidence/round18。需要重新采样时另存新版本，不覆盖这一批。
- 当本机保留原有候选构建时，node checks/phase6/return18/release-audit.mjs 复核制作包、压缩包、实录和回读记录。compare-kit.mjs 对照 18b 与 18d 的两个完整解压目录并输出本地对照记录。18d 相比 18b 只改了接力说明、两处跟随皮肤的颜色和校验表。季 17 的重录在 18b 之前完成。

## 在独立输出目录复测

```powershell
node checks/phase6/return18/ui.mjs "output/交付/第18轮/造场-下一步才知道.html" .local/p18/recheck-returns
node checks/phase6/return18/screening.mjs .local/p18/screening-d .local/p18/recheck-movies
node checks/phase6/return18/practice-browser.mjs ".local/weave/archives/18d/造场-离线创作套件/editor.html"
```

ui.mjs 读取第六组实际保留的两份旧文件。从 1/5 继续到 2/5，改画面后留一个自己的局面，再从另一窗口导出三轮版并打完。还验证拒绝错误配置、去掉附带网页代码和保留原稿。screening.mjs 需要 reels.mjs 输出的 index.html、proof.json 和分离的媒体。三种宽度均从实际视频定格，与接手画布、下载文件按 160×90 对照。三款操作反馈与这批图像检测分列。practice-browser.mjs 从网站和离线套件的编辑器点开四个练习并执行首次操作。

## 构建新副本

```powershell
$env:ZC_RELEASE_DIR='.local/p18/another-build'
node --experimental-vm-modules checks/phase5c/collection.mjs
node checks/phase6/return18/reels.mjs ".local/p18/another-build/造场-离线工作台.html" .local/p18/another-screening
node checks/phase6/return18/screening.mjs .local/p18/another-screening .local/p18/another-check
```

始终选空目录。不能把配方还原等同于存档恢复。开始新的编辑操作时，接收到的局面不会自动进入下载文件。所有临时操作只保留在该页。
