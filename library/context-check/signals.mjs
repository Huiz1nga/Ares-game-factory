// A positive verb is a safeguard against a false exclusion, never an upgrade.
// Probe one clause at a time. Do not inherit a player subject from another sentence.
const backdrop=/预告|片花|原作曾|计划加入|未来将|更新预告|说明书|过场画面|宣传视频|部分玩家|并非不能|并不是不能|不是无法|不再无法|并非只能|\b(?:trailer|roadmap|coming soon|in a future update|planned features|other games?|in the sequel|wishlist|no longer unable|not unable)\b/i
const other=/(?:敌人|守卫|路人|对手|电脑|队友|同伴|其他玩家|非玩家角色|NPC|AI)(?:自行|自己|也|会|将|不能|无法|可以|负责|替你|为你|帮你|自动|正在|被|全程|仅能|只能|锁定|不再|驾驶)|\b(?:enemies|enemy|opponents?|guards?|companions?|allies|villagers?|npcs?|teammates?|bots?|rivals?|ai|other players?)\s+(?:will|are|is|cannot|can't|can|move|target|control|pilot|drive|fly|jump|aim)\b/i
const condition=/暂时|短暂|部分关卡|仅在|只有在|期间|蓄力时|被击中|定身时|一度|此时|有时|第一关|新手期|教程中|倒计时内|\b(?:while|until|temporarily|sometimes|unless|during|when|initially|at first|tutorial|some levels|for a few|seconds? after|for \d+)\b/i
const helper=/辅助瞄准|瞄准辅助|可选的?自动|可以切换|可切换|可关闭|可选锁定|\b(?:optional|toggle|switch between|aim assist|assisted aiming|turn off|can disable)\b/i

// Evidence codes only. No names, product identifiers, target labels or weights.
const tests={
  fixed:/(?:玩家|你|角色|主角|自己|始终|全程|^)(?:暂时|一度|短暂|全程|一直|始终)?(?:只能原地|只能固定在原地|只能固守|只能定点|只能停留在原地|固定在原地|固定不动|不得离开(?:座位|原位|原地|岗位|据点)|无法移动自身|无法(?:自由)?移动(?!物品|物体|箱子|镜头|单位|视角)|不能(?:自由)?移动(?!物品|物体|箱子|镜头|单位|视角)|不能走动|无法走动)|\b(?:you(?:r (?:character|hero))?|players?)\s+(?:are |is )?(?:cannot|can't|unable to|can never|not allowed to)\s+(?:walk|move)(?:\s+(?:at all|around|from|away|freely)\b|\s*$)|\b(?:you are|you're|you remain) (?:rooted in place|immobile|stationary)\b/i,
  anchored:/固守(?:原地|原位|据点|阵地)|不离开(?:座位|王座|原地|原位)|无需(?:走位|移动)|原地防守|定点防守|固定站位|守在原地|不能离开|\b(?:without (?:ever )?leaving (?:your|the) (?:seat|chair|throne|post|position)|stay (?:put|seated)|defend from a fixed position|stationary (?:hero|player))\b/i,
  walk:/自由走动|自由移动|可(?:以)?(?:移动|走动|走位)|走位(?:躲|闪|绕)|移动(?:闪避|躲避)|边移动边|\b(?:move freely|move around|run around|run and dodge|dodge while moving|keep moving|you can move)\b/i,
  schedule:/安排(?:航班|飞机)(?:的)?起降|指挥(?:航班|飞机)(?:的)?起降|(?:起飞|出发)(?:和|及|与)?(?:降落|到达)|\b(?:sequencing (?:arrivals|departures)|spacing (?:arrivals|departures)|arrange (?:flights|departures)|direct air traffic)\b/i,
  ground:/空中交通管制|空管(?:模拟|员|调度)|空管塔台|塔台(?:模拟|调度|管制|指挥)|(?:在|从|扮演|负责)[^，。]{0,8}塔台.{0,8}(?:指挥|安排|调度|协调)|(?:指挥|调度|安排)(?:飞机|航班|客机)(?:的)?(?:起降|降落|起飞)|\b(?:air traffic control(?:lers?)?|atc simulat\w*|sequencing departures|spacing arrivals|direct (?:the )?(?:aircraft|planes) from (?:the )?tower)\b/i,
  noPilot:/不能(?:亲自)?(?:驾驶|操纵)(?:飞机|飞船|飞行器)|无法(?:亲自)?(?:驾驶|操纵)(?:飞机|飞船|飞行器)|不能(?:起飞|飞行)|只(?:能|负责)(?:在塔台)?(?:指挥|安排|调度)(?:飞机|航班)|\byou (?:can't|cannot|never) (?:fly|pilot) (?:a |the |any )?(?:aircraft|planes?|ships?)\b/i,
  pilot:/展开双翼|振翅飞行|飞行操作|亲自(?:驾驶|操控|控制)(?:飞机|飞船|飞行器|客机)|(?:你|玩家|可|能)(?:驾驶|操控)(?:飞机|飞船|飞行器)|调整飞行姿态|\b(?:you (?:can )?pilot|fly (?:your own|the) (?:plane|ship|aircraft)|take (?:direct )?control of (?:a |your )?(?:plane|aircraft|spaceship))\b/i,
  lock:/自动(?:锁定|瞄准|选中目标|索敌)|锁定式(?:选取|战斗|瞄准)|切换锁定目标|切换目标锁定|按键锁定目标|按键选定目标|\b(?:tab[ -]?target(?:ing)?|auto[ -]?(?:aim|target(?:ing)?|lock)|automatic (?:lock[ -]?on|targeting|aiming)|lock[ -]on targeting)\b/i,
  noAim:/只能(?:自动)?锁定目标|不能手动瞄准|无法手动瞄准|不支持手动瞄准|全程自动(?:瞄准|索敌)|\b(?:no manual aim(?:ing)?|auto[ -]aim only|you cannot aim manually)\b/i,
  manual:/手动(?:移动准星|跟踪目标|瞄准)|自己瞄准|自由瞄准|手控准星|\b(?:manual(?:ly)? aim(?:ing)?|free[ -]aim|aim manually|track (?:a |your )?moving target)\b/i,
  accountOnly:/(?:只(?:能)?(?:提升|增加|升级)|仅(?:提升|增加|升级))(?:账号|账户|会员|通行证|个人资料)(?:经验|等级|积分)|(?:账号|账户)(?:等级|经验).{0,8}(?:不影响|无关)(?:角色|队伍|队员|同伴)|\b(?:account (?:xp|level) only|only (?:your )?(?:account|profile) (?:levels up|gains xp))\b/i,
  account:/(?:账户|账号|通行证|会员|个人资料|赛季|成就|段位)(?:的)?(?:等级|级别|经验|升级|进度)|(?:提高|获得|提升|升级)(?:你的)?(?:账号|账户|会员|通行证|个人资料|赛季)(?:经验|等级|级别|进度)?|\b(?:(?:account|profile|membership|season pass|battle pass|vip|loyalty) (?:levels?|xp|progression|ranks?|experience)|level (?:up )?your (?:profile|account|membership|battle pass))\b/i,
  profile:/玩家等级|个人等级|成就点数|对局次数|\b(?:player level|personal rank|games played|achievements? (?:level|progress|points)|leaderboard ranking)\b/i,
  training:/(?:培养|训练|升级|招募|编组|组建)(?:你的)?(?:伙伴|同伴|随从|队伍|小队|队员|角色|英雄|冒险队|宠物)|(?:角色|队员|伙伴|英雄|同伴)(?:养成|升级|成长|训练|培养)|分配技能点|\b(?:(?:train|recruit|level up|upgrade|develop) (?:your |a |new )?(?:party|characters?|heroes|hero|companions?|team|creatures?|allies|adventurers?)|character (?:growth|progression))\b/i,
  population:/培养(?:细菌|细胞)群落|形成菌落|建立群落|\b(?:build|grow|form|expand) (?:your |a |the )?(?:cell )?colony\b/i,
  cells:/培养皿|细胞群落|单细胞|细菌菌落|细菌群落|\b(?:petri dish|single[ -]cell|bacterial colon(?:y|ies)|colony of (?:cells|bacteria))\b/i,
  urban:/建设城市|安排住宅|建造房屋|规划街区|公共设施|居民入住|修建道路|\b(?:build (?:a |your )?(?:city|town|village|settlement)|zone residential|city[ -]building|urban planning)\b/i,
  noJump:/不能跳跃|无法起跳|禁止跳跃|没有跳跃功能|\byou (?:cannot|can't) jump\b/i,
  jumping:/连续跳跃|可(?:以)?(?:起跳|跳跃)|蹬墙跳|\byou can jump\b/i,
  noChoice:/没有(?:剧情)?分支|无法改变结局|没有任何选项|全程无选项|\b(?:no branching (?:paths|story)|no (?:player |dialogue )?choices(?! (?:are|is|were|will|lead|matter|have|can|should|seem)))\b/i,
  choices:/选择(?:对话|回应)|决定结局|(?:选项|选择|对话)(?:会|将)?(?:改变|影响|决定)(?:剧情|结局|关系)|\b(?:dialogue choices|choices (?:matter|shape|affect|change)|branching (?:story|paths))\b/i,
  narrative:/剧情分支|分支剧情|事件抉择|剧情抉择|选择取向|自选历险|对话选择|多种回应|谈判|\b(?:story choices|dialogue options|make decisions|shape the story|choose your path|branching narratives?)\b/i,
  flow:/时间不能暂停|不能暂停|无法暂停|全程不停|时间不会停止|时钟持续|\b(?:cannot pause|can't pause|no pausing|time never stops|clock never stops|time keeps running)\b/i,
  immediate:/每(?:一次|次)(?:按键|敲击|点击|敲键)|按键即触发|即按即响|\b(?:every|each) (?:keystroke|tap|key press|click)\b/i
}

const affirmative=new Set(['walk','pilot','manual','training','urban','jumping','choices'])
const negated=/并非|不是|不需要|无需|没有|无法|不能|不支持|取消|不再|禁止|\b(?:no|not|cannot|can't|without|never|no longer)\b/i
export function signals(text) {
  const marks={}
  if(typeof text!=='string')return marks
  for(const m of text.matchAll(/[^。！？；，;!?.,\n]+/gu)){
    const s=m[0].trim()
    if(!s||s.length>460||backdrop.test(s))continue
    if(other.test(s)){
      if(/(?:队友|同伴|对手|电脑|NPC|AI|其他玩家|敌人)(?:会|将|正在|独自|负责|为你|帮你|替你|自动|可以|自己|来){0,3}(?:驾驶飞机|飞行|操纵飞机|驾驶飞船|驾驶客机)|(?:飞机|飞船)(?:由|交给)(?:同伴|队友|电脑|NPC|AI)(?:自动)?驾驶|\b(?:bots?|companions?|teammates?|npcs?|enemy|enemies|ai|other players?) (?:can |will )?(?:fly|pilot|control the plane)\b/i.test(s))marks.delegate??=[m.index,m[0].length]
      continue
    }
    for(const [key,exp] of Object.entries(tests)){
      const hit=exp.exec(s)
      if(!hit)continue
      const left=s.slice(Math.max(0,hit.index-25),hit.index)
      if(/(?:并非|不再|不是|no longer|not actually)\s*$/i.test(left))continue
      if(negated.test(left)&&!['noAim','noJump','fixed','noChoice','noPilot','flow'].includes(key))continue
      if(affirmative.has(key)&&(negated.test(hit[0])||/不影响|无关/.test(left)))continue
      if(['lock','noAim'].includes(key)&&helper.test(s))marks.optional??=[m.index,m[0].length]
      if(condition.test(text.slice(Math.max(0,m.index-20),m.index+m[0].length))&&['fixed','noPilot','noAim','noJump','noChoice','flow'].includes(key))marks.conditional??=[m.index,m[0].length]
      marks[key]??=[m.index+m[0].indexOf(s)+hit.index,hit[0].length]
    }
  }
  return marks
}
