# AG · 谁来操作

仅改 `library/action-context/index.mjs`，新增检查在本目录。项目根执行以下命令。

```powershell
node library/action-context/check.mjs
node --test library/action-context/opt-in/opt-in.test.mjs studio/forge/avoidance-tests/boundaries.test.mjs
node studio/forge/avoidance-tests/compare.mjs
```

## 复验

- 既有 476 条公开开发输入均通过。新增 5 组和上一批 7 组共 12 组通过。新增检查涵盖 4 个动作 × 5 种代操作否定 × 5 种手动接续语，共 100 种。另有 44 种拒绝组合、引用与旁观反例、11 条公开函数联查。全部为合成输入。
- 拒绝自动换牌或推箱后，手动要求可以进入候选。换牌短句只在有明确自主操作时补足动词和对象，证据仍用原话 UTF-16 位置。此前 AF 对照的自动换牌例现在 `blockedBySpeech` 为空。
- 拒绝手动操作或两种方式都拒绝时仍拦截。若先说要某个动作，随后说“手动或自动都不要”，只在紧邻且对象唯一时沿用该对象作排除，并要求确认。无对象时不猜。互相矛盾的动作不出建议。
- 拒绝自动前进仍排除固定前进的驾驶与滑翔。拒绝自动补牌仍禁止三条牌路，手动换牌无法消除共同的补牌代价。

## 宿主接法与边界

本轮复查时 `studio/forge/request.mjs` 的 checksFor 已使用下列调用。保留仅限玩法槽的条件以及后续 `blocksRule` 与 `speech.blocked` 并集。

```js
const moves=excludedMoves(s,tokens.mentions.length?null:operationSuggestions)
```

回调仅处理未识别的拒绝动作。空集也可能是刻意保留手动操作，不能再无条件调用正向词典。AF 的 `compare.mjs` 中 `blockedByOuterFallback` 是旧调用顺序的复现，不能视作当前 request 的结果。建议继续将原文交给 parseActions，保留拒绝片段供修订层处理，正向排序只读有效片段。

上层仍可能更保守。在本轮现场，“别替我选牌，我自己换牌”语境层能保留手动动作，修订层仍会询问“别替我选牌”；“不要自动换牌，手动也不要”语境层已拦截，修订层可能追问“也不要”。未改修订层。没有读取真实库、运行整站、保存草稿或验收发布包。
