# 随机三款参考组件

[独立预览](http://127.0.0.1:47361/studio/mixer/) 使用创作室已有的弹窗样式。点击采用后只显示回传 JSON。主创作室入口由宿主接入。

## 挂载

在 `studio/` 下的模块中调用。容器可放在 `.sheet-body` 内，无须另引样式。将 `games` 传为百科的作品数组，可以先缩小作品或时刻范围。

```js
import {mountMixer} from './mixer/index.mjs'
const dispose = mountMixer(container, {games, onAccept, onCancel})
sheet.addEventListener('close', dispose, {once:true})
```

- `onAccept({text,picks})` 中 `text` 为空串。选择按玩法、画风、手感排序，每项只含 `gameId`、`momentId`、`priority:'must'`。沿用复审 06 的锁定方式。宿主负责已有草稿的取舍及新项目接入。
- 点取消调用 `onCancel()`。两种回调触发前均移除组件并销毁试玩。宿主关闭或替换面板时也请调用返回的 `dispose()`，可重复调用。无导航、无存储。
- 按原始用途和已登记的非默认标签抽不同作品。单换优先改变效果，其他两款保持。全换优先三个位置都换，受限作品池可保留无法替换的位置。凑不齐时禁用预览和采用。没有自动降级或补写创意。
- 预览调用 `production/index.mjs` 的 `mount`。只抽航道、配货、方格，三套非默认配色，明快或严格手感。组牌走独立管线，不计入此组件。画风只改配色。手感用移除前后的真实规则状态算时间、步数或重试次数。

## 校验与维护

`production/pipeline/decision.mjs` 间接依赖 `node:crypto`。`decision.browser.mjs` 由 `tests/bundle.mjs` 在本地生成，保留正式决策源码，展开两个无 Node 依赖的输入检查函数并调整导入路径。抽取、预览、采用都经 `chooseGame` 和扩展百科版 `decide` 核对，要求无缺口、无待答问题、三项各自产生变化。采用时再与屏幕显示的方案比对。

生产决策或输入检查更新后运行 `node studio/mixer/tests/bundle.mjs`，再运行下面两条命令。单元测试对照生成物、正式函数源码与实际返回值。当前根测试列表未自动包含此子目录。

```powershell
node --test studio/mixer/tests/mixer.test.mjs
node studio/mixer/tests/probe.mjs --evidence
```

第二条使用已运行的本机 47361 站点和隔离 Chrome，支持 `ZAOCHANG_PORT` 与 `GAME_CHROME`。仅使用内部合成操作。会在本目录 `tests/` 刷新 [JSON 记录](tests/proof.json) 和界面截图。

本批 7 项单测通过。核对 18 种参数组合，当前候选作品数为 585 / 239 / 92。共 916 个时刻各放入至少一组三款参考，与正式决策逐组比对通过，未穷举全部作品排列。1366×850、390×844、320×640 均检查深浅主题、单换、重抽、预览返回、采用、取消、缺项、提交前时刻失效和重复清理。三种试玩分别完成首分与重置，回传后正式预检参数与所玩一致。浏览器手机视口使用触摸模拟，未做真机或真人验收。
