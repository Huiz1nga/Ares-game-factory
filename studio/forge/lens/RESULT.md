# 手感对照器 · 第 11 轮 G

> **第 11 轮 K 更新**　下文保留 G 批当时的现场记录。当前工作台将早按与晚按的容许范围放在“参数”里，拍点只比较实际判定。jump、quest、duel 保持各自按键顺序，末尾延长至 132、150、120 个屏幕步。现行行为、时长和截图见 [K 批复验](../../../checks/phase5c/duet-qa/k/RESULT.md)。

运行时仅需 [index.mjs](index.mjs)。基线 `1f2755b`，全部写入在 `studio/forge/lens/`。未修改手势、场景、工作台和导出器。仅使用本地合成输入。示例截图来自隔离画布，工作台接线归总控。

## 接入

`makeDemo(config)` 使用 [工作台](../all.mjs) 公开配方的 `plan(...).config`，覆盖 `available` 的 21 类。未知类别返回 `null`。无需 DOM、依赖、存储、随机数或时钟。`name` 为短标题，`guide` 为同一段操作的说明，`frames` 是 60 Hz 屏幕时钟的总步数。`keys(tick)` 对从零开始的整数返回新的普通按键对象，范围外为空。`metric(snapshot)` 只读当前公开快照，初始状态也能显示，随时可重复查询。

1. 将现有配置复制为独立两侧。只比手感就只改 `feel`，保留 `tempo`。如果换的是整份手感参考且同时改变 `tempo`，应写明节奏也发生变化。只比画面时保持手感和节奏，按所选配方替换 `world / look / grade`。保持引擎、路线、难度、目标与种子一致。
2. **一次只创建一段按键**。两侧分别创建全新 `decorate(createScene)(config)`，各自使用独立的 `edgeBuffer()`、时钟余量和得分反馈计时。禁止把演示按键交给原试玩、存档、接力或录制。退出或切换时丢弃两侧。
3. 按 60 Hz 的屏幕时间读取一次 `keys(tick)`，左右使用同一份输入。每次屏幕更新按本侧的 `clockRate` 和 `advanceClock` 推进，之后再用 `metric(side.scene.snapshot())` 更新文字。高刷新率屏幕不要按渲染次数递增。掉帧时依次补齐屏幕步，不能跳过短按或对每个游戏内部步重新取键。
4. 到 `frames` 后停在当前画面。如有提前结束，应冻结该侧。重播应从相同初态开始。过程有差异时宜保留播放和重看，若结果相同，直接显示相同结果。动作没有按场景状态自适应，也不需要事先找到通关路径。

下面是以 `studio/forge/` 为调用位置的最小示例。[可执行时钟实现](tests/player.mjs) 与此一致，测试文件里的动态加载仅供本地复验。

```js
import {makeDemo} from './lens/index.mjs'
import {decorate} from './finish.mjs'
import {edgeBuffer, clockRate, advanceClock} from './runtime.mjs'

function compare(createScene, original, other) {
  const demo = makeDemo(original)
  if (!demo) return null
  const sides = [original, other].map(c => {
    const scene = decorate(createScene)(c)
    return {c, scene, edges: edgeBuffer(), debt: 0, ms: 0, s: scene.snapshot()}
  })
  let tick = 0
  function screenStep() {
    if (tick >= demo.frames) return false
    const k = demo.keys(tick++)
    const raw = (k.left ? 1 : 0) | (k.right ? 2 : 0) | (k.up ? 4 : 0) |
      (k.down ? 8 : 0) | (k.action ? 16 : 0)
    for (const a of sides) {
      if (a.s.status !== 'playing') continue
      a.edges.push(raw)
      const rate = clockRate(a.c, !!raw, a.ms)
      a.ms = Math.max(0, a.ms - 1000/60)
      a.debt = advanceClock(a.debt, rate/60, dt => {
        const m = a.edges.take()
        a.scene.step(dt, {left: !!(m&1), right: !!(m&2), up: !!(m&4),
          down: !!(m&8), action: !!(m&16)})
      })
      const s = a.scene.snapshot()
      if (s.score > a.s.score) a.ms = 124
      a.s = s
    }
    return true
  }
  // 分别调用 side.scene.draw(ctx)，显示 demo.metric(side.s)。
  return {demo, sides, screenStep}
}
```

## 演示与实测

[完整按键、分组结果和源码摘要](evidence/results.json) 中 `defaults` 逐项给出配置、按键变化时点、实际推进的游戏步数和结束指标。手感顺序为灵敏 `snap`、平顺 `flow`、惯性 `weight`。脚本长 1.50–3.95 秒。除节奏按公开谱型和难度选择固定短段，所有按键时点均只取决于玩法。没有按手感、种子、画面或任何局内反馈换键。

| 场景 | 操作与指标 | 公开预设举例 |
| --- | --- | --- |
| drive、fly、traverse、sport | 先拨方向再松手，读车身离道心的距离、横移和高度、行走路程或球员及准线偏移。单位为游戏内米。 | [探路换画面](evidence/final/traverse-art.png) 三侧均走 1.79 米 |
| jump、quest、survive、aim | 小跳或转折，横向位移按 960 画宽换算，纵向按 540 画高换算。远征先确认当前默认卡片，仅作起步演示。星标只移动，不按拍摄。 | [小跳](evidence/final/jump-feel.png) 向右移动画宽的 4.3%、3.0%、1.5% |
| duel、stealth | 五次交替换台看起跳次数，屋顶折返看完成步数。 | [折返](evidence/final/stealth-feel.png) 完成 6、5、3 格，后两档最终都在第 4 行 |
| deck、workshop、idle | 按住右再按左，只选中工位或卡牌。 | [选牌](evidence/final/deck-feel.png) 第 1、3、2 张 |
| tactics、collect、merge、settle、circuit | 先向左移动再按右，读光标的行列。从左上角第 1 行第 1 列计。不执行交易、建造、旋转或确认。 | [建造选址](evidence/final/settle-feel.png) 第 5、4、3 列 |
| story | 两次确认后分别立即和稍晚改向，观察所处页面、改向是否撤回以及剩余改口次数。 | [改向](evidence/final/story-feel.png) 已改口、在看回信、已撤回 |
| logic | 右上左下依次按住，显示引擎尝试次数、移动或停步、实际走过的步数。遇阻沿原脚本继续。 | [四向](evidence/final/logic-feel.png) 走 12、8、6 步 |
| pulse | 略早试拍，长音还会早松。双轨固定先左后右，即使第一音在右也不追踪。困难短音只按一次，避免连错两次结束。 | [抢拍](evidence/final/pulse-feel.png) 命中 1、2、0 次。“可早”是容许提前量，不是实测误差。 |

## 覆盖和边界

- 21 个工作台预设分别固定其余配置，只换三种手感，三档结束指标均可区分。此为公开预设的内部复演，不可外推为玩家感知差异或主观偏好。
- 另试 21 类 × 3 路线 × 7 种时钟配置（含省略和 steady）× 3 难度 × 4 世界，共 5,292 组三档对照、15,876 局。目标轮用 3、5、7，种子按确定序列取值，含 1 和 9999。只比较实际结果，剔除节奏容许提前量和机关尝试次数。4,985 组三档结束指标互异，213 组只出现两种结果，94 组三档相同。最后一类均为机关，按键受阻时同样的有效步数很常见。全矩阵未提前胜负。部分机关移动会触发真实得分。
- 逐屏幕步比较，5,236 组三档有不同的指标变化过程。余下 56 组均在困难节奏短音或双轨，灵敏与惯性都判抢拍。见 `collisions`。仅显示“可早”的差异不能证明本次判定不同。驾驶、收集、换台等也存在到最后两档停在同一位置或得到相同数字的情形。指标不同不代表人人都能看出差异。
- [浏览器复核](evidence/final/report.json) 在 Chrome 159 隔离画布中跑了 21 组换手感及 21 组换世界和美术处理。每组 3 侧、每侧 6 个时点，共 756 次实际绘制。每次绘制前后的快照一致，浏览器采样指标均与 Node 一致。画面本体的逐时点校验值不含说明文字。每张对照图横排 3 个 352×198 画面，保留 26 张。页面异常和外部页面请求均为 0。
- 这里验证脚本与真实场景接口，工作台总控界面、实体手机、可下载作品和真人体验尚未验证。集成界面需自行处理暂停、关闭和重播。无须把本测试播放器或浏览器工具放进下载件。

## 从项目根目录复验

```powershell
node --test studio/forge/lens/tests/*.test.mjs
node studio/forge/lens/tests/audit.mjs
node studio/forge/lens/tests/render.mjs
```

Node 自带测试共 6 项。画布复验使用本机 Chrome，亦可用 `CHROME` 环境变量指定，临时配置位于本目录，走调试管道，不开服务。追加 `--save=another-run` 保存到新目录。脚本 SHA-256 为 `eaf2c67554244bb06ae8ad89a530dcfdbdbe5ebea28e6d00ba705e66cfd92b6a`。`evidence/canvas/` 与 `evidence/audit.json` 是修正节拍提示文字之前的过程记录，验收请用 `evidence/final/` 与 `evidence/results.json`。
