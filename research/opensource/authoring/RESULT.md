# 自动化搭建后的改版验收 · F 批

基线 `1f2755b`，2026-12-15。只在内部做合成验证。交付单文件建议适配器、公开输入回放、可重跑测试与证据索引。未改生成器、制作单、游戏或服务。

## 接入选择

在制作单有已解析的 `config` 时调用。建议放在“复验方法”后，普通模式选第一条及换种卡，进阶模式优先展示基础目标与附加条件，内部批次操作再选交付检查。只显示待执行的验收动作。返回内容不表示当前关卡已经通过。

```js
// 从 studio/forge/production-note.mjs 引用时的相对路径
import {checksFor} from '../../research/opensource/authoring/index.mjs'

const checks = checksFor(p.config)
const batch = checksFor({...p.config, checkFocus:'batch'})
```

- 模块无导入、DOM、时钟、网络和持久化。调用会构造新数组与新对象，每条恰好包含 `{id,name,do,expect,limit,source}`。最后一项为 HTTPS 固定提交行链接，可交给现有 `link()` 处理。许可证、文件哈希和原始符号留在 `mechanisms.json`，按 `id` 去掉 `author-` 前缀查找。
- 必需字段为当前 21 个引擎之一、`pattern` 三种路线、整数 `seed` 1–9999、`target` 3/5/7 和 `difficulty` easy/normal/hard。缺少或无效则返回空数组。其余画面、手感等参数不用于拼接文本，也不替代制作单本身的配置验证。不会读取创作者自由输入。正常配置返回三条不同建议。
- 不传 `checkFocus` 时按当前玩法和路线给出主检查、补充检查、种子往返检查。显式开启 `challenge:'decision'` 时优先进阶条件。可选 `checkFocus` 供调用方临时指定本次要更改的变量，无需加入配方存档。若已改好参数，直接传最终配置即可。
- `seed / target / difficulty / pattern / world / feel` 表示从当前配置开始做单变量对照。`search / replay / preview / undo / challenge` 对应搜索、重放、试算、撤销及进阶条件。`export / batch / rollback` 对应副本、离线批次和失败恢复。每张卡独立从原配置开始执行。进阶检查仅用于支持该目标的路线。未识别的焦点回落到默认。
- 例子。木料路线在第二单后需要 2 份木料与 5 币扩建，光看仓位会误判。牌组路线应在能明确替换旧牌的升级点分叉。固定种子先记录同一候选，再分别选加牌和替换，前者总数应增加 1，后者总数不变并移除旧实例。

## 验收了什么

| 检查 | 合成结果 | 边界 |
|---|---|---|
| 适配器 | 21 个引擎 × 3 路线 × 3 目标 × 3 难度 × 3 手感 × 4 世界，共 6,804 组。另跑 14 个焦点 × 21 × 3，共 882 组。20 种机制均有返回路径。 | 每组使用一个合成种子。这里核对返回字段、固定链接、优先级、去重和确定性。 |
| 解谜 | 9 局从零分按公开预览广搜，找到 9 条不借撤销的可回放解，余 2–20 步。限制到 1 个前缀时全部报告“搜索未完”。复查撤销后余步及棋盘。 | 按起点重放每个前缀，以站位、开闭、点亮序列和箱位去重。只适用该棋盘。未主张最优或全部种子有解。 |
| 平台跳跃 | 9 局各试 13 个助跑步数与 4 档按住时长。468 个首跳候选中 248 个落稳并得第 1 分。接续实际落点继续找输入，9 局全部达到 3 分。换种再恢复，9 组原平台均可还原。 | 助跑 0–24 步，每次多 2 步，按住 1、12、36 或 60 步。候选超过边缘会提前排除。最后一星按场景真实胜利条件结算。 |
| 生产经营 | 9 局先在缺货时试交，再采集、加工、交付。逐步核对钱、库存和扩建扣料，9 局完成 3 单。木料路线 3 局都用掉 5 币升级。 | 采用基础报价与普通订单。没有由此推算最优利润、全定价空间或长期经济平衡。 |
| 牌组分叉 | 三档难度各在相同升级快照选同一候选。6 局从总共 6 张牌开始，经首次替换保持 6 或加牌到 7，最终分别为 6 和 8。全部达到 3 分。 | 按牌实例去重，核对手牌、余堆、弃牌与累计能量。仅覆盖 switch 路线。 |
| 进阶反例 | 额外 9 局同种对照。3 局加牌和替换各一次，进阶通过。6 局只加或只换，基础均为胜，进阶均为负。 | 调用平台公开目标包装器，未改变内部状态。进阶分支在测试中重新生成，未计入下方 33 条普通回放。 |
| 交付回退 | 内存清单对空批次、漏件、同名、缺配置和过期摘要均拒绝切换。通过时才切换清单引用。 | 本包没有导出 HTML、启动服务、发布或回撤远端文件。真实离线文件仍由总控核验。 |

`samples.json` 保存 33 条普通配置与输入轨迹，共 4,386 个 1/60 秒模拟步。全部在新实例独立解码重播，33 条完整公开快照的 SHA-256 与原记录一致。同样时长改为空输入，0 条通关。以上只涵盖 ink、flow、目标 3，3 难度、3 路线轮换种子，牌组单独限定 switch。种子按 `1 + (序号 × 4093) % 9999` 生成。进阶对照使用另一独立种子 3812。未读取评测资料。

`tape` 用点分隔，每步为十进制按键位掩码，左、右、上、下、动作为 1、2、4、8、16，0 表示松开。用 `step(1/60,input)` 逐步喂入。没有给场景注入分数、坐标或胜负。回放比对不涉及浏览器刷新率、真人操作和主观手感。

## 复验

```powershell
Set-Location -LiteralPath './research/opensource/authoring'
node --test adapter.test.mjs probe.test.mjs
python -B -X utf8 audit.py
node probe.mjs --report
```

前两条实际检查命令运行 11 项测试与离线证据审计。最后一条把重新计算的样本输出到标准输出，不覆盖原文件。只取 `index.mjs` 就可接入产品。测试另依赖同工作区的公开场景和注册表，审计复用项目自有的 `verify.py` 及历史目录。未来场景版本与快照字段变更时先核对差异，再决定是否更新样本。

## 来源与排重

本轮 20 种不同机制，关联 18 个唯一仓库，历史复引 12 个，新核 6 个。历史七处记录按 owner/repo 忽略大小写并排除已知别名，190 个唯一仓，本轮合并至 196 个。该总数包括组件、工具与旧库中仅列线索的项目，不代表游戏数量。没有把同仓不同约束算成多个新增仓。

可选 `python -B -X utf8 audit.py --online`。55 份固定公开文本逐字节复核 SHA-256，另有 2 条 X 官方嵌入和 2 个 t.co 首跳，59/59 通过。两条发行页分别含相应完整提交链接。仅静态阅读代码，未执行上游工程，未引入素材或依赖。代码许可和素材、引擎、商业渠道分别处理，例如 UE 插件的 GitHub 与 Fab 范围不同。许可记录和适用边界需人工阅读，文件哈希不能代替许可判断。

- 新增 [Pingo 创作者原帖](https://x.com/_grzybojad/status/1160191940266266625) 直接对应 [2.0 发行版](https://github.com/Grzybojad/Pingo/releases/tag/2.0)。2019 年原帖支持发布联系，计数与评级逻辑另查固定源码。未采用许可不明的编辑器。
- 复引 [Selune 创作者原帖](https://x.com/IOHK_Charles/status/2127289975658172827) 与 [v0.2.0 发行版](https://github.com/CharlesHoskinson/selune/releases/tag/v0.2.0)。另存与修订校验依据固定实现。其余项目用 GitHub 直接证据。未从帖子推断热度或产品效果。

下表记录上游可核行为。卡片内的本地验收步骤、试验预算和阈值属独立建议。不可反推为上游保障。完整文件与定位见 `mechanisms.json`。

| 机制 | 固定实现 | 许可记录 | 观察 |
|---|---|---|---|
| seed | [saarsena/dungeon_generator](https://github.com/saarsena/dungeon_generator/blob/6aae1d06a0e7d4ad83009dc8d740af0c8409b88a/example_wfc.gd#L12-L19) | [MIT](https://github.com/saarsena/dungeon_generator/blob/6aae1d06a0e7d4ad83009dc8d740af0c8409b88a/LICENSE) | 示例 20×20、固定种子 12345、非周期，另一段用 15×15 和随机种子。这些是调用例。 |
| retry | [BenPyton/ProceduralDungeon](https://github.com/BenPyton/ProceduralDungeon/blob/982adab76dcec4317a83cc0ce8b9823525a95999/Source/ProceduralDungeon/Private/DungeonGenerator.cpp#L257-L283) | [CeCILL-C](https://github.com/BenPyton/ProceduralDungeon/blob/982adab76dcec4317a83cc0ce8b9823525a95999/LICENSE-CeCILL-C) | 配置值分别为 500、10 和 100，放房间重试与整体生成重试分开，房间数使用超出上限的分支。 |
| cap | [sen-ltd/sokoban](https://github.com/sen-ltd/sokoban/blob/fb38f850151476809b6c65d86789912a9b0c4776/src/sokoban.ts#L195-L232) | [MIT](https://github.com/sen-ltd/sokoban/blob/fb38f850151476809b6c65d86789912a9b0c4776/LICENSE) | 默认预算 500000 次候选推步，超预算 gaveUp 为真，穷尽时才可判无解。 |
| solution | [chrisboyle/sgtpuzzles](https://github.com/chrisboyle/sgtpuzzles/blob/d1e10eb57dd80af4999e698a9ab31f546e9a0b9d/app/src/main/jni/flood.c#L575-L590) | [MIT](https://github.com/chrisboyle/sgtpuzzles/blob/d1e10eb57dd80af4999e698a9ab31f546e9a0b9d/LICENCE) | 默认 12×12 格、6 色、余量 5 步。生成器计实际求解步数再加余量，不保证最短。 |
| push | [sen-ltd/sokoban](https://github.com/sen-ltd/sokoban/blob/fb38f850151476809b6c65d86789912a9b0c4776/src/sokoban.ts#L85-L111) | [MIT](https://github.com/sen-ltd/sokoban/blob/fb38f850151476809b6c65d86789912a9b0c4776/LICENSE) | 从目标逆推，每步同时检查相邻箱位和再向后一格的站位，静态墙或越界会阻断。 |
| window | [amirmushichge/pixel-plays](https://github.com/amirmushichge/pixel-plays/blob/b2202ba144cf013ddef0f7f310034197961996b0/tie-break/index.html#L262-L264) | [MIT](https://github.com/amirmushichge/pixel-plays/blob/b2202ba144cf013ddef0f7f310034197961996b0/LICENSE) | 回合数除以 14 后限幅，全窗上限从 0.70 缩到 0.42 秒，还要取与轨迹可用时宽的较小者。 |
| order | [e308js/e308](https://github.com/e308js/e308/blob/e9840d9dc2152f4a56993dc287bd08ff20399450/games/wireworks/src/runtime.ts#L139-L163) | [MIT](https://github.com/e308js/e308/blob/e9840d9dc2152f4a56993dc287bd08ff20399450/LICENSE) | 三档按钮卖 20、10、5 件，单价 2、5、12 币，需求消耗为整单 5、10、20 点，需求不足可拒绝。 |
| price | [doublespeakgames/adarkroom](https://github.com/doublespeakgames/adarkroom/blob/1fada4620b6c66bd07bf15a3f1eb8223df8bc1d7/script/room.js#L43-L57) | [MPL-2.0](https://github.com/doublespeakgames/adarkroom/blob/1fada4620b6c66bd07bf15a3f1eb8223df8bc1d7/LICENSE.md) | 已有 n 座小屋时新建需要 100+50n 单位木料。 |
| story | [inkle/ink](https://github.com/inkle/ink/blob/4011b8c0a01828c61dd2331613c1038a3a5f294b/ink-engine-runtime/Story.cs#L2750-L2764) | [MIT](https://github.com/inkle/ink/blob/4011b8c0a01828c61dd2331613c1038a3a5f294b/LICENSE.txt) | 仅当候选全是隐藏默认且数量大于 0 时，取第一个隐藏默认。 |
| preview | [increpare/PuzzleScript](https://github.com/increpare/PuzzleScript/blob/8abf7da0ba8a5d183751933387fb23f2be890999/src/js/engine.js#L3051-L3061) | [MIT](https://github.com/increpare/PuzzleScript/blob/8abf7da0ba8a5d183751933387fb23f2be890999/LICENSE) | 仅命令索引 ≥0 且允许写入时保存重启状态，试算不改存档。 |
| deal | [rjroy/shattered-worlds](https://github.com/rjroy/shattered-worlds/blob/f0b1bc40736818bff01c3621a3780eafe8859030/src/core/engine/draw.ts#L191-L224) | [MIT](https://github.com/rjroy/shattered-worlds/blob/f0b1bc40736818bff01c3621a3780eafe8859030/LICENSE) | 基础手牌 6，世界牌目标 2。保留后在有容量和牌源时至少再补 1 张世界牌，其余补玩家牌。弃牌可回洗。 |
| replay | [monotio/agi](https://github.com/monotio/agi/blob/1a258f730af2a175d6b409ba1522151773c5a896/app/src/authoring/gameRecording.ts#L36-L54) | [MIT](https://github.com/monotio/agi/blob/1a258f730af2a175d6b409ba1522151773c5a896/LICENSE) | 按周期记录方向或释放等事件，精确的执行步及宿主回复另存有界记录。 |
| branch | [CharlesHoskinson/selune](https://github.com/CharlesHoskinson/selune/blob/1c8219db01198e62acaa7e918b0b5ef8df3e8218/games/selunecraft/src/web/world_store_idb.mbt#L2693-L2728) | [Apache-2.0](https://github.com/CharlesHoskinson/selune/blob/1c8219db01198e62acaa7e918b0b5ef8df3e8218/LICENSE) | 导入先校验，默认新槽位版本 1，覆盖需匹配预期修订。运动样例步长截到 0.1 s 并分段至不超 0.05 s，只在首段发跳跃。 |
| connect | [BorisTheBrave/DeBroglie](https://github.com/BorisTheBrave/DeBroglie/blob/27b37fa7a54f7c532b52634622f36eddd2a3c7da/DeBroglie/Constraints/Path/ConnectedConstraint.cs#L42-L74) | [MIT](https://github.com/BorisTheBrave/DeBroglie/blob/27b37fa7a54f7c532b52634622f36eddd2a3c7da/LICENSE.txt) | 必要格子分属多个连通分量即报告冲突，若某格为连通必经点便选为路径。 |
| quota | [BorisTheBrave/DeBroglie](https://github.com/BorisTheBrave/DeBroglie/blob/27b37fa7a54f7c532b52634622f36eddd2a3c7da/DeBroglie/Constraints/CountConstraint.cs#L53-L99) | [MIT](https://github.com/BorisTheBrave/DeBroglie/blob/27b37fa7a54f7c532b52634622f36eddd2a3c7da/LICENSE.txt) | 计数分为已选、排除与未定。已选超上限或已选加未定仍不足下限时失败。恰达边界可固定余下格。 |
| pack | [firebelley/godot-export](https://github.com/firebelley/godot-export/blob/615a6f7afc22d6266bf55c17748fb07447e8bdab/src/godot.ts#L317-L335) | [MIT](https://github.com/firebelley/godot-export/blob/615a6f7afc22d6266bf55c17748fb07447e8bdab/LICENSE) | 逐预设生成独立目录，记录目录项数量。非零退出时中断，无有效导出结果也判失败，之后才可选择归档。 |
| failure | [game-ci/unity-builder](https://github.com/game-ci/unity-builder/blob/0f5bb589bc44895b88a5ce023182e4271420cf54/src/index.ts#L49-L64) | [MIT](https://github.com/game-ci/unity-builder/blob/0f5bb589bc44895b88a5ce023182e4271420cf54/LICENSE) | 记录构建子进程退出码，非零时标为失败。构建名、路径与版本策略另作参数映射。 |
| undo | [mapeditor/tiled](https://github.com/mapeditor/tiled/blob/e165dd459355c40c0448ce7e0bcc0160ea4b4383/src/tiled/painttilelayer.cpp#L122-L139) | [GPL-2.0-or-later](https://github.com/mapeditor/tiled/blob/e165dd459355c40c0448ce7e0bcc0160ea4b4383/COPYING) | 合并同文档可合并操作时，对重叠区域保留最早旧值与最新涂改值。撤销恢复受影响区域。 |
| jump | [erkan612/GMNav](https://github.com/erkan612/GMNav/blob/245ad5e3fe6766196f827ce4355aa7ce22d2c2ce/GMNav/scripts/GMNav_Platformer/GMNav_Platformer.gml#L270-L293) | [MIT](https://github.com/erkan612/GMNav/blob/245ad5e3fe6766196f827ce4355aa7ce22d2c2ce/LICENSE) | 按最低初速比例的平方到 1 插值后开方，再与左、中、右三方向组合。碰撞检查角色尺寸与单向台。 |
| complete | [Grzybojad/Pingo](https://github.com/Grzybojad/Pingo/blob/a8051f7c6fe5361f3efa0e009ebb47ef1f87a3f5/src/level.cpp#L552-L605) | [GPL v3 文本](https://github.com/Grzybojad/Pingo/blob/a8051f7c6fe5361f3efa0e009ebb47ef1f87a3f5/LICENSE) | 双层地格两次涂满。染透数等于地板数才完成，三星与两星再分别按步数小于等于各自门槛判断。 |
