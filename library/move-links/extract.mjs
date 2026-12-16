// Offline only. The two captured intervals must come from the same sentence.
// Positions refer to the original summary + LF + description in UTF-16.
import {operations} from './operations.mjs'
import {additional} from './more.mjs'
const pairs={...additional,
 craft:[
 /\b((?:gather|collect|scavenge|harvest|mine|forage for|gathering|collecting)(?:\s+\w+){0,4}\s+(?:resources|wood|timber|ingredients|supplies|materials|ore|scrap))\b(?:\s*,?\s*(?:to|for|so (?:that )?you can|and (?:then )?use (?:them|these|it) to|which (?:you can|can (?:then )?be used to)))\s+((?:craft|make|produce|manufacture)(?:ing)?\b(?:\s+\w+){0,3})/i,
 /((?:采集|收集|获取|搜集|采掘|挖掘|采矿|搜刮)[^，、]{0,10}?(?:资源|木材|材料|矿石|矿物|原料|食材|素材|物资))\s*[，,]?\s*(?:(?:以|并|再|然后)?(?:用来|来|用于|可用于|用以|拿来|用它们|用这些(?:资源|材料)|将其|把它们)|(?:并|再)将其)?((?:制作|打造|制造|合成|加工|烹饪|制成)[^，、]{1,9})/,
 /((?:使用|利用|用)(?:你|您)?(?:所)?(?:采集|收集|采掘|搜集|获取)(?:到|来)?的?[^，、]{0,6}?(?:资源|材料|素材|原料|食材|木材))\s*(?:来|去|进行)?((?:制作|打造|制造|合成|加工|烹饪)[^，、]{1,8})/,
 /\b((?:use|using) (?:the |your )?(?:gathered|collected|harvested|mined|scavenged|raw) (?:materials|resources|ingredients)) to ((?:craft|produce|make|create)\s+\w+)/i],
 transform:[
 /\b((?:convert|turn|transform|process|refine) (?:your |the )?(?:raw |harvested )?(?:materials|resources|wood|logs|ores?|ingredients|produce)) into ((?:processed |valuable |useful |finished |new |more |advanced )*(?:goods|products|planks|items|tools|parts|food|meals|materials))/i,
 /((?:将|把)(?:收集到的)?(?:原材料|原料|资源|木材|农产品|食材|矿石))(?:加工|转化|转变|提炼|制)(?:为|成)([^，、]{1,10}(?:商品|物品|材料|食物|货物|制品|道具|产品))/],
 sale:[
 /\b(sell (?:your |the |these |excess |crafted |finished |farm |own |various |homemade )*(?:goods|items|merchandise|products|wares|crops|produce|harvest|creations|potions|dishes|crafts))\b(?: to (?:customers|visitors|villagers|locals))? (?:to |for |and )((?:a |make |earn |gain |get |some |more |extra |turn |tidy |big )*(?:money|profit|cash|coins?|gold|income))\b/i,
 /((?:出售|售卖|卖出|销售|售出|卖掉)[^，、]{1,12})[，,]?(?:从而|来|以|并)?((?:赚钱|获利|盈利|赚取|赚得|换取|获得)(?:更多|额外|大量|丰厚|的)*(?:利润|金币|金钱|收入|钱币|现金|资金|钱财))/],
 price:[
 /\b((?:set|adjust|choose|manage) (?:the |your |selling |own )*prices?)\b.{0,32}?\b((?:customers?|demand|profit|sales|budget)\w*)/i,
 /((?:调整|设定|制定|设置|决定)[^，、]{0,7}?(?:价格|售价|定价))[^，、]{0,9}?(?:以|来|影响|吸引|获得|提高|增加|争取)((?:更多|更高|最大)?(?:顾客|客人|利润|收入|销量))/],
 crop:[
 /\b(harvest (?:your |the |fresh |grown |ripe )*(?:crops|fruits?|vegetables|produce))\b.{0,15}?\b((?:cook|process|sell|turn|deliver|bake|make)\b.{1,18})/i,
 /((?:收获|采收|采摘|收割)[^，、]{0,7}?(?:果实|蔬菜|水果|农作物|作物|农产品))\s*[，,]?(?:来|再|并|并将其|后|用于|然后|可用于|将其|用来)?((?:加工|制作|烹饪|出售|售卖|卖出|交付)[^，、]{0,8})/],
 boost:[
 /\b((?:upgrade|improve|expand) (?:your |the )?(?:production |mining )?(?:facilities|machines|factory|factories|production line|buildings|business|equipment|workshops?|workers|mines|farms?|generators))\b.{0,12}?\b(?:to|and|for) ((?:(?:increase|improve|boost|speed up|maximize|raise) (?:your |the )?(?:production|income|earnings|output|profits|productivity)|(?:produce|earn|generate|make) more))\b/i,
 /((?:升级|改善|扩建|改进)[^，、]{0,8}?(?:建筑|设备|设施|矿场|工厂|机器|生产线|农场|工坊|商店))[，,]?(?:从而|并|以|来|可|就能|能够|可以)?((?:提高|提升|增加|加快|扩大|翻倍)[^，、]{0,6}?(?:效率|产量|产能|收益|收入|生产速度|利润))/],
 automatic:[
 /\b((?:build|create|set up|construct|upgrade) (?:your |a |an |the |new |own )*(?:machines?|factories|production lines?|generators?|farms?|workshops?|buildings?)) (?:that |which |to )((?:automatically |passively )(?:generate|produce|collect|gather|earn|harvest)\w*\s+\w+)/i,
 /((?:建造|搭建|建立|设置|建成|升级)[^，、]{0,8}?(?:机器|工厂|农场|设施|生产线|建筑))[，,]?(?:来|让它们|就能|可以|并|为你)?((?:自动|持续自动)(?:收集|生产|采集|获取|产出|赚取)[^，、]{1,6})/],
 market:[
 /\b(sell (?:your |the )?\w+)\s+(?:when|once)\s+((?:the )?prices? (?:rise|peak|go up|are high))/i,
 /((?:价格|行情|市价)(?:上涨|高涨|最高|较高|合适)(?:时|后))[，,]?(?:再|就|可)?((?:卖出|出售|抛售)[^，、]{0,6})/],
 learn:[
 /\b((?:spend|distribute|use|invest|allocate) (?:your |the |hard-earned |earned |these |available |valuable |new )*(?:skill|experience|ability|talent|attribute|stat|upgrade|level|perk|training) points?|(?:spend|use|invest) (?:your )?(?:XP|experience))\b\s*(?:to |in |on |for |and )((?:(?:unlock|improve|learn|develop|level up|boost|increase|gain|purchase|upgrade|enhance|acquire) (?:\w+\s+){0,4})?(?:skills?|abilities|perks|talents?|stats|attributes|techniques|new abilities|new skills)\b)/i,
 /((?:使用|分配|花费|消耗|投入|利用|加)(?:你|自己|的|获得|积累|所|角色|宝贵|一定)*(?:经验值?|技能点数?|能力点数?|属性点数?|天赋点数?|升级点数?))\s*[，,]?\s*(?:来|用于|可以|即可|从而|并|以)?((?:提升|提高|掌握|学习|升级|解锁|获得|增强|强化|点亮|增加)[^，、]{0,8}?(?:技能|能力|属性|天赋|本领|招式))/],
 train:[
 /\b(train (?:your |the )?(?:team|heroes|crew|party|companions|players|characters|recruits|units|squad)) to ((?:improve|learn|unlock|gain|level up|increase|develop) (?:\w+ ){0,3}(?:skills|abilities|stats|attributes|techniques))/i,
 /((?:训练|培养|让)[^，、]{0,5}?(?:队员|伙伴|角色|队友|同伴|成员|球员))(?:训练|锻炼)?[，,]?(?:以|来|使其|让其|并|可以)?((?:提升|提高|学习|获得|掌握|解锁|增长)[^，、]{0,5}?(?:能力|技能|属性|本领))/],
 party:[
 /\b((?:choose|pick|select|recruit|assemble|hire|build|form) (?:from |a |your |own |the |new |various |team of |party of |group of |diverse |unique |different |[0-9]+ ){0,8}(?:companions|characters|heroes|crewmates|adventurers|allies|party members|team members|team|crew|squad))\b\s*,?\s*(?:each |who each |all |each of them |of \w+ each |of \w+ )?(?:with |having |has |have |bringing |wielding )((?:(?:their|a|an|his|her|its|own|set|of|and|specific|powerful) ){0,6}(?:unique|different|distinct|special|own|individual) (?:\w+ ){0,3}(?:skills?|strengths?|abilities|talents?|traits?|perks?|powers?))\b/i,
 /((?:招募|挑选|选择|组合|搭配|邀请|集结)(?:自己|你的|不同|各类|各种|多个|喜欢|合适|的|一群|一组|众多)*(?:队友|伙伴|同伴|队员|队伍成员|英雄|角色|冒险者|成员))\s*[，,]?\s*(?:他们|她们|每(?:一)?(?:个|名|位)(?:人|角色|伙伴|队友|英雄|成员)?|各自)?(?:都|各|还)?(?:有|具备|拥有|带有|具有|身怀)((?:各自|自己|不同|独特|特殊|专属|独有|迥异)(?:的|自己|不同|独特|专属|各自)*(?:技能|能力|特长|本领|天赋|优势|特性))/,
 /((?:招募|挑选|选择|搭配|集结|邀请|组合))(?:拥有|具有|具备|身怀|有着)?((?:不同|独特|专属|特殊|各自|各具|独有)的?(?:技能|能力|特长|天赋|本领|特性)的?(?:同伴|伙伴|队员|队友|英雄|角色|成员))/],
 errand:[
 /\b((?:accept|take on|choose|pick up) (?:a |the |new )?(?:quests?|contracts?|tasks?|jobs?|requests?)) to ((?:collect|gather|find|pick up) (?:\w+ ){0,3}(?:items|materials|resources|objects|ingredients))/i,
 /((?:接受|接下|接取|领取)[^，、]{0,4}?(?:委托|任务))[，,]?(?:去|并|来|后)?((?:收集|搜集|采集|寻找)[^，、]{1,7})/],
 bond:[
 /\b((?:your (?:dialogue |conversation |in-game |story )?(?:choices?|decisions?|responses?|answers?)|(?:choices?|decisions?) you make|what you (?:choose|say|do)))\s+(?:(?:can|will|directly|may|also|greatly|ultimately|significantly|strongly|profoundly|even|dramatically|permanently) ){0,3}(?:affect|impact|influence|shape|determine|alter|change|build|strengthen|deepen|define|affects|shapes|determines|changes)\s+((?:your |the |their |own |each |characters' |personal |party |companions['’] |future |romantic |others['’] |other |how |people |characters |they |of |in |level ){0,5}(?:relationships?|bonds?|friendships?|trust|feel about you|view you|react to you|see you))\b/i,
 /((?:(?:你|您|玩家)(?:所|做出|作出|的|每个|每次|每项|每一个|每一次|各种|不同|对话|在对话中){0,6}|(?:不同|每个|每次|每一个|每一次|对话中的|对话)(?:的|对话|关键)?)(?:选择|抉择|决定|回应|回答|回复|决策))(?:(?:都|会|将|能|可能|可以|直接|影响到|对|极大地|也|还|能够|最终|深刻|将会){0,5})(?:影响|改变|决定|左右|塑造|增进|提升|加深|加减|增加)([^，、]{0,15}?(?:关系|好感(?:度)?|感情|信任|羁绊|友谊|态度|看法))/],
 ration:[
 /\b((?:ration|divide|allocate|distribute) (?:your |the |scarce |limited |remaining )*(?:food|water|rations|supplies|medicine))\b.{0,15}?(?:to |between |among |so )((?:\w+\s+){0,4}(?:survive|alive|survivors|people|crew|members|family|group))\b/i,
 /((?:合理|谨慎|小心)?(?:分配|分发|节省|分派)(?:有限的|手中的|稀缺的|剩余的|仅有的)?(?:食物|食粮|口粮|物资|补给|饮用水))[^。；]{0,12}?((?:维持|确保|保证|让|使|帮助)[^。；]{0,8}?(?:生存|活下去|存活|活下来))/],
 trace:[
 /\b((?:listen to|read|follow|use) (?:the |their |your )?(?:directions|instructions|clues|messages|advice|dialogue)) to ((?:decide|choose|figure out|determine) (?:which way|where to go|your next destination))/i,
 /((?:根据|听取|阅读)[^，、]{0,9}?(?:对话|口信|话语|留言|指示|提示))[，,]?(?:来)?((?:选择|判断|决定|找到)[^，、]{0,6}?(?:方向|去哪|去处|目的地|路线))/],

 deck:[
 /\b((?:choose|pick|draft|collect|select|unlock|add|remove|replace|swap|acquire) (?:\w+ ){0,4}cards?)\b(?:[ ,]+(?:to |and |that |as you |which |for |into ))((?:(?:build|customize|improve|expand|strengthen|change|enhance|modify|add to|shape|go into|create|upgrade|fine-tune) )?(?:\w+ ){0,4}deck)\b/i,
 /((?:选择|获取|选取|挑选|更换|加入|替换|收集|移除|获得)[^，、]{0,5}?(?:卡牌|卡片|手牌|新牌))[，,]?(?:并|以|来|用于|去|将其|再)?((?:加入|构建|构筑|打造|组建|添加到|调整|强化|扩充|改进|增强|扩展|放入)[^，、]{0,7}?(?:牌组|卡组|套牌|牌库))/],
 energy:[
 /\b((?:use|spend|consume|pay) (?:your |the |limited |available |remaining |\d+ )*(?:energy|mana|action points?)) to ((?:play|cast|use) (?:\w+ ){0,3}cards?)\b/i,
 /((?:花费|使用|消耗|耗费)[^，、]{0,6}?(?:法力|能量|行动点|费用|魔力))(?:来|才能|以|可)?((?:打出|使用|出)(?:手中|你的|一张|不同|的)*(?:手牌|卡牌|卡片|牌))/],
 combo:[
 /\b((?:play|chain|combine) (?:your |the |different )?cards? (?:in |together in )(?:the |a )?(?:right |correct |specific )?(?:order|sequence))\b.{0,22}?\b(combos?|bonuses|extra effects?|chain reactions?)\b/i,
 /((?:按|通过|根据)[^，、]{0,4}?(?:出牌顺序|卡牌顺序|顺序出牌))[^，、]{0,6}?((?:触发|获得|形成|打出)[^，、]{0,6}?(?:连击|连锁|加成|奖励|额外效果))/],
 hide:[
 /\b((?:hide|sneak|slip|stay hidden|conceal yourself|use stealth|move quietly|keep (?:to|in) the shadows|crouch|remain unseen|move silently|stay out of sight))\b(?: [a-z’'\-]+){0,6}\s+(?:to |and |while |without |in order to )((?:(?:avoid|evade|escape|avoiding) (?:being |getting |enemy )?(?:detected|spotted|seen|discovered|detection|notice|suspicion|attention)|(?:being |getting )(?:caught|seen|detected|spotted|noticed))\b)/i,
 /\b((?:sneak|creep|slip) past (?:the |your |any |unsuspecting |patrolling )?(?:guards?|enemies|patrols?|sentries|watchmen))\b.{0,16}?\b(unnoticed|unseen|undetected|without being (?:detected|seen|noticed))\b/i,
 /((?:躲藏|躲进|藏身|躲在|隐藏自己|隐蔽|潜行|潜入|悄悄移动|悄悄接近|偷偷潜入|利用阴影|藏在)[^，、]{0,10}?)[，,]?(?:以|来|并|才能|从而|小心)?((?:避免|躲避|躲过|避开|不要|防止|不被)[^，、]{0,7}?(?:发现|察觉|看见|视线|目光|侦察|追查|警觉|注意|警报))/],
 window:[
 /\b((?:time (?:your )?(?:movements?|steps)|wait for (?:a gap|an opening|the guards?)))\b.{0,30}?\b((?:sneak|move|slip|dash|run) past (?:the |their )?(?:guards?|patrols?|sentries|cameras?))/i,
 /((?:等待|看准|利用|找准)[^，、]{0,5}?(?:空隙|间隙|时机|间隔))[，,]?(?:再|来)?((?:避开|躲过|绕过|溜过)[^，、]{0,6}?(?:巡逻|视线|守卫|警卫|监控))/],
 evade:[
 /\b((?:dodge|avoid|evade|outrun|escape) (?:the |your |pursuing |oncoming |incoming |chasing |deadly |hordes of )*(?:monsters?|enemies|hazards?|foes|pursuers?|obstacles?))\s+(?:while |as you )((?:collect|collecting|pick up|picking up|gather|gathering|grabbing|grab) \w+)/i,
 /((?:躲避|闪避|避开|躲开|绕开)[^，、]{0,6}?(?:敌人|怪物|追捕|追击|追逐|追赶|追兵))(?:的同时|同时|时|并|一边)[，,]?((?:收集|拾取|捡起|拿取)[^，、]{1,6})/],
 waves:[
 /\b((?:dodge|evade|avoid|outrun|weave through|escape))\s+((?:(?:endless|incoming|relentless|growing|larger|ever-increasing|countless|massive) )*(?:waves|hordes|swarms|crowds) of (?:\w+ ){0,2}(?:enemies|monsters|foes|zombies|creatures))\b/i,
 /((?:躲避|闪避|躲开|避开|绕开|逃离))((?:一波又一波|一波波|成群|源源不断|蜂拥而至|大批|无穷无尽)[^，、]{0,6}?(?:敌人|怪物|追兵|敌群|尸群))/],
 instant:[
 /\b((?:time (?:your |the )?(?:dodge|dashes|dodges|evasion|parry|parries|blocks)|dodge (?:at|with) (?:the |just the )?(?:right|perfect|precise) (?:moment|timing|time)|perfectly (?:time (?:your )?)?(?:dodge|parry|block)))\b.{0,40}?\b((?:to |then |and |for |a )?(?:counter|counterattack|counter-attack|strike back|retaliate|fight back|riposte|counterattacks))\b/i,
 /((?:精准|精确|及时|完美|适时|看准时机|抓准时机)(?:地|的)?(?:格挡|躲避|闪避|招架|回避))[^。；]{0,14}?((?:抓住|进行|触发|发动|发起|展开|予以|打出|利用|再|并|接上|可以|即可|以)[^，、]{0,6}?(?:反攻|反击|反制))/],
 leap:[
 /\b((?:jump|leap|hop|vault) (?:your way )?(?:over|across|between|from|through|onto))\s+((?:\w+ ){0,3}(?:gaps?|chasms?|platforms?|pits?|obstacles?|ledges?|pitfalls?|traps?|spikes?))\b/i,
 /((?:跳过|跃过|飞跃|跳上|跳到|跳越|起跳越过|跳跃越过|跳跃躲避|起跳避开))((?:各种|不同|重重|致命|危险|巨大的|移动|浮动|高低不一|悬浮|的|下一块|下一个|前方|一个个|路上|道路上)*(?:障碍物?|平台|深坑|深渊|陷阱|沟壑|尖刺|落穴|裂隙|悬崖))/],
 height:[
 /\b((?:hold|press and hold) (?:the |your )?(?:jump (?:key|button)|jump|button|key|spacebar|space bar))\b.{0,20}?\b((?:jump|leap|go|bounce) higher|a higher jump|jump height)/i,
 /((?:按住|长按|按压)(?:跳跃|跳|空格|按钮|按键)[^，、]{0,4})[，,]?(?:就|会|可以|能|来)?((?:控制|改变|增加|跳|跃)[^，、]{0,4}?(?:高度|更高|越高))/],
 arc:[
 /\b((?:drive|steer|drift|race|navigate|maneuver) (?:your (?:car|vehicle) )?(?:through|around|round|along))\s+((?:\w+ ){0,3}(?:corners?|hairpins?|bends?|turns?|curves?))\b/i,
 /((?:控制|操控|驾驶|驾驭)(?:你的|赛车|车辆|跑车|汽车|方向盘|方向)+)[^，、]{0,6}?((?:驶过|通过|转过|冲过|穿过|漂过)[^，、]{0,4}?(?:弯道|急弯|发夹弯))/],
 speed:[
 /\b((?:time|use|activate|save) (?:your |the )?(?:boost|nitro|turbo|speed boost))\b.{0,22}?\b((?:out of |through |on |around |before |after )?(?:the |a |each )?(?:bends?|corners?|turns?))\b/i,
 /((?:使用|利用|适时|开启)(?:氮气|加速|冲刺|喷射)+)[^，、]{0,5}?((?:通过|驶出|冲出|穿过|驶过)(?:弯道|急弯))/],
 ring:[
 /\b((?:fly|glide|soar|pilot|steer) (?:your \w+ )?(?:through|between))\s+((?:\w+ ){0,3}(?:hoops?|gates?|rings?|checkpoints?))\b/i,
 /((?:飞行|滑翔|飞越|飞过|穿飞|驾驶飞机)[^，、]{0,6}?)((?:穿过|通过|钻过|穿越)?(?:一个个|空中的|空中)?(?:圆环|光环|检查点|航门))/],
 route:[
 /\b((?:plan|choose|plot) (?:your |the |a )?(?:routes?|paths?|journey))\b.{0,42}?\b((?:fuel|supplies|stamina|rations))\b/i,
 /((?:规划|选择|安排|决定)[^，、]{0,6}?(?:路线|路途|路径))[^。；]{0,12}?((?:注意|考虑|留意|管理|节省|兼顾|沿途|寻找)[^，、]{0,5}?(?:补给|燃料|体力|物资|口粮))/],

 area:[
 /\b((?:capture|claim|conquer|take over|annex|occupy) (?:\w+ ){0,3}(?:tiles|land|territories|regions|provinces|areas|hexes))\s+(?:and |to )((?:expand|extend|grow|enlarge) (?:your |the )?(?:domain|territory|borders|empire|realm|kingdom))\b/i,
 /((?:占领|占据|夺取|攻占|占据|控制)[^，、]{0,6}?(?:领土|土地|领地|区域|地块|相邻格|邻近地区))[，,]?(?:来|以|并|逐步)?((?:扩张|扩大|拓展|扩展)[^，、]{0,6}?(?:领地|版图|领土|范围|疆域))/],
 guard:[
 /\b((?:place|position|deploy|build|construct) (?:your |the |different |powerful |defensive |various |defense |a variety of )*(?:towers|defenses|defences|turrets))\b.{0,34}?\b(?:to |and )((?:stop|defend|protect|prevent|hold back|repel|block|keep|ward off|fend off)\s+\w+)/i,
 /((?:部署|建造|放置|布置|摆放)[^，、]{0,7}?(?:防御塔|防御设施|防守塔|防线|防御建筑))[^。；]{0,7}?((?:防止|阻挡|抵御|抵挡|保卫|守护|保护|防守|拦截|阻止)[^，、]{1,8})/],
 dwell:[
 /\b((?:build|construct|place|provide|create) (?:\w+ ){0,3}(?:homes|housing|houses|parks|facilities|amenities))\b.{0,18}?\b(?:to |and )((?:attract|bring in|house|welcome) (?:\w+ ){0,3}(?:people|residents|inhabitants|families|citizens|settlers|villagers))\b/i,
 /((?:建造|建设|规划|修建)[^，、]{0,7}?(?:房屋|房子|住房|住宅|设施|公园))[^。；]{0,8}?((?:吸引|让|使|招徕)[^，、]{0,7}?(?:居民|市民|人口|住户|入住|移民))/],
 power:[
 /\b((?:connect|link) (?:\w+ ){0,4}(?:factories|machines|buildings|facilities|generators|power lines))\b.{0,12}?\b((?:to |with )(?:\w+ ){0,3}(?:power grid|electricity|power source|power network|generators|power plants))\b/i,
 /((?:连接|接通|铺设|建立)[^，、]{0,6}?(?:电力|电网|供电网|电线|电源))[^。；]{0,8}?((?:为|使|让|给)[^，、]{0,7}?(?:供电|运转|生产|运行))/],
 send:[
 /\b((?:assign|send|dispatch) (?:\w+ ){0,3}(?:drivers|couriers|workers|ships|trucks|vehicles))\b.{0,20}?\b(?:deliver|transport)\b.{0,24}?\b((?:in time|on time|before .*deadline|within \w+ (?:seconds|minutes|days)))/i,
 /((?:指派|派遣|调度|分派|安排)[^，、]{0,6}?(?:工人|司机|车辆|员工|船只|货船|人员|人手))[^，、]{0,8}?((?:按时|及时|限时|在规定时间内)[^，、]{0,5}?(?:送达|运送|交货|完成订单|送货))/],
 return:[
 /\b((?:collect|gather|retrieve|recover|scavenge|bring back|carry) (?:\w+ ){0,3}(?:treasure|loot|resources|artifacts|supplies|materials|items))\b.{0,20}?\b((?:return|make it back|bring (?:them|it) back|get back|bring (?:them|it)) (?:safely )?(?:to (?:your |the )?(?:ship|camp|base|boat|surface|shelter)|home))\b/i,
 /((?:收集|搜集|采集|搜寻|获取|拾取|打捞)[^，、]{0,7}?(?:物资|资源|战利品|宝物|宝藏|材料|物品))[，,]?(?:并|后|再|然后|并将其|还要|还得)?((?:安全|及时|尽快)?(?:带回|返回|回到|送回)[^，、]{0,4}?(?:基地|营地|据点|家园|船上|水面|避难所))/],
 match:[
 /\b((?:swap|exchange|switch) (?:\w+ ){0,3}(?:pieces|tiles|gems|jewels|blocks|items|fruits|candies))\b.{0,15}?\b((?:match|align|connect|line up|form a row of) (?:at least )?(?:three|3))\b/i,
 /((?:交换|调换|互换)(?:位置|相邻|两个|方块|宝石|的|图案|水果)+)[^。；]{0,10}?((?:三个|三枚|三块|三连|三消|3个)[^，、]{0,6})/],
 fuse:[
 /\b((?:merge|combine) (?:two |2 |the |same |identical |matching |similar )+(?:items|objects|tiles|pieces|blocks|fruits|animals|creatures|buildings|units))\b.{0,18}?\b((?:higher|bigger|stronger|larger|better|more powerful|upgraded|next level)\b.{0,16})/i,
 /((?:合并|合成)(?:两个|相同|一样|同种|同级|的|同类|同等级)+(?:物品|物件|方块|数字|水果|单位|建筑|动物))[^。；]{0,10}?((?:更高|高级|更大|更强|更高级|高一|下一级)[^，、]{0,6})/],
 beam:[
 /\b((?:turn|rotate|adjust|align) (?:\w+ ){0,3}(?:mirrors|prisms|lenses|tiles))\b.{0,16}?\b((?:redirect|guide|reflect|direct|focus|connect) (?:\w+ ){0,3}(?:light|beams?|lasers?))\b/i,
 /((?:旋转|转动|调整)[^，、]{0,5}?(?:镜子|镜片|棱镜|方块))[^，、]{0,6}?((?:反射|改变|接通|引导|连接)[^，、]{0,4}?(?:光束|光线|光路|光源))/],
 box:[
 /\b((?:push|shove) (?:\w+ ){0,3}(?:boxes|blocks|crates|box|crate))\s+((?:onto|to|into|on) (?:\w+ ){0,4}(?:goals?|targets?|positions?|places?|tiles?|switches|spots?|destinations?|pressure plates))\b/i,
 /((?:推动|推着|推|移动|将|把)[^，、]{0,4}?(?:箱子|木箱|方块))((?:推入|推进|推到|到达|送到|到|移动到)[^，、]{0,5}?(?:指定位置|正确位置|目的地|目标|终点|目标点|开关|位置))/],
 rhythm:[
 /\b((?:tap|press|hit|click|touch) (?:\w+ ){0,3}(?:buttons?|keys?|screen|notes?|beats?))\b.{0,8}?\b((?:to|in time with|on|in rhythm with|in sync with) (?:the )?(?:rhythm|beat|music))\b/i,
 /((?:跟随|跟着|根据|按照|随着|伴随)(?:音乐|歌曲|乐曲|旋律|的)*(?:节奏|节拍|鼓点))[，,]?(?:来|进行)?((?:按下|敲击|点击|点按|按键|按压|轻触|轻点)[^，、]{0,6})/],
 photo:[
 /\b((?:track|follow) (?:\w+ ){0,4}(?:moving targets?|birds?|animals|creatures|wildlife))\b.{0,15}?\b((?:photograph|take pictures|take photos|capture photos|snap pictures)\b)/i,
 /((?:跟随|跟踪|追逐)[^，、]{0,6}?(?:移动的目标|动物|鸟类|飞鸟))[^，、]{0,6}?((?:抓拍|拍摄|拍下|拍照)[^，、]{0,6})/]
}

const grams=Object.entries(pairs).flatMap(([code,patterns])=>patterns.map(re=>({
 code,locale:re.ignoreCase?'english':'schinese',
 re:new RegExp(re.source,'dgu'+re.flags)
})))
if(!Object.keys(operations).every(code=>pairs[code]))throw Error('missing relation')
const commercial=/\b(?:deluxe|trailer|purchase|DLC|edition|expansion pack|coming soon|future update|previous game|preorder|pre-order|bonus pack|expansion|standalone dlc|other games?|game series|previous title|road map|collector.s|bundle|soundtrack|remaster|steam deck|early access|available now|season pass|wishlist|community|patch notes|developers?|roadmap|not included|buy now|pre-order now|pre-purchase|order now|cosmetics|seasonal pass|achievements?|in-game purchases|add-on|merchandise store)\b|豪华版|预购|发售|资料片|拓展包|扩展包|游戏周边|愿望单|前作|新作|续作|原版|宣传片|预告片|更新计划|制作组|开发团队|开发商|补丁|抢先体验|本商品|商店页面|畅销|购买|订阅|季票|限定版|未来版本|内购|通行证|成就系统/iu
const negative=/\b(?:no|never|not|cannot|neither|refuse|rather than|instead of|unlike|except|lacks?|unable|removed|used to|planned|will be added|previously|rumou?r|hypothetical|imagine|maybe|literally|as if|as though|just like|just as|like a|mustn't|without(?! (?:getting|being) (?:detected|seen|caught|spotted|noticed)))\b|n['’]t\b|无需|未能|不必|不可|不能|不会|没有|无法|不再|并非|不是|取消|禁止|拒绝|从不|别想|不需要|不允许|不曾|并没有|没法|不可以|不涉及|不能够|不可能|不提供|并不|不负责|不可用|禁止玩家|不提供|不支持|不包含|而非|不一定|就像|正如|好像|若非|假如|假设|如同|仿佛|好似|犹如|好比|曾经|原本|也许|据说|不想|打算|计划中|正在开发|未来将/iu
const change=/\b(?:whereas|but|or instead|or else|for example|such as|such a|other players|friends can|can also|whether|alternatively|either|meanwhile|for instance|once upon|remember when|watch as|including|while they|allowing them)\b|(?:例如|比如|包括|可选模式|玩法之一|另一方面|另一种模式|还是说|又或者|或是|而不是|或许|抑或|以及其他|与此同时|你还可以|除此以外|另一方面|只能观看|看着|见证|故事讲述|背景故事|传说中)/iu
const outsider=/\b(?:he|they|she|his|her|their|we|them|the ai|villagers?|citizens?|merchants?|grandfather|father|workers?|servants?|assistants?|monkeys|robots?|automata|heroes?|companions?|enemies|monsters?|opponents?|rivals?|characters?|allies|companions?|friends?|players? can watch|npcs?|computer|auto|automatically|ai-controlled|bots?)\b|对手|敌人|敌方|怪物|群众|旁观|其他玩家|电脑会|由系统|NPC|替你|自动完成|人工智能|同伴会|角色会|商人|顾客会|可由|代你|机器人|机械臂|自动化助手|他们|她们|我们|村民|他将|她将|自动/iu
const enOwner=/\b(?:you|players?|yourself)\b(?:\s+[\w’'-]+){0,7}[\s,:–—-]*$/iu
const zhOwner=/(?:你|您|玩家|自己|亲自|需要|必须|可以|尝试|学会|通过|利用|要想|务必|要在|只要)[^，,：:、]{0,13}$/u
const orphan=/\b(?:let|help|ask|tell|train|watch|allow|hire|command|instruct|order|observe|have|send|teach|making) (?:\w+ ){0,3}(?:them|companions?|team|people|units?|squad|workers?|minions?|dogs?|robots?|it|him|her|drones?|characters?|friends?|villagers?)\b|(?:指挥|指示|命令|指派|安排|让|派遣|帮助|雇用|招募)[^，,]{1,12}$|(?:敌方|队友|军队|随从|工人|伙伴|居民|机器|分身|精灵|助手|宠物|部下|助手)(?:会|可以|将|能|也能)?$/iu
function owns(line,m,zh,code){
 const left=line.slice(0,m.index).trimEnd()
 const near=left.split(/[，,:：!！—–•]/u).at(-1)
 const frame=left.slice(-80)
 if(outsider.test(near)||orphan.test(frame))return false
 if(/\b(?:watch|read|see|let|ask|help|hire|order|teach|train|assign|tell)\b.{0,32}\b(?:others|staff|people|workers|team|ai|npc|a [a-z]+|them|characters?)\b|你可以看|你会看到|观看|见证|扮演着|安排.{0,6}(?:工人|成员|人员)/iu.test(frame))return false
 if(!left||/^[-\s*•·◆★▶0-9【】]+$/u.test(left))return true
 if(['ending','bond'].includes(code)&&/^(?:your |what you |你|您|玩家)|\byou make\b/iu.test(m[1]))return true
 if(code==='trait'&&/^(?:characters|classes|heroes|champions|pilots|roles) to choose|可供|供你|任你/iu.test(m[1]))return true
 if(code==='ending'&&/^(?:your|你|您|玩家)|\byou make\b/iu.test(m[2]))return true
 if(zh){
  if(zhOwner.test(frame)||/^(?:不同|每)/u.test(m[1])&&['ending','bond'].includes(code))return true
  return /[，：、—,:]\s*$/u.test(left)&&!outsider.test(frame)&&!/(?:让|命令|派遣|派出|要求|使其|帮助)[^，,]{1,13}[，,]$/u.test(left)
 }
 if(enOwner.test(frame))return true
 if(/^(?:do|will|can|have|are) you\b/i.test(frame)&&/\?/.test(line))return false
 if(/\b(?:and|then)\s*$/i.test(frame)&&!outsider.test(frame)&&/^(?:run|jump|climb|walk|explore|ride|gather|survive|build|hide|choose|manage|play|discover|slide|find|earn|collect|travel|fight|farm|invest|craft|defend)\b/i.test(left))return true
 if(/[,—:•–-]\s*$/u.test(left)&&!outsider.test(frame))return true
 return /^[A-Z]/.test(m[0])&&/^[A-Z \d_&:-]{1,55}$/.test(left)
}
export function inspect(d,stats={},trail){
 const zh=d.locale==='schinese'
 const hits=[],block=new Set()
 const count=k=>stats[k]=(stats[k]||0)+1
 for(const s of d.text.matchAll(/[^.。；;！!？?\r\n]+/gu)){
  const line=s[0],term=d.text[s.index+line.length]
  if(line.length<5)continue
  for(const {code,locale,re} of grams){
   if(locale!==d.locale)continue
   re.lastIndex=0
   let m
   while((m=re.exec(line))){
    count('raw')
    const [span,a,b]=m.indices
    if(trail)trail.push({code,locale,at:s.index+a[0],size:a[1]-a[0],to:s.index+b[0],len:b[1]-b[0]})
    if(!a||!b||a[1]>b[0])throw Error(code+' bad coordinates')
    if(span[1]-span[0]>(zh?59:157)){count('wide');continue}
    if(negative.test(line)){count('negative');block.add(code);continue}
    if(/(?:\band (?:your |a |the )?(?:allies|others|enemies|merchants|companions|workers|they|villagers|opponents)|[，,](?:由|只有|其他|他们|敌人|你让|我方|让|随后由))\b/iu.test(m[0])){count('actor');continue}
    if(commercial.test(line)){count('marketing');continue}
    if(/^[?？]$/.test(term)||change.test(line)||/[【】“”《》"「」]/u.test(m[0])||
      /(?:\bor\b|或|或者|\/|《|》|等多种|等功能|、.*、)/iu.test(m[0])||
      (line.match(/[、，,]/gu)||[]).length>5||line.length>(zh?184:420)){count('mixed');continue}
    if(!owns(line,m,zh,code)){count('actor');continue}
    count('kept')
    hits.push({code,locale,at:s.index+a[0],size:a[1]-a[0],to:s.index+b[0],len:b[1]-b[0],front:s.index<d.cut})
   }
  }
 }
 return {hits,block}
}
export function find(data,stats={},trail){
 const sources=Object.values(data).map(d=>inspect(d,stats,trail))
 const all=sources.flatMap(d=>d.hits)
 if(!all.length)return {status:'empty'}
 if(all.some(t=>sources.some(d=>d.block.has(t.code))))return {status:'conflict'}
 const distinct=new Set(all.map(t=>operations[t.code][0]))
 if(distinct.size>1)return {status:'mixed'}
 const priority=x=>Number(x.front)*10+Number(x.locale==='schinese')*2-Number(x.code==='product')
 const hit=all.sort((a,b)=>priority(b)-priority(a)||a.at-b.at)[0]
 return {status:'ok',hit}
}
