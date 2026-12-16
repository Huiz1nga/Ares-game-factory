# 操作关系候选

每行是一个可复核建议。点作品名可看商店页，当前线上文案可能与快照不同。偏移从 0 开始，按摘要、LF、描述的 UTF-16 单元记录。完整哈希见 spans.mjs。双语列表示同一引擎在两边均有独立候选，最终只有左列一份证据。

| 来源 | 证据位置 | 规则 | 原文动作词 | 现有玩法 | 双语 | 留下的关系 |
|---|---|---|---|---|---|---|
| [雷曼：传奇](https://store.steampowered.com/app/242550/?l=schinese) | 描述 328+15 | zh.move19.evadeReply | 躲避 / 攻势 / 反击 | duel.pulse | 两边 | 避开来势再抓机会回应 |
| [寂静岭 2：重制版](https://store.steampowered.com/app/2124490/?l=english) | 描述 1668+41 | en.move19.timed | Avoid / attacks / timed / dodges | duel.pulse | 单边 | 把握闪避的时机 |
| [影之刃零](https://store.steampowered.com/app/4115450/?l=english) | 描述 1414+56 | en.move19.timedPair | Dodge / deflect / counter / one seamless flow | duel.pulse | 单边 | 安排闪避和回应的时机 |
| [光与影：33号远征队](https://store.steampowered.com/app/1903340/?l=schinese) | 描述 433+14 | zh.move19.timedPair | 看准 / 时机 / 闪避 / 格挡 / 反击 | duel.pulse | 两边 | 安排闪避和回应的时机 |
| [磕磕绊绊圆舞曲](https://store.steampowered.com/app/2686570/?l=schinese) | 描述 414+13 | zh.move19.latch | 启动 / 机关 / 打开 / 通道 | logic.switch | 两边 | 启动机关来打开通道 |
| [末日降临：我的物资摆不完！](https://store.steampowered.com/app/5292920/?l=english) | 描述 342+35 | en.move19.resupply | scavenge / supplies / plan / routes | traverse.sweep | 单边 | 规划行进方向并寻找物资 |
| [泰坦之旅 II](https://store.steampowered.com/app/1154030/?l=schinese) | 描述 724+5 | zh.move19.evadeReply | 闪避 / 反击 | duel.pulse | 单边 | 避开来势再抓机会回应 |
| [风中行者](https://store.steampowered.com/app/1911610/?l=schinese) | 描述 1027+12 | zh.move19.timed | 抓准 / 时机 / 闪躲 | duel.pulse | 两边 | 把握闪避的时机 |
| [魔法门之英雄无敌：上古纪元 Heroes of Might and Magic: Olden Era](https://store.steampowered.com/app/3105440/?l=english) | 描述 4011+105 | en.move19.fork | fork / decision / rush to / well / replenish / mana | traverse.switch | 单边 | 遇到岔路时决定是否去补充资源 |
| [Cinderwake](https://store.steampowered.com/app/5404010/?l=schinese) | 描述 1544+7 | zh.move19.evadeReply | 闪避 / 反击 | duel.pulse | 单边 | 避开来势再抓机会回应 |
| [DARQ: Complete Edition](https://store.steampowered.com/app/433550/?l=schinese) | 描述 475+17 | zh.move19.pickup | 收集 / 物体 / 避开 / 敌人 | survive.sweep | 两边 | 既要避开威胁，也要收集物品 |
| [血之诗：月之蚀](https://store.steampowered.com/app/2372330/?l=schinese) | 描述 254+12 | zh.move19.timedPair | 抓准 / 时机 / 闪避 / 反击 | duel.pulse | 两边 | 安排闪避和回应的时机 |
| [不可思议的幻想乡TOD -RELOADED-](https://store.steampowered.com/app/931500/?l=english) | 描述 1066+104 | en.move19.stepTurn | move / one square / enemies / one turn | tactics.switch | 单边 | 走一格后对方也行动 |
| [秘影曼德拉](https://store.steampowered.com/app/1721060/?l=schinese) | 描述 718+20 | zh.move19.timedPair | 闪避 / 招架 / 反击 / 把握 / 时机 | duel.pulse | 两边 | 安排闪避和回应的时机 |
| [沉没之城2](https://store.steampowered.com/app/2825860/?l=schinese) | 描述 266+16 | zh.move19.shortcut | 捷径 / 折返 / 获取 / 补给 | traverse.sweep | 两边 | 走捷径折返取补给 |
| [Me and You](https://store.steampowered.com/app/4933500/?l=schinese) | 描述 74+18 | zh.move19.push | 推动 / 纸片 / 拼出 / 规则 | logic.sweep | 单边 | 推移物件来改变关卡布局或规则 |
| [Sifu](https://store.steampowered.com/app/2138710/?l=schinese) | 描述 364+6 | zh.move19.timed | 看准 / 时机 / 闪避 | duel.pulse | 单边 | 把握闪避的时机 |
| [灵魂能力6](https://store.steampowered.com/app/544750/?l=schinese) | 描述 161+12 | zh.move19.readReply | 看穿 / 对手 / 攻击 / 反击 | duel.pulse | 单边 | 先看清对方的动作再回应 |
| [元戎](https://store.steampowered.com/app/4801600/?l=english) | 描述 1088+73 | en.move19.routeCost | detours / cost / rations / deciding / route | traverse.pulse | 单边 | 选路线时权衡资源消耗 |
| [九幽卷](https://store.steampowered.com/app/5423650/?l=english) | 描述 2949+57 | en.move19.stopover | pick / path / rest sites | traverse.switch | 单边 | 选路时把休整点纳入考虑 |
| [冥界契约](https://store.steampowered.com/app/2735580/?l=english) | 描述 1717+27 | en.move19.evadeReply | evade / attacks / counter | duel.pulse | 单边 | 避开来势再抓机会回应 |
| [英雄传说 界之轨迹 -告别塞姆利亚-](https://store.steampowered.com/app/3319980/?l=schinese) | 描述 1243+18 | zh.move19.grid | 每回合 / 移动 / 角色 / 格子 / 推进 | tactics.switch | 单边 | 在格子上调动位置推进局面 |
| [Pyramidion](https://store.steampowered.com/app/4024600/?l=schinese) | 描述 135+12 | zh.move19.push | 推动 / 巨石 / 克服 / 障碍 | logic.sweep | 单边 | 推移物件来改变关卡布局或规则 |
| [SIGNALIS](https://store.steampowered.com/app/1262350/?l=schinese) | 摘要 67+27 | zh.move19.pickup | 逃脱 / 怪物 / 追杀 / 搜刮 / 物资 | survive.sweep | 单边 | 既要避开威胁，也要收集物品 |
| [ASTERIS](https://store.steampowered.com/app/5365410/?l=english) | 描述 2541+20 | en.move19.warning | Dodge / telegraphs | duel.sweep | 单边 | 看到预警后躲开 |
| [昏迷3：血脉](https://store.steampowered.com/app/3885590/?l=schinese) | 描述 118+17 | zh.move19.pickup | 躲避 / 傀儡 / 搜集 / 线索 | survive.sweep | 两边 | 既要避开威胁，也要收集物品 |
| [黄昏远征军](https://store.steampowered.com/app/2479090/?l=english) | 描述 1147+46 | en.move19.grid | grid-based / field / maneuver / squad | tactics.switch | 单边 | 在格子上调动位置推进局面 |
| [与猫同行](https://store.steampowered.com/app/3437190/?l=schinese) | 描述 314+11 | zh.move19.push | 推拉 / 石块 / 改变 / 走向 | logic.sweep | 单边 | 推移物件来改变关卡布局或规则 |
| [米德加尔的部落](https://store.steampowered.com/app/858820/?l=schinese) | 描述 719+6 | zh.move19.timed | 看准 / 时机 / 闪避 | duel.pulse | 两边 | 把握闪避的时机 |
| [咪子不要!](https://store.steampowered.com/app/2654860/?l=schinese) | 描述 313+23 | zh.move19.orient | 旋转 / 碎片 / 组装 / 物品 | construct.switch | 单边 | 转动拼块后拼成目标形状 |
| [后室：无限](https://store.steampowered.com/app/4570650/?l=schinese) | 描述 243+9 | zh.move19.resupply | 判断 / 方向 / 寻找 / 资源 | traverse.sweep | 两边 | 规划行进方向并寻找物资 |
| [饮料仓库整理模拟器](https://store.steampowered.com/app/5519530/?l=english) | 描述 2532+32 | en.move19.latch | pull / lever / open / door | logic.switch | 单边 | 启动机关来打开通道 |
| [帕特里克的箱子](https://store.steampowered.com/app/1260520/?l=english) | 描述 355+40 | en.move19.push | pushing / boxes / each other | logic.sweep | 单边 | 推移物件来改变关卡布局或规则 |

33 条档案，33 个商品，33 个候选。主站资格和排名另行决定。
