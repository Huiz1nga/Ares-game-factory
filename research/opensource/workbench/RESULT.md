# 造场 · 玩法实验室

第 13 轮 W 批，2026-12-15。新增范围仅限 `research/opensource/workbench/`。原实验页和生产组件保持原样。

**先打开 [index.html](index.html)**。选一个动作，例如“建造”，观察“产量”，再选“挑选位置”。点“堵内口”或“堵外口”，先比较六篮和十二篮，想亲手走完全程再打开潮田工程站，点顶部“围塘”。页面始终提示“这是另一个实验，没有自动改动你的游戏”。

## 两种接入方式

[manifest.json](manifest.json) 是逐项拷贝清单，文件路径都相对于本目录。标准版取 `normal` 数组，精简版取 `compact` 数组。只挑单个实验时按 `entries` 的 `singleFile` 拷贝一个文件即可。`bookFile` 为整册，`tab` 是真实页签或分组号，`step` 给出第一步。`files` 记录 11 个原页的字节数、SHA-256 和所含片段 ID。

|方案|拷贝内容|总量|落点|
|---|---|---|---|
|标准|[index.html](index.html)、下表 5 份整册、6 份单项页|12 个文件，351,564 字节|一招两局的六项直接进入，也能看整册|
|精简|[compact.html](compact.html) 和 5 份整册|6 个文件，166,999 字节|28 项都有明确页签或分组指引|

索引、整册和六份独立页均可单文件离线打开。**保留相邻目录结构**，例如 `workbench/index.html` 的上一层放 `prototypes/lab.html` 等文件。只带索引时预览与筛选可用，缺少哪个目标文件，哪个跳转就会失效。索引不主动探测文件系统。不必另带源码、研究记录、图片或包管理器。

|单独可玩文件|按原页顺序排列的实验|
|---|---|
|[../prototypes/lab.html](../prototypes/lab.html)|架桥、返航、转产、护林、围塘|
|[../constraints/lab.html](../constraints/lab.html)|备货、渡岛、造纸、核验、开窑|
|[../modulators/lab.html](../modulators/lab.html)|海钓、茶铺、跃谷、星港、雪运、双拍|
|[../horizons/lab.html](../horizons/lab.html)|调度、生产、查证、演奏、剧情、路线|
|[../loops/lab.html](../loops/lab.html)|01 月台清场、02 发车、03 落点、04 赴约、05 漂移、06 长音尾拍。02 读取 01 的首次腾空时间|

标准版另带六份独立页，均在 `../modulators/play/` 下。每份只需对应 HTML。

|海钓|茶铺|跃谷|星港|雪运|双拍|
|---|---|---|---|---|---|
|[tide.html](../modulators/play/tide.html)|[tea.html](../modulators/play/tea.html)|[leap.html](../modulators/play/leap.html)|[route.html](../modulators/play/route.html)|[snow.html](../modulators/play/snow.html)|[beat.html](../modulators/play/beat.html)|

### 导航参数

- [建造围塘](index.html?engine=construct&pattern=pulse)、[跃谷](index.html?engine=jump&pattern=switch)、[交叉查证](index.html?engine=deduce&pattern=switch)、[果纸装盒](index.html?engine=dispatch&pattern=switch) 均可直接作为入口。精简版参数相同。
- `engine` 和 `pattern` 只用来排序。具体组合优先，其次是通用关联。只给引擎时允许展示该引擎的模式线索。只给模式不推荐。未知参数、重复键不作为对应字段的有效输入。没有匹配时保留全部片段，明确显示已有引擎暂无匹配。原页链接不带这些参数，不改游戏，不传入作品文本。
- 从公开组件目录名称取 26 个引擎键，每个用三种模式和无模式共测 104 个查询。61 个有相关首项，43 个无相关项。推荐按作者想试的操作和后果整理，只表达相似决策。例如果纸工序比普通仓位更贴近派艇生产，围塘比架桥更贴近水域校准。推理核验与交叉查证分开，长音松手与双拍间隔分开。
- 边界例子包括网球实验可以调旋转，组件没有对应旋转选项。牌组实验能指定回流次序，组件会洗牌。潜运实验按步扣氧，组件按实时负重与深度耗氧。演奏滑杆不等于设备延迟校准。页面的两种结果只代表写明条件的本地记录，不从当前游戏读取数据。

## 已验证的内容

1. [原页复核](outcomes.png) 在本机 Edge 将五份原页原文和六份单项原文分别载入离线框架，点击真实控件或设置原页表单。校验页签、标题及 28 × 2 个结果，再校验六份单项 × 2 个结果。68 次结果全部相符。原实验参数由旧页执行，索引内的预览只展示这两个固定分支。
2. [桌面索引](desktop.png) 与 [建造参数入口](priority.png) 直接以 file 协议打开。[窄屏检查](mobile.png) 用 320、360、412 CSS 像素宽度检查每个片段的选择、两种结果、入口路径及明暗模式。另测组合关键词、无结果恢复、标签和下拉条件。明暗默认继承系统，可手动切换。主色参考公开建造组件的深蓝、奶油白、琥珀与薄荷色。
3. [静态复验](verification.json) 对两种索引检查 62 处相对路径（标准版含 6 个整册副入口），验证同层文件存在、链接不继承查询参数及 16 个重点排序。初测时调度生产把通用仓位排在专用装盒前，已取消这处过宽关联。假设“所有游戏都有可匹配片段”仍不成立。
4. Edge 命令行导出 DOM 两次没有返回正文，已停止用该方法。改用页面内控件检查和两份本地真实目标渲染 [跃谷独立页](landing-jump.png)、[渡口整册](landing-horizons.png)。第二张显示默认“调度”，进入“查证”仍需点页签。上述结果不代表真实手机、全部新标签逐个手点、线上导航或真人体验验收。主线接入由总控负责。

## 复验

在项目内用 PowerShell 执行以下命令。Node 24，无安装步骤。Edge 按本机默认安装路径启动，临时浏览资料只建在本目录，测试结束清理。不开服务器或调试端口。

```powershell
Set-Location -LiteralPath './research/opensource/workbench'
node build.mjs --check
node verify.mjs
./capture.ps1
```

`build.mjs --check` 只读复核两份索引和清单。源码在 `catalog.mjs`、`lookup.js`、`template.html`、`art.js`、`ui.js`。只有当本目录源码确需调整时才运行 `node build.mjs` 重新生成索引与清单。若旧页摘要变化应先重新核查入口和操作，不自动更新旧页。