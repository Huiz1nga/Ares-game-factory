# 潮汐邮局 · 让今天的选择影响后续走法

第 12 轮 Q 窗 · 开源研究 K 批 · 2026-12-15 · 基线 `d82e151`

**先从 [lab.html](lab.html) 试「造纸」。** 点击两条示例，先弃先回时 A 寄出 3 张、B 寄出 2 张。切成后弃先回，A 为 2、B 为 3。九次操作中，A 和 B 只在第八次选了不同的手牌槽。两档最高分都是 3，比较上限无法发现策略已经变化。

五个场景可以自己从头玩，也可点历史记录回到某一步、撤回、换档，或打开「看后果」比较剩余上限。换档按原始动作重放，中途无法继续则显示首个被拒动作，保留旧路线供切回。若从中途另选动作，就从那里另走一条路。切换场景会重开。核验局可换六封信，A/B 示例固定用甲信。展开「制作单与规则来源」可以选取本次复现文字。

## 五个可组合的约束

所有具体数值、六艘船的属性、地图、收益和美术都为本批原创。上游启发的是机制和检查方法。请把参数视作候选设计，未在生产组件中启用。

|约束与作者选项|玩家要付出的代价|即时反馈与多步反证|
|---|---|---|
|共享仓位，2 或 3 格|拿木最多占两格，采花占一格。腾空和装盒各占一步|先捞木再采花，大仓可装盒，小仓第二步就受阻。八步最优从 10 变 15 枚邮票。可迁往工厂送料、建材配给和行囊。|
|一次性补给，水袋 6 或 8 格|每段消耗 2，绿泉首次补 4，上限截断。只有回港才结算|小袋先访泉会浪费 2 格水，路线 A 拿全三印却回不了港。B 第二站才补，刚好归港。换大袋后两条都能完成。适合探索、物流和联网关卡。|
|抽后再弃，回流按正序或倒序|每回合从两张手牌选一张。原料不足时可空转腾槽，仍要付一手|第 5 手首次回流。第 8 手的同一槽位会拿到不同功能的牌。比较手牌、原料、回收列、空转与寄出的张数。能迁往卡组、轮换工位和带等待队列的任务。|
|候选交集，3 或 4 问|每次核验消耗一次机会，只能问能区分候选的问题|星徽能一次找到一艘特殊船，答「无」却留下五艘。三问预算下首问星徽无法保证唯一。其余三种首问均存在保证成功的后续策略。适合线索、订单验真和分类谜题。|
|投资回收，营业 7 或 10 日|开窑付 5、占一天、预热一天，以后每天进账 2。连续摆摊另有收益衰减|只在第四天改成开第二窑或寄售。七日双窑 25、单窑 28。两边都追加寄售、摆摊、寄售，十日双窑 45、单窑 42。适合建造、经营和先囤资源再兑现的玩法。|

**建议首批组合两条就够。** 工厂把共享仓位和延迟回收组合，先检查升级后能否留出补料空间。探索把补给和线索交集组合，先证明最坏分支仍有足够水量回港。卡组把回流和订单交付组合，给出下一批回收顺序。上述组合仍需单独求解，并未借单个实验的成功推断组合一定可解。

## 依据与边界

* [Beltworks 的叠放余量](https://github.com/zerone0x/beltworks/blob/93c41c20ccccbba304b1e445109251a6171a2187/src/sim/inventory.ts#L14) 把同种物品未填满的格子计入容量，[Stockpile 的重量约束](https://github.com/peroksai2-arch/Stockpile/blob/54afae7b62dfd77ad8ed2c02ae65d72cd2502ed5/Source/Stockpile/Private/StockpileInventoryComponent.cpp#L78-L87) 则限制能放下多少整件。[UE 4.25 配方插件](https://github.com/QuantumMidnightStudio/InventorySystemPlugin/blob/58aa3bf0b399e173f0e05ad86075bcbbaec910fb/Source/InventorySystem/Private/Crafting/CraftingUtils.cpp#L24-L51) 逐项核对原料。实验只采用共享物件格，生产若分仓、堆叠或有在途货物就要重算。
* [轨道端口追踪](https://github.com/Wsh7Ash/rail-tangle/blob/3ef2df42489bfc43e6623569bea252738c56ffc2/src/engine.js#L65-L96) 会排除缺口与循环，[距离耗能](https://github.com/navyoo2006/chestQuest/blob/3e5a74020f66ff118d4c592284530357f2f61f7d/chestQuest.pyw#L25-L36) 随位移变化，[灯光恢复](https://github.com/mauArtavia/FairyLights/blob/7fcb7c9a7a2a634dd3c1fc9977acbc2635f55126/src/game/Lantern.cpp#L157-L170) 补的是剩余缺口的一部分。实验用固定边成本和一次性补给，必须同时记住位置、剩余水量和已访集合。
* [牌袋回收](https://github.com/vib80/baseball-deck-game/blob/2f8bb923808047bf5117c8a7ed3bd4bfe9ec46e8/src/engine/rng.ts#L21-L39) 在抽空后再洗弃牌。[下游先腾位](https://github.com/BuggedButPlayable/seed118/blob/d066ff9c5bbac6e3280fa29657fccbb92763edab/game/packages/sim/src/systems/transfer_system.ts#L29-L56) 揭示同一步里先后次序会改变可用槽位。实验改为确定回流，排除随机洗牌干扰。两条示例可在 [recipes.json](recipes.json) 查每一步。
* [可行模型过滤](https://github.com/JamesPortman/beyond-doubt/blob/a670452ac647b26a25e765833b65b97f2318c689/engine/src/core/solver.ts#L62-L75) 对剩余解释取交集，[唯一性复查](https://github.com/NPLMSHJTR/nonogram-lab/blob/0a6d5a5a4d0dcf04008f8d79428d21ea7442dccf/python/src/nonogram/solver.py#L8-L26) 遇到第二解就能拒收，[没有命中的牌](https://github.com/bstnfrmry/hanabi/blob/9a9ce26ab14680cc48f7a105c32faec0cf002804/src/lib/actions.ts#L41-L79) 也可提供反面信息。实验对每个问题分别考察有和无两支，取较慢的一支，再从各问题中取最少所需问数。策略函数不接收来信答案。
* [市场饱和与恢复](https://github.com/shkarsmode/infinity-factory/blob/61c3037e25ac29c2647546a1bde428aa7553b231/src/game/sim/economy.ts#L28-L48) 让批量和分批销售出现差异，[累计投资成本](https://github.com/artinbahmani/merchant-tycoon/blob/e167c1d680cdfef039f481237ec395e3af46013f/app.js#L86-L110) 随购买次数变化，[特定原料升级](https://github.com/quangphung218/coffee-shop-tycoon-3d/blob/68b4de44a761a682a6b9dcf5aa9965454b2f4832/src/sim/inventory.ts#L19-L29) 只影响一部分成本。实验固定开窑成本、生产延迟和连续摆摊折价，用终局现金核算，避免把自动收入误当净收益。

## 制作单接入

[bridge.json](bridge.json) 登记 23 个通用组件，不计独立采收子模块。以现有入口的分支和快照字段判断，同类决策可以复用，未认定实验开关已存在。[author.mjs](author.mjs) 是独立无依赖模块，按引擎和可选路线返回建议。建议调用时带上 pattern。

```js
import { optionsFor } from './author.mjs'
const options = optionsFor({engine:'workshop',pattern:'switch'})
// current.input 和 current.expect 只描述现有组件
// watch、observed 给出观察点
// variants、proposal、experiment、input、expect、limit 用于另行试做和对照
```

|适配范围|组件|处理办法|
|---|---|---|
|9 个有同类机制|circuit、deck、deduce、dispatch、idle、logic、settle、traverse、workshop|共 11 条制作单建议。只返回支持的路线，先用 current 做现状检查。|
|7 个部分相似|collect、drive、jump、merge、pulse、quest、story|只注明能借用的部分，接口返回空数组。|
|7 个不映射或未验证|aim、duel、fly、sport、stealth、survive、tactics|不推荐本批规则，不判断整款能力。|

例如 `workshop/switch` 分别核验额外收入和进货资金。前者看每件增收与添炉投入，后者看升级是否会让空仓断供。`workshop/pulse` 不返回这两条。桥接只核对首方公开实现的文件哈希、行段与快照字段，未启动或改写生产组件。

## 数据和本地证据

- [records.json](records.json) 与 [SOURCES.md](SOURCES.md) 记录上游所有者、完整提交号、实现符号、行段、许可、适用范围、反证输入和 SHA-256。按历史 11 份索引、310 个主仓及 321 个已知名称去重后，新增 **29 个主仓，累计 339 个**。其中 20 个游戏项目、3 个原型、4 个组件、2 个工具。相同桌游的两份独立实现按仓计数，未作为两种新玩法。未排查未声明的镜像。
- 实现环境为 Web 16、Godot 6、Unity 2、Unreal 2、Python 2、C++ 1。两个 Unreal 样本都是组件，分别涉及 UE 4.25 和 UE5。选中仓的 29 份根许可均为 MIT。[联网复核](report.json) 逐份匹配 92 个固定文件。MIT 仅按主许可正文记录，画廊、商店资源、人物、曲目、字体、引擎与依赖不推定授权。未取得或复用上游画面，未导入、运行上游程序。
- [paths.json](paths.json) 统计 21,235 条完整合法操作序列，其中普通四局两档合计 21,055 条，核验局按每个答案和每条路径分别计 180 条。三问档 90 条中有 20 条无法确认，四问档 90 条均可确认。六艘船的 63 个非空候选集另以数组划分复核最坏提问深度。数量按路径计，不是独立玩家、胜率或唯一局面数。
- [rules.mjs](rules.mjs) 中 `start / actions / step / resume / plan` 可独立调用。普通局按终局最大收益回推，核验局按最少保证提问数回推。[enumerate.mjs](enumerate.mjs) 使用同一合法动作与状态转移，另外核算终局资源账、所有分支最高分和提问深度。只适合当前小规模确定性状态，不覆盖任意生产关卡。
- [桌面首帧](desktop.png) 与 [320 像素宽交互图](mobile.png) 由本机 Edge 在 file 页面生成。五个场景和额外的核验失败局共六个窄屏检查，覆盖行动、换档、撤步、从中途重走、展开规则及制作单。未在实体手机或多个浏览器上实测。

## 复验

在 PowerShell 下执行，无需安装包、启动服务或开放端口。最后一条可选，联网只复核固定公开文本，最多两个并行请求。

```powershell
Set-Location -LiteralPath './research/opensource/constraints'
python -B -X utf8 recheck.py
node build.mjs --check
node --test rules.test.mjs
node check-bridge.mjs
./capture.ps1
python -B -X utf8 recheck.py --online
```

`node build.mjs` 只重建本目录中的合集、来源索引、制作单模块和示例。截图脚本只用本批新建的临时浏览器目录，退出即清理。若后续历史索引或生产入口有更新，先复查变更，再解释与基线的差异。
