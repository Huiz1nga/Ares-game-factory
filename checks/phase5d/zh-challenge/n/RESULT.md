# N 批 · 中文商店语义修订与复验

2026-12-15 04:11 北京时间，Node v24.16.0。本轮使用本机商店快照及已有公开校准材料。未使用保留题、开展新盲评或重新计算历史评估。M 入口版本 `6b96ce25edda37a3`，最终版本 `09873592faaa3eb6`。版本号按规则、索引、旧复查清单等文件指纹合成，完整文件哈希见 [NATURAL.json](NATURAL.json)。

## 生产修改

- `library/store-zh/scope.mjs` 识别列表标题、冒号、换行项目、转折与施事。明确由他人或系统处理、玩家旁观、未实现的计划和中英混合的假设会阻断。跨句只在相邻职责、观察关系或明确身份的限定下判断。
- `extract.mjs`、`qualify.mjs` 将前后限制归给对应谓词，保留其他对象的操作、明确的可玩条件及谨慎提醒。道路规划、出餐、组牌按同一能力的操作对象复查。局限明确时，重复口号不能升级。有独立操作证据时允许保留。
- `rules.mjs` 只在现有词表末尾追加词形。原有编号、玩法和手感映射、`index.mjs` 与 `localizedWitness(record,i,v)` 未改。只生成 `facts.mjs` 与 `coverage.json` 两份中文派生产物。先在本地副本构建后校验同步。初次同步后追加的跨句检查发现一处次选错误，再同步作用域修订及对应事实，词表和覆盖统计未再变动。
- 原文未写入共享报告、索引或返回对象。证据位置按 `summary + '\n' + description` 的 UTF-16 偏移计算。逐条核验身份、摘要、规则、强度、位置与词形，并测试摘要、角色、置信度和定位篡改会被拒绝。

## 自然材料

[NATURAL.json](NATURAL.json) 的 `traces` 记录每个来源摘要及规则的变化，`firstChanges` 另记首选变化。2,994 条中缺失 15、无效 45、过短或回退 278，可用 **2,656**，其中直接匹配 2,635、通过原名核验 21。有规则命中的作品从 756 增至 770，玩法 562、手感 315、重合 107。

| 指标 | M | N |
|---|---:|---:|
| 命中 | 993 | 1,018 |
| 强 / 局部 | 915 / 78 | 937 / 81 |
| 强首选 | 806 | 821 |
| 返回词为空的命中 | 116 | 0 |

新增 26，移除 1，降级 2，另有 18 个定位变化，首选变化 41。各项有交叠，首选变化包含定位、优先级、等级或规则变化。两处只支撑交通规划的建城证据降为局部。唯一移除项是摘要 `57319e35…` 的 `product` 次选，原位置 863、长度 7。采集加工由模拟角色执行，用户侧管理市场，原首选保留。逐一检查新增和变动的上下文，全库 1,921 个返回词均可在相应片段中复核。词形吻合本身无法证明语义正确。

[REVIEW.json](REVIEW.json) 仅对比已知 180 个 H 校准槽与 35 个独立正例。强首选从 101 个（100 个有直接依据，1 个局部）变为 102 个，均有直接依据。另有局部 13、无候选 65。含次选的 117 个强命中均有已有复查依据。独立正例同规则从 32 恢复至 35，34 强、1 局部，33 个位置完全一致。另两个同起点锚点收短，分别指向玩家建房与制作菜肴。

**保留失败**。`audit.mjs --strict` 仍退出 1。原始复查清单中按规则和槽位找不到原命中的项从 76 降至 73，其中历史首选有依据而现在无候选的从 9 降至 7。`REVIEW.json` 的 `oldSupportedNowEmpty` 和 `priorLogMismatch` 列出明细。本轮未更新旧清单、标签或放宽历史检查。以上样本属于内部校准，不能据此推断全库准确率。多段指代、跨模式权限仍需判断。

## 合成语境

- [SYNTHETIC.json](SYNTHETIC.json) 分列单句、成对扰动和新增语境。94 条反例均拦截，50 个正例保留，47 强。另 7 条纯英文为范围对照。20 种动作 × 13 种句框中，160 条负向误放由 61 降至 0，100 条正向由 40 提升至 100 个强命中，无跳过。53 条新增语境由 24 条失败降至 0。三组限定与开放的强度均从 2/2 改为 1/2。
- 跨句补测起因及初始 9 条中 5 条失败见 [FOLLOWUP.json](FOLLOWUP.json)。扩至 18 条后，同一中间版本 `fc5b164197716241` [失败 8 条](FOLLOWUP-before.json)，最终版 [失败 0 条](FOLLOWUP-after.json)。这些针对性变式不计入自然材料。

## 复验

在项目根目录使用 Node，无需联网。前四项可直接验证逻辑，`verify.mjs` 若无 M 快照则只检验当前版。自然材料依赖既有 `.local/semantics/`、`.local/store-zh/review.json` 和 `.local/zh-challenge/copies/`。本次含 9 项 Node 测试均通过。最后一条特意展示历史差异，预期退出 1。

```powershell
$p = "checks/phase5d/zh-challenge"
node --test "$p/review.test.mjs" "$p/n/scope.test.mjs"
node "$p/synthetic.mjs" --strict
node "$p/n/verify.mjs"
node "$p/n/followup.mjs" --strict
node library/store-zh/build.mjs
node "$p/n/natural.mjs" --detail
node "$p/n/ledger.mjs"
node "$p/second.mjs" --current --strict
node "$p/audit.mjs" --strict
```

`node library/store-zh/build.mjs --write` 仅在授权重建中文派生产物时使用。普通核验省略该开关。最终自然材料本地复核表为 `.local/zh-challenge/n/runs/live-2026-12-14T20-11-07-300Z.json`。
