import {predicateScope} from '../store-zh/scope.mjs'
// Capture groups, including inflection and case, are the only source of witness words.
// Bounded phrases do not bridge a summary/description separator or another sentence.
const zh=[
  ['turn',/(?:利用|借助|克服|控制|应对|具有|有|带有)?(惯性)(?:中|会让|使|让|的|下|来|会|导致|造成|使得|让你|带来的|明显的){0,3}(缓缓|慢慢|逐渐|提前|延迟|延后|滑动)?(转向|转弯|漂移)/gu],
  ['turn',/(加速)(要时间|需要时间)[，、 ]{0,2}(转向|转弯)(?:需要|必须|要)(预判|提前量|提前操作)/gu],
  ['turn',/(提前)(?:松开油门|刹车|减速|制动|打方向)[^。；！？\n]{0,10}(惯性|滑行距离)[^。；！？\n]{0,8}(转向|转弯|入弯|过弯)/gu],
  ['coast',/(?:使用|利用|操控|掌握|控制)?(?:基于|带有|利用)(惯性|动量)的(移动|行走|横移|跳跃|滑行)(机制|系统|方式|模式)/gu],
  ['coast',/(松开|放开|停止)(方向键|移动键|移动输入|输入)[^。！？\n；]{0,8}(仍然|仍会|仍|依然|继续|还会)(?:继续|向前|往前|向前方)?(滑行|移动|滑出|前进)/gu],
  ['charge',/(长按|按住)(?:鼠标左键|鼠标|空格键?|按钮|屏幕|按键|跳跃键|技能键|动作键)?[）)，、 ]{0,2}(?:进行|开始|来)?(蓄力|积攒力量|储力)[^。！？\n；]{0,16}(松开|松手|放开)(?:后|按键|键|鼠标|按钮|时|即可|再){0,3}(跳起|起跳|投出|出手|发射|打出|击球|挥杆|跃起|释放|跳跃|跳出|发球)?/gu],
  ['cue',/(抓准|看准|找准|把握|在合适的|抓住|掌握|在恰当的|以绝佳|掐准|卡准)(时机)(?:边|再|及时|去|进行|来|就能|可以|完成|一个|完美|精准|地|恰好|的|按下|，){0,5}(闪避|闪身|闪躲|躲避|格挡|反弹|招架|弹反|防御|翻滚)(?:[和与、](格挡|闪避|反击|弹反|招架))?/gu],
  ['cue',/(掌握|把握|学会|拿捏|找准|抓住)(?:出手与|出手和|进攻和|反击与)?(格挡|闪避|防御|招架|闪躲|弹反)(?:和反击|与反击|的|出手){0,2}(时机|时间窗)/gu],
  ['cue',/(闪避|格挡|招架|闪躲|弹反)(?:[、和与](?:防御|闪避|格挡|招架|反击|闪躲|弹反)){0,3}[，, ](?:每一击|每个动作|每次)?(?:都|必须|需|需要|要|精准|把握){1,5}(时机)/gu],
  ['cue',/(?:受到|面对|当|在|等到)?(?:进攻|攻击|攻势|命中|击中|击中你)(?:到来|到达|落下|来临|将至)?(?:的)?(前一刻|瞬间|一刹那|最后一刻)[， ]?(?:及时|再|按键|进行|立刻|才|完美)?(闪避|闪身|格挡|弹反|闪躲|招架|回避|躲开)/gu],
  ['beat',/(跟随|跟着|踩准|伴着|配合|随着|按照|合着|卡准|对准|踏着|踩着)(?:逐渐加快的|不断加速的|变化的|热情奔放的)?(?:音乐的?|乐曲的?|贝斯|鼓点的?)?(节拍|拍点|节奏|鼓点|旋律)(?:（[^）\n]{0,8}）)?(?:，一边|来|进行|纵身|挥拳|即时|去|并|同步|准确|地|律动){0,3}(移动|敲击|击退|跳跃|跳起|跃起|点击|按下|闪避|挥拳|进攻|作战|攻击|打击|出击|出招|跳舞|挥动|行走|躲避|轻点)/gu],
  ['beat',/(每一个动作|每个动作|每次行动|每次跳跃|每次攻击|按键|每一步|跳跃|出击|行动)(?:都|必须|需要|要|得|需|应){1,4}(踩准|对准|配合|跟上|跟随|卡准)(?:音乐的?)?(节拍|拍点|鼓点|音乐节奏)/gu],
  ['timed',/(看准时机|掌握时机|抓准时机|把握时机|合适的时机|正确的时机|恰当的时机)(?:及时|再|地|来)?(按下|点击|轻点|轻按)(按钮|按键|屏幕|鼠标|空格键|对应的按键)/gu],
  ['timed',/(?:当|等到)?(提示|圆环|音符|光圈|绿灯)(进入|到达|落入|变成|亮起|闪烁)(?:判定区|绿区|光圈|绿色|指定区域)?(时|后|的瞬间)[，, ]?(?:及时|再|立刻)?(按下|点击|轻按)(?:对应的?|正确的?)?(按钮|按键|空格键|鼠标|屏幕)/gu],
  ['scan',/(观察|看清|看准|识别|摸清|记住|留意|关注|熟悉|研究|看穿)(?:各类|不同|每个|敌人|强敌|对手|敌方|守卫|守卫们|怪物|敌军|巡逻兵|机关|目标|障碍物|的){0,4}(出招破绽|攻击模式|行动规律|移动规律|移动和视线|行动路线|移动路线|巡逻路线|移动轨迹|攻击节奏|行动模式|攻击前摇|攻击规律|巡逻规律)[^。；！？\n]{0,16}(闪避|闪躲|避开|趁敌人不备|躲开|躲避|躲过|前进|反击|绕开|通过|跳跃|找出破绽|寻找空隙|伺机而动|移动到|穿过|看准时机|潜入|出击)/gu],
  ['scan',/(躲避|避开|观察)(?:守卫|老师|敌人|警卫|敌方|巡逻兵)的(?:巡查)?(视线|巡视|巡逻)[， ]?(?:并|再|然后)?(趁着|趁|等到)(?:守卫|老师|敌人|警卫|敌方|巡逻兵)(转身|离开|走开|回头)/gu],
  ['plan',/(暂停|冻结)(?:游戏|时间|动作|战斗|战局|模式下)?[ ，,]?(?:并|可|使用|以|在|来|随时|进行|选取|最优的|自由|你的|评估|战略|战术|策略|为|每个|小队|成员|向|队员|做出|给|你|思考|下一步|重新){0,9}(下达|部署|规划|指挥|安排|分配|决策|选择|作出|制定)(?:战斗|你的|部队的|后续|下一步)?(指令|命令|行动|部队|战术|队员|策略|接下来的行动|任务|军队|建筑|单位|小队|计划|决策)?/gu],
  ['wait',/(敌人|对手)(只有)(?:在)?(你|玩家)(移动|行动|出手|操作)(?:之)?后才(?:会)?(回应|移动|行动|反击|出手)/gu],
  ['rapid',/(?:在)?(几秒内|数秒内|短时间内|[1-9]秒内|快速|迅速|飞快地)(?:地)?(连续|反复|多次|连)(?:地)?(按下|按|点击|点按|敲击|轻点)(?:同一个|同一|对应的)?(按钮|按键|屏幕|鼠标|空格键|攻击钮|键)/gu],
  ['urgent',/(限时)(抉择|选择|决定|操作|点击)[， ：:，]{0,4}(快速反应|立即响应|迅速作出|及时按下|快速按下|及时回应)(?:事件)?[^。！？\n；]{0,8}(触发|导致|影响|决定|失败|成功)/gu],
  ['urgent',/(几秒内|数秒内|瞬间|倒计时结束前|时间耗尽前|[1-9]秒内)(?:你|玩家|必须|需要|立刻|迅速|快速|马上|及时|尽快|做出|作出|进行){1,5}(按下|点按|格挡|躲开|躲避|避开|闪避|闪躲|点击|回避|反击)(对应按键|来袭|攻击|障碍物|障碍|按键|按钮|提示|方向键|敌人)/gu]
]
const en=[
  ['turn',/\b(turn|steer|drive|drift)\w*\b[^,.!?;\n]{0,23}\b(inertia|momentum)\b[^,.!?;\n]{0,20}\b(slowly|early|brake|braking|slide|coast|predict|anticipate)\b/giu],
  ['turn',/\b(inertia|momentum)[- ](?:based|driven) (steering|driving|turning)\b/giu],
  ['turn',/\b(brake|steer|turn) (early|in advance|ahead of time)\b[^.!?;\n]{0,28}\b(momentum|inertia|coast|drift)\b/giu],
  ['coast',/\b(momentum|inertia)[- ](?:based|driven) (movement|platforming|traversal|running|jumping)\b/giu],
  ['coast',/\b(?:you )?(keep|continue|still) (?:to )?(slid(?:e|ing)|mov(?:e|ing)|coast(?:ing)?|drift(?:ing)?) (?:even )?(?:when|after) (?:you )?(release|let go of|stop pressing) (?:the )?(key|direction|controls?|input|button)\b/giu],
  ['charge',/\b(hold|press and hold)(?: down)?(?: (?:the |your )?(?:button|key|mouse|space|jump|[abxy]|action button|left mouse button))? (?:down )?(?:to |and )?(charge(?: up)?|build (?:up )?power|power up)\b[^.!?;\n]{0,35}\b(release|let go)(?: (?:it |the button )?to (jump|leap|throw|launch|strike|swing|hit|fire))?\b/giu],
  ['cue',/\b(well[- ]timed|perfectly[- ]timed|precisely[- ]timed|carefully[- ]timed|properly[- ]timed|accurately[- ]timed) (dodges?|blocks?|parr(?:y|ies)|evasions?|sidesteps?|rolls?)\b/giu],
  ['cue',/\b(time|timing|master the timing of) (?:your|each|a|the) (blocks?|dodges?|parr(?:y|ies)|evasions?|sidesteps?|rolls?)\b(?:,? (?:and |or )?(dodges?|blocks?|counters?|parries))?/giu],
  ['cue',/\b(parry|dodge|block|evade|sidestep)(?:,? (?:and |or )?(?:dodge|parry|block|strike|counter|counterattack|evade|roll)){0,3}(?: (?:the |their |incoming )?(?:attacks?|blows?))? (?:just |right )?(?:before (impact|contact)|at (?:just )?the (last moment|right moment|last second|right time|perfect time)|with (perfect timing|precise timing|careful timing))\b/giu],
  ['cue',/\b(dodge|block|parry)\b[,: ]{1,3}(time) (?:it|this) (right|perfectly)\b/giu],
  ['beat',/\b(move|tap|jump|swing|drum|dodge|step|attack|hit|press|strike|punch|squat|duck|kick|hop|leap|dash|time your attacks)(?: (?:the |your )?(?:buttons?|notes?|keys?|bullets?|attacks?|along|in time|on screen|in sync|the screen))? (?:with|to|on) (?:the |each |every )?(beat|rhythm|tempo|drumbeat|downbeat)\b/giu],
  ['beat',/\b(?:every|each|your) (moves?|steps?|actions?|attacks?|jumps?)(?: must| should| needs? to)? (sync|match|align|be in sync|be timed|in time|synchronize) (?:up )?(?:with |to |on )?the (beat|rhythm|music)\b/giu],
  ['timed',/\b(press|tap|hit|click) (?:the |a |your )?(button|key|screen)(?: (?:\d+|two|three) times)? (?:just )?at (?:just )?the (right time|right moment|perfect moment|correct time|perfect time|right timing)\b/giu],
  ['scan',/\b(read|watch|study|learn|observe|analy[sz]e|track|memorize|recognize|predict)\b[^.!?;\n]{0,32}\b(attack patterns?|bullet patterns?|patterns? of attack|wind[- ]ups?|patrol(?: routes?| patterns?)?|movement patterns?|every move|routines?|tells?|movements?|attacks?|traffic patterns?)\b[^.!?;\n]{0,39}\b(find (?:an|the) opening|pick the right time|look for an opening|dodge|duck|evade|strike|counter|slip (?:in|past|through)|sneak|move past|move in|jump over|avoid|react in time|time your (?:move|strike|escape|jump))\b/giu],
  ['plan',/\b(pause|freeze) (?:the )?(?:game|action|battle|combat|time)(?: mid[- ]combat| at any time| at any moment| whenever you (?:want|like)| during (?:combat|battle))?[ ,]{1,3}(?:and |to |while you |so you can )?(?:evaluate your strategy and |plan and |then |consider your options and |take the best )?(give|issue|queue|plan|choose|command|assign|rethink|reassess|make|take) (?:your |the |next |best |strategic |tactical |combat |new |battle |squad |team |and |a |unit ){0,5}(orders?|commands?|actions?|moves?|strategies|strategy|tactics?|teammates?|squad|team|troops|units?|decisions?|attack|steps?|party|orders of battle)\b/giu],
  ['plan',/\b(time) (stops|freezes|stands still) while you (plan|give orders|issue orders|command your team)\b/giu],
  ['wait',/\b(enemies|opponents) (?:can )?(move|act|attack|respond) (only) (?:when|after|if) you (do|move|act|take a step|take your turn|make a move)\b/giu],
  ['rapid',/\b(rapidly|quickly|repeatedly|frantically) (press|tap|click|hit) (?:the |a |your )?(?:same )?(buttons?|keys?|screen|mouse|mouse button|space bar)\b(?: (repeatedly|in quick succession|as fast as you can|rapidly|several times|within \d+ seconds))?/giu],
  ['rapid',/\b(tap|press|click|mash) (?:the |a |your )?(buttons?|keys?|screen|mouse|mouse button) (as fast as you can|in rapid succession|in quick succession|repeatedly within \d+ seconds)\b/giu],
  ['urgent',/\b(?:you (?:have|get) (?:only )?|within )?(a split second|a few seconds|\d+ seconds?|a fraction of a second) to (react|respond|press|tap|click|dodge|jump|block|evade|duck|avoid) (?:the |a |an |to |incoming |oncoming |your |each |enemy |next |right |correct ){0,5}(signals?|attacks?|obstacles?|buttons?|keys?|prompts?|danger|objects?|blows?)\b/giu],
  ['urgent',/\b(react|respond) (quickly|fast|immediately|instantly|in time) (?:to (?:the |an |a |each |incoming |enemy |oncoming |new |changing ){0,4}(signal|prompt|attack|danger|obstacle|hazard|threat|warning)s?|before (?:the )?(timer|time|clock|deadline) (?:runs out|expires|ends))\b/giu]
]
const stop=/[。！？.!?\n;；]/u
const denied=/未实现|未加入|传闻|未来可以|未提供|没有办法|不会有|预想|不会进行|已经取消|已取消|无意|无法|不能|不可以|不可能|不可|不允许|不需要|不必|用不着|无须|无需|不再|并不|并非|没有|不支持|不要求|不会|不含|不涉及|无权|不含有|取消了|别再|不靠|不属于|不用|不提供|而非|禁止|不具备|已移除|被移除|尚未|已删除|被取消|不包含|不考验|忘掉|拒绝|据说|本应|自动|被动|几率|概率|如果能|希望能|未开放|开发中|提议|新作中|将加入|计划加入|考虑加入|未来版本|未来将|希望加入|后续版本|将推出|宣传片|预告|壁纸|原画|皮肤|饰品|音轨|音乐专辑|原声集|成就|勋章|过场|旁观|演示视频|购买|键位绑定|可下载|前作中|更多游戏|其他游戏|\b(?:no|neither|nor|never|without|none|not|cannot|can['’]t|won['’]t|hasn['’]t|wouldn['’]t|isn['’]t|aren['’]t|doesn['’]t|didn['’]t|don['’]t|unable|impossible|automatically|automatic|passive|instead of|avoid having to|forget about|rather than|wish list|wishlist|hopefully|disabled|removed|unavailable|planned|planning to add|plan to add|we plan to|upcoming|coming soon|future (?:update|version)|will be added|proposed|would like to|might add|plans to|suggested|in development|previous game|other games?|demo video|preview video|trailer|cutscene|cosmetic|achievement|soundtrack|music video|dlc|add-on|expansion pack|purchase|discount|store page|chat|key bindings?)\b/iu
const actor=/(?:平台|背景灯|灯光|环境|场景|障碍物|装饰|路灯|光影|背景|树木|灯泡|指示灯|特效|敌方|对手|敌军|同伴|敌人|队友|对方|电脑|系统|操控的角色|搭档|友军|对方玩家|助手|伙伴|游戏角色|角色自己|旁人|其他玩家|机器人|观众|广告|剧情|画面|演员|他们|她们|怪物|头目|首领|守卫|老师|NPC|AI|Boss)(?:的|可以|能够|能|会|将|必须|需|需要|独自|来|自行|主动|自己|都|被|则|也|仍|在|可|善于|帮你|替你|为你|而|使用|擅长|负责|要求|的技能是|一边|正|正在|动作|技能|操作|能力|们|有时|总是|[， 、：:,]){0,9}$|\b(?:npc[s]?|non-player characters?|ai(?:-controlled)?|bots?|companions?|teammates?|your team|other players?|allies|robots?|enemies|enemy|they|it|he|she|guards?|boss(?:es)?|opponents?|monster[s]?|system|rivals?|objects?|heart|crowd|soundtrack|world|scenery|environment|music|shadows?|platforms?|trees|lights?|background|obstacles?)\b(?:['’]s)?(?:\s+(?:to|will|must|are|is|can|also|do|now|always|in|all|know|how|make|makes|using|use|attack|attacks|with|also|only|perform|performs|their|execute|executes|your|own|even|occasionally|have|need|try|who|a|perfectly|may|capable of|learn to)){0,8}[\s:,–-]*$/iu
const observer=/(?:观赏|只看|欣赏|展示|旁观|观看|演示|教你|由(?:系统|电脑|队友|AI)|交给|替你|剧情中|故事里|扮演观众|名叫|名为|名字是|成就|过场动画|台词|描述了|可解锁称号|宣传语)|\b(?:watch as|spectate|observe how|watch them|watch your|see them|let the ai|performed by|handled by|character named|titled|named|story of|cutscene|watch a|unlock the|achievement|simulation of)\b/iu
const trailer=/^(?:[。.!！；;，,\s\-—:：]*)?(?:这些|该|这个|这类|本|实际|实际上|这些操作|该功能|此操作|这一功能|以上|其实|但是|但|只|均|全部|均已|都|仅|由|是|被|在|仍){0,5}(?:系统(?:负责|执行|处理|代劳|完成)|电脑(?:负责|操作|执行|完成)|AI(?:执行|负责|完成)|演示|自动|仅供展示|取消|移除|尚未|已删除|仍未|无法|不可用|不支持|未实现|限于预告|没有开放|未开放)|^[ ,.!:;—-]*(?:(?:these (?:actions|features)|this (?:feature|action)|it|but|is|are|was|were|has|have|been|can|only|now|all|fully|will|be|done|handled|performed|by|the)\s+){0,8}(?:unavailable|removed|automatic(?:ally)?|disabled|not supported|not available|not implemented|npc|an? npc|ai|cutscene|computer[- ]controlled)\b/iu
function allowed(text,at,raw,type,lang){
  const prefix=text.slice(Math.max(0,at-180),at)
  const head=prefix.split(stop).at(-1)
  const rest=text.slice(at+raw.length,at+raw.length+110)
  const tail=rest.split(stop)[0]
  const clause=head+raw+tail
  const heading=prefix.match(/([^.!?。！？;\n；]{1,82})[：:]\s*\n(?:[ •·★*-]*[^\n。！？]{0,23})$/u)?.[1]
  if(heading&&(denied.test(heading)||actor.test(heading)||observer.test(heading)))return false
  if(denied.test(clause)||actor.test(head)||observer.test(head)||trailer.test(rest)||
    /(?:不|无|未|非|勿|别|计划|避免|假设|或许|无法再|能否|可以吗|要不要|是否|好像|需要别人|建议|只看|要是能|被|无需再)\s*$/u.test(head)||
    /(?:[《“「『]|["‘]|[‘’]\s*)$/u.test(head)||/^[》”」』"]/u.test(tail)||/^[^。！？.!?\n]{0,15}[？?]/u.test(rest)||
    /(?:交给|改由|交由|由)(?:系统|电脑|队友|同伴|NPC|AI|他人|别人|敌人|后台)|\b(?:by|performed by|controlled by|for) (?:the |your |an? )?(?:ai|npc|computer|enemy|enemies|teammates?|opponents?)\b/iu.test(raw+tail)||
    /(?:可能|如果|仅限于|是否能|会考虑|想象|假如|假设)|\b(?:if only|imagine|would you|can you|could you|what if|are you able to|want to know if|rumou?r|allegedly|maybe|hypothetical)\b/iu.test(head)||
    /(?:不|未|无|自动|系统|改为|交给|敌人会|由对方|同伴会|对手会|队友会|他人|别人|AI会|NPC会|或者|而非)/iu.test(raw.replace(/趁敌人不备/g,'')))return false
  if(lang==='schinese'){
    const context=predicateScope(text,at,raw.length)
    if(context.blocked||context.conditional)return false
  }
  if(/(?:自动代办|交由|动作是由|实际由|由系统|由队友|电脑处理|系统代劳|替你|系统操作)|\b(?:was cancelled|was canceled|managed by|delegated to|performed for you|computer does it|happens automatically)\b/iu.test(clause))return false
  if(type==='scan'&&/(?:turn[- ]based|every turn|choose a card|card game|\broutines?\b|pick the right time to break in|each turn|回合|卡牌|轮流|日程表|生活作息)/iu.test(prefix.slice(-45)+raw+tail))return false
  if(/^[,， ]+(?:she|he|they|it|your (?:allies|friends|enemies)|the (?:computer|enemy|system|ai))\b/iu.test(tail)&&!/\b(?:you|your character)\b/iu.test(head))return false
  if(type==='turn'&&/^(?:参数|数值|贴纸|相关|属性|技能|加成|道具|动画|特效)/u.test(tail))return false
  if(type==='cue'&&(/属性|增益|数值|加成|伤害减免|格挡率|反弹率|效果|作为卡牌|卡牌名|骰子|方块|积木|拦截率|皮肤|概率|道具|技能名|\b(?:buff|stat|bonus|traffic|building|placement|rate|chance|puzzle|tiles?|bricks?|dice|card|ability name|skill name|stacking|skin|improves?|damage bonus)\b/iu.test(clause)||/^(?:建筑|御塔|数值|部门|能力值|设施|系统|率|值)/u.test(tail)))return false
  if(type==='beat'&&/节奏/u.test(raw)&&!/音乐|音符|节拍|乐曲|旋律|鼓点|节奏游戏|音乐类/u.test(prefix.slice(-74)+raw+tail.slice(0,60)))return false
  if(type==='beat'&&(/(?:自己|你的|自由|各自|个人|我的|战斗|剧情|叙事|生活|经济|快|慢|敌人|对手|出招|心跳|步伐)(?:的)?节奏|\b(?:your own|my own|enemy['’]s|combat|battle|story|at your|business) (?:pace|beat|tempo|rhythm)\b/iu.test(clause)||
     /^(?:[ -]?(?:of (?:combat|battle|life|the city|the game|your own|war|your heart|the story|the world)|up\b|em up|down\b|ing\b))/iu.test(tail)))return false
  if((type==='coast'||type==='turn')&&/习惯性|驱动量|战役|前线|经济|股市|情绪|情节|叙事|战争|攻势|\b(?:market|economic|economy|army|offensive|frontline|story|narrative|political|morale|campaign)\b/iu.test(clause))return false
  if(type==='rapid'&&lang==='english'&&!/(?:succession|as fast|times|repeatedly|within \d+ seconds)/i.test(raw))return false
  if(type==='rapid'&&lang==='english'&&!/(?:rapid|quick|frantic|as fast|within \d+ seconds)/i.test(raw))return false
  if((type==='rapid'||type==='timed')&&/(?:跳过|剧情|设置|菜单|帐号|量条|量表|快捷键|鼠标连点器|弹出|下载|安装|链接|充值|恢复出厂|skip|settings|menu|switch tabs|installation|dialogue|launcher|account|sign in|download|continue reading)/iu.test(clause))return false
  if(type==='plan'&&lang==='schinese'&&!/(?:下达(?:战斗)?(?:命令|指令)|(?:战略|战术)决策|(?:制定|规划)(?:你的|下一步|接下来的)?(?:行动|计划|战术|策略)|(?:部署|指挥|安排)(?:你的)?(?:部队|单位|行动|建筑|军队|队员|小队))/u.test(raw))return false
  if(type==='plan'&&/(?:休息|拍照|镜头|截图|相机|录像|音乐|播放器|资料片|订单|外卖|商城|购物|游戏外|菜单|\b(?:order food|order a|shop|pause menu|camera|photo mode|photograph|video|music|playlist|recording|screenshot)\b)/iu.test(clause))return false
  return true
}

export function extract(text,locale){
  if(typeof text!=='string'||!text.trim()||text.length>400000||
    !['english','schinese'].includes(locale))return []
  const patterns=locale==='english'?en:zh,hits=[],seen=new Set()
  for(const [type,rx] of patterns){
    if(seen.has(type))continue
    for(const m of text.matchAll(rx)){
      if(!allowed(text,m.index,m[0],type,locale))continue
      const words=[...new Set(m.slice(1).filter(Boolean))]
      if(words.length<2)continue
      hits.push({type,at:m.index,size:m[0].length,words})
      seen.add(type)
      break
    }
  }
  return hits
}

// A translation never adds votes. Also veto an explicitly denied occurrence
// of that same relation elsewhere in either verified description.
const cancellation=/并非|不能|不必|无需|不用|无须|不支持|不可|无法|不需要|未开放|不再|已移除|已取消|没有|被取消|未实现|不提供|自动完成|\b(?:no|never|disabled|without|cannot|not|unable|automatic(?:ally)?|can['’]t|don['’]t|isn['’]t|doesn['’]t|unavailable|removed)\b/iu
export function contradicted(text,locale,type){
  if(typeof text!=='string'||text.length>400000||!['english','schinese'].includes(locale))return true
  for(const [rule,rx] of locale==='english'?en:zh){
    if(rule!==type)continue
    for(const m of text.matchAll(rx)){
      const head=text.slice(Math.max(0,m.index-66),m.index).split(stop).at(-1)
      const rest=text.slice(m.index+m[0].length,m.index+m[0].length+86)
      if(cancellation.test(head+m[0]+rest.split(stop)[0].slice(0,36))||trailer.test(rest))return true
    }
  }
  return false
}
