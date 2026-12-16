// 只为检索增加入口。与上层 known 的 [id, [完整英文名, ...检索名]] 结构相同。
// 英文名与 id 必须同时命中。来源、版本与待核问题见 SOURCES.md 及 RESULT.md。
export const extension = [
  // 生化危机
  ["steam-339340",["Resident Evil 0","生化危机0","生化危机0：高清重制版","生化0"]],
  ["steam-304240",["Resident Evil","生化危机HD"]],
  ["steam-254700",["Resident Evil 4 (2005)","生化危机4（2005）","生化危机4：终极HD版","生化危机4原版"]],
  ["steam-287290",["Resident Evil Revelations 2","生化危机：启示录2","生化危機：啟示錄2"]],
  // 恐龙危机
  ["steam-4249130",["Dino Crisis","恐龙危机"]],
  ["steam-4249140",["Dino Crisis 2","恐龙危机2"]],
  // 丧尸围城
  ["steam-2527390",["Dead Rising Deluxe Remaster","丧尸围城：豪华复刻版"]],
  ["steam-45770",["Dead Rising 2: Off the Record","丧尸围城2：绝密档案"]],
  ["steam-265550",["Dead Rising 3 Apocalypse Edition","丧尸围城3：天启版"]],
  ["steam-543460",["Dead Rising 4","丧尸围城4"]],
  // 洛克人
  ["steam-495050",["Mega Man Legacy Collection 2","洛克人遗产合集2"]],
  ["steam-743900",["Mega Man X Legacy Collection 2","洛克人X遗产合集2"]],
  // 卡普空其他作品
  ["steam-1967430",["Ghost Trick: Phantom Detective","幽灵诡计：幻影侦探","幽灵诡计"]],
  ["steam-3357650",["PRAGMATA","识质存在","虚实万象"]],
  // Project Moon
  ["steam-568220",["Lobotomy Corporation | Monster Management Simulation","脑叶公司"]],
  ["steam-1256670",["Library Of Ruina","废墟图书馆"]],
  ["steam-1973530",["Limbus Company","边狱公司"]],
  // 皇牌空战
  ["steam-502500",["ACE COMBAT 7: SKIES UNKNOWN","皇牌空战7：未知空域","皇牌空战7","空战奇兵7 未知天际","空战奇兵7"]],
  ["steam-2288340",["ACE COMBAT 8: WINGS OF THEVE","皇牌空战8：希孚之翼","皇牌空战8","空战奇兵8"]],
  // 龙珠与拳皇
  ["steam-454650",["DRAGON BALL XENOVERSE 2","龙珠：超宇宙2","七龙珠 异战2"]],
  ["steam-3050220",["THE KING OF FIGHTERS XIII GLOBAL MATCH","拳皇13 GM","拳皇13：全球对决"]],
  ["steam-1498570",["THE KING OF FIGHTERS XV","拳皇15","KOF XV","KOF15"]],
  // 文明
  ["steam-8930",["Sid Meier's Civilization V","文明5","Civ5"]],
  ["steam-1295660",["Sid Meier's Civilization VII","文明7","Civ7"]],
  // 行尸走肉
  ["steam-207610",["The Walking Dead","行尸走肉：第一季"]],
  ["steam-429570",["The Walking Dead: Michonne - A Telltale Miniseries","行尸走肉：米琼恩"]],
  // 三国志威力加强版
  ["steam-521730",["Romance of the Three Kingdoms IV with Power Up Kit","三国志4威力加强版","三国志IV威力加强版"]],
  ["steam-521750",["Romance of the Three Kingdoms V with Power Up Kit","三国志5威力加强版","三国志V威力加强版"]],
  ["steam-628030",["Romance of the Three Kingdoms VII with Power Up Kit","三国志7威力加强版"]],
  ["steam-628040",["Romance of the Three Kingdoms VIII with Power Up Kit","三国志8威力加强版"]],
  ["steam-628050",["Romance of the Three Kingdoms IX with Power Up Kit","三国志9威力加强版"]],
  ["steam-628060",["Romance of the Three Kingdoms X with Power Up Kit","三国志10威力加强版"]],
  ["steam-628070",["Romance of the Three Kingdoms XI with Power Up Kit","三国志11威力加强版"]],
  ["steam-628080",["Romance of the Three Kingdoms XII with Power Up Kit","三国志12威力加强版"]],
  // 古墓丽影
  ["steam-2478970",["Tomb Raider I-III Remastered Starring Lara Croft","古墓丽影1-3：复刻版"]],
  ["steam-2525380",["Tomb Raider IV-VI Remastered","古墓丽影4-6复刻版"]],
  // 死亡之屋
  ["steam-1694600",["THE HOUSE OF THE DEAD: Remake","死亡之屋：重制版"]],
  ["steam-3376690",["THE HOUSE OF THE DEAD 2: Remake","死亡之屋2：重制版"]],
  // 迷你交通系列
  ["steam-287980",["Mini Metro","迷你地铁"]],
  ["steam-1127500",["Mini Motorways","迷你公路","迷你高速公路"]],
  // 剧情与推理
  ["steam-413410",["Danganronpa: Trigger Happy Havoc","弹丸论破：希望的学园和绝望的高中生","弹丸论破：希望的学园与绝望高中生"]],
  ["steam-412830",["STEINS;GATE","命运石之门"]],
  ["steam-501300",["What Remains of Edith Finch","艾迪芬奇的记忆"]],
  ["steam-1182900",["A Plague Tale: Requiem","瘟疫传说：安魂曲"]],
  ["steam-2172010",["Until Dawn","直到黎明重制版","直到黎明：复刻版"]],
  ["steam-414700",["Outlast 2","逃生2"]],
  // 动作与角色扮演
  ["steam-976730",["Halo: The Master Chief Collection","光环：士官长合集"]],
  ["steam-365590",["Tom Clancy’s The Division","全境封锁","汤姆克兰西：全境封锁"]],
  ["steam-3017860",["DOOM: The Dark Ages","毁灭战士：黑暗时代"]],
  ["steam-1817230",["Hi-Fi RUSH","完美音浪"]],
  ["steam-474960",["Quantum Break","量子破碎"]],
  ["steam-356190",["Middle-earth: Shadow of War","中土世界：战争之影"]],
  ["steam-1449110",["The Outer Worlds 2","天外世界2"]],
  ["steam-228280",["Baldur's Gate: Enhanced Edition","博德之门：增强版"]],
  ["steam-200710",["Torchlight II","火炬之光2"]],
  ["steam-10150",["Prototype","虐杀原形"]],
  ["steam-579180",["Ys VIII: Lacrimosa of DANA","伊苏8","伊苏VIII：丹娜的陨涕日","伊苏8：达娜的安魂曲"]],
  ["steam-19680",["Alice: Madness Returns","爱丽丝：疯狂回归"]],
  ["steam-692850",["Bloodstained: Ritual of the Night","赤痕：夜之仪式","血污：夜之仪式","血咒之城：暗夜仪式"]],
  ["steam-307690",["Sleeping Dogs: Definitive Edition","热血无赖：最终版","热血无赖：终极版"]],
  ["steam-895870",["Project Wingman","僚机计划"]],
  // 经营与策略
  ["steam-588430",["Fallout Shelter","辐射：避难所"]],
  ["steam-268500",["XCOM 2","幽浮2"]],
  ["steam-233450",["Prison Architect","监狱建筑师"]],
  ["steam-282070",["This War of Mine","这是我的战争"]],
  ["steam-242920",["Banished","放逐之城"]],
  ["steam-1102190",["Monster Train","怪物火车"]],
  // 独立游戏
  ["steam-283640",["Salt and Sanctuary","盐和避难所"]],
  ["steam-211820",["Starbound","星界边境"]],
  ["steam-813230",["ANIMAL WELL","动物井"]],
  ["steam-557600",["Gorogoa","画中世界"]],
  ["steam-683320",["GRIS","格莉斯的旅程"]],
  ["steam-837470",["Untitled Goose Game","无题大鹅模拟","鹅作剧","捣蛋鹅"]],
  // 多人游戏
  ["steam-3393110",["AION 2","永恒之塔2"]],
  ["steam-230410",["Warframe","星际战甲"]],
  ["steam-1808500",["ARC Raiders","弧光猎人","弧光劫掠者"]],
  ["steam-238460",["BattleBlock Theater","战斗方块剧场"]],
  ["steam-2074920",["The First Descendant","第一后裔"]],
]
