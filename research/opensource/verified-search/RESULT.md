# AD · 玩法依据查询

[离线页](index.html)　[JS 入口](index.mjs)　[索引数据](catalog.json)　[输入清单与摘要](inventory.json)　[复验数据](verification.json)

直接打开 `index.html`。选“手动移动防误触”“换手轮流”或“资源经营交单”，试着仅改一个数。算例下方的卡片把原场景、调整建议、风险和固定源码分开。点击“版本、适用范围与复测”可查看完整提交、行号、文件摘要和使用限制。页面内嵌数据，查询与算例不发请求。点击外部来源才需要联网。

建议工作台先展示最多三仓，每仓优先显示一条相关原理、原条件、可调整项和风险。来源、许可及其他同仓机制放在展开区。若需求包含设备而查询没有匹配，保留空结果，并允许作者手动选择纯规则，避免暗示已做设备适配。

## 真实机制与三个单项对照

这些算例只运行[本地原创逻辑](probes.mjs)。上游来源用于核对约束。按钮值是本地对照条件，未运行上游工程。

| 查询与去重数 | 依据 | 复现顺序与反例 |
|---|---|---|
| 手动移动防误触 · 16 仓 | [OpenGames 的指针持有者与幅度门槛](https://github.com/open-era/OpenGames/blob/c37c04ef77da00f0960bdaff9cfd2ef2ec4e5c04/engine/input/input-manager.ts#L171-L195) | 甲推摇杆，乙松开，最后取消甲。12% 恰在门槛，未启动。13% 启动，乙松手后仍走，甲取消后停止。只查指针和幅度，未测触屏噪声。 |
| 换手轮流 · 5 仓 | [boardgame.io 的回合流程](https://github.com/boardgameio/boardgame.io/blob/47adef2b46e375999931209ba7b41e9654c506e1/src/core/flow.ts#L466-L477) 与 [动作次数约束](https://github.com/boardgameio/boardgame.io/blob/47adef2b46e375999931209ba7b41e9654c506e1/src/core/flow.ts#L547-L559) | 本地设至少 1 步。甲先请求结束、做一次无效动作、合法走两步。前两次均不计步。上限 2 自动换乙，上限 3 仍由甲决定继续或交棒。上限 2、3 均为实验值。 |
| 资源经营交单 · 4 仓 5 条 | [Wireworks 的订单参数](https://github.com/e308js/e308/blob/e9840d9dc2152f4a56993dc287bd08ff20399450/games/wireworks/src/economy.ts#L27-L31) 与 [经济结算](https://github.com/e308js/e308/blob/e9840d9dc2152f4a56993dc287bd08ff20399450/games/wireworks/src/economy.ts#L95-L116) | 一档 20 件、单价 2、整单需求 5。库存 20、余额 0。需求 4 时拒单且三项不变，需求 5 时清货入账 40，需求 6 时还余 1 点。不涵盖拆单、退款或并发。 |

第四个专题“改版后复验”列出 [AC](../control-portability/RESULT.md) 的七个来源。复验原按键、另找按法、确认预算是否足够应分别记录，详见[独立演示](../control-portability/index.html)。本页没有重新跑生产组件。

## 统计范围

[AB 公开索引](../atlas/ab/atlas.json) 的 442 仓 485 条，加 [AC 公开记录](../control-portability/records.json) 的 7 仓 7 条，共 **449 仓 492 条**。按 GitHub 仓主与仓名忽略大小写合并。同一条机制须满足全部筛选条件，之后才按仓分组。游戏、示例、组件、工具、未标用途各自保留，仓数不能折算为可运行组件数。

- **434 仓有固定实现，共 475 条。** 主定位均对应历史公开记录的固定提交、实现行号、HTTP 200 及 SHA-256。构建时比对本地记录、行号范围和摘要格式，未重新联网拉取正文。文件摘要对应主定位，附加行号是相关阅读入口。
- **15 仓只有线索。** 有 17 仓含文档、教程或其他线索条目，其中 2 仓另有固定实现。即使 README 有提交和行号，也不会因此计入实现。
- **2 仓许可待核，20 仓含需另核范围的记录。** 后者按原始许可描述标明文件限定、引擎条款、多种许可等情况。普通“有许可出处”仅指留有对应依据，不推论其商用条件。代码、美术、模型、音乐、字体、商标、依赖和引擎各自核对。
- [人工整理](principles.mjs) 28 条重点建议，其余沿用原有观察、适用条件和复测建议。设备只按原记录的输入通道及明确场景整理。触屏 15 仓、手柄 7 仓、键盘 3 仓、指针 8 仓、纯规则 15 仓，417 仓含未标明设备的条目。各数有重叠。纯规则表示可单独验算，未声明相应平台支持。
- 常见请求通过有限中文词组匹配，界面会显示识别出的专题或设备。用空格分隔的具体词如“手柄 死区”要求设备与具体词同时匹配。勾选“只匹配原文”关闭意图归类，只检索索引文字。不能进行任意语义理解。来源条目与离线算例一一关联，筛掉对应来源时不展示其算例。

## 制作单接入

工作台可链接 `index.html?mechanism=move&device=touch&status=fixed` 或 `index.html?q=换手轮流`。单独拷贝 HTML 即可离线查询。使用模块时保留 `index.mjs`、`api.mjs`、`catalog.json` 和 `probes.mjs`。Node 24 已复测。浏览器直接打开本地文件时用内嵌页，不依赖跨文件模块加载。

```js
import {search, createSearch, probe} from './index.mjs'
const result = search({q:'手动移动防误触', device:'touch', status:'fixed',
                       licenseStatus:'proof', license:'MIT', limit:3})
const first = result.items[0]?.entries[0]
console.log(result.summary, first?.principle, first?.observation, first?.parameter,
            first?.risk, first?.source, first?.licenseUrl)
console.log(probe('order', 5))
```

`search` 和 `searchVerified` 等价。返回 `{summary,plan,items:[{repo,entries}],offset,limit}`。计数覆盖所有匹配结果。每页按仓切片，默认 10 仓，上限 500。过滤条件如下。

| 字段 | 可用值 |
|---|---|
| q / literal | 最多 240 字，literal=true 关闭词组归类 |
| mechanism | move、turn、order、replay，或索引中的中文机制标签 |
| device | touch、pointer、keyboard、gamepad、logic、unknown |
| status | fixed、leadOnly、lead、external |
| licenseStatus | proof、review、pending、reported |
| license / engine / role / topic | 精确文字，选项从 createSearch().facets 获取 |
| offset / limit | 非负整数，limit=0 只取统计 |

## 外部扩展

可选传入 `createSearch(patch).search(filters)` 或 `search(filters, patch)`。对应总控给出的 version 1 格式，根对象含 records，每条含 repo、commit、engine、license、licenseProof、tags、lessons，每项 lesson 含 principle、parameter、risk、path、url、blob。许可也须有 path、url、blob。固定文件 URL 须与仓名、40 位提交、文件路径一致，实现条目需行号。文件摘要支持 40 或 64 位十六进制。单份最多 128 仓、每仓 24 条，页面和命令行限制 3 MiB。可在页尾选择本地补丁，或由调用方传入 JSON 对象。不会写回已有索引。

同仓合并，完全重复的扩展条目不重复计入。扩展记录标成 `external / reported`，不自动提升到历史固定实现。总控的 8 仓未纳入本次分母，尚未加载实际补丁。验证使用已有 AC 同仓记录和仅存内存的格式夹具。异常文件整批拒收，页面保留前一份有效结果。

## 复验

在本目录执行以下命令。前两条只检查，不更新证据。最后一条留给合并方在扩展文件准备好后使用。

```powershell
node build.mjs --check
node verify.mjs
node query.mjs "手动移动防误触" --device touch --license MIT --limit 1
node query.mjs "换手轮流" --device logic --limit 1
node query.mjs "资源经营交单" --limit 1
node query.mjs --patch ../play-controls/records.json --limit 0
```

[验证器](verify.mjs) 覆盖三组各三档边界、仓名去重、跨条目错误合并、分页、同仓与新仓扩展、八组非法扩展，以及单文件页的筛选和按钮事件。按本批限制未开新窗口、服务或自动化任务。页面验证采用 Node 模拟 DOM 事件，未做浏览器排版、真机触控或真人体验验收。
