// Groups are the ordered, verbatim witness, never back-translated. Two predicates
// may cross one full stop only in a pair which binds what follows to what preceded it.
export const patterns={
  schinese:[
    ['retreat',/(继续深入|继续探索|继续搜寻|继续前进|冒险深入|深入探索|再往深处走)[，、 ]*(还是|或是|或者|抑或|或)(?:现在|立刻|马上)?(带着|带上|携带)(?:找到的|已获的|已有的|手中的)?(收获|物资|战利品|财物|资源|宝物|宝藏|货物|珍宝)(撤离|撤退|返回|回营|返航|离开)/u],
    ['retreat',/(回收|收集|搜集|搜刮)(?:到的|珍贵的|宝贵的)?(资源|物资|战利品|宝物)[，、 ]*(?:然后|后|并|就)?(返回|撤回|撤离|撤退|回营|返航)[\p{Script=Han}]{0,5}[，、 ]*(也可以|还是|或者|或是)(铤而走险|冒险|继续深入|再深入|继续探索)/u],
    ['retreat',/(寻找|搜集|收集|搜刮)(资源|物资|战利品)[，、 ]*(?:并)?(决定|权衡|考虑)何时(继续深入|继续探索|前进)[，、 ]*何时(撤离|返回|回营|撤退)/u],
    ['depth',/(越(?:往深处|深入|走越深))[， ]*(报酬|奖励|回报|收益)(越高|越多|越好)[， ]*(胜算越低|风险越大|风险越高|越危险)[。！]\s{0,2}((?:没能|没|未能)(?:带回来|带回|带出))(?:的东西|的收获|的战利品|的物资|的)?[， ]*(?:就|都)?(?:会|要)?(永远留在|全部丢失|全部失去|全都没了|再也拿不回)/u],
    ['deadline',/(搜刮|收集|搜集|拾取|获取)(物资|战利品|财物|珍宝|宝物|资源)[，、 ]*(?:并|然后)?(?:赶)?在[\p{Script=Han}]{0,8}(逼近|赶到|到来|吞没|消失|崩塌|坍塌)(?:之)?前(逃出(?:生天)?|脱身|撤离|逃离)[。！]\s{0,2}(?:活着|安全|平安)?(返回|回到|回营)(?:你的|你们的)?(哨站|基地|营地|船上|据点|安全区|避难所)/u],
    ['direct',/(直接|径直|抄近路|走近路|走捷径)(挖到|走到|跑到|奔向|前往|抵达|到达|去)(目标|目的地|终点|出口)[，、 ]*(还是|或是|或者|也可以|抑或|或)(绕道|绕路|绕远|另辟|开辟|选择)(?:一条)?(?:复杂的|新的|更长的|曲折的)?(行进路线|路径|路线|道路|小路)?(?:来|去)?(探索|探查|寻找|搜寻|搜集)/u],
    ['speed',/(寻找|找到|选择)(?:一条)?(最快的路线|最短的路径|最快的路|最短的路线)(?:来|去|以|[。！]\s{0,2})(抵达|冲向|到达|奔向)(终点|终点线)/u],
    ['benefits',/(选择|规划)(?:你的|自己的)?(行进路线|路线|路径)[，。](?:因为)?(不同地点|不同的地点|不同路线|不同的路线)(?:会|将)?(?:提供|带来|有)(不同的奖励|不同的收益|不同的增益|不同的好处)/u],
    ['wait',/(避开|躲开|躲避)(?:老师|守卫|巡逻者|守卫们|敌人|对方)?(?:的)?(?:巡逻|巡查|警戒)?(视线|目光|视野)[，、 ]*(?:并|然后|再)?(趁着|趁|等到|等待)(?:老师|守卫|巡逻者|敌人|对方|他们|他)?(转身|回头|走开|离开|看向别处)(?:的瞬间|时|后)?[，、 ]*(?:再|才)?(?:偷偷|悄悄|迅速)?(穿过|通过|完成|溜进|溜走|前进|出发|动手|行动|离开|移动)/u],
    ['hide',/(躲进|藏进|藏在|躲入|藏入|躲到|躲在)(?:附近的|身边的)?(阴影|家具|暗处|箱子|草丛|柜子|衣柜|掩体|草堆)(?:中|内|里|后面|后)?[，、 ]*(?:来|以|以便|就能)?(逃离|避开|躲开|避过|脱离|躲避|摆脱)(?:他|对方|敌人|追兵|守卫|他们|巡逻者)?(?:的)?(视线|视野|目光|搜查)/u],
    ['hide',/(利用|借助)(黑暗|阴影|夜色)(?:来)?(隐藏身形|藏身|隐蔽|隐身|隐藏自己)[，、 ]*(躲避|避开|躲开)(敌人|对方|守卫|巡逻|追兵)/u],
    ['timing',/(看准时机|抓准时机|掌握时机|找准时机|在正确的时机|把握时机|适时|准时)(按下|点击|按动)(?:对应的|指定的)?(交互键|动作键|按键|按钮|确认键)[， ]*(?:便|就|即)?(?:可以|可|能|能够)?(提升|提高|增加|增强)(?:造成的|你的|本次|此次|额外)?(伤害|威力|攻击力)/u],
    ['parry',/(精准|完美|及时|适时|刹那|瞬间|抓准时机|看准时机)(?:的)?(格挡|招架|防御|闪避)[， ]*(?:后)?(?:就|便|即)?(?:可以|可|能|能够)?(触发|发动|展开|打出|进行)(?:强力|强劲|猛烈|强大|有力|一次)?(?:的)?(反击|反攻)/u],
    ['gap',/(跳过|越过|跃过|跳跃跨过|跳跃越过)(?:会|即将|正在)(坠落|掉落|塌陷|崩塌|消失)(?:的)?(平台|踏脚处|落脚点|踏板|地板|地块)/u],
    ['gap',/(贴墙跑|沿墙奔跑|飞檐走壁|在墙上奔跑|蹬墙跳|踩墙跑)[，、 ]*(?:再|然后|并)?(跃过|跳过|飞跃|跳跃跨过)(?:致命的|巨大的)?(深坑|深渊|鸿沟|裂隙|裂谷|悬崖)/u]
  ],
  english:[
    ['retreat',/\b(keep going|go deeper|push (?:on|deeper|further)|press on|explore further|venture further)(?: for (?:more|better|rarer|extra) (?:loot|treasure|rewards|riches))?[, ]+(or) (extract|return|retreat|turn back|leave|escape) (with your (?:loot|haul|treasure|riches|supplies|rewards)|while you (?:still )?can)\b/iu],
    ['retreat',/\b(extract|bank|take home|bring back) (?:your |the )?(looted items|loot|treasures|rewards|supplies|haul) (or),? (?:if you feel confident,? )?(?:take (?:the|a) risk (?:and|to) )?(confront|risk|venture deeper|keep exploring|push on|go deeper|press on)\b/iu],
    ['deadline',/\b(gather|collect|grab|scavenge|secure) (?:the )?(loot|supplies|valuables|treasure|resources|items|relics),? (?:then |and )(extract|return|escape|retreat) (?:to )?(?:a |the |your )?(safe (?:place|zone|haven)|camp|ship|base|outpost|shelter|safety) (before) (?:the |a |your )?(?:\w+ ){0,3}(ceases to exist|collapses|closes|arrives|runs out|expires|falls|hits|disappears|catches up)\b/iu],
    ['loss',/\b(riches|loot|treasures|valuables|supplies|resources) (?:that )?(you (?:collect|gather|grab|find|recover)) (are (?:for naught|lost|gone)|is (?:lost|gone)|will be lost|mean nothing) (if you (?:can['’]t|cannot|don['’]t|fail to)|unless you) (make it (?:out|back)(?: alive)?|return(?: safely)?|escape|extract(?: safely)?)\b/iu],
    ['loss',/\b(?:hold on|cling|hang on) to (your loot|your haul|your treasure|your supplies)[, —–-]+(only (?:extraction|escape)) (?:decides|determines) (?:whether|if) you (?:survive|live) or (lose it all)\b/iu],
    ['direct',/\b(take|follow|choose) (?:the |a )?(?:relaxing |long |longer )?(scenic route|long way|scenic path|winding road) (or) (go off[- ]road|take a shortcut|cut across|go straight) to (?:find |take )?(?:the )?(?:fastest|quickest|shortest) (?:way|route|path) to (?:the )?(finish(?: line)?|end|exit|goal)\b/iu],
    ['speed',/\b(find|choose|pick) (?:the |a )?(fastest|quickest|shortest) (path|way|route)(?:[.!] +(?:get to |reach |head to |race to )| to )(?:the )?(finish line|destination|finish|goal|exit)\b/iu],
    ['benefits',/\b(choose|pick|plan|select) (your (?:path|route))(?: carefully| wisely)?[,.:! ]{1,3}(different (?:locations|stops|paths|routes|places|destinations)) (?:will )?(?:give|grant|provide|offer|yield) (different (?:benefits|rewards|perks|bonuses|advantages))\b/iu],
    ['wait',/\b(hide|stay (?:hidden|out of sight)|take cover) and (wait) (?:till|until|for) (?:they|the guards|the enemies|the patrol|the lights?) (stop looking for you|pass by|pass|move away|turn away|go out|turn off|leave)\b/iu],
    ['hide',/\b(hide|take cover|stay (?:well )?hidden|keep (?:well )?hidden)(?: in (?:a |the )?(?:shadows?|dark|lockers?|closets?|cabinets?))? (?:to (avoid|evade|escape) (detection|being seen|being spotted)|so you (don['’]t get|won['’]t be) (spotted|seen|noticed))\b/iu],
    ['timing',/\b(press(?:ing)?|tap(?:ping)?|hit(?:ting)?) (?:an? |the |your )?(action button|button|key|action key) (in (?:sync|time) with (?:the )?(?:animations?|cues?|prompts?)|at (?:just )?the right (?:moment|time))[, ]+(?:to |can |will )?(increase[sd]?|boost[s]?|amplif(?:y|ies)) (?:your |the )?(damage|power)\b/iu],
    ['timing',/\b(time) (your (?:attacks?|hits?|strikes?))(?: carefully| precisely)? (?:for|to (?:deal|get)) (extra|more|increased|additional|bonus) (damage|power)\b/iu],
    ['parry',/\b(a well[- ]timed|a perfect|a precisely timed|a perfectly timed|a timely) (parry|block|dodge) (?:can |will )?(triggers?|opens? up|enables?|allows?) (?:you to (?:perform|launch) )?(?:a |an )?(?:powerful |immediate )?(counterattack|counter[- ]attack|counter|riposte)\b/iu],
    ['direction',/\b(match|follow|mirror) (?:the )?(?:(colou?r|shape) and )?(direction|directions|arrows) of (?:the )?(?:incoming|approaching|falling|moving) (notes|beats) to (stay on beat|master the music|score|keep (?:the|your) (?:rhythm|streak|combo|beat)|earn points)\b/iu],
    ['gap',/\b(run|sprint|dash) (?:along|on|across) (?:the )?(walls?|ledges?) (?:and|then) (jump|leap|vault) (?:across|over) (?:deadly |wide |deep )?(gaps|pits|chasms|ravines)\b/iu]
  ]
}
