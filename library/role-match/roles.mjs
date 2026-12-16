// Source action and consequence must be distinct spans of one sentence.
// No offer, rule name, match strength or identity is used to find these.
const book=[]
function rule(engine,patterns,domain,action,result,other,what,loss){
 book.push({engine,patterns,domain,action,result,other,what,loss})
}
const all='*'
rule('drive',all,/赛道驾驶|赛道竞赛|竞速|赛车|漂移|拉力赛|卡丁车/,/驾驶.{0,8}(?:赛|车)|过弯|转向|甩尾|漂移|压弯|选择.{0,5}(?:车线|走线)|\b(?:take (?:tight |sharp )?turns|drift(?:ing)?|drive (?:your |a |on |through)|steer|cornering)\b/i,/圈速|弯道|发卡弯|车线|跑线|赛道|计时|超车|终点|最快|赢得|\b(?:tracks?|circuits?|bends?|corners?|laps?|finish line|rivals?|time trials?|beat the clock)\b/i,/管理|经理|修理|建造|改装模拟|扮演|策略|开放世界动作|卡牌|派对|翻新|直线竞速/,'驾驶选线','不含车型改装与整条赛道')
rule('jump',all,/平台|精确跳跃|跑酷|跳台|跳跃闯关/,/起跳|跳向|连跳|跃过|跳过|跳跃|腾跃|\b(?:jump|leap|wall[- ]jump|double[- ]jump|bounce|hop)(?:ing)?\b/i,/障碍|平台|落点|缺口|深坑|高台|悬崖|陷阱|间距|\b(?:platforms?|gaps?|obstacles?|pits?|ledges?|hazards?|traps?)\b/i,/互联地图|平台格斗|角色扮演|编辑|战术|编程|平台解谜|建造|探索战斗|类银河|合作闯关/,'把握起跳和落点','省去关卡编辑和角色招式')
rule('fly',all,/飞行|飞翔|滑翔|飞越/,/飞过|飞越|滑翔|调整高度|穿环|穿过.{0,5}航门|\b(?:fly|glide|soar|steer|gliding)\b/i,/高度|山谷|障碍|航门|气流|方向|穿过|峡谷|\b(?:rings?|gates?|obstacles?|currents?|altitude|canyons?|ravines?|passes|hoops?)\b/i,/机场|飞行模拟|空战|管理|调度|战斗|轻功|角色扮演/,'调整飞行路线','省去座舱与自由空域')
rule('traverse',all,/步行|探路|徒步|寻路|迷宫探索|远足|徒步旅行/,/找路|徒步|寻路|沿.{0,4}小径|绕行|寻找出口|\b(?:navigate|find your way|choose your route|hike|follow (?:a|the) (?:trail|path))\b/i,/出口|补给|岔路|路标|抵达|目的地|山顶|体力|\b(?:waypoints?|trails?|paths?|summit|destination|exit|landmarks?|stamina|supplies|forks?)\b/i,/恐怖|建造|解谜|战斗|多人在线|角色扮演/,'辨路到达目标','不含原路线和连续任务')
rule('survive',all,/逆弹幕|幸存者|弹幕|追逐|躲避|逃脱动作/,/走位|躲避|避开|绕过|闪躲|避让|躲开|\b(?:dodge|evade|avoid|outrun|weave through)\b/i,/弹幕|追兵|怪群|袭来|追逐|潮水|追赶|\b(?:hordes?|swarms?|waves?|projectiles?|pursuers?|bullets?|barrage)\b/i,/节奏|经营|潜行|自动战斗|制作|基地建设|策略|解谜|塔防|构筑|生存恐怖/,'走位避开追击','不含装备流派与跨局成长')
rule('circuit',all,/光路|接线|连线|管道|线路解谜|旋转拼图/,/转动|旋转|移动.{0,5}(?:方块|拼片)|\b(?:rotate|turn|slide|rearrange) (?:the )?(?:tiles?|pieces?|mirrors?|pipes?)\b/i,/接通|连接|引导|光束|通路|\b(?:beam|light|connect|circuit|flow)\b/i,/自动化|运输|建造|物流/,'调整拼片接通线路','省去原谜面和物理机关')
const story=/恋爱模拟|剧情选择|视觉小说|多结局|文字冒险|剧情分支|互动小说|分支|选择取向|自选历险|互动电影|关系选择|剧情抉择|推理|调查|侦探|对话选择/
const differentStory=/角色扮演|生存制作|战争|卡牌|回合制|多人|战斗|社交推理|策略|桌游|管理|潜行|养成/
rule('story','sweep',story,/选择.{0,9}(?:对话|选项|回答|回应|决策|说法|态度)|做出.{0,5}(?:选择|决定)|决定.{0,6}(?:回答|回应|说什么)|\b(?:your choices?|your decisions?|choose (?:your|how|what)|make (?:your |important |difficult )?(?:choices|decisions))\b/i,/信任|影响.{0,6}关系|改变.{0,6}关系|好感|关系走向|建立.{0,4}感情|\b(?:trust|relationships?|bonds?|friendships?|romances?)\b/i,differentStory,'用回应影响关系','省去人物长线和完整结局')
rule('story','switch',story,/收集.{0,6}线索|调查.{0,5}现场|搜集证据|比对|推理|推断|盘问|\b(?:examine evidence|find clues|collect clues|investigate|deduce|question (?:the |your )?suspects?)\b/i,/判断.{0,6}(?:方向|去处)|决定.{0,7}(?:去哪里|去哪儿)|选择.{0,6}路线|\b(?:where to go|which direction|choose your path)\b/i,differentStory,'从线索判断去处','不含多份证据比对与举证')
rule('story','pulse',story,/分配.{0,5}物资|消耗.{0,5}资源|节省物资|权衡.{0,8}补给|\b(?:ration|allocate|spend|conserve) (?:your )?(?:supplies|resources|food)\b/i,/分支|事件|后果|选择|决定|\b(?:choices?|consequences?|decisions?|events?)\b/i,differentStory,'在分支事件中分配物资','不保留完整故事和资源体系')
const shop=/生产经营|烹饪|订单|作坊|商店|餐厅|开店|农场|工坊经营|手作服务|餐馆|买卖|经营模拟|经营游戏|采集制作/
const shopRisk=/生存|大策略|合作|派对|城市营造|角色扮演|自动化|交通|工厂|探险|开放世界|剧情/
rule('workshop','sweep',shop,/加工|制造|生产|制作.{0,5}(?:商品|货物)|砍树|伐木|\b(?:manufacture|produce|process|craft) (?:your |the )?(?:goods|products|materials|items)\b/i,/扩大|扩产|扩建|仓库|升级|\b(?:reinvest|expand|upgrade|warehouse)\b/i,shopRisk,'用产出扩建作坊','省去完整产业链和供需模拟')
rule('workshop','switch',shop,/进货|制作|加工|烹饪|采购|烘焙|制作餐点|种植|\b(?:cook|bake|craft|brew|harvest|buy|prepare|restock|grow)\b/i,/回售|售卖|卖给|出售|卖出|上架|再投资|\b(?:sell|reinvest|serve (?:your )?customers|profit)\b/i,shopRisk,'进货制作再售卖','不含全店经营和动态市场')
rule('workshop','pulse',shop,/加工|采集|采收|种植|制作|烹饪|准备|\b(?:cook|process|craft|prepare|harvest|bake)\b/i,/按单|订单|交货|交付|出餐|顾客|\b(?:orders?|customers?|deliveries|serve guests)\b/i,shopRisk,'按单制作交货','省去复杂工序和顾客排队')
const warRisk=/即时|实时|团队|协作|多人|射击|竞技|卡牌|自走棋|大策略|角色扮演|政治|动作|回合制角色|小队|职业搭配/
rule('tactics','sweep',/领地扩张|扩展地盘|占领地块|领地争夺/,/扩张.{0,3}领地|圈占|占领.{0,3}(?:地块|格子)|\b(?:expand|claim|capture) (?:your |the )?(?:territor\w+|tiles?)\b/i,/相邻|接壤|连成|切断|封锁|格子|\b(?:adjacent|surround|neighbou?r\w*|bordering|block)\b/i,warRisk,'扩张相邻地块','只做回合扩地，省去争点协作')
rule('tactics','switch',/战棋|格子移动|回合战术|回合制战术|六角格/,/逐格|走格|走位|移动.{0,4}(?:棋子|单位|角色)|\b(?:move|position|place) (?:the |your )?(?:pieces?|units?|characters?|pawns?)\b/i,/拦截|防守|保护|封路|阻拦|\b(?:defend|protect|intercept|block)\b/i,warRisk,'走格拦截来敌','省去多人编组和技能排序')
rule('tactics','pulse',/塔防|防守布局|路线防守/,/布置.{0,6}(?:塔|防线)|部署.{0,6}(?:塔|防御)|建造.{0,6}(?:塔|防御)|摆放.{0,6}塔|\b(?:place|build|upgrade|deploy|position) (?:your |the |defensive |powerful |unique ){0,3}towers?\b/i,/路口|道路|沿路|路线|波次|防守|守住|\b(?:waves?|incoming|paths?|lanes?|defend|roads?)\b/i,/动作角色扮演|卡牌|第一人称|建造生存/,'沿路线布置防守','省去完整塔种和成长路线')
const deck=/卡组|牌组|牌库|构筑|组牌|卡牌|出牌/
const deckOther=/自走棋|棋牌|麻将|扑克|牌型|大策略|生存|叙事|经营|自动战斗|解谜|即时|战棋|策略角色/
rule('deck','sweep',deck,/出牌|打出.{0,4}牌|用牌|\bplay (?:your |the )?cards?\b/i,/能量|补牌|回收|循环|\b(?:energy|redraw|recycle|mana|discard)\b/i,deckOther,'出牌管理能量','不保留完整牌池和计分规则')
rule('deck','switch',deck,/组牌|构建.{0,5}(?:卡组|牌组)|构筑.{0,5}(?:牌|卡组)|组建.{0,5}卡组|选入.{0,3}牌|添加.{0,4}卡牌|组建.{0,4}(?:套牌|卡组|牌组)|调整牌组|选牌|换牌|\b(?:build|construct|craft|refine|customize|assemble|create|edit|upgrade) (?:a |your |the )?(?:\w+ ){0,2}decks?\b/i,/替换|抽到|抽牌|挑选|取舍|组出|组合|搭配|协同|连锁|\b(?:synerg\w*|combos?|combin\w*|choose|select|add|remove|replace|draw|draft)\b/i,deckOther,'增减卡牌调整组合','省去原牌池和牌型倍率')
rule('deck','pulse',deck,/出牌|打出.{0,4}牌|使用卡牌|\bplay (?:your |the )?cards?\b/i,/顺序|先后|连锁|连击|\b(?:sequence|order|chain|combos?)\b/i,deckOther,'安排出牌顺序触发连锁','省去完整牌池与跨局构筑')
const sort=/整理|布置|装修|收纳|配对|装饰|摆放/
rule('collect','sweep',sort,/摆放|布置|装修|装饰|\b(?:decorate|furnish|arrange|place) (?:your |the )?(?:room|home|items|objects|furniture)\b/i,/位置|房间|家具|空间|相邻|\b(?:space|location|layout|fit|slots?)\b/i,/角色扮演|经营|桌面|生存|生活模拟|建造/,'选择物件摆放位置','不能自由施工或经营家庭')
rule('collect','switch',sort,/整理|收纳|归置|分类|\b(?:tidy|sort|organize|unpack)\b/i,/归位|合适.{0,4}位置|放回|箱子|抽屉|\b(?:put away|right (?:place|spot)|fit|drawers?|shelves?)\b/i,/清洁|清理|经营|合成|生存|剧情|建造/,'整理物件放回原位','不含故事与完整空间编辑')
rule('collect','pulse',sort,/配对|匹配|\b(?:match|pair)\b/i,/相同|两两|消去|\b(?:pairs|identical|remove|clear)\b/i,/卡牌战斗|三消|社交/,'找出相同物品配对','不含完整收集系统')
rule('duel',all,/格斗|招架|闪避|弹反|对招|反击|近身|格挡|动作战斗/,/闪避|躲闪|招架|格挡|看准.{0,4}时机|\b(?:dodge|parry|block|evade)\b/i,/反击|回击|弹回|反制|\b(?:counterattack|counter[- ]attack|counter|riposte|reflect)\b/i,/卡组|卡牌|自动|回合|角色扮演|节奏|清版|连招|连段|大型多人/,'判断时机闪避回应','省去角色招式与连段组合')
rule('pulse',all,/节奏|拍点|音游|音乐游戏|节拍/,/按住|按下|敲击|点击|按拍|打拍|轻点|击打|踩准|敲打|长按|短按|\b(?:tap|press|hit|click|hold)\b/i,/节拍|节奏|音符|判定线|落点|\b(?:beat|rhythm|notes?|in time)\b/i,/角色扮演|弹幕|躲避|冒险|制作|舞蹈|策略|射击|闯关解谜/,'按节拍输入','原曲、谱面与其他玩法均省去')
rule('stealth',all,/潜入|潜行|躲藏|躲避视线/,/躲藏|藏身|潜入|绕过|避开|躲避|隐蔽前进|\b(?:hide|sneak|evade|avoid|stay hidden)\b/i,/视线|巡逻|守卫|发现|察觉|阴影|\b(?:sight|patrols?|guards?|detection|unseen|shadows?)\b/i,/生存|多人|推理|建造|团队|角色扮演|战术|即时|射击/,'绕开巡逻视线','省去任务剧情与小队协作')
const quest=/冒险队|小队|队伍|委托|伙伴|招募|角色收集|养成|训练|成长/
const questOther=/回合|即时|卡牌|多人|队伍扮演|自动战斗|动作|战棋|战术|消除|资源管理|招式|对战/
rule('quest','sweep',quest,/接取.{0,5}(?:委托|任务)|接下.{0,4}委托|\b(?:accept|take on|complete) (?:a |the )?(?:quest|contract)\w*\b/i,/采果|收集.{0,4}(?:星|果)|\b(?:collect|gather) (?:the )?(?:stars|fruit)\b/i,questOther,'接取委托采集目标物','没有长线任务与角色剧情')
rule('quest','switch',quest,/组建.{0,5}(?:队伍|小队)|招募|搭配.{0,4}(?:伙伴|队员|队伍)|\b(?:recruit|assemble|form|build) (?:your |a |the )?(?:party|team|squad|allies|companions|heroes)\b/i,/互补|不同.{0,4}(?:职业|能力)|取长补短|技能搭配|搭配.{0,6}能力|\b(?:complement\w*|synerg\w*|different skills|unique abilities)\b/i,questOther,'招募能力互补的伙伴','不含逐员调度和技能排序')
rule('quest','pulse',quest,/安排.{0,4}训练|训练.{0,4}(?:队员|伙伴)|安排.{0,4}休息|\b(?:train|rest) (?:your |the )?(?:team|crew|companions|party)\b/i,/体力|疲劳|休息|精力|\b(?:stamina|fatigue|rest|energy)\b/i,questOther,'安排训练和恢复体力','不含回合指挥和完整养成')
rule('idle','sweep',/挂机|放置|增量|点击器/,/自动生产|自动积累|扩大产能|\b(?:automate|automatic production|passive income)\b/i,/升级|扩张|扩建|\b(?:upgrade|expand|increase)\b/i,/桌面|经营农场|交通|角色扮演|卡牌/,'升级自动生产设施','省去离线收益与跨日成长')
rule('idle','switch',/挂机|放置|增量|点击器/,/出售|卖出|投资|\b(?:sell|invest)\b/i,/扩建|升级|扩大|\b(?:expand|upgrade|grow)\b/i,/角色扮演|卡牌/,'出售产出投资扩建','省去离线收益与跨日成长')
rule('idle','pulse',/挂机|放置|增量|点击器/,/蓄力|连点|\b(?:charge|click rapidly)\b/i,/连锁|爆发|\b(?:chain|burst)\b/i,/角色扮演|卡牌/,'把握连锁增产时机','省去离线收益与跨日成长')
const sportRisk=/管理|经理|联盟|队伍|体育经营|卡牌|团队|赛季/
rule('sport','sweep',/足球|射门|点球/,/射门|主罚|瞄准|\b(?:kick|shoot|aim)\b/i,/球门|力度|点球|\b(?:goal|penalty|power)\b/i,sportRisk,'选方向与力度射门','仅练一个动作，省去整场赛制')
rule('sport','switch',/网球|回击/,/接球|挥拍|回击|\b(?:return|swing|hit)\b/i,/落点|来球|时机|\b(?:timing|ball|serve)\b/i,sportRisk,'移到落点回球','仅练一个动作，省去整场赛制')
rule('sport','pulse',/高尔夫|推杆/,/推杆|挥杆|击球|\b(?:putt|swing|hit the ball)\b/i,/入洞|球洞|力度|\b(?:hole|power)\b/i,sportRisk,'控制力度推球入洞','仅练一个动作，省去整场赛制')
const mergeRisk=/卡牌|自走棋|角色扮演|招募|养成/
rule('merge','sweep',/三消|消除/,/交换|换位|\b(?:swap|switch)\b/i,/三消|三个|消除|\b(?:match|three|clear)\b/i,mergeRisk,'交换位置凑齐三枚','不含原作道具和角色系统')
rule('merge','switch',/合并|合成消除/,/合并|合成|\b(?:merge|combine)\b/i,/同级|相同|升级|\b(?:identical|same|level up)\b/i,mergeRisk,'合并相同物件','不含完整制作和成长系统')
rule('merge','pulse',/连线|消除/,/连线|连起|连接|\b(?:link|connect)\b/i,/消除|相邻|同色|\b(?:clear|adjacent|same color)\b/i,mergeRisk,'连接同类消除','不含角色与队伍搭配')
const city=/城市建设|城镇建造|城市建造|城市营造|建城|城镇建设|城区规划|小镇建设/
const cityRisk=/交通|运输|自动化|生存|即时|大战略|大策略|商业|战争|物流/
rule('settle','sweep',city,/规划|建造|布局|建设|\b(?:place|plan|build|manage|design)\b/i,/居民|人口|公共设施|市民|\b(?:citizens|residents|population|public services)\b/i,cityRisk,'布局设施吸引居民','省去交通与完整产业模拟')
rule('settle','switch',city,/连接|接通|供电|\b(?:connect|supply|power)\b/i,/电网|能源|供能|\b(?:grid|power|energy)\b/i,cityRisk,'连接供能设施扩建','省去运力、拥堵和生产调配')
rule('settle','pulse',city,/规划|布置|摆放|布局|\b(?:place|arrange|design)\b/i,/相邻|街区|邻居|\b(?:neighbourhood|neighborhood|adjacent|neighbors)\b/i,cityRisk,'权衡相邻街区布局','省去交通与完整产业模拟')
const techRisk=/可编程|编程|递归|规则改写|物理模拟|动作冒险/
rule('logic','sweep',/推箱|箱子解谜/,/推箱|推动.{0,4}箱|\bpush (?:the )?(?:boxes|crates)\b/i,/目标|终点|指定位置|落点|\b(?:goal|target|right (?:place|spot))\b/i,techRisk,'推箱到目标位置','不含规则改写与原谜面')
rule('logic','switch',/踏板|机关解谜/,/触发|踩下|\b(?:activate|step on)\b/i,/踏板|开关|吊桥|\b(?:pressure plates?|switches|bridges)\b/i,techRisk,'按次序触发开关','省去原谜面与复杂物理')
rule('logic','pulse',/滑动|冰面/,/滑行|滑动|\b(?:slide|slip)\b/i,/落点|停下|终点|\b(?:stop|destination|target)\b/i,techRisk,'预判滑行落点','省去原谜面与复杂物理')
const photoRisk=/动作|竞技|射击|角色扮演|战斗|冒险解谜/
rule('aim','sweep',/摄影|拍照|观鸟/,/拍摄|拍照|取景|\b(?:take photos?|photograph|frame)\b/i,/移动|追踪|时机|飞行|\b(?:moving|track|flying|timing)\b/i,photoRisk,'跟随目标择时拍摄','只练观察，省去其他任务')
rule('aim','switch',/隐藏物体|找物|寻物|观鸟/,/搜寻|寻找|找到|\b(?:find|locate|spot)\b/i,/隐藏|藏在|遮挡|\bhidden\b/i,photoRisk,'从遮挡中辨认目标','省去叙事与道具谜题')
rule('aim','pulse',/观测|连点|星图/,/捕捉|连起|\b(?:capture|connect)\b/i,/顺序|星图|\b(?:order|sequence|constellation)\b/i,photoRisk,'按顺序捕捉目标','省去原作场景和其他任务')
export const roles=book
export const specFor=(engine,pattern)=>book.find(x=>x.engine===engine&&(x.patterns===all||x.patterns===pattern))
