# 复查第 22 轮

在造场平台根目录运行。交付和回执保存在 [第 22 轮](../../../output/交付/第22轮/先看这里.html) 与 [证据目录](../../../docs/pm/evidence/round22)。Node 24.16.0，Python 3.11.15。所有数据均为内部演练。不要将代码通过、桌面触控模拟或预填答案记成用户意见。

## 接收方只读复验

```powershell
node checks/phase6/branch22/release.mjs
node checks/phase6/branch22/supplement.mjs
node checks/phase6/branch22/overlap.mjs
node checks/phase6/branch22/isolate.mjs
python -B -X utf8 production/mountain/traverse/verify.py
python -B -X utf8 production/mountain/traverse/bridge/handoff.py
python -B -X utf8 production/mountain/lineup/shipment.py
```

第一项校验 44 个交付文件与 68 项留存证据，检查文件集合、内容散列、题序、八组交接和各项指标。第二项核对 Chrome 的附加回执。第三、四项复查同规则和跨三轮输入重放。末三项分别检查接力、双版联调和[六赛制创作室](../../../production/mountain/lineup/README.md)，包含实机短片与接收方解压记录。源端保留对应批次的 .local/p22、.local/weave 和内测导出目录时还能对照原始下载件。

```powershell
node checks/phase6/branch22/guide.mjs
node checks/phase6/branch22/receipts.mjs
```

常规复验不传 --seal、--archive、--install，不改历史结论。若有改变，请另开批次。启动现场演示时先在本机解压整个套件，从「先看这里」进入，记录原片和接手帧的进度、货币、背包与下一步。导出后开新的浏览器上下文，用收到的文件再改一次，核对源文件没有改动。

## 固定抽样

以下脚本从当期样本和原始结果复算。先保留旧版报告，避免混用配置不同的重跑结果。

```powershell
node checks/phase6/branch22/draw.mjs
node checks/phase6/branch22/results.mjs
node checks/phase6/branch22/budget.mjs
node checks/phase6/branch22/triage.mjs --verify
node checks/phase6/branch22/references.mjs --verify
node checks/phase6/branch22/goals.mjs --verify
node checks/phase6/branch22/programs.mjs
node checks/phase6/strict-intent15/audit.mjs
node checks/phase6/branch22/codec.mjs --compare --verify
node checks/phase6/branch22/discover.mjs
```

需全量重新生成时，按下列顺序分别保存每次的输出路径。重新生成会产生新目录，与本轮留证分开处理。复审台按相同顺序接收四个批次标识。首次环境需设置 PW 指向 Playwright 模块目录、GAME_CHROME 指向要测的浏览器、ZC_BASE 指向本机平台回环地址、ZC_REVIEW_EDITION 为 22。

```powershell
node checks/phase5c/first100.mjs --historical
node checks/phase6/priority-replay.mjs
node checks/phase5d/arrangement-replay.mjs
node checks/phase5c/first100.mjs --smoke
```

固定原分工、锁定玩法、允许全部换位、官方推荐各自记分。12 份补答只看复现性。新抽 1,019 组未参与调参的样本，不能和原百题合并。看同规则占比时同时给出分母和样本量，不能用更换美术或标题稀释相同操作。

## 现场故障优先级

1. 原片接手后与导出初始局面不同，先看 [状态交接](../../../docs/pm/evidence/round22/codec-final.json)、[接手实测](../../../docs/pm/evidence/round22/first-hands.json)。
2. 能玩但提取的玩法没有体现在结果里，检查 [同一帧决策](../../../docs/pm/evidence/round22/goals.json) 和 [原分工](../../../docs/pm/evidence/round22/as-chosen.json)。两次无效迭代后隔离失败项。
3. 出现只在离线版丢失的动作，交叉检查网页、解压套件和独立放映单页。雪山作品另见 [五赛制编辑](../../../production/mountain/expedition/README.md) 和 [连续接力](../../../production/mountain/traverse/README.md)。
