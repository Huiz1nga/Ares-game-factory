# 第 12 轮 L 批 · 选择体验修复

已完成 JS 接线与隔离复验。只改 `studio/forge/app.mjs`、`studio/forge/picker.mjs`，证据新增在本目录和 `.local/choice-quality/l/`。未动 CSS、HTML、H 层、目录数据、证据等级、产品默认首选、原 K 批证据和现有端口。并行工作区基线 `1f2755b`，无提交。

[工作台入口](http://127.0.0.1:47361/studio/forge/?guide=1) · [严格复验结果](review.json) · [全库分类统计](catalog.json)

## 已确认的变化

| 现场行为 | 修复与实测 |
| --- | --- |
| 同槽搜索和分类落地 | 精确作品名、英文名或别名优先，完整分类、具体动作、处理名称和节奏词直接匹配对应候选。分类与查询取交集，“有依据”仍须该项通过。跨角色查询提示命中哪一槽、当前只改哪一槽。无候选的同名作品在“全部”仍可选。搜索“山野探路”首 48 条错位从 47 降到 0，[全部](desktop-all-search.jpg)和[分类](desktop-filtered-search.jpg)一致。水墨江山全库 2,397 款，实测向导排除前一款后[搜索前后均 2,396](desktop-ink-search.jpg)。 |
| 特征判断 | 不把题材自动升级为证据。像“连续变向”这样的线索会说明[借变向改成驾驶](desktop-semantic.jpg)，底层判定仍由原模块负责。原为联想的选项在列表、换位预告和特征选择中继续标联想。恢复弱项后也核对了 `tentative`。 |
| 追问与改回答 | `?` 回答、`@` 手动选择和候选键分别保留。三槽答完后均可“改回答”，[当前项](phone-no-current.jpg)明确标记。回答与原候选同值也保持自定。更改三槽答案后重载、撤销、恢复、重选原弱项以及旧 `@jump.sweep / @neon / @snap` 配方均经下载复核。[操作记录](mobile.json)及[编辑器](desktop-author-lost.jpg)。 |
| 换位与撤销 | [确认前](edges-swap-back.jpg)显示双方标题、特征、玩法规则、缺口及替换自定项提示。按作品与槽位记住同组三款的选择，沿用原历史栈，记忆不写入导出配方。两次互换后 `traverse.sweep / alpine.gallery / flow.standard` 完整恢复，画面没有退回首选 `dusk.base`。取消、撤销、恢复、重排和手动答案换到缺项后撤销均通过。[边界记录](edges.json)。 |
| 三步返回 | 按步骤保留分类、查询、具体候选、已加载页数和横纵滚动。加载到 96 项后返回，横向 255px、纵向 3807px 与离开前一致，[能看到上次选择](mobile-back.jpg)。重复分工[提示](edges-duplicate.jpg)和空位分别处理。 |
| 固定拍速 | 已选节奏演奏时，手感候选改为说明实际判定容错或连按响应，明确固定拍速和节奏档无效。旧 `tempo` 字段保持兼容。[候选](phone-tempo.jpg)与[实际角色卡](phone-roles.jpg)相符。 |
| 样片的返回链接 | 额外查出同址导航可能保留样片的浏览器状态，点击返回仍在样片中。[修复前回执](sample-before.json)和[旧截图](integration-error.jpg)留作对照，未发现主稿被覆盖。现在显式返回主工作区。样片修改后刷新保持会话版 2/2，返回看到主稿 1/2 且能恢复到 2/2。实际比较并采用 B 版、撤销、原片改版与独立化、断网分享版改难度并再下载均通过。[独立试作](integration.json)。 |

## 验收范围

- 3,341 款共 18,337 个作品与分类关系，其中 8,809 个为次选。编排、压缩与读回一致。精确分类名搜索错位及漏项均为 0。495 个缺项按名可找到且有追问。关系数不能等同于新增作品数。
- 重跑 K 批动态场景，改为从修复后的结果重新取样。真实浏览器点击 37 个入口，核对 1,597 个首批按钮，含 27 次次选落地。六组界面演练下载 93 份配方，另有 5 个单局 HTML 校验摘要与参数并在离线环境启动。[筛选](matrix.json) · [手机](phone.json) · [桌面](desktop.json)。
- 05 组提供的同步样式下，320、352、375、390、412px 视口分类栏均为 44px，文字完整可见。[390px](phone-guide-390.jpg)。样式更改归 05 组。
- [localKit](local-kit.json) 用隔离 `file:` 环境和内存路由从本地项目装载真实模块，模拟宿主的 `read` 与审查数据接口。成功按次选生成配方，仅写隔离上下文的 `zaochang.offline.v1.forge`。未验证总控最终安装包。所有操作均为内部合成，未覆盖实体手机输入法、真人理解度或线上服务。
- 次选记忆只跟随当前三款换位与同组编辑，不跨独立工程、替换作品后的新组合或配方导入。导出固定当前三项，不携带旧历史。宽泛题材搜索仍允许匹配简介，分类精确效果不等于原作完整复现。

## 复验

项目根目录执行，沿用本机既有服务和已安装 Chrome、Playwright。快速检查读取本目录已采集的报告并核对模块摘要，后续版本若已变化请先重跑采集。

```powershell
$qa='checks/phase5c/choice-quality/l'
node --test "$qa/picker.test.mjs"
node "$qa/review.mjs" --strict
```

完整重采集会更新本目录证据。

```powershell
$env:PW=(Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
$qa='checks/phase5c/choice-quality/l'
node "$qa/catalog.mjs"
foreach ($suite in 'matrix','phone','desktop','edges','mobile','integration') { node "$qa/browser.mjs" $suite }
node "$qa/local-kit.mjs"
node "$qa/review.mjs" --strict
```

本轮单元测试 6 项通过，严格复验返回 0。源模块 SHA-256 前缀分别为 `56a6feb8c476`（app）和 `4f6f438871d9`（picker）。
