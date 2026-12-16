# 第 20 轮研发复现

从造场平台仓库根目录运行。交接路径见[第 20 轮简报](../../../docs/pm/handoff-20.md)。本轮只有团队内部演练，真人样本、真机测试、意见与上线状态均不由脚本推定。

## 先判断是哪个版本

- [原放映室](../../../output/交付/第20轮/先看这里.html)和完整压缩包是第一次封存。原来的 26 份文件及校验值在 [guide.json](../../../docs/pm/evidence/round20/guide.json)。压缩包内编辑器使用放映室封存时的版本。
- [创作加场](../../../output/交付/第20轮/挑玩法与接力/index.html)增加玩法范围筛选、隐藏同名结果的提示与双桨接力三种出题方式。这一批的 10 份文件另打一个小包。源代码已经包含加场。以后重建完整套件时，编辑器内容会变化。
- [验收记录](../../../docs/pm/evidence/round20/release.json)包含 37 份文件的合计，外层 SHA256SUMS.txt 逐份列出摘要，校验文件本身不自计。原始 JSONL 行用 checks/phase5/common.mjs 的 canonical 算摘要，HTML 与 ZIP 用原字节。

## 离线核对

在本机用 Node 24 和 PowerShell 7 复核。第一个命令只读已交付文件和存档，其他命令还会复算当前规则、选项和数据。若日后版本变化，历史交付可先单独查第一个命令。

```powershell
node checks/phase6/relay20/release.mjs
$env:ZC_REVIEW_EDITION = '20'
node checks/phase6/relay20/draw.mjs
node checks/phase6/relay20/results.mjs
node checks/phase6/relay20/goals.mjs --verify
node checks/phase6/relay20/references.mjs --verify
node checks/phase6/relay20/triage.mjs --verify
node checks/phase6/strict-intent15/audit.mjs
node checks/phase6/relay20/turns.mjs --local-before
node checks/phase6/relay20/pairs.mjs
node checks/phase6/relay20/discover.mjs
node checks/phase6/episode-index.mjs --season=19
node studio/orchard/counter20/verify.mjs
node checks/phase6/turn20/verify.mjs
node checks/phase6/veer20/verify.mjs
node library/consequence20/scene-check.mjs
node research/opensource/relay20/verify.mjs
node --test library/handling20/*.test.mjs library/consequence20/*.test.mjs research/opensource/relay20/index.test.mjs
node --test checks/phase6/*.test.mjs
npm run test:weave
npm run test:forge
```

- draw 读取封存的 100 题和轮换顺序。[intent.json](intent.json)是事先登记的范围。重放时不使用 --freeze、--record 或 --seal。下一轮用新目录并保留失败样本。results 对每个原选位置比对配置、胜负、重置和零输入。相同配置复用同一逻辑实测，报告另列去重数。固定 100 题与两批 1,019 题是三个独立统计口径。
- strict-intent15 重新检查输入反应与规则集中度。四份浏览器结果以本轮 as-chosen、lock-a、all-roles、official 的 JSONL 和 board.json 为准。原顺序、只保留玩法、放开换位、团队推荐不得合并为同一达成率。
- turns 以独立种子检查 648 组分岔，两条路径只能在一个连续区间输入不同。不得只用位置或动画变化当结果。goals 按同一开局重新出题，只有确实能用输入达成且静置不能达成的目标才提供给用户。
- discover 只比较作者主动筛选。逐项用真实菜单键作配方，固定后两栏，遇到同一作品则使用登记顺序里的下一项。先核对回读再按配置去重跑规则。选中动作和自动首项分别记录。标题个数、引擎种类、规则种类、配置数四者分开看。
- pairs 用三种玩法、九个种子、三种难度、三种手感交叉测试。每份新局和半途接手都会检查只改一次操作、静置、错误配置、两路实际结果和完成步。只在灯亮后确认成绩。传递的题目只能有 v、code、from、key 四个字段，不带自定义执行逻辑。

## 浏览器复演

PW 指向现有 Playwright 包，GAME_CHROME 指向浏览器程序。把两份压缩包分别解压到独立目录。以下用本机本轮归档位置，换机器可改成相同内容的解压目录。用新的临时目录接收截图与下载，避免混合旧记录。

```powershell
$env:ZC_BASE = 'http://127.0.0.1:47361'
$env:ZC_REVIEW_EDITION = '20'
$drop = 'output/交付/第20轮'
$kit = '.local/weave/archives/20b/造场-离线创作套件'
$plus = '.local/p20/unpacked-plus/挑玩法与接力'
$check = Join-Path '.local' ('recheck-20-' + [guid]::NewGuid().ToString('n'))
New-Item -ItemType Directory -Path $check | Out-Null
$env:ZC_ENTRY_OUT = "$check/entry"
node checks/phase6/relay20/door.mjs $drop
node checks/phase6/relay20/journey.mjs show $drop "$check/show"
node checks/phase6/relay20/journey.mjs kit $kit "$check/kit"
node checks/phase6/relay20/journey.mjs web $drop "$check/web"
$env:ZC_CHALLENGE_KIT = $kit
node checks/phase6/relay20/invitations.mjs "$check/invite-kit"
Remove-Item -LiteralPath Env:ZC_CHALLENGE_KIT
node checks/phase6/relay20/invitations.mjs "$check/invite-web"
$env:ZC_CHECK_OUT = "$check/attached"
node checks/phase6/relay20/surface.mjs $kit
node checks/phase6/relay20/first-hands.mjs "$check/first"
node checks/phase6/relay20/partners.mjs "$check/partners" "$plus/造场-离线工作台.html"
node checks/phase6/relay20/picker-ui.mjs $plus "$check/picker"
node checks/phase6/relay20/transfers.mjs "$check/partners" "$check/picker" "$check/takes"
node checks/phase6/relay20/plus-door.mjs $plus "$check/door"
```

- 本机服务只连回环地址，收件端打开本地文件。网页素材只使用已有的官方封面路径。文件版不装外部封面。浏览器测试的视口与触摸是模拟环境。受控时钟只规定实际键盘事件间的显示时间，通关、重开和失败必须从游戏公开界面读取。
- 首次 journey 的第 102 条是挑战难度改挑战，文件没有变化。保留初检 web、kit、show 三份记录。终检查全部 12 处再改版，11 处改为不同难度，故事关单测加入进阶、移除接力点、再关进阶。以 web-final、kit-final、show-final 为准。
- first-hands 对 88 个原有起点不换菜单。对另 12 题，按问题顺序只取首个选项。first-hands.json 与 first-hands-replay.json 只有第 57 题变化。模拟自选不能写回原分工分数。对颜色数组第七项，序列化时 JavaScript 的负零会写成零，仅对该字段作等价核对，保留 jsonZero 标记。
- 新版工作台可在新的 ZC_RELEASE_DIR 下执行 `node --experimental-vm-modules checks/phase5c/standalone.mjs`。partners 与 picker-ui 生成的下载目录可以传给 transfers，后者从真实画布采样、完整重玩并检查无输入分支。plus.mjs 和 pack-extra.ps1 使用本轮本机下载的确切文件，只用于本轮复核与封包。没有本机暂存目录时，直接用 release.mjs 核对成品。
- plus-door 读取已存档的 plus.json 核对解压文件。三个配方通过 data URL 下载，避免 file 协议在某些桌面浏览器中直接显示 JSON。校验从入口点击、下载、重新导入到再次导出。
