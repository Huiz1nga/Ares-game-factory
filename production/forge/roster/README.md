# 风铃球场 · 出场与轮休

仅供作者明确自选的原创排阵小样。没有自动登记或评分。三名伙伴、能力、回合表、扣心和轮休数值均为新设计。只借用排阵影响下一次选人的想法，不承诺真实体育规则、赛季、联机或受伤模拟。

## 接入

`index.mjs` 是自包含模块。只有一个命名导出，去掉 `export` 后可放进离线包闭包。画布由外壳管理，逻辑尺寸 960 × 540。

```js
import {createScene} from './index.mjs'
const c={engine:'roster',pattern:'sweep',world:'alpine',feel:'flow',seed:42,difficulty:'normal',target:5}
const game=createScene(c)
game.draw(ctx)
const tap=key=>{game.step(1/60,{[key]:true});game.step(1/60,{})}
tap('right')
tap('action')
console.log(game.snapshot())
```

- `engine` 固定 `roster`，`pattern` 固定 `sweep`。`world` 为 `ink / alpine / dusk / neon`。`feel` 为 `snap / flow / weight`。整数 `seed` 取 1 至 9999。`difficulty` 为 `easy / normal / hard`，依次有 4 / 3 / 2 颗心。`target` 为整数 3、5、7，单位为成功回合。无额外目标。
- `step(1/60,input)` 每次一步，持续布尔按键 `left/right/action`。左右循环选人，按下沿立即移动，长按按上述三档手感分别等 14 / 24 / 34 帧后每 8 / 14 / 20 帧续步。左右同时按互相抵消。`action` 只读按下沿，同帧先选再确认，下一次须松开。忽略上下键。操作名「出场」。推荐外壳提示「左右选人，确认出场。出场后休一轮，记得为下轮留人。」
- 0 橘猫冲刺、1 白兔跳接、2 小熊拦球。双选时任一匹配均得 1 分，下一轮其中一人独有的能力将被需要。末轮单选。已上场者休到另一人实际出场，等候无效。确认轮休者无惩罚也无进度。能力不匹配会损失 1 心，同一轮再试，此人换下原轮休者。若需要的人正在休息，派其他人换防扣心可救场。心耗尽失败。成功达到目标获胜。确认后不自动换人。
- `snapshot()` 可在创建后立即读取。含 `status/score/target/hint/tick/phase/selected/resting/hearts/maxHearts/current/next/players/event/history`。`resting` 无人时为 `-1`。`current` 与 `next` 是可得分的球员编号数组，末轮无下轮。`players` 含 `id/name/skill/available/matches/neededNext`。`reset()` 恢复同种子初态，绘制和读取不推进。
- 种子 42 的开场为冲刺或跳接，下轮只要冲刺。正例「右、确认、左、确认」得到 2 分，满心。反例重开后「确认、确认」停在 1 分，冲刺轮休。再「右、确认、左、确认」花 1 心救回并得到 2 分。以上每个键都按一帧松一帧即可，所有难度、手感和目标通用。
