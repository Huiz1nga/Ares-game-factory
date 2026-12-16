# T 批 · 双局演练台

本地直接双击 [index.html](index.html)。无需服务器、网络、登录或额外依赖。页面含 8 个生产场景的完整局部副本，画面由各自的 Canvas draw 即时绘制。没有视频、截图或预先绘制的局面。只在新目录交付，尚未接到工作台。

## 体验入口

顶部换玩法、换种子或设定场景、难度、手感和目标。每张卡片的动作都可下拉修改。两边可以互换，也可选同一动作校验一致性。橙色刻度标明首次输入不同的时刻，可跳回选择前、单步、拖动、切换倍率和重播。单步时，按键标签标示即将送出的按键。设置为减少动态效果的浏览器初始暂停。

演练前展示动作、代价、预计观察项和限制。结束时只有实跑状态和输入记录重放吻合才展示结论。“核对输入与结果”可查看当前数值、选择帧及输入序列，并保存当前双局 JSON。换成相同动作时，结果改为完整结束状态一致性检查。

| 演练 | A 和 B 的区别 | 实际核对 | 容易误判的地方 |
| --- | --- | --- | --- |
| deck.pulse 卡组 | 绿蓝红 / 绿红蓝 | 同样三张牌、同样余能，累计产光 9 / 5 | 点亮一盏后牌桌只显示余量，不能用余量当总光 |
| tactics.switch 棋盘 | 向预告格移动 / 留在家里 | 各过一回合，拦截数和站位不同 | 每局来向可变，不能总向一边走 |
| story.pulse 故事 | 用绳换油 / 用油换绳 | 先看后果再确认，核对下一幕已扣的油、绳 | 选择顺序会翻转，只看预览不能当成已提交 |
| drive.sweep 驾驶 | 加速 / 巡航 | 到 A 过首门的同一时刻，B 尚未过门 | 两车用同一条跟弯规则，具体转向会随速度和位置变化。不能推断整圈输赢 |
| pulse.switch 节奏 | 按对应方向 / 首拍两边同按 | 首三拍的命中、失误、能量 | 同时按两边即使时机正确也会判错轨 |
| workshop.sweep 经营 | 两块交大单 / 一块交小单 | 都算一单，收入和留下的木板不同 | 只看分数会漏掉取舍，报价因局而异 |
| jump.sweep 平台 | 按住 / 提早松开 | 同一起跳点，核对星数、着陆平台和跌落状态 | 重手感拿到星后仍可能惯性滑落 |
| traverse.pulse 穿越 | 绕泉 / 走近路 | 两边都停稳点灯，比较实际路程、访泉数、余油 | 泉的位置不固定。到灯旁仍须松手停稳 |

## 接入工作台

[decisions.mjs](decisions.mjs) 是唯一需要复用的无依赖浏览器模块。传本局的公开 config 和该分支的 createScene。模块只创建独立的新场景，从 snapshot 读取手牌、方向、订单、落点等信息，使用 step 和 reset 生成按键。未改写运行时状态。调用者应使用当前版本的真实场景工厂。仅支持表中八个明确分支，其他分支、参数无效或未验证出预定差异时返回 null，不改配方。

```js
import {decisionScript, describe, buttons, reading, compare} from './decisions.mjs'
const plan = decisionScript(config, createScene)
if (plan) {
  const copy = describe(config)
  const games = plan.tracks.map(() => createScene({...plan.config}))
  const masks = plan.tracks.map(t => t.inputs.flatMap(([n, k]) => Array(n).fill(k)))
  // 下方循环为无渲染复算。实际界面按共用时钟逐帧推进，并分别调用 draw。
  for (let f = 0; f < plan.frames; f++) {
    games.forEach((game, i) => game.step(1 / plan.hz, buttons(masks[i][f])))
  }
  const final = games.map(g => reading(plan.config, g.snapshot()).values)
  const verified = final.every((v,i) => JSON.stringify(v) === JSON.stringify(plan.tracks[i].end))
  const outcome = verified ? compare(plan.config, ...final) : null
}
```

- [examples.json](examples.json) 是八组普通开局的序列化样例，合计约 5.9 KB。用于检查格式或回放完全相同的配置。工作台换局应重新计算。全部场景都要求从开局开始，不能接管已玩到中途的状态。
- 每组包含 config、hz、frames、split 和两个 tracks。split 是首次按键不同的零基帧号，两边此前完整状态相同。inputs 中每项为持续帧数及按键位值。左、右、上、下、动作依次为 1、2、4、8、16，0 表示松开。marks 为提示起始帧和说明，end 为核对字段。两局固定每秒 60 步，变速只改外部时钟。
- 演练台把互换后的顺序另记在导出数据的 order，0 表示原 A，1 表示原 B。调用 compare 时按原 A、B 传递，交换显示标签时也交换结论文案。两边同动作时仅比对状态，不用 compare 宣称有差异。

## 复验

项目根目录下执行。构建核验和逻辑测试只读。浏览器脚本用本机 Chrome 或 Edge 启动独立无头实例，使用专用管道，不连接已有会话或共享端口。临时配置在本组目录下生成，退出后移除本次新建的临时配置。

```powershell
node checks/phase6/decisions-live/build.mjs --check
node --test checks/phase6/decisions-live/replay.test.mjs
node checks/phase6/decisions-live/browser-check.mjs
```

- 7 项逻辑测试。四十个等距种子覆盖 1 到 9999，每种手感与每种难度交叉，场景与目标轮换。共 2,880 组双局全部重新生成、序列化、实跑和核对。单组 JSON 最大 1,785 字节。这是抽样，未穷举所有参数。
- 反例是把同一套输入照搬到另外 32 个种子。卡组 10、棋盘 24、故事 16、驾驶 26、节奏 30、穿越 24 组丢失预期差异。经营和平台此次均为零，仍要核对动作时序和实际收益。另保留重手感长按向右导致拿星后滑落的回归测试，当前脚本根据目标平台和惯性提前松手。
- [浏览器实测记录](../../../.local/decisions-live/browser.json) 含 8 组首帧、选择前、结果、重播、同动作与互换的画布像素摘要。8 组都通过正常速度连续播放，正常回放约 1.4 至 6.8 秒。逐步状态检查与像素检查并用。另检查 320 至 1440 像素共七档窗口宽度，未发现页面横向溢出。小屏并排时画布内原有细字较小，建议横屏查看。未进行物理手机或真人可用性验收。
- 本地留有 [桌面实机画面](../../../.local/decisions-live/desk.png)、[移动宽度](../../../.local/decisions-live/phone.png) 及各分支截图，仅作开发复核。页面不依赖它们。生产源码变化后使用本目录 build.mjs 重新打包，再复跑测试。
