# 当前版本的静态首帧

从 `studio/studio.mjs` 接入时，向两个函数传同一份当前参数。`plan.summary` 与 `plan.applied` 可能仍是初版，不能替代当前规则。

```js
import {mountFrame,describeRules} from './actual/index.mjs'

let clearFrame
function showCurrent(host,caption,plan,currentParams) {
  clearFrame?.()
  const current={...plan,params:{...currentParams}}
  caption.textContent=describeRules(current)
  clearFrame=mountFrame(host,current)
}
function leavePreview() {
  clearFrame?.()
  clearFrame=null
}
```

- 普通作品的 `currentParams` 取创作台的 `params()`。组牌传已选玩法的 `decision.plan` 和该版 `params`，或已核验的 `brief.version`。独立设计单读取 `brief.prototype`。不要向函数直接传整个设计单、待选择的分支或尚未生效的修改。
- 输入需要 `engine` 与完整 `params`，支持 `chain`。公开导出只有 `mountFrame(container,plan)` 与 `describeRules(plan)`。前者同步返回可重复调用的清理函数，后者返回单句纯文本。缺参、不可玩、已有冲突或状态非 ready 时仅提示无法试玩。上游继续负责核验需求、展示未支持项和确定能否交付。
- 宿主是专门显示画面的普通元素，别在里面保留概念图。可用 `figure`，将规则放到独立段落以免被现有图注样式覆盖。默认画布宽高比 16∶9，也可指定宿主高度。正式画布某边不足 40 CSS 像素时等待尺寸恢复。组牌建议宽度自适应且不固定高度，在狭长容器内会等比缩小。样式来自本地 `production/deck/deck.css`。
- 同宿主重挂时自动移除旧预览。换页、替换宿主或销毁工作台前显式调用清理函数。预览不接收游戏输入，不触发宿主的 `zc:state`，不计试玩。三类画布取正式 `renderer.size()` 绘制的游戏区域，不包含外部操作栏。组牌保存正式组件的初始 DOM 和 SVG，在脱离文档的节点上销毁交互后放入隔离样式容器。
- 旧的 `studio/tests/probe.mjs` 临时服务器仅匹配单层文件名。若沿用它，总控需要为 `studio/actual/index.mjs` 和 `production/deck/` 中的本地依赖增加允许路径。本目录测试使用自己的临时端口，不依赖主站。

## 本地复验

在项目根目录用 Node 24 和本机 Chrome 或 Edge 运行。可用 `ZC_CHROME` 指定浏览器。第二条默认不覆盖证据，显式传 `--record` 时更新本目录的 PNG 与 JSON。

```powershell
node --test studio/actual/tests/rules.test.mjs
node studio/actual/tests/browser.mjs
```

[桌面样本](evidence/desktop.png) · [手机模拟样本](evidence/mobile.png) · [测试记录](evidence/results.json)

- 规则检查覆盖 192 种参数组合。`docs/pm/evidence/phase4c/flight-v1.json` 和 `flight-v2.json` 只改节奏，首帧相同。正式规则的慢行时长分别为 3.2 和 5.1 秒，快行为 2.05 和 3.4 秒。首次计分实测分别为 3217 和 5116 毫秒，浏览器调度会引入波动。
- 对照组取 `docs/pm/tools/random-06-v2.json` 的同参数霓虹版，确认替换色板才改变该首帧。三种航线样本、配货和方格分别在两种视口下对比完整 RGBA 的 SHA-256。均与同尺寸正式挂载后同步重置的首帧一致。
- 组牌核对正式首屏的面板、状态栏、场景 DOM 和底色，以及触发输入后无交互变化，未做整页逐像素比对。检查隐藏后显示、改尺寸、连续重挂与重复清理。证据是内部合成演练，未接线到创作台，未覆盖物理手机或真人体验。
