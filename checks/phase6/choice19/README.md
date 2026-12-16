# 第十九轮 · 实机抉择与二次分享

从造场平台仓库根目录运行。内部验证使用 Node 24、PowerShell 7、已安装的 Playwright 和 Edge。测试账户、付费服务、外部发布均不需要。固定题与原始输入在 [第十九轮证据目录](../../../docs/pm/evidence/round19/)，当前交付的每个文件都有[摘要](../../../output/交付/第19轮/SHA256SUMS.txt)。

## 复验顺序

```powershell
$env:ZC_REVIEW_EDITION = '19'
node checks/phase6/choice19/draw.mjs
node checks/phase6/choice19/results.mjs
node checks/phase6/choice19/verification.mjs --verify
node checks/phase6/choice19/triage.mjs --verify
node checks/phase6/choice19/examples.mjs
node checks/phase6/choice19/calibrate.mjs
node checks/phase6/strict-intent15/audit.mjs
node checks/phase6/baton16/cuts.mjs
node checks/phase6/episode-index.mjs --season=18
node checks/phase6/return18/coverage.mjs
node research/opensource/decision19/verify.mjs
node checks/phase6/choice19/release.mjs
```

- draw.json 在本轮调整前锁定三款的次序。before.json 是调整前的规则效果。ranking-before.json 是并入新候选后、具体取舍排序前的完整首项和菜单。两份基线含义不同。不要在已冻结的目录重新调用 --freeze 或 --record。下一轮改用新目录。
- results.mjs 的三批样本均做规则演算，另查每份旧配方、无输入、重开、可编辑性和分岔。两组 1,019 题使用相同参考库和不同分工。capacity 只是在指定槽位满足条件时计算不重复作品组合数量。triage 只估算补齐某一栏的理论上限，不能用来替代生成结果。
- verification.mjs 包括伪造出处、语种、位置和词语，错误接力码、异种子、不等长输入、分散改键、只改位置和单步临时误差。进阶复演只允许附加观察目标不同，不能拿同分掩盖途中不同。重试与退出不写回预演得分。
- calibrate 从单独的训练参数给出可复播放法。probe.mjs --long 用未参与这一步的三个种子检查不同设置，写本机临时目录。出场配置由实际作品提供。通用比较只接受一段连续输入不同，其他控制、初始状态、观察时长一致。两种结果无法稳定区分就不提供这项预演。
- strict.json 的历史核对对象为第十八轮。当前逐题结果以本轮 as-chosen、lock-a、all-roles、official 的 JSON 和逐行 JSONL、复审台及其摘要为准。旧脚本 return18/ui.mjs 输出的 edition=18 是脚本所在轮次，核对的是本期 HTML 摘要。

## 浏览器与可交付文件

PW 指向现有 Playwright 模块，GAME_CHROME 指向本机浏览器程序。ZC_BASE 仅允许本机服务。测试完成会留下隔离目录中的截图与下载结果。网站用本机站点，文件版用断网环境。

```powershell
$env:ZC_BASE = 'http://127.0.0.1:47361'
$env:ZC_REVIEW_EDITION = '19'
$drop = 'output/交付/第19轮'
node checks/phase6/choice19/guide.mjs $drop
node checks/phase6/choice19/door.mjs $drop
node checks/phase6/choice19/journey.mjs show $drop .local/p19/verify-show
node checks/phase6/choice19/journey.mjs web $drop .local/p19/verify-web
node checks/phase6/review-desk/verify.mjs "$drop/造场-百题实机复审台.html"
node checks/phase6/review-desk/open-all.mjs "$drop/造场-百题实机复审台.html"
```

将离线套件解压到新的内测目录后，将 kit 入口指向含 index.html 的那一层。该组用独立制作工具重建本轮套件时，确保保留轮次，默认目录可能属于较早的演示。

```powershell
$kit = '.local/weave/archives/19e/造场-离线创作套件'
$env:ZC_RELEASE_DIR = '.local/p19/dist-e'
$env:ZC_BATON_OUT = '.local/p19/verify-baton'
$env:ZC_DECISION_OUT = '.local/p19/verify-decisions'
node checks/phase6/choice19/journey.mjs kit $kit .local/p19/verify-kit
node checks/phase6/baton16/ui.mjs $kit
node checks/phase6/decision17/ui.mjs kit "$kit/editor.html"
node checks/phase6/finder-ui.mjs $kit
node checks/phase6/rescue-ui.mjs $kit
node checks/phase5c/kit-ui.mjs --zip $kit
```

九处分别经过网站、单页和解压包，宽度轮换 320、390、1366。校验同一接力点的原始输入、两路终点、关闭后画面与操作、目标修改、撤销、好友二次下载和失效提示。导航另外在 768、826、1024 三种宽度验收。不会把模拟触屏作为实体机。

复审台使用 first100 --historical、priority-replay、arrangement-replay、first100 --smoke 四次记录。构建时以记录时间顺序传入 review-desk/build.mjs。本轮四份原始运行目录标识保存在 board.json 中。另有 25 个预设控制样本，不能与固定首抽 100 题汇总为同一个成功率。

## 交接到 iOS

[候选改动说明](../../../ios-lab/return19/MAC.md)包括两个入口、取消、带回、连续下载和另存。assemble.mjs v2 只读第 15 轮本机四文件，写入新目录生成差异补丁。bundle.py 在隔离副本上尝试应用并核对摘要。browser.mjs 验证内置网页实际下载与重建。只核对文件，未替 Mac 检查构建。不要重复发送。
