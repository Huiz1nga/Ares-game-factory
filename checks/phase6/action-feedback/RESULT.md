# 触屏缺料与满体力吃果 · AF 批

最终生产差异仅为 `studio/forge/gestures/index.mjs` 和 `production/forge/quest/index.mjs`。已将工坊文件恢复到修复前逐字节一致，SHA-256 为 `4ffee72011ba4eecbdd131546436fc904fae47862c1bf9ed3435772f2e6fd807`。动作键、经营和体力算式、目标、难度与其他作品均未改。此次只做内部合成验证。

## 接口与边界

- 手势层只对工坊加工位开放缺料查询。该位不可用、材料不足且成品未满时，点选走原来的方向和确认路径，由引擎给出原料名、缺量和去向。`available[1]` 保持 false。途中库存或可用性变化会取消原点击，满仓、冷却、空交单等仍按原规则拦截。
- 初版扩大了 `available` 含义并新增 `canExecute`，导致原快照校验不一致。该改法已移除，不需要依赖方迁移。`after-*` 仅保留为初版过程证据，最终复验以 `final-*` 为准。
- 远征只更改果子事件文字和提示框宽度。满体力且净恢复为 0 时显示「吃到果子，体力已满」，其他补给维持原来的实际增量，星星和双收文案不变。

## 浏览器前后对照

在独立临时配置的离线 Chrome 159.0.8154.58 中运行本地生产场景、导出装配器、播放器、手势、开局提示和样式。使用真实浏览器输入事件，播放器的只读观察回调记录状态。手机为 390×844 触屏模拟，桌面为 1280×760 键盘。无物理手机或真人样本。固定合成起点为 ink、snap、普通、种子 4216、目标 5。

| 检查 | 修复前 | 修复后 |
| --- | --- | --- |
| 工坊 pulse 直接点灰色榨汁 | [未发出事件](before-workshop-touch.png) | [还缺2份苹果，去采果](final-workshop-touch.png) |
| 工坊按右再按空格 | [已有反馈](before-workshop-keyboard.png) | [和直接点选相同](final-workshop-keyboard.png) |
| 远征 sweep 触屏确认后按住右键 | [体力 +0](before-quest-touch.png) | [吃到果子，体力已满](final-quest-touch.png) |
| 远征空格确认后按住右键 | [体力 +0](before-quest-keyboard.png) | [新提示完整可见](final-quest-keyboard.png) |

工坊直接点缺料后仍为 5 币、0 苹果、0 果汁、0 分、0 罚时。再点一次后直接点采果、榨汁、交单，[恢复成交](final-workshop-recovery.png) 1 单，实采 3 苹果、耗 2、剩 1，产出和交付各 1，结余 10 币。远征两种入口都记录 5/5 体力、1 果、0 星、0 分。事件、按键和源文件摘要见 [修复前](before-events.json) 与 [最终版](final-events.json)。

## 复验

在项目根目录运行以下命令。常规复验不会覆盖截图或报告。浏览器脚本通过管道启动本机独立无头 Chrome，可用 `FORGE_CHROME` 指向已安装的 Chromium 程序。临时浏览器目录仅在本检查目录下创建并在退出后清除。

```powershell
npm run test:weave
node --test checks/phase6/action-feedback/feedback.test.mjs studio/forge/gestures/tests/*.test.mjs
node checks/phase6/action-feedback/browser.mjs
```

项目 test:weave 47/47 通过，包括重新搜索的 33 个局面与原结果逐项一致。原手势 17 项及本目录 6 项测试均通过。每类各 27 组配置，覆盖三分支、三手感、三难度，并轮换画面、目标和种子。另测缺 1 苹果、满仓、取消手势、途中补料不代确认、收市、往返不能重复领、摘星后吃果如实显示「体力 +1」。浏览器实测限表中两条路线，尚未验收完整创作室或重新发布的交付包。
