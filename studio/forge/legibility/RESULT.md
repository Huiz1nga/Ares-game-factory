# 玩法信号辨识 · 第 13 轮 X 候选

直接打开 [review.html](review.html) 看同帧左右对比和弃用初稿。文件仅引用本目录截图，不需要服务器。左边保持公开绘制结果，右边复制同一帧后再画提示。未接入主线，未改生产、外壳、手势、玩法或旧证据。

**优先给组牌连锁加花色。** 画面提示“接蓝牌”时，鲸和贝壳分别在左右两张，右牌又处于暂时锁定。原图能看出锁定，弱色时难从插画推断两张都属蓝牌。候选在三列按原顺序放叶、水滴、火苗及绿、蓝、红短字，锁定或回收单独附记。[桌面同帧](evidence/final-pairs/mono-deck.webp) · [窄屏确认后](evidence/live-final/tap-deck.webp) · [全灰三种牌局](evidence/contrast/deck.png)

## 九类现场结论

风险按在现场看不清时是否会影响下一次选择排序。各行链接打开同一类的三个模式，依次为 sweep、switch、pulse。双边均追加完全去色，专供诊断。真实生产黑白仍有残余色彩，部分棋盘有颜色保护。

|场景|观察及取舍|建议|
|---|---|---|
|[组牌 deck](evidence/contrast/deck.png)|连锁直接用色名提示，牌面只画物种。其他两模式不要求花色，避免暗示要凑颜色。|优先 pulse 画内。其余仅画外说明可出、回收、锁定或选牌。|
|[合并 merge](evidence/contrast/merge.png)|果形已不同。352 宽二级角标很小，当前桃子 2 与已选柠檬 1 不能合并。|优先 switch。对照两格果名和等级，连线显示路径长度，不提示该怎么走。|
|[收集 collect](evidence/contrast/collect.png)|同款茶桌有两张，光晕弱时容易走错。困难模式只有一颗心，一次误放就可能结束。|优先 sweep。标出已高亮家具的列，不提供可落格。另两模式读底牌或被挡状态。|
|[远征 expedition](evidence/contrast/expedition.png)|日月本就有轮廓。船存图标很小，背包与库存分开后能看见卸货前后变化。换潮时开闭和珠数同步交换。|switch 与 pulse 优先。低氧、停靠优先于平时标签。闭贝额外耗氧仍由原提示说明。|
|[战术 tactics](evidence/contrast/tactics.png)|青点和圈形不同，密集的布灯路线容易混淆等待与不可选。|按当前格说明可选、等待或不可选，只解释已画出的下一步。|
|[解谜 logic](evidence/contrast/logic.png)|方箱与圆圈、箭头桥与叉号桥、星圈与菱形仍可辨。|可选图例。踏板只报当前序号，移动期间暂隐。|
|[机关 circuit](evidence/contrast/circuit.png)|星与月本身可区分，错接的小叉可能被忽略。|pulse 汇总亮灯与错接数。整列移动，不能把单格颜色说成整列状态。|
|[探索 traverse](evidence/contrast/traverse.png)|水滴和路牌本来有形状，原提示已给方向。人物、补给和路牌会移动。|仅画外，可省略。讲的是两支岔路的左右关系，非当前转向建议。|
|[生存 survive](evidence/contrast/survive.png)|盾与双箭头已有形状，文字很小。深色城市的暗影仍难辨。|仅画外。两个选项按相互方位描述，冷却或蓄势单列。未改善暗影主体对比。|

[深色合成调色及组牌、解谜、合并](evidence/final-pairs/deep-deck.webp) · [采贝、探索、陈设](evidence/final-pairs/deep-expedition.webp) · [战术、机关、生存](evidence/final-pairs/deep-tactics.webp)。每格 352 × 198，同行左右来自同一局第 66 次 step。其余 mono 桌面配对在 [截图目录](evidence/final-pairs/) 中。调色数组和输入见 [scenes.mjs](tests/scenes.mjs) 与 [portrait.mjs](tests/portrait.mjs)。均用合成配置。

## 接入

[单文件 index.mjs](index.mjs) 仅导出自包含 `createSignalAid(config)`，没有导入、网络、顶层 DOM、输入或计时器。可直接嵌入离线脚本。每局新建一次。建议设为可关闭的辅助模式，优先试组牌 pulse、合并 switch、陈设 sweep。若已占用顶部或画面布局改变，一律改用外部文字。

```js
import {createSignalAid} from './legibility/index.mjs'
const aid = createSignalAid(config)  // 不支持时为 null
// 在现有 decorate 完成画面、调色与可见性保护后调用
function renderCues(ctx, snapshot, mode, outsideText) {
  const s = {...snapshot, mode}
  const onField = aid?.inline && aid.draw(ctx, s)
  const text = onField ? '' : (aid?.read(s)?.text ?? '')
  if (outsideText.textContent !== text) outsideText.textContent = text
}
```

- 传当前局公开快照和实际模式。`read` 给出 `{text, items:[{symbol,label}], inline}`。不支持、非游玩或指定过渡帧返回 null。用 `.text` 同步辅助文字即可，避免每帧重复播报。没有完整取数时沿用原 HUD。部分引擎不返回完整配置，调用方仍须把同一局的快照和适配器配对。
- `draw(ctx,s)` 只接受 960 × 540 原生画布，叶、滴、火等符号使用 Path2D，中文使用系统字体。画面外两类及非连锁组牌直接返回 false。覆盖少量上方装饰远景，不改底图像素范围以外的交互。不拦截指针。实际画布低于此尺寸、文字太小或无圆角路径支持，建议使用外部文字。
- 另一用法是 `drawStrip(otherCtx,s)`，仅供独立透明 960 × 80 画布。放在画面外并禁用指针，352 宽显示高约 29。和画内标签二选一。暂停、离开或重开要清空外部文字或隐藏条带。播放器暂停不一定触发下一帧，试验用 `.zcplay:not([data-state=playing]) .signal-strip { visibility:hidden }`。全屏布局需主控另验，位置紧张时优先沿用现有 HUD。
- 直接绘制区间经本轮验证为 y=4…66。远征保留中央 x=340…619。探索和生存完全不改场内像素。原有槽位、手牌、棋子和点击判定均未修改。新增标签约 12 CSS 像素，需大字者建议使用可缩放的画外文本。

## 负例与验证

- [弃用初稿中间一行](evidence/paired/deep-tactics.webp) 的「当前 月光」只读取一格，无法代表被选中的整列。修订后同帧显示「星灯 2/3、月灯 0/2、错接 2 处」。切换选中列不改变这些总数。
- 首轮像素检查给所有引擎统一按右再确认，困难陈设直接丢掉唯一一颗心。保留为独立失败测试，验证 lost 时不再提示。像素检查中陈设只移动，其他引擎保留确认。
- Node 9 项通过。324 个组合对照相同输入的原场景与调用候选的场景，校验公开状态、重置。另验锁定与回收、停靠前后、低氧与救援、实际换潮、泉已用、两种奖励从横排换为上下、移动和列动画暂隐、重复家具和误放失败。
- [实绘记录](evidence/matrix-final/records.json) 共 9 类 × 3 模式 × 4 世界 × 原画、mono、deep、noir 四种处理，Chrome 159 软件绘制。108 组同输入跨画法的提示一致。304 张画内只改顶部限定区域，128 张仅外部，船中央与其余受保护像素无改动。每组检查画布状态、快照和清空。这里按配置各抽一帧，不代表所有动画时刻。
- [播放器触控记录](evidence/live-final/records.json) 直接挂公开 mountPlayer 和 player.css。模拟 368 宽、游戏面 352 宽。出牌次数 0→1、选果 0→1、潜水 y 从 148 到约 224、探索 z 从 0 到约 1.63。另测 [960 宽键盘空格出牌](evidence/live-final/key-deck.webp)。无横向溢出，原 HUD 在画面下方，触摸按钮命中。暂停后探索外条隐藏。未实测物理手机、全屏、读屏、色觉缺陷用户或人群成功率。
- [原始初筛 54 帧](evidence/initial/results.json) 用 finish 摘要 f37dc16d1。主线同时更新后，最终配对、完全灰度、像素和播放器都使用 5610ba7a7。配对只比较同帧，未用历史图当左图。player.css 在配对和播放器测试之间从 a451b340d 更新至 7403ec04a。各目录记录了源文件摘要。全灰图是在两侧统一去色后另存的诊断图，未作为生产外观。

## 复验

从本目录运行，Node 24 与本机 Chrome。测试只用 Node 内置库、临时独立 Chrome 配置和调试管道，不启动服务器。可用 CHROME 指向本机已有可执行文件。每次另取新的 `--save` 名称，拒绝覆盖证据。

```powershell
node --test tests/signals.test.mjs
node tests/baseline.mjs --cpu --save=repeat-initial
node tests/portrait.mjs --cpu --save=repeat-pairs
node tests/contrast.mjs --cpu --save=repeat-gray
node tests/matrix.mjs --cpu --save=repeat-matrix
node tests/live.mjs --cpu --save=repeat-live
node tests/review.mjs --cpu --save=repeat-page
```
