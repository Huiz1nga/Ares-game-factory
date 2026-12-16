# AH 内测 · 哪些操作值得保留为一次决策

建议先做城镇配套的对照演练。住宅位置和入住人数可同屏比较，用不同建筑、同价近远、同距镜像三次操作能排除“新建就得分”的误解。剧情其次，要区分真正改变关系的回应和仅有多个结局。牌组最后，只有能继续出牌时才演示下一手，不能保证新牌总有收益。

全库 3,341 款，对工作台每个实际可选的第一项候选调用 `decisionScope`，仅按现有 `part` 计数。排名前三的是剧情关系 131 个（首选 101）、城镇配套 103 个（首选 75）、局中组牌 93 个（首选 77）。327 个候选涉及 321 个不同作品。以下每类刻意选两条正例、一条边界、一条反例，便于复核。6 条进入决策复核，3 条先询问，3 条不展示。**评级变更为 0**。不能按这 12 条外推全库或真人效果。

## 正式商店对照

左栏均链接到发行方在 Steam 的正式商品介绍。文段定位见 [sources.mjs](sources.mjs)，读取英文 About This Game。只提炼动作、作用对象和后果。右栏是造场的简化以及主动舍弃的内容。

| 作品 | 原作中要做的决定 | 本局可借到哪一步及缺口 | 提议 |
| --- | --- | --- | --- |
| [Scarlet Hollow](https://store.steampowered.com/app/1609230/) | 交往方式改变关系，关系影响后续故事 | 先帮谁会改变信任和结局，无法表达亦敌亦友 | 复核 |
| [Growing Up](https://store.steampowered.com/app/1191120/) | 选择交友对象与关系，影响自己及朋友的结局 | 比较帮两人的后果，省略成长日程与恋爱路线 | 复核 |
| [Suzerain](https://store.steampowered.com/app/1207650/) | 制定政策时还要承受家庭关系的影响 | 可借亲疏取舍，不能兼顾国政。若更在乎政策就停 | 先问 |
| [The Stanley Parable: Ultra Deluxe](https://store.steampowered.com/app/1703340/) | 经历选择权的给与和收回 | 分支不证明需要维系同伴信任 | 不展示 |
| [Kingdoms and Castles](https://store.steampowered.com/app/569480/) | 用城镇布局和设施改善生活、吸引居民 | 配套影响入住，不含税收、城防与季节 | 复核 |
| [Dream Town Island](https://store.steampowered.com/app/2488340/) | 决定建哪些店铺与设施吸引居民 | 比较水塔和公园，紧邻条件是造场规则，不借填海 | 复核 |
| [Foundation](https://store.steampowered.com/app/690830/) | 划定建房区域，引导村庄自然生长 | 可放住宅，逐格入住无法替代自由划区 | 先问 |
| [Transport Fever 2](https://store.steampowered.com/app/1066780/) | 选择交通线路与站点提供服务 | 城里有住宅不代表经营住宅配套，没有客货运输 | 不展示 |
| [Slay the Spire](https://store.steampowered.com/app/646570/) | 旅途中挑牌入组，考虑能否互相配合 | 选回能牌或高亮度牌影响后手，不保留路线与遗物 | 复核 |
| [Wildfrost](https://store.steampowered.com/app/1811990/) | 沿途招募卡牌同伴、挑物品试组合 | 可比资源牌接续，无法保留队列、元素和路线 | 复核 |
| [Vault of the Void](https://store.steampowered.com/app/1135810/) | 看下一场敌情再修订牌组 | 仅能在固定时点挑牌，若重视针对性备战就停 | 先问 |
| [Luck be a Landlord](https://store.steampowered.com/app/1404850/) | 把符号放入转轮，利用符号互动 | 不能把添加符号当成挑牌后主动出牌，不保留租金周期 | 不展示 |

## 可执行的对照

[replay.mjs](replay.mjs) 运行三个公开原生场景，固定 60 帧，每次按键 1 帧后松开 19 帧。每条路线重置后重放，核对完整末态。世界 ink、目标 3，种子 1、42、83、165、9999 与三种难度、三种手感交叉，每类 45 组。只读取公开输入和快照，未运行原作。

- [关系](../../production/forge/story/index.mjs)先照亮信或地图，余下按键相同直至一局结束。45 组的信任及结局有别，仅 15 组两边都赢。种子 83 普通灵敏时，第一步两人信任分别为 3/2 和 1/3，最后分别为同行与星图。信物和灯油也会变，不主张由信任单独决定。
- [配套](../../production/forge/settle/index.mjs)在 7 号格放水塔，住宅放 8 或 9，45 组同预算下人口分别为 1 和 0。改放对称的 6 号格仍是 1。保留住宅在 8，仅把水塔换公园，剩余材料更多却无入住。
- [组牌](../../production/forge/deck/index.mjs)同一选牌点加入回能牌或强光牌，立即打出。强光牌仅 15 组付得起，30 组只能回收。39 组能继续打同一张旧牌，其中 9 组亮度不同，6 组不满足共同续打条件。种子 83 普通灵敏时，新牌亮度 1 对 6，同一张旧牌接着得到 5 对 0，合计都为 6。能证明取舍，不能承诺净收益。只把加入换成替换，牌组从 7 变 6，首手收益不变。

## 执行与撤回

在项目根目录运行，Node 自带测试 4 项通过。

```sh
node library/play-leverage/preview.mjs
node library/play-leverage/preview.mjs --show
node --test library/play-leverage/live.test.mjs
```

默认关闭。开启后只在终端显示候选旁注和种子 83 的按键轨迹。去掉 `--show` 恢复零旁注，无文件写入。[reviewFor](index.mjs) 接收原 row、实际选项、现有 decisionScope 结果和显式开关。要求当前为 part、原证明为 pass、现成规则选项、产品链接及英文全名一致。仅在操作、对象、后果都对应时给对照问题。只剩对象相似时先问，冲突项仅留内部反例。未核对记录返回 null。来源提炼为本批人工判读，测试检验身份、门槛、操作与撤回，不替代另一个人复核原义。未改生产库、标题、评分或顺序，未接界面。
