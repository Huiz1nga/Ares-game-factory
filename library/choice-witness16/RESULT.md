# 第十六轮 · 哪个决定真正改变了下一步

**先问作者想改变什么。** 同样是“选谁”，可以是救一人失去另一人、继续讨好两方会错过支线，或临时分配有限人手。兼顾两方在这几种情境下甚至可能产生相反结果。

2026-12-15 内部核对。[只读数据](witnesses.json) · [本机 JSON](http://127.0.0.1:47361/library/choice-witness16/witnesses.json)。沿用第十五轮公开复审台的原选玩法来源，只比对其中 `story.sweep` 的九个作品名，再独立挑选九款对照。共 18 个不同商店编号、22 个官方页面链接和 17 组动作与结果。未改产品、试题、原有判断或创作者的选择。

**九款里有四款能指出可借的一步。** 两款是按回合选位，一款是核对材料后筛除，一款是帮一方损失另一方支持。另五款未找到直接对应这些关键后果的本机动作，先保留问题。九款中只有一款能直接支撑双边支持取舍，仍不能据此宣称人物必然离队。以上均为本轮阅读意见，不能解释为改选后可多通过几题。

## 九款原选来源

下表的链接指向依据。每款的详细位置、反向检查、适用版本和单独追问见 JSON 的 `at / counter / limit / question`。来源写到哪里就核对到哪里，未写明的功能暂不采信。

| 作品及原始依据 | 可核到的最小因果 | 建议与边界 |
|---|---|---|
| [行尸走肉：最终合集](https://store.steampowered.com/app/1449690/?l=english) · [原作编剧说明](https://blog.playstation.com/archive/2012/04/23/the-walking-dead-game-series-lurches-to-psn-on-wednesday/) | 合集所含第一季有二人遇险只能救一人的例子 | 追问要即时损失还是累积关系。回答惹人怀疑不能证明信任决定生死。 |
| [极乐迪斯科：最终剪辑版](https://steamcommunity.com/app/632470/discussions/0/3175526477766541689/) · [开发日志](https://discoelysium.com/devblog/2016/10/06/active-skill-checks) | 某类失败可用技能或相关信息恢复重试，另一类只有一次机会 | 必须问失败后要满足什么条件。单纯让作者改口会抹掉前置条件。 |
| [索拉斯塔：魔导师之冠](https://store.steampowered.com/app/1096530/?l=english) | 小队回合选位，环境变化影响通路 | `tactics.switch` 只适合走格或等待。不包含多人分工、高低差或检定。 |
| [这就是警察2](https://thqnordic.com/news/in-new-trailer-story-driven-police-strategy-game-unveils-its-tactical-combat-features) | 先挑队员，特定任务中再直接按回合选位 | `tactics.switch` 可借到场后的走位。只凭组队无法推出并行调派。 |
| [感谢你的投递](https://store.steampowered.com/app/2881370/?l=schinese) | 按每日要求查材料，决定录用或淘汰 | `deduce.switch` 只保留比对和排除。想破例录用就缺少裁量权。 |
| [黑相集：灰冥界](https://store.steampowered.com/app/1281590/?l=english) · [制作组答复](https://en.bandainamcoent.eu/the-dark-pictures/news/house-of-ashes-ask-me-anything-supermassive-games) | 分支决定结果，五位可操作角色各有生死可能 | 追问是否要不同幸存者继续行动。资料未证实固定关系阈值。 |
| [不恋爱就完蛋了](https://store.steampowered.com/app/3069120/?l=schinese) | 同时推进多人路线会失去支线资格 | 强反例。若必须专注一人，不应鼓励平衡两方。 |
| [The Life and Suffering of Prince Jerian](https://store.steampowered.com/app/2936290/?l=english) | 帮助一方会失去另一方支持 | `story.sweep` 可借关系取舍。阵营支持没有证明同伴永久退出。 |
| [重生2我独自逆袭](https://store.steampowered.com/app/3816120/?l=schinese) | 探索出任务，花钱购物，属性影响剧情 | 三条分别成立。先问哪条优先，不能串成“花钱触发对话检定”。 |

## 九款独立对照

| 要区分的事情 | 更接近的证据 | 容易误判的相似证据 |
|---|---|---|
| 发现后是否多一个按钮 | [底特律：化身为人](https://blog.playstation.com/archive/2018/04/23/7-things-youll-notice-in-your-first-30-minutes-of-detroit-become-human)的官方试玩写到探索可开放新行动，也有发现只解释背景 | [请出示文件](https://store.steampowered.com/app/239030/?l=english)可据文件裁决，查证开新选项未获证明。[史丹利的寓言](https://store.steampowered.com/app/1703340/?l=english)同时提选择和秘密，缺少两者的直接因果。 |
| 人物离开还是不同结局 | [博德之门 3](https://baldursgate3.game/news/hotfix-17-now-live_107)第 17 号热修特意区分明确永久拒绝和当下没有交物，足以说明一条离队条件 | [Until Dawn](https://store.steampowered.com/app/2172010/?l=english)明确选择关系到生还，未证实统一的好感值。热修案例不外推当前版本次数。 |
| 是派人去哪里还是到场走哪格 | [Dispatch](https://store.steampowered.com/app/2592160/?l=english)看地图事件派合适成员。可借 `dispatch.sweep` 的单位去向 | [陷阵之志](https://store.steampowered.com/app/590380/?l=english)预读下一步后回合应对，适合 `tactics.switch` 的走位层。 |
| 物资收支还是角色分工 | [卡坦岛宇宙](https://store.steampowered.com/app/544730/?l=english)的[基础桌游](https://www.catan.com/catan)按缺口换材料，`story.pulse` 能保留交换后的余量 | [This War of Mine](https://store.steampowered.com/app/282070/?l=english)白天交易和夜间一人外出是不同决定。可以单问交易，不能由此承诺多人并发。 |

## 如何复用

每条资料先记录谁在什么条件下做了什么、下一步哪里不同。优先用反事实追问验证差别。

1. 不查线索时，操作 **不可选**、**仍可选但容易答错**，还是 **只少了背景说明**？只有第二种可能用 `story.switch`。第一种缺条件解锁，第三种不构成操作依据。
2. 选错后是少一点支持、有人离开即失败，还是余下的人继续走？需要最后一种时，不能用 `story.sweep` 代替。
3. 派谁去哪里，到了之后走哪格，还是付出什么换什么？分别核对多处任务与单位占用、回合落点、双向库存变化。只见“团队”“资源”时不作建议。

JSON 中 `pairs` 是本轮人工提炼的因果对，不能当全文匹配词典。每对给出范围、局部分支和限制。未覆盖的因果保留空白。一个作品同时有多个决定时须逐项询问，禁止用其中一项代替整作。原选组和对照组分别有 4、5 款至少一项为 `part`，5、3 款只有 `ask`，0、1 款为 `exclude`。分组仅便于统计。没有自动分配或提分接口。

## 本机复验

在项目根目录运行 `node --test library/choice-witness16/*.test.mjs`。Node 24 实测 9 项通过。[来源检查](sources.test.mjs)比对公开交付台与汇总指纹、书名和目录身份、链接格式、因果对及反例。此项需要原交付台文件，未重新运行历史测评。来源由本轮阅读官方页面后归纳，离线测试不会替代查阅原文。警察 2 的 Steam 复查遇到年龄页，未填写或继续访问，采用发行商公开说明。

[本机操作对照](choices.test.mjs)直接驱动四个现有组件的六个分支。四个种子 2、23、190、8347，三种手感，普通难度、水墨、目标 5，每秒 60 步，共 72 个分支与配置组合。以 190、灵敏为例，故事中每次选方向后确认，再确认接受。

| 分支 | 对照操作与结果 |
|---|---|
| `story.sweep` | 左、右后，第三次向右令阿柚的心归零并终局，向左仍能继续。 |
| `story.switch` | 先选错去处再改口，原两项仍在。不同首封使末段正确答案不同，末段两项相同。 |
| `story.pulse` | 先右再左只剩 3 油，先左再左剩 6 油。第三次都向右付 4 油，前者透支，后者继续。 |
| `deduce.switch` | 先尝试交卷会被要求补核对。错划扣机会，按形状和纹数排除两张后送对才计分。 |
| `tactics.switch` | 同样一回合，走到预告格拦住影兽得分，原地等没有得分。 |
| `dispatch.sweep` | 首件重货在西港，两艇合派能交件，一艇改去轻件时重件超时。 |

上述是本机逻辑状态对照。已有服务获取 JSON 为 HTTP 200，能读到 18 条。没有运行参考原作、验证浏览器画面或手机手感，也没有采集真人反馈。
