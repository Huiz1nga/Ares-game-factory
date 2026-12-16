export const additional={
 ending:[
 /\b((?:your (?:dialogue |story |conversation |in-game |narrative )?(?:choices?|decisions?|responses?|answers?)|(?:each |every |the )?(?:choices?|decisions?) you make|what you (?:choose|say|do)|every (?:dialogue choice|story choice|choice|decision)))\s+(?:(?:you make|can|will|that|directly|may|also|greatly|ultimately|significantly|strongly|profoundly|even|dramatically|permanently) ){0,3}(?:affect|impact|influence|shape|determine|alter|change|define|affects|shapes|determines|changes|lead to|leads to|steer|uncover|unlock|decide|decides)\s+((?:(?:the|story['’]s|entire|game['’]s|future|course|of|different|multiple|several|many|unique|various|possible|final|outcome|branching|one|their|your|own|how|this|[0-9]+) ){0,7}(?:endings?|narrative|story|storyline|plot)\b)/i,
 /\b((?:multiple |different |possible |unique |several |[0-9]+ |one of ){1,5}endings?) (?:that |which |are |will |directly |can |be |all |vary |will vary ){0,4}(?:depending on|depend on|shaped by|determined by|based on|affected by|according to|influenced by) ((?:your |the )(?:choices|decisions)(?: you make)?)/i,
 /((?:(?:你|您|玩家)(?:所|做出|作出|的|每个|每次|每项|每一个|每一次|各种|不同|关键|对话|在对话中){0,6}|(?:不同|每个|每次|每一个|每一次|各自|故事中的|对话中的|对话)(?:的|对话|关键)?)(?:选择|抉择|决定|回应|回答|回复|决策))[，,]?(?:都|会|将|能|可能|可以|直接|对|极大地|也|还|能够|最终|深刻|将会|进而|则){0,6}(?:影响|改变|决定|左右|塑造|推进|引导|带来|导向|导致|达成|解锁|走向|触发|推动)((?:了|着|到|最终|不同|各自|后续|多个|多种|不同|多样|多重|整个|各种|很多|他们|故事中|游戏|本作|情节|主线|的|你|角色|人物|各个|属于|自己|[0-9一二三四五六七八九十几种个]){0,10}(?:故事|结局|剧情|情节)(?:发展|走向|线路|分支|进程)?)/,
 /((?:剧情|结局|故事|故事的|剧情的|故事情节)(?:走向|发展|结局|分支)?)(?:将|会|将会|也|完全|都|最终|主要|还|则|所){0,5}(?:取决于|由|根据|因|随着)((?:你|您|玩家|所|作出|做出|的|不同|每个|每一次|关键|在游戏中){1,8}(?:选择|决定|抉择|决策))/,
 /((?:根据|依据|取决于|通过|随着)(?:你|您|玩家|在游戏中|在故事中|游戏中|所|作出|做出|的|各种|不同|每个|每一次|关键|对话){1,8}(?:选择|决定|抉择|决策))[，,]?(?:将|会|能|就|可|出现|迎来|通向|达成|看到|进入|导致|引发|解锁|走向|获得|有|产生|形成|体验|到){1,6}((?:不同|很多|多种|多个|各种|多重|各异|不同类型)的?(?:剧情|结局|故事分支))/],
 trait:[
 /\b((?:choose|pick|select) (?:your |a |the |one of |from |playable |unique |different |various |several |multiple |class of |variety of |roster of |diverse |heroic |cast of |one |two |three |four |five |six |seven |eight |nine |ten |twelve |dozens of |hundreds of |over |[0-9]+ ){0,7}(?:classes|class|characters?|heroes|avatars|champions|pilots|roles))\b\s*,?\s*(?:each |each one |all |who |that |to determine |with |having |bringing |has |have |which ){1,6}((?:a |an |their |its |individual |own |unique |distinct |different |special |set of |signature |specific |local |specialized |amazing |powerful |passive |traits and ){1,8}(?:skills?|abilities|powers?|talents?|strengths?|perks?)\b)/i,
 /\b((?:characters|classes|heroes|champions|pilots|roles) to choose from),?\s+each (?:one )?(?:with |having |bringing )((?:a |an |their |its |own |unique |distinct |different |special |set of |signature |specific |amazing |passive |powerful ){1,8}(?:skills?|abilities|powers?|talents?|strengths?|perks?)\b)/i,
 /((?:(?:有|多种|多位|多个|种|名|个|众多|可玩|位|不同|的)*(?:角色|英雄|职业|人物|队员|伙伴)(?:可供|可以|供你|任你|供玩家|可)选择|(?:选择|挑选|选出|招募|搭配)[^。！？；，、]{0,9}?(?:角色|职业|人物|伙伴|英雄|成员|队员|同伴)))[，,：:\s]*(?:各自|各|他们|他们都|每个|每一|每位|每|一位|名|种|人|角色|人物|英雄|伙伴|职业|都|还){0,7}(?:身怀|具备|具有|有|拥有|各具|携带|能发挥|带有)((?:自己|各自|独一无二|的|不同|特有|独特|独到|专属|独有|特殊|擅长|与众不同){1,7}(?:能力|技能|特长|本领|优势|特技|天赋|特性))/,
 /((?:根据|按照|结合)(?:角色|同伴|成员|队员|伙伴|英雄|职业)(?:各自|不同|的)*(?:能力|技能|特长|本领|优势|特技|天赋|特性))[，,]?(?:来|灵活|合理)?((?:搭配|组建|组队|组合|选择|构建)(?:自己的|你的|适合的|合适的|不同的)?(?:队伍|组合|阵容|成员|队友))/],
 develop:[
 /\b((?:earn|gain|collect|accumulate) (?:more |enough |valuable )?(?:experience(?: points)?|xp)|level up (?:your (?:hero|character|party|companions) )?)(?:\s*[, ]\s*|\s+)(?:to |and |so you can |in order to )((?:unlock|gain|learn|acquire|upgrade|improve|develop) (?:\w+['’]?[s]? ){0,4}(?:skills?|abilities|talents?|perks?|attributes|powers?))\b/i,
 /\b(level up(?: your (?:hero|character|team|party))?)\s+(?:to |and )((?:unlock|gain|learn|upgrade|acquire) (?:\w+ ){0,4}(?:skills?|abilities|talents?|perks?|powers?|attributes))\b/i,
 /((?:获得|赢得|积累|获取|收集|积攒)(?:更多|足够|一定|战斗|所需|的)*(?:经验值?|技能点数?|天赋点数?)|(?:提升|提高)(?:角色|你的角色|队伍|自身|人物|自身的|你的)?等级|角色升级|通过升级)[，,]?(?:然后|从而|再|并|就|以|用来|来|后|即可|可以|能|可|用于|也|进一步){0,4}((?:获得|学习|解锁|掌握|提升|强化|增加)[^，、]{0,7}?(?:技能|能力|天赋|本领|特长|属性))/],
 invest:[
 /\b((?:spend|use|invest|allocate) (?:your |these |the )?(?:skill|experience|attribute|stat|talent|training) points?) (?:to |on )((?:upgrade|improve|strengthen|customize|develop|enhance|level up) (?:your |the )?(?:character|hero|party|roster|team|stats))\b/i,
 /((?:使用|分配|花费|消耗|投入)(?:你|自己|的|获得|所|角色|宝贵|一定)*(?:技能点数?|能力点数?|属性点数?|天赋点数?))[，,]?(?:来|用于|可以|即可|从而|并|以)?((?:强化|升级|培养|提升|增强)(?:你的|自己的|队伍中的|队员的|所有|各个)?(?:队员|人物|角色|伙伴|队伍))/],
 reinvest:[
 /\b((?:spend|reinvest|use|invest|put) (?:your |the |hard-earned |earned |newly earned )*(?:profits?|income|earnings|revenue))\s+(?:back )?(?:into|in|on|to) ((?:(?:improve|expand|upgrade|enhance|grow) (?:\w+ ){0,3}(?:production|buildings?|business|shop|store|factories|workshops?|facilities|farm|machines?)|(?:farm|business|production|workshop|factory|facility) upgrades?))\b/i,
 /((?:赚取|获得|赚来|赚到|获取|收获)(?:到的|的|来的)?(?:资金|金币|金钱|利润|收入|钱币))(?:可|能|可以|用于|用来|被用来|再|来|可用于|并|将可|，){1,4}((?:升级|扩建|改善|扩大|提高|改良)[^，、]{0,6}?(?:工厂|店铺|设施|工坊|机器|农场|小店|作坊|产能|生产线))/],
 product:[
 /\b((?:collect|scavenge|gather|mine|harvest) (?:\w+ ){0,3}(?:resources|materials|wood|timber|lumber|stone|supplies))\b\s+(?:to |and use them to )((?:build|construct|expand|upgrade) (?:\w+ ){0,4}(?:buildings?|shelters?|base|village|home|workshop|facilities|factory|farm|town|houses?|outpost|structures?))\b/i,
 /((?:收集|采集|开采|搜集|搜刮|获取)(?:到的|游戏中的|各种|不同|所需的|足够的|更多|重要的|必要的)?(?:资源|材料|木材|木头|矿石|原料))[，,]?(?:来|以|用于|用来|并用来|然后|再|后|并将其用于|并以此|就能|可以|即可|去)?((?:建造|搭建|修建|建设|建立|扩建|升级)(?:自己的|你的|属于自己的|各种|新的|更多|坚固的|一个|专属的|一座|防御|一个属于自己的)*(?:家园|建筑|建筑物|基地|设施|营地|房屋|房子|避难所|城镇|小镇|房舍|家|据点|住所|工厂|工坊|庇护所))/],
 finish:[
 /((?:出售|交付|卖给|售卖|交给|制作|加工)[^，、]{1,12}?(?:顾客|客人|客户|买家))[，,]?(?:就|能|即可|便|可|来|并|可以|从而){0,3}((?:获得|收获|得到|赚钱|赚取|赚得)[^，、]{0,7}?(?:钱|金币|货币|现金|金钱|收入|报酬|利润))/,
 /\b((?:sell|deliver|serve) (?:\w+ ){1,5}to (?:your |the |hungry )?(?:customers|guests|clients))\b\s*(?:, |to |for |and )((?:make|earn|get|receive) (?:\w+ ){0,3}(?:money|cash|tips|income|coins?|gold|profits?))\b/i],
 finalCard:[
 /\b((?:build|customize|assemble|improve|expand|create) (?:your |a |an |own |the |unique |stronger |powerful )*deck)\b\s+(?:by|through|as you|from) ((?:choosing|selecting|drafting|picking|unlocking|adding|collecting|replacing|adding|removing|earn|collect|choose|gain|acquire|add|pick) (?:\w+ ){0,4}cards?)\b/i,
 /((?:从|在)[^，、]{0,8}?(?:卡牌|卡片|牌库|牌池)中(?:选择|挑选|抽取|选取)[^，、]{0,7})[，,]?(?:并|来|以)?((?:组建|打造|构筑|组成|构建|加入)[^，、]{0,6}?(?:套牌|卡组|牌组))/],
 sneak:[
 /\b((?:avoid|dodge|evade|sneak past|slip past) (?:the |all |patrolling |enemy |roaming )?(?:guards|patrols|cameras|sentries))\b.{0,20}?\b((?:without|unseen|undetected|to reach|to enter|unnoticed|as you sneak)\b)/i,
 /((?:躲避|避开|躲开|绕过|躲过|绕开))((?:老师|守卫|敌人|巡逻者|敌方|警卫|巡逻队|追兵|监控|看守|巡查|巡逻|探照灯|警卫员|保安|的|监视|摄像头|警察|哨兵){1,5}(?:视线|目光|巡查|巡逻|警戒范围|监视|侦察|巡视|搜查|监控))/],
 gather:[
 /\b((?:use|using) (?:the |your |different |various |collected |gathered |raw |available |these )*(?:resources|materials|ingredients|timber|wood|ore|scrap)) (?:you (?:collect|gather|find|scavenge|acquire)(?: along the way)? )?(?:to |for )((?:craft|make|produce|manufacture|create|cook|build) (?:\w+ ){0,3}(?:goods|items|products|tools|food|meals|equipment|gear|objects|potions|supplies))\b/i,
 /((?:使用|利用|用)(?:自己|你|可用|手上|不同|现有|各种|找到|获取|手头|的|各种各样|收集|采集|搜集|得到|到)*(?:原料|素材|材料|食材|资源|木料|木材|矿石))[，,]?(?:来|进行|去|可以|可)?((?:制作|合成|加工|打造|制造|烹饪)[^，、]{0,7}?(?:物品|物件|产品|工具|装备|商品|道具|物资|食物|料理|美食|菜肴|药剂))/],

}
