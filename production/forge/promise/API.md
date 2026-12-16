# 海灯邮局 · 约定与代价

仅手动选择的小故事。`index.mjs` 无依赖，唯一导出 `createScene(config)`。可去掉 `export` 放进宿主闭包。外壳管理分数、开始、暂停、结算和导出。

```js
import {createScene} from './index.mjs'
const config={engine:'promise',pattern:'sweep',world:'dusk',feel:'flow',seed:42,difficulty:'normal',target:5}
const game=createScene(config)
function tap(key){
  game.step(1/60,{[key]:true})
  game.step(1/60,{})
  return game.snapshot()
}
tap('action')  // 第一封选左，留下灯油。下一步出现点灯，船队不在。
tap('right')
tap('action')  // 点灯送到，得 1 分
game.reset()
tap('right')
tap('action')  // 第一封选右，送油换人情。下一步出现请船，没有点灯。
```

## 快接

- 参数 `world=ink|alpine|dusk|neon`、`feel=snap|flow|weight`、`difficulty=easy|normal|hard`、整数种子 1 至 9999、目标 3 / 5 / 7。单位为送达的信。`draw(ctx)` 用 960×540 Canvas 2D，不改尺寸。`reset()` 同种子复位。
- `step(1/60,input)` 接收持续的 `left/right/action` 布尔值，上下忽略。左键选左项，右键选右项，开局选左。新按下确认立即执行，仍选中同一侧，松开后才能再按。同帧可指定方向并确认。长按方向依次等 20 / 32 / 44 帧后循环切换，每 12 / 20 / 28 帧一次。建议轻点。宿主操作名「确认」，提示「左右选择，确认承诺。留油能点灯，送油能请船。」
- **第一步最快判定**。首帧 `action:true` 即选左，`right:true,action:true` 即选右。一步后均为 `phase==='dispatch'`、`score===0`，`route` 分别为 `lamp` 和 `boat`。先左则 `options` 为 `[walk,lamp]`，先右则 `[boat,walk]`，缺席的行动不能触发。`cause` 说明失去哪条路。
- **无损解法**。在 `pledge` 看 `weather`。`fog` 选左留油，再在 `dispatch` 选右点灯。`tide` 选右送油，再选左请船。每次选择都确认，每封完成得 1 分，资源跨信保留。种子 42 开头依次为雾、潮。固定按键速记 L 左、R 右、A 确认，每键按一帧松一帧，`ARA` 送达首封，续 `ALA` 送达第二封。单按确认第三次绕岸前会用完余时，再绕即失败。
- 背包存灯油。留油 +2，送油换人情 +2。本封合适的专属路线花 1，另一条花 4，库存不足不能执行。绕岸送信花 1 格余时，所攒的资源原样留下。余时为零仍可正常点灯或请船，强行再绕才失败。简单初始灯油和人情各 1、余时 2，普通为 0、0、2，困难为 0、0、1。均为本作原创参数。

## 快照

`snapshot()` 返回副本，含 `status: playing|won|lost`、`score/target/hint/tick`、`phase: pledge|dispatch|end`、`selected:0|1`、`letter/weather/nextWeather/recipient`、`bag/favor/time`、`route: null|lamp|boat`、`cause/event/serial/history`。进行中 `options` 有左右两项，每项 `{id,label,detail,available,resource,cost,gain}`，`id` 为 `keep/give/lamp/boat/walk`。`resource` 为 `bag/favor/time`。`walk` 的余时不足会明示代价，仍可确认并结束。`history` 按有效操作记录，拒绝和等待不记为送达。
