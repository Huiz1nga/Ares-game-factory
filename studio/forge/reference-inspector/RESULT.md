# 亲手试三格 · AG

独占目录内的独立候选。复用生产配方、开局提示、实际绘制与同输入回放。没有另做画稿或增加商业素材，不联网，不存档，不提交参考替换。截图只是复验材料。未接工作台或下载包。

## 工作台最小接法

在工作台放一个空容器 `#reference-inspector`。在现有 `show()` 内拿到 `p`、`last`、`create`、`player` 后调用一次。`create` 沿用传给 `mountPlayer` 的完整工厂，含进阶目标、伙伴构图与画面处理。传 `opening` 可省去重新创建一次开局。

```js
import {mountInspector} from './reference-inspector/panel.mjs'

// 每次切配方到 show() 的开头先清理旧组件，未凑齐三项或异步加载期间也不留旧提示。
mountInspector($('#reference-inspector'), null)

// 放在宿主确认 token === revision 且已装载本局之后。
mountInspector($('#reference-inspector'), p, {
  previous: last,
  create,
  opening: player.snapshot(),
  player: $('#player')
})
```

同一容器重复调用自动替换旧实例，只移除自身节点。返回值有 `show(0|1|2)` 和 `destroy()`。`player` 参数是页面上的播放器元素，`opening` 才是刚创建时的公开快照。无工厂时退回文字说明。宿主既有离焦暂停规则仍生效，点“去试玩区”只定位到播放器，不替作者开始、答题或确认。

只需要文字可用 [index.mjs](index.mjs) 的 `inspectReferences(p,{previous,opening})`。未就绪返回 `null`，就绪返回按玩法、画面、手感排列的三项。`proof` 说明来源、强度和边界，`delta` 说明与上一版相比哪些设置生效。另有 `comparisons(c,slot,previous)` 返回临时对照设置，`measureInput(create,c,b)` 返回同输入实测。界面入口为 [panel.mjs](panel.mjs)，样式隔离在 Shadow DOM 中，沿用宿主色板。

## 如何解读

- **玩法**。复用 `decisionScope`、`decisionFor`、`describeMechanism`、`openingPrompt`、`controlScheme` 和 `firstStep`。提示按同一局种子生成，只讲开局，后续局势以游戏为准。显式指定、档案改编、联想待确认、局部动作与主要选择分别标注。
- **画面**。只在公开截图取色与实际配置一致时显示三枚色样。`placesFor` 的地标归造场，水车和高架站归作者。按需创建两个独立实例各画一次，使用本局首帧与上版或去掉一项处理的首帧。纯取色的 `spectrum` 和色样一起开关，避免生成无效画法。整图含角色、按钮和文字。先逐像素比对，再对 RGB 按 0.2126、0.7152、0.0722 加权，均值差四舍五入后小于 3 级写作明暗接近。该提示只描述当帧，不能衡量是否像参考作品，也不能判断玩家能否看出局部变化。
- **手感**。按 `responseFor` 和 `clockRate` 分开说清操作与时钟，沿用 `makeDemo`、`paired`、`observation`。点击只在独立副本中跑完同一段 60 Hz 屏幕输入，报告首次差异与结束时的读数。时长为片段模拟时长。原速与连贯不作差别，拍点玩法不改拍速。读数相同只说明本段和观察项未分开，不推断所有输入都没有区别。

## 实测与反例

- [规则与 231 次同输入记录](evidence/matrix.json)。25 个公开引擎各三变体，再加三项同屏轮流。78 个开局都能从真实快照读到第一步。为覆盖完整规则，普通 75 项中有 63 项使用公开参考选项，另外 12 项通过手动指定规则补齐，接力 3 项也全部由作者指定。按本次玩法样例，15 项有局部或主要选择依据、5 项档案或局部改编、43 项联想、15 项自定。不能据此估算随机命中率。
- 固定一组截图光色和松键减速，逐个规则临时换两种操控，再给非固定拍速者单独恢复原速。231 对中 199 对出现过首次结果差别，其中 24 对结束时又相同。余下 32 对没有首次结果差别，包括 30 个只去掉松键减速的片段和 2 个滑行棋局。后两者的尝试次数有变化，棋局未变。
- [Chrome 159 实机记录](evidence/integration/report.json)。离线临时测试壳挂载生产播放器，跑了上述 78 组和另 23 组公开画法含基础画面，涉及四个世界与七种节奏设置。101 组均能点开首帧对照与同输入实测，前后核对播放器快照和配方。23 组中 6 组仅从平均明暗难以区分。无页面 HTTP(S) 请求与未捕获异常。实测包含 1180 桌面、320 和 390 触控模拟、明暗两套主题、暂停后再试、换配方清理旧操作和不完整配方卸载。并无实体手机、真人或最终工作台全页验收。
- 截图可先看 [开局依据](evidence/integration/opening.webp)、[水车构图](evidence/integration/wheel.webp)、[320 宽高架站](evidence/integration/station-320.webp)、[同世界只变取色](evidence/integration/only-color.webp) 和 [画面有变但平均明暗接近](evidence/integration/close-light.webp)。操作可看 [手填接力](evidence/integration/manual-390.webp)、[暂停局的接力时机](evidence/integration/relay-paused.webp)、[读数相同](evidence/integration/same-reading.webp)、[固定拍速](evidence/integration/fixed-track.webp)。其余目录为试做记录，验收以 integration 为准。

## 复验

项目根目录用 Node 24 与 Windows 本机 Chrome，不启服务器。第二条默认只跑断言。需要新截图时，末尾加未使用的目录名，例如 `node studio/forge/reference-inspector/tests/offline.mjs repeat`。测试使用一次性本地浏览器目录和调试管道，无需账号、外链或现有浏览器配置。

```powershell
node --test studio/forge/reference-inspector/tests/matrix.test.mjs
node studio/forge/reference-inspector/tests/offline.mjs
```
