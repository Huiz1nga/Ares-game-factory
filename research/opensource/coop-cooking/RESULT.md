# AF · 蜜梨接力

[离线双人实验](lab.html)　[固定源码与许可](SOURCES.md)　[查询扩展](records.json)　[文件清单](verified.json)　[在线复核](online.json)　[排重](inventory.json)　[实验输入与结果](experiments.json)

**建议给作者保留“能按几种顺序交单”这项检查。** 这里单独提前一张订单的截止步，或单独延迟另一张订单的开放步，均有胜路。把两个改动叠加后，所有九步胜路都会消失。只验每张订单的价格和原料数量，发现不了这个问题。

## 当面试玩

同伴两人共用一台设备。双击 [lab.html](lab.html)，先约定甲乙。甲点接手，选一个动作，把设备交乙，乙点接手。每轮只接受当前持有人和当前回合的一次操作。交接时先显示接手人，操作区在确认后才出现。订单与盘子始终公开。交接时间、无效操作和查看提示不消耗步数。没有身份认证、网络房间、消息邀请或私密信息。

两格盘共用。拿一份料、把一个梨切片、合成、交单、退回最后一份、退盘或等一拍各用一步。合成时须有开放订单，按种类、状态、份数精确相符，材料次序可换。装盘后只能交单或退盘。交单才入账，截止当步仍可交。两人总共九步，目标 8 币。甲有 5 步、乙有 4 步。需要平衡参与次数时可交换先手再开一局。

| 原创订单 | 需求 | 默认有效步（含首尾） | 收入 | 最短成本 |
|---|---|---|---:|---:|
| 双梨盏 | 鲜梨两份 | 1–4 | 3 币 | 4 步 |
| 蜜梨花 | 梨片与蜂蜜 | 1–9 | 5 币 | 5 步 |
| 鲜梨露 | 鲜梨与蜂蜜 | 5–9 | 4 币 | 4 步 |

第二次拿梨能赶上快单，却挤掉蜂蜜的位置。若先拿蜜再切梨，就放弃最早一单，换取高价单与后到单。出餐与交单分别给反馈。无效点击只改说明，不推进提示。可按“看一步提示”查询当前仍有胜路的动作，算法不会替人提交。

## 四种调参结果

在实验页展开“试改订单时间”，每次只改一个值。下面的有效序列不含接手、无效输入或重开。不同原料顺序分别计数。每一条准许的操作固定耗一步。

| 蜜梨花截止 | 鲜梨露开单 | 双梨盏再蜜梨花 | 蜜梨花再鲜梨露 | 达标序列 | 未达标序列 |
|---:|---:|---:|---:|---:|---:|
| 9 | 5 | 3 | 6 | 9 | 76,005 |
| 8 | 5 | 0 | 6 | 6 | 73,532 |
| 9 | 9 | 3 | 0 | 3 | 70,213 |
| 8 | 9 | 0 | 0 | 0 | 67,740 |

可手工推导。两张快单只能得 7 币，所以必须交蜜梨花。高价单加任一快单正好九步。双梨盏必须第 4 步交完，因此若走这条路线，高价单只能在第 9 步交。另一条路线里，鲜梨露若第 9 步才开放，最早第 9 步合成，已经来不及交。蜜梨花的三个备料步骤要求先拿梨再切，拿蜜可以在三个位置，合计三种。鲜梨露的两种料可以互换，形成另六种。

- 默认先交双梨盏再交蜜梨花得 8 币，先交蜜梨花再交鲜梨露得 9 币。先后两张快单再等待得 7 币，失败。
- 提前截止后，照搬 8 币路线会在第 9 步被拒，停在已用 8 步、3 币、仍在场的状态。此时旧按法未完成。退盘才正式结束。改走另一条路线仍能赢。
- [逐层计数](survey.mjs) 和 [不合并路径的深搜](verify.mjs) 使用同一套合法动作转移，共核对 287,508 条终局序列。两种计数的每档结果一致。只有在这里限定的完整九步状态空间内，才可以判定最后一档无解。序列数不能解释为真实胜率。
- 默认条件没有纠错余步。退料能解释成本，但通常救不回本局。若用于新手教学，建议先试一次可撤回的选料，重新枚举并复测交接归属，再决定是否采用。当前没有实现撤销。

## 上游证据如何用

- [同屏传递入口](https://github.com/davealan74/hidden-roles/blob/df5e1b4f2d6f60b2c003ec757a1812c9e2940793/index.html#L79-L91) 先点明接收人。结合 [轮转和计时复位](https://github.com/aavashlamichhane/dictionary-game/blob/3c92e4b13e0ae312b5b97d607ef95348e59c12f1/client/src/pages/PassAndPlay.tsx#L213-L228) 设计单次接手。原入口服务 4–12 人，本地改为固定两人。交接时停计是本地设计。
- [背包放置检查](https://github.com/zhimingc/cook-bag/blob/326e52d7f7a0670b1de66a1ce4d54db347d9ebbb/HexGridManager/HexGridManager.gd#L66-L87) 和 [按加工状态逐份配对](https://github.com/ungodlyctrl/tcc-cooking-game/blob/1803342bbff30498b92434fd6b7f538f22a6af21/scenes/mix_manager.gd#L25-L44) 支持两格原料盘与状态判断。组合失败不吞原料。
- [成品取出](https://github.com/BliniMango/minijam_cooking_189/blob/a204e2feb067b921c974607dd83a187c12500cce/Scripts/RS/kitchen.gd#L25-L35) 与 [回合入账门槛](https://github.com/mikezupper/greed-game/blob/2c6ce9e5f1de21c52d4a0fca6b442298239d1e0a/src/game/match.ts#L54-L64) 启发分离装盘与收款。[步骤余量分档](https://github.com/SomeHoodedPerson/GoblinGastronomyGame/blob/2190ab7e8be354071e46adbf23c2b88443a8a491/GoblinGastronomy_Assets/Scripts/panelGrade.gd#L9-L27) 转为最后一步提示。
- [订单容量和调度](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Customer/CustomerManager.cs#L94-L111) 分开判断容量与开放时刻。同仓 [教程等待动作的方法](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Tutorial/TutorialManager.cs#L230-L238) 只按时长等待。这里用它作反例，首次选料成功后才推进提示。未执行上游游戏。

## 排重与接入

按 GitHub 仓主和仓名忽略大小写，排除合并库 457 仓及历史材料中 12 个额外别名。新增 8 仓 10 条机制，Web 3、Godot 4、Unity 1，含原型和示例。26 份文本包括 16 份实现或界面文件、2 份说明、8 份根许可。固定提交、行号、Git blob、SHA-256、字节和行数已核对。首次回查 24 份，另两份连接中断后定向重查通过。根许可均为 MIT，不推定音乐、角色、场景、词库、外部服务、依赖或引擎授权。未引入上游实现和资产。

[records.json](records.json) 按父接口 version 1 格式保留每项主定位及 files 中的附加定位。传给 [createSearch](../verified-search/combined/search.mjs) 作为临时补丁，去重并集 465 仓，父库仍为 457 仓、442 仓固定实现。父接口把外部声明单列，尚未提升或接入。verified.json 的 doc 条目是说明，不应计作实现。独立实验不写产品数据，不代表已上线能力。

## 复验

[直接打开](direct.png) · [桌面试验](desktop.png) · [390 像素交接](mobile.png)。Edge 159.0.4402.55 无头浏览器使用自造点击，核对两条胜路、一条失败路线、满盘、无效合成、交接、提示和调参反例。未做真人双人或实体手机体验评价。

```powershell
node build.mjs --check
node verify.mjs
python -B -X utf8 recheck.py
python -B -X utf8 edge.py
```

前两条复核生成物和九步枚举。第三条离线只验结构，加入 `--online` 才重新请求公开固定文本。最后一条重制三张截图，使用本目录临时独立浏览器配置，结束后清理。
