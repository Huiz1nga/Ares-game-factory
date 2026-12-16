# 同屏接力 · AD 自选接入

只新增本目录。父级场景、作者提示、工作台、素材库和注册表均未写入。生产只需 [index.mjs](index.mjs)，无 DOM、测试或外部依赖，仅引用已有作者模块和按需加载的原场景。

## 可直接审阅

[踩盘开桥](examples/sweep.html) · [渡口交灯](examples/switch.html) · [合拍点灯](examples/pulse.html) · [可改分享版](examples/remix.html) · [导出摘要](examples/receipts.json)

这四份是隔离接线后由现有导出器生成的 HTML。分享版初始为开桥，内部可以选三种玩法。样例配置为水墨、平顺、普通、目标 5、种子 137。三份普通成品解包后按公开五键分别在 836、707、448 个逻辑步完成。每份均在中途触点操作后清空并重开，又在结局后重开、复播相同按键，最终快照逐字段一致。

## 宿主如何接

1. **手动入口**。将 `relayActions` 仅追加在手动动作列表中，沿用 `!blocked(row,0)` 过滤。各行 code 是 `relay.sweep`、`relay.switch`、`relay.pulse`。工作台 manualAction 在点击后才加前缀 ~。不要把这些行送到自然语言自动推荐、候选补缺、角色重排或参考推断。moveDirectory 还被 request 使用，优先在手动渲染处合并。
2. **只解析明确的选择**。fusion/weave/intent 的 authorChoice 入口先尝试 `relayChoice(i,key)`，为空时保留原逻辑。仅数字槽位 0 与三个完整的 `~relay.*` 键能得到 custom / manual / author-design，cues 为空，无 proof。作者下拉若要出现此项，仅在手动菜单追加 `relayEngine` 和 `relayPatterns`。未指定分支不预填 sweep。
3. **呈现与存档**。给手动展示、catalog.label / describe、studio/forge/all.plan 的 kind 和 intent.decisionScope 提供 `v.engine==='relay' && v.mode==='custom' ? relayGame : games[v.engine]`。仅显示列表需要补同屏接力的 label。保持全局 games、available、presets、profiles 和各条 available 列表不变，防止 catalog.offer 的 @ 改编通道意外放行，或改变原有抽样。手感和决策直接复用 [author](../author/index.mjs) 的 describeResponse、describeMechanism、decisionFor、measureFeel 等。不要给 relay 注册附加挑战。
4. **读取与重开**。继续使用 v1 的 options.picks[0]、compact 和 readRecipe，保留另外两槽。配方必须走原校验，不能信任应用后的 applied、显示标题或摘要。`isRelayPlan(p)` 只对已经 readRecipe 重算的结果再核对自选归属和基础参数，不代替配方校验。可用 `loadRelay(p)` 取得原入口模块的 Promise，非接力或不匹配时为 null。已有按引擎路径动态加载的界面可保留原加载路径。普通重开由 mountPlayer 清空旧按键和手势、调用 scene.reset 后重新准备首步。改分支要销毁旧播放器并以新配置挂载。
5. **工作台控制**。在 runtime.controlScheme 里给 relay 分派 `relayControls[pattern]` 的三个值，按顺序为「换人」「接力」「划桨」，都保留四方向键。runtime 会被原样序列化，不能给它加无法在 data 模块中解析的相对导入。可在宿主生成表值，或在网页播放器上层绑定控制表。controls、first-prompt 和制作单直接分派 author 已有的 gestureFactory、createGestures、openingPrompt、firstStep。首步是 mountPlayer 的第六参，途中提示按最新快照调 livePrompt；分享版侧栏对三条规则直接调用 author.describeMechanism。
6. **两种离线版本**。在 studio/forge/embed.mjs 的 playerSource 最开头调用 `const local=relayPlayerSource(source,config)`，有值即返回，否则继续旧路径。传入原始 runtime 文本，务必早于拼接通用 openingPrompt 与手势。接力仅在内存副本中补三套键位，并序列化无闭包依赖的真实首步和手势函数。分享版编辑器会复用同一播放器更换分支，不能只写初始按钮。保留 gameSource 的现有场景、画面及 tempo 路径。runtime 的控制函数声明变化、二次拼接或不支持的参数会明确报错。若宿主将来原生提供三套同名键位，可去掉副本中的键位插入并复验。

## 验证与界限

从项目根目录执行，已用 Node 24.16.0 验证。第二条用 Node 内置的实验性 VM 模块隔离链接，不安装依赖。

```powershell
node --test production/forge/relay/bridge/index.test.mjs
node --experimental-vm-modules production/forge/relay/bridge/verify.mjs --check-files
```

- 3 组接口测试覆盖非法键、错误槽位、旧 @ 和 ? 形式、普通及进阶结果误装、键位切换、重开、首步恢复。生产桥没有设置默认项。
- 验证器读取现有 all.mjs、export.mjs 和 portable/index.mjs 的原始源码，在隔离依赖图中运行它们的 plan、readRecipe、compact、assemble 和 makePortable。用三条无参考候选的合成行替代百科，提供自选解析、局部显示表和作者接口。使用真实 gameSource、生产场景、公共播放器、分享编辑器与样式，不改宿主源码。未自选不能成局，错误自选键与进阶目标均拒绝。配方 JSON 往返后普通 HTML 字节一致，切换沙海与厚重手感后摘要改变并能复播。
- 三个初始分支各生成过一份分享版，逐份解包两段内嵌 ES 模块，校验三种规则、九次换分支和三次恢复最初分支。保留一份分享版成品及全部摘要。检验不写回此前证据。省略 `--check-files` 可在宿主后续有变时单独检验新组装结果；`--save` 用独占创建，仅首次落盘使用。
- **待总控验收**。宿主真实菜单、旧 25 类回归、常规抽取与参考判定、浏览器点击与二次下载均未运行。校验只在 Node 解包实测，未开新窗口、服务、自动化任务或发布。合成行不能当作任何参考匹配的证明。
