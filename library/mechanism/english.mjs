import {sentences,witness,relation} from './frames.mjs'

// 先确定动作关系，再按同一句中的目标分流。字典中的名称只是义项。
// 不读取游戏名称、类型或平台标签。共现的两个无关名词不能自行形成候选。
const definitions=[]
function act(id,verb,object){
  definitions.push([id,object?relation(verb,object):verb])
}
const member='heroes|pets|companions?|characters?|adventurers?|allies|party members?|teammates?|agents?|champions?|fighters?|survivors?|creatures?|pilots?|monsters?|superstars?|athletes?|squad members?|mercenaries|recruits?|units?|team members?|specialists?|crew members?'
const team='team|squad|party|roster|line[- ]?up|crew|parties|formation'
const skill='skills?|spells?|powers?|abilities|ability|perks?|talents?|moves|techniques?|passive bonuses|skill tree|stats|attributes?'
const resource='resources?|materials?|wood|stone|lumber|ore|minerals?|ingredients?|timber'
const home='houses?|homes?|homestead|cabins?|cottages?|farmhouses?|apartments?|rooms?|living space|interiors?|mansion|villa|residence|shelters?'
const goods='goods|merchandise|products?|food|crops|harvest|items?|produce|fruit|vegetables|meals?|dishes|ingredients|wares|resources|supplies|flowers|fish|bread|drinks?|coffee|cakes?|stock|materials?|artifacts?|equipment|plants|crafts|wares|potions?'
act('spend','invest|spend|distribute|assign|allocate|use|put|redistribute|reallocate','experience points?|xp|skill points?|ability points?|stat points?|attribute points?|talent points?|upgrade points?')
act('allocation',/\b(?:boost|enhance|upgrade|improve|increase|develop|shape|customi[sz]e|power up|strengthen) (?:your |the |each )?(?:character['’]s |hero['’]s |companions?['’]s? )?(?:stats|abilities|skills?|character|talents?|powers?|attributes?) (?:with|by|using|through) (?:investing |spending |distributing |allocating |assigning |using )?(?:your |earned |available |stat |character |ability |skill |attribute |experience |talent )*(?:points|xp)\b/gi)
act('xp','earn|gain|acquire|collect|accumulate|receive|get','xp|experience points?|skill points?|exp|experience')
act('practice','level up|train|raise|upgrade|improve|strengthen|develop|evolve|power up|level',member+'|'+team)
act('skill','unlock|obtain|acquire|learn|gain|upgrade|level up|improve|enhance|develop|strengthen|invest in|increase|boost|master|earn|get access to',skill)
act('level',/\b(?:level up|gain levels?|rise in level|grow stronger|increase your level)\b/gi)
act('build','form|build|put together|assemble|create|organize|recruit|choose|draft|select|pick|gather|customi[sz]e|mix and match|manage|compose|construct|shape|plan',team)
act('chooseTeam',/\b(?:recruit|build|assemble|gather|collect|form|choose|select|pick|create|enlist|put together|draft|hire) (?:a |an |the |your |new |own |different |diverse |powerful |unique |ultimate |elite |full |favorite |special |best |custom |perfect |balanced |varied |companions? and |greatest |strong |dream |legendary |battle |hand[- ]picked |squad of |group of |party of |team of |roster of |crew of |band of |cast of |collection of |army of |pool of |dozens of |variety of |over |\d+ |three |four |five |six |loyal |strongest |formidable |colourful |colorful |skilled ){0,9}(?:heroes|fighters|characters|adventurers|team members|specialists|companions|allies|mercenaries|champions|creatures|recruits|monsters|warriors|teammates)\b/gi)
act('invite','recruit|hire|befriend|enlist|tame|add|pick|gather|assemble|collect|choose|select|summon|unlock|train|acquire|choose from|choose between|select from|pick from|join forces with',member)
act('staff','hire|recruit|employ|select|choose','workers?|staff|personnel|employees?|experts?|specialists?|chefs?|drivers?|pilots?|assistants?|managers?|people|newcomers?')
act('swap','replace|swap|switch|rotate|swap out|rearrange|swap between|switch between','members?|'+member)
act('job','take on|pick up|take|choose|choose from|pick|select|sign up for|accept|undertake','quests?|contracts?|jobs|requests?|commissions?|missions?|bounties')
act('evade','evade|dodge|avoid|roll away from|jump over|sidestep|weave through|dodge and evade|dash past|run from|flee from|escape from|outrun|escape|flee|hide from|run away from','enemies|monsters?|attacks?|obstacles?|strikes?|foes?|swarms?|waves?|hordes?|creatures?|chasers?|pursuers?|projectiles?|bullets?|traps?|dangers?|hazards?|predators?|enemy attacks?|pursuit|guards?|hunters?|blows?|assaults?|ghosts?|zombies?|threats?')
act('react',/\b(?:parry|dodge|evade|deflect|block|roll)\b.{0,53}?\b(?:strike|attack|hit back|parry|counter|deflect|block|evade|dodge)\b.{0,45}\b(?:perfect timing|right moment|perfectly timed|perfect parry|perfect dodge|precision timing|right time)\b/gi)
act('sequence',/\b(?:dodge|parry|avoid|deflect|block|sidestep|evade)\b.{1,94}?\b(?:counter[- ]?attacks?|strike back|counter(?:s|ing)?|retaliate|hit back|riposte|counterstrike|perfect evasion)\b/gi)
act('parry',/\b(?:block and parry|dodge and parry|parry|deflect|reflect|counter|block|time (?:your )?(?:blocks?|dodges?|parries))\b/gi)
act('reply',/\b(?:dodge|parry|evade|deflect|block|sidestep)\b[^,;:]{0,24}?(?:,? (?:and |then |to |before |and then |or )+)(?:counter[- ]?attack|strike back|counter|retaliate|hit back|fight back|return fire|riposte|counterstrike)\b/gi)
act('slip','sneak past|slip past|creep past|sneak by|stay out of|avoid|evade|hide from|sneak around|move past','detection|guards?|watchful eyes|line of sight|sight|surveillance|patrols?|spotlights?|security cameras?|searchlights?|sentries|enemies')
act('shade',/\b(?:hide|stay hidden|conceal yourself|lurk|take cover) (?:inside |in |within |among |under )(?:the |dark |deep |surrounding )*(?:shadows?|darkness)\b/gi)
act('foot','navigate|traverse|walk through|find your way (?:through|across|around|out of)|make your way (?:through|across|around|out of)|trek through|wander through|weave through|find (?:a|the) path through|hike through|cross|escape from','mazes?|labyrinths?|mountains?|forests?|wilderness|caves?|paths?|terrain|landscapes?|obstacles?|corridors?|passages?|woods|hills|jungles?|trails?|dungeons?|valleys?|swamps?|environments?|caverns?')
act('supply','balance|conserve|manage|monitor|ration|replenish|restore|keep an eye on','energy|stamina|supplies|food|endurance|provisions')
act('hop',/\b(?:leap|jump|bounce|hop|spring) (?:from (?:one )?platform to (?:another|platform)|(?:across|between|over|onto|on|from|through) (?:the |floating |moving |various |dangerous |different |challenging |deadly |treacherous |wide |large |high |spinning )*(?:platforms?|gaps?|pits?|obstacles?|chasms?|traps?|hazards?|ledges?|barriers?))\b/gi)
act('peek','find|look for|identify|spot|locate|discover|search for','hidden (?:objects?|items?|animals?|details|symbols?|cats?|creatures?|characters?)|camouflaged (?:animals?|creatures?)')
act('trace','piece together|follow|look for|search for|investigate|seek|uncover|discover|gather|view|collect|read|check|study|interpret|combine|put together|find|examine|inspect|analy[sz]e|use|connect|compare|search|decipher|link|piece|assemble|review|search for|deduce from|match|hunt for','clues?|evidence|leads|testimon(?:y|ies)|footprints?|proof|witness statements?|suspects?')
act('decision','choose|decide|make|shape|select|pick|influence|change|determine|choose between|respond to|affect|alter|control','choices?|decisions?|dialog(?:ue)? options?|conversation options?|dialogue choices?|responses?|answers?|ending|outcome|fate|destiny|course|story|narrative|future|path|characters?')
act('help',/\b(?:choose|decide|pick|determine) (?:which (?:characters?|side|friends?|people|companions?|person) |who(?:m)? |who you (?:want |wish )?)(?:to |will )?(?:help|save|support|trust|protect|befriend|side with|rescue)\b/gi)
// 所有格主语与关系从句。只接明确归属玩家的选择及对应的人物或情节后果。
act('because',/\b(?:different |unique |multiple |alternative |alternate |varied )?(?:endings?|story branches|branching storylines?|outcomes? of the story|story paths|story routes|conclusions?)\s*,?\s+(?:are |will be |can be |is |vary |change |changes |varies )?(?:based on|according to|defined by|decided by|depend(?:ing|s)? on|determined by|shaped by|influenced by|affected by) (?:your (?:own |dialogue )?(?:choices?|decisions?)|(?:the )?(?:choices?|decisions?) (?:that )?(?:you|players?) make)\b/gi)
act('outcome',/\b(?:shape|decide|alter|affect|determine|influence|change|guide|steer|define|control) (?:the |your |a |very |course of |outcome of |ending of |direction of |fate of )*(?:story|narrative|plot|ending|future|relationships?|destiny|fates?)\b.{0,36}\b(?:decisions?|choices?|answers?|actions?)\b/gi)
act('own',/\b(?:your (?:own |dialogue |personal |every |in[- ]game |individual |moral )?(?:actions?|choices?|decisions?|responses?|answers?|words)|(?:the |every |each |all )?(?:choices?|decisions?|responses?|actions?) (?:that |which )?(?:you|the player|players) (?:will |can |must |have to )?(?:make|take|pick|choose|select)|(?:each|every) (?:of )?your (?:choices|decisions))\b/gi)
act('push','push|slide|move|pull|shift','crates?|boxes|box|blocks?|boulders?|cubes?|stones?')
act('lever','step on|activate|flip|trigger|press|pull|toggle|stand on|use|hit','buttons?|levers?|switches|switch|pressure plates?|floor panels?')
act('rotate','rotate|turn|twist|spin','pieces?|tiles?|blocks?|pipes?|mirrors?|connectors?|panels?')
act('zone','capture|take control of|occupy|conquer|expand|claim|seize|gain control of|fight for|take over','territor(?:y|ies)|territorial control|control points?|land|regions?|zones?|tiles?|areas?|districts?|outposts?|sectors?|provinces?')
act('tile','move|position|deploy|reposition|maneuver|manoeuvre','units?|forces|troops|characters?|pieces?|soldiers?|heroes|pawns?')
act('tower','place|position|set up|build|construct|deploy','towers?|turrets?|fortifications?|defen[sc]es|barricades?|defen[sc]ive structures?')
act('home','construct|design|place|create|build|rebuild|expand|set up|establish|lay out|plan|grow|upgrade|develop|decorate|customi[sz]e|organize|furnish|arrange|shape|put up|renovate|restore|start|repair|make|manage|improve|run|cultivate|transform|place down|add|plant|buy',home+'|villages?|cities|towns?|townships?|settlements?|coloni(?:es|al)|city|metropolis|bases?|base of operations|outposts?|headquarters|buildings?|neighbou?rhoods?|structures?|furniture|decorations?|gardens?|parks?|trees?|flowers|furnishings?|objects?|props|yards?|plants|facilities|workshops?|districts?|factories')
act('buy','purchase|buy|restock|acquire|order|import|stock up on',goods)
act('sale','sell|export|trade|offer|deliver|supply|sell off|buy and sell|buy or sell|buy, sell and trade|produce and sell|craft and sell|create and sell|grow and sell|make and sell',goods)
act('price','adjust|set|control|manage|determine|change|decide|decide on|choose|calculate|negotiate|fix','prices?|pricing|rates?|selling prices?|price tags?')
act('store','sell to|serve|satisfy|provide|cater to|feed|help|sell|supply|prepare for|fulfi(?:l|ll)|fill|meet|deliver|process|handle|complete|take|prepare','customer orders?|customer requests?|customers?|clients?|patrons?|guests?|orders?')
act('cook','bake|brew|prepare|serve|make|cook|cook up|create|mix|roast','meals?|dishes|food|cakes?|drinks?|coffee|bread|pizzas?|desserts?|burgers?|recipes?|teas?|soups?|dinners?|pastries|snacks?|smoothies|juices?')
act('gather','harvest|gather|pick|collect|chop|mine|grow and harvest|plant and harvest|cut down|scavenge for|hunt for|extract|farm','crops?|fruit|vegetables|plants?|wheat|grain|produce|berries|trees|apples?|'+resource)
act('process','craft|make|manufacture|produce|create|forge|assemble|build|cook|brew|process|turn|refine|transform|convert|upgrade|combine|use','tools?|supplies|products?|items?|goods?|equipment|food|gear|components?|materials?|resources?|ingredients?|furniture|machines?|machines|'+resource)
act('machine','upgrade|improve|automate|expand|modernize|optimize|increase|boost','assembly lines?|production lines?|production|factories|workshops?|machines?|buildings?|equipment|generators?|output|farms?|factories|production facilities|production chains?|factory')
act('barter','trade|exchange|swap|barter|offer','resources?|goods|supplies|items?|food|materials?|products?|tools?')
act('deck','add|swap|replace|remove|choose|draw|pick|draft|select|mix|play|combine|chain|use|upgrade|unlock|collect|discard|acquire|earn','cards?|card combinations?|card combos?')
act('fuse','fuse|merge|combine|join','items?|objects?|tiles?|pieces?|creatures?|fruits?|blocks?|two of the same')
act('beat','tap|press|click|hit|move|time|match','notes?|keys?|buttons?|beats?|rhythm|inputs?|taps?|actions?')

const multiplayer=/\b(?:online|multiplayer|co[- ]?op|pvp|pve|real players?|with (?:your )?friends?|other players?|teammates? online|guild|clan|clubs?|discord|matchmaking|play together|social media|community|against other players|party with|team up|cross[- ]?play|cooperative|friends?|players? online|online play|other people)\b/i
const gear=/\b(?:gear|tools?|ships?|vehicles?|bikes?|cars?|trucks?|aircraft|jets?|pilots?|machines?|equipment|weapons?|guns?|armor|armour|account|profiles?|battle pass|achievements?|season|cosmetics?|leaderboard|ranks?|ships?|items?)\b/i
const character=/\b(?:companions?|skills? tree|skill points?|xp|characters?|hero(?:es)?|mages?|team|party|role[- ]playing|rpg|talents?|classes?|combat|dungeons?|passives?|enemies|spells?|magic|adventurers?|warriors?|abilities|stats|level up|powers?|experience points?|allies|monsters?)\b/i
const progress=/\b(?:levell?ing (?:up|your)|levels? up|progress(?:ion)?|levell?ing|xp|experience points?|gain(?:ing)? experience|earn(?:ing)? experience|as you (?:grow stronger|advance|play)|skill points?|skill trees?|talent points?)\b/i
const people=/\b(?:heroes|companions?|teammates?|fighters?|characters?|adventurers?|allies|party members?|agents?|units?|champions?|monsters?|creatures?|survivors?|mercenaries|members?|recruits?|specialists?)\b/i
const teams=/\b(?:team|party|squad|line[- ]?up|roster|formation|crew|members?|companions?|teammates?|allies)\b/i
const staff=/\b(?:customers?|business|employees?|shop|staff|wages?|salar(?:y|ies)|chefs?|payroll|cooks?|workers?|hiring)\b/i
const ability=/\b(?:abilities|ability|perks?|spells?|passive skills?|talents?|skills?|skill points?|stats|attributes?|powers?)\b/i
const tangible=/\b(?:business|markets?|profit|customers?|shops?|trade|stores?|money|prices?|merchant|gold|income|sales|trading|shops?|products?|vendors?|cash|clients?|stall|profit|selling|retail)\b/i
const craft=/\b(?:make|craft|produce|process|forge|manufacture|assemble|refine|transform|convert|brew|cook|turn)\b/i

// 每个输出必须能从句内的对应谓词和宾语直接读出。依赖多步动作时检查同一主体、同一句，
// 只为该句保留坐标。不因同一段落还有另一个题材词就生成新玩法。
function select(frame,frames,s){
  const {id,verb,end}=frame
  const a=s.slice(verb,end),tail=s.slice(end,end+100)
  const any=rx=>rx.test(s)
  const hit=rx=>rx.test(a)
  const next=rx=>rx.test(tail)
  const companion=(type)=>frames.find(f=>f.id===type&&f!==frame&&Math.abs(f.verb-verb)<=145)
  const other=type=>!!companion(type)
  switch(id){
    case 'allocation':return 'spend'
    case 'spend':
      if(!any(/\b(?:account|scores?|badges?|cosmetics?|gear|weapons?|items?|leaderboards?|vehicles?)\b/i)&&
        any(/\b(?:skills?|attributes?|stats?|abilities|character|perk|talents?|powers?|strength|passive|spells?|skill tree)\b/i))return 'spend'
      break
    case 'skill':
      if(any(/\b(?:test|hone|prove|refine|demonstrate|real[- ]life|real world|practice|train your|your own skills|players?['’] skills|social|language|management|problem[- ]solving|soft skills|personal|keyboard|sports|practice makes|driving|typing|motor|ability to|communication|cooking|drawing|account|leaderboard|profile)\b/i))break
      if(!hit(/^(?:unlock|obtain|acquire|learn|gain|upgrade|level up|enhance|invest in|increase|boost|earn|get access)/i))break
      if(any(gear)&&!any(/\b(?:characters?|heroes|companions?|xp|level up|skill points?)\b/i))break
      if(!any(character)||!hit(ability)||hit(/\bpower$/i)||next(/^ (?:of|from|that|to(?! progress| advance)|by wearing|by equipping|through equipment|for (?:a|your|the) (?:vehicle|ship|tool))/i))break
      if(any(progress)&&!any(gear)&&!next(/^.{0,52}\b(?:to|in order to|so (?:that )?you can|let(?:s|ting)? you) (?:progress|advance|level up|go further|reach)\b/i)&&!next(/^ (?:by (?:equipping|using|selecting|finding)|for (?:a|your|the) (?:ship|gear|blade|tool))/i))return 'earnSkill'
      if(hit(/\b(?:new |special |passive |active |additional |powerful |magic |magical |upgrade |unlock |spells?|perks?|stats|powers?|talents?)\b/i))return 'newSkill'
      break
    case 'practice':
      if(any(/\b(?:equipment|relics?|power-ups?|upgrade items?|enhancements?|level design|account|online|sports?|soccer|football|race|academy|account|player level|marketplace|trophy)\b/i)||next(/^ (?:appearance|skins?|outfits?|looks?|creation|builder|design)/i))break
      if(hit(/^(?:train|raise|level|upgrade|improve|develop|evolve|power up|strengthen)/i)&&hit(/\b(?:heroes|companions?|allies|monsters?|teammates?|team|party|members?|characters|creatures?)\b/i)&&any(ability))return 'practice'
      if(hit(/^(?:level|upgrade|improve|strengthen|develop|power up)/i)&&any(ability)&&!any(/\b(?:appearance|customi[sz]ation options|boosters?)\b/i))return 'grow'
      if(hit(/^(?:level (?:up )?|upgrade ).*\b(?:heroes|characters?|companions?|champions?)$/i))return 'grow'
      break
    case 'level':
      if(any(character)&&any(ability)&&any(/\b(?:skills?|characters?|spells?|abilities|talents?|perks?|companions?|heroes|hero|attributes?)\b/i)&&!any(gear)&&!any(/\b(?:account|pass|room|city|farm|business|factory|shop|buildings?|player rank)\b/i)&&!next(/^ (?:a|your|the) (?!hero|character|party|abilities|skills|companion)/i))return 'grow'
      break
    case 'build':
      if(any(multiplayer)||any(staff)||any(/\b(?:people|lobby|play with|up to \d+ players|your buddies)\b/i)||next(/^ (?:up|with (?:friends|people)|of players|and join)/i))break
      if(!hit(/^(?:manage|plan|shape|create|customi)/i)&&(any(people)||other('invite')||any(/\b(?:pets|roster)\b/i)))return 'compose'
      if(!hit(/^(?:manage|plan|shape|customi)/i)&&hit(/\b(?:party|squad|team)\b/i)&&any(/\b(?:recruit|synergies|line[- ]?up|members?)\b/i))return 'compose'
      break
    case 'chooseTeam':
      if(any(multiplayer)||any(/\b(?:people|online|lobby|play with)\b/i)||!hit(/\b(?:band|group|team|party|roster|squad|crew) of\b/i)||hit(/\b(?:army|cast) of\b/i))break
      return 'compose'
    case 'invite':
      if(any(multiplayer)||hit(/^(?:befriend|train|tame|join|collect|summon|unlock)/i)||any(/\b(?:appearance|cosmetic|multiplayer lobby|roster of players|choose your avatar|online players|account)\b/i))break
      if(hit(/^(?:recruit|hire|enlist|assemble)/i)&&hit(/\b(?:allies|companions?|characters?|adventurers?|members?|heroes|fighters?|mercenaries|agents?)\b/i))return any(teams)&&any(/\b(?:party|team|squad|join|roster|different|unique|abilities|skills?|members?)\b/i)?'roster':'invite'
      if(hit(/^(?:choose|select|pick|add)/i)&&any(teams)&&next(/^ (?:to|for|into|from|who|that|with|in)/i)&&!any(/\b(?:select a character|choose your character|one of)\b/i))return 'roster'
      break
    case 'staff':
      if(hit(/^(?:hire|recruit|employ|select)/i)&&!any(multiplayer)&&any(staff)&&any(/\b(?:teams?|specialti?es|abilities|talents?|skills?|qualifications?|traits?|specializations?|candidates?|roles?|line[- ]up)\b/i))return 'appoint'
      break
    case 'swap':
      if(any(teams)&&!any(multiplayer)&&!any(/\b(?:views?|perspectives?|story|campaign|controls?)\b/i))return 'swap'
      break
    case 'job':
      if(hit(/^(?:take|undertake) (?:on )?(?:an? |the |your )?(?:quest|job)\b/i))break
      if(hit(/\b(?:quests?|contracts?|jobs|bounties|commissions?|requests?)\b/i)&&!any(/\b(?:additional|programming|purchase|optional|debug|employment|roles?|career|story missions)\b/i))return 'contract'
      break
    case 'evade':
      if(hit(/\b(?:fire|traps?|hazards?|obstacles?|guards?|dangers?)\b/i)||any(/\b(?:vehicle|car|jump over|stealth|invisibility|surveillance|steer|flight|fly|ship|pilot|driving|turn[- ]based|cards?|dice|chance to|statistic|traffic)\b/i))break
      if(hit(/^(?:dodge|evade|sidestep|outrun|dash|run|flee|weave|roll)/i)&&hit(/\b(?:hordes?|waves?|swarms?)\b/i))return 'swarm'
      if(hit(/^(?:outrun|run|flee|dash|weave|evade)/i)&&hit(/\b(?:monsters?|foes?|enemies|chasers?|hunters?|pursuers?|creatures?|zombies?)\b/i))return 'flee'
      if(hit(/^(?:dodge|evade|sidestep|roll|weave)/i)&&hit(/attacks?|foes?|blows?|projectiles?|bullets?|strikes?|enemies/i))return 'evade'
      break
    case 'react':
      if(hit(/\b(?:parry|block|deflect)\b/i)&&!any(/\b(?:turn[- ]based|chance|probability|automatic|cards?|dice|boss|they|your enemies can)\b/i))return 'return'
      break
    case 'sequence':
      if(!hit(/\b(?:attack|attacks|parry|strike|blow|enemy|strikes|enemies|dodge and counter)\b/i)||!hit(/\b(?:counter[- ]?attack|strike back|counter|retaliate|riposte|counterstrike)\b/i))break
      if(/\b(?:or|their|enemies can|enemy can|while|but|they|boss|avoid a counter|avoid the counter)\b/i.test(a))break
      if(!/\b(?:then|and|to|before|land|into|launch|unleash|perform|follow)\b/i.test(a))break
      if(!any(/\b(?:turn[- ]based|automatic|cards?|dice|commands?|armies|strategy|defense chance)\b/i))return 'reply'
      break
    case 'reply':
      if(!any(/\b(?:turn[- ]based|automatic|cards?|dice|commands?|armies|strategy)\b/i))return 'reply'
      break
    case 'parry':
      if(!hit(/parr|deflect|reflect/i)||any(/\b(?:reflections?|thoughts?|consider|turn[- ]based|shield stats|dice|card|light|laser beam puzzle|reflect on|mirror|percentage|probability|automatic|turns|odds)\b/i))break
      if(any(/\b(?:precise|perfect|timing|well[- ]timed|right moment|last (?:second|moment)|carefully timed|time your|exact moment)\b/i))return 'return'
      if(hit(/parry/i)||next(/^ (?:incoming |enemy |their )?(?:attacks|blows|projectiles|strikes|hits)/i))return 'stop'
      break
    case 'slip':
      if(hit(/\benemies\b/i)&&!hit(/sneak|slip|creep/i))break
      if(!any(/\b(?:traffic|pilot|vehicle|ship|shipments|driving|detectors?|train station|taxes)\b/i))return 'slip'
      break
    case 'shade':return 'shade'
    case 'foot':
      if(any(/\b(?:cars?|ships?|submarines?|vehicles?|pilots?|ride|bike|flying|flight|drive|bike|navigate (?:a |the )?(?:complex|intricate|political)|figurative|politics|relationships?|diplomacy)\b/i))break
      if(hit(/\b(?:mazes?|labyrinths?)\b/i))return 'maze'
      if(hit(/(?:find your way|make your way|hike|trek|weave|walk|navigate)/i)&&any(/\b(?:on foot|walk|trek|stamina|climb|trails?|paths?|obstacles|hike|routes?|slopes?|hiking|detours?|difficult terrain|rough terrain)\b/i)&&!hit(/environments?|landscapes?/i))return 'foot'
      break
    case 'supply':
      if(any(/\b(?:hike|trek|on foot|hiking|journey|walk|climb|crossing|trails?|running|sprint|run|wilderness)\b/i)&&!any(/\b(?:combat|battles?|caravan|ship|fleet|drive|colony|troops?|strategy)\b/i))return 'supply'
      break
    case 'hop':return hit(/platforms?|ledges?/i)?'hop':'leap'
    case 'peek':
      if(hit(/hidden|camouflaged/i)&&!any(/\b(?:secrets?|bonus|rewards?|loot|gems?|treasures?)\b/i))return 'seek'
      break
    case 'trace':
      if(hit(/suspects?|footprints?|leads?|proof/i)||any(/\b(?:lead your|trails? to loot|leads? to|proof of|false leads? to)\b/i))break
      if(hit(/^(?:piece together|interpret|combine|put together|analy[sz]e|connect|link|match|compare|deduce|decipher|use)/i)||next(/.{0,42}\b(?:solve|deduce|piece together|determine|reconstruct|figure out|prove|identify|find out)\b/i))return 'infer'
      if(hit(/clues?|evidence|testimon/i))return 'trace'
      break
    case 'help':return 'help'
    case 'because':return 'fork'
    case 'outcome':
      if(hit(/\b(?:through|with|by|via|your)\b/i)&&hit(/\b(?:story|ending|plot|narrative|destiny|fates?)\b/i)&&hit(/\b(?:choices?|decisions?)\b/i))return 'fork'
      break
    case 'own':
    case 'decision':{
      if(id==='decision'&&hit(/^(?:choose|pick|select)/i)&&!any(/\b(?:language|literacy|english|quiz|tests?|speaker|listening|training|spelling|exam|learn)\b/i)&&hit(/dialog(?:ue)? options?|conversation options?|responses?|answers?/i)&&any(/\b(?:dialogue|dialog|conversation|talk|speaker|chat)\b/i))return 'replyText'
      if(id==='decision'&&!hit(/choices?|decisions?/i))break
      if(next(/^.{0,42}\b(?:parts?|details?|fragments?|portion|appearance|background|color|flavor|description) of (?:the |your )?(?:story|plot|narrative)\b/i))break
      if(id==='own'&&hit(/\b(?:actions?|words)\b/i)&&!next(/.{0,62}\b(?:ending|story|relationships?|plot|narrative|trust|friendship)\b/i))break
      if(id==='decision'&&hit(/^(?:select|pick|choose|make)/i)&&next(/^(?:,| and| in| to| then| so| that| which| will| the| can| help| you| get| reach| lead| trigger| different| affect| unlock| your| own| change| one| of| several| multiple){1,10} endings?\b/i))return 'fork'
      if(!next(/^(?:,? (?:that|which|you make|directly|will|can|may|also|even|have|a|an|real|major|great|profound|lasting|strong|significant|on|to)){0,7} (?:impact|influence|affect|shape|alter|change|determine|define|decide|lead to|result in|effect|consequences?|dictate|unlock|steer|guide|mold|control|drive|has|has an impact)\w*\b/i))break
      if(next(/^.{0,65}\b(?:relationships?|friendships?|bonds?|trust|affection)\b/i))return 'bond'
      if(next(/^.{0,65}\b(?:endings?|story|storyline|plot|narrative|fates?|destin(?:y|ies)|conclusion|story arc|outcome of the story|lives of|how the story)\b/i)&&!any(/\b(?:outcome of (?:each|the) battle|multiplayer|story of your|history of your|political|empire|civilization)\b/i))return 'fork'
      break
    }
    case 'push':if(next(/^.{0,47}\b(?:goals?|spots?|into place|targets?|positions?|locations?|switches|tiles?|plates?|squares?|sokoban)\b/i))return 'push';break
    case 'lever':if(next(/^.{0,45}\b(?:open|unlock|door|passage|bridge|gates?|access|paths?|routes?)\b/i))return 'open';break
    case 'rotate':if(next(/^.{0,55}\b(?:connect|path|line|light|flow|beam|power|route|electricity)\b/i))return 'connect';break
    case 'zone':if(!any(multiplayer)&&hit(/territor|provinces|sectors|tiles|land|control points/i))return 'zone';break
    case 'tile':if(any(/\b(?:board|squares?|hex(?:es)?|hexagonal|tiles?|grid|cells?)\b/i))return 'tile';break
    case 'tower':if(hit(/towers?|turrets?|barricades?/i)&&any(/\b(?:waves?|enemies|attacks?|invasion|strategic|invaders?|defend|hordes?|tower defense|attackers?|paths?|routes?)\b/i))return 'tower';break
    case 'home':{
      if(any(/\b(?:board game|roulette|auction|dice|example|showcase|demonstrat\w*|benchmark|virtual reality lobby|players? build|base game|database|card base|social media|steam|deck|online profile|home page|home town|home planet|sentences?|backstory|starter pack|base stats?|player base|tree house of|home screen|home run|spaceships?|ships?|moving base)\b/i))break
      if(hit(/^(?:place|arrange|decorate|furnish|organize|set up|add|design|customi[sz]e)/i)&&hit(/furniture|decorations|furnishings|props|interiors/i)&&any(/\b(?:room|home|house|interior|furniture|apartment|bedroom|indoor|cabin)\b/i))return 'furnish'
      if(hit(/^(?:decorate|furnish|renovate|customi[sz]e)/i)&&hit(/\b(?:house|home|room|apartment|cabin|interior|villa|mansion|cottage)\b/i))return any(/\b(?:furniture|furnishings|decorations|objects|interior|props)\b/i)?'furnish':'decorate'
      if(hit(/^(?:build|construct|expand|design|place|create|establish|plan|rebuild|develop)\b/i)){
        if(hit(/^develop /i)&&!any(/\b(?:construction|houses|buildings|roads|districts|residential|build)\b/i))break
        if(hit(/\b(?:town|settlement|village|city|cities|neighbou?rhood|metropolis|towns|villages|settlements)\b/i))return any(/\b(?:parks?|housing|residential|homes?|houses|districts?|streets?|roads?|residences?|public facilities)\b/i)?'plan':'town'
        if(hit(/\b(?:house|houses|cottage|cabin|home|homes|farmhouse|residence|shelter)\b/i)&&!next(/^ (?:for (?:a |the )?(?:pet|cat|dog|bird)|away|world|page|cards?|theater|team)/i))return any(/\b(?:trees|garden|pond|flowers|parks?)\b/i)?'green':'house'
        if(hit(/\b(?:bases?|outposts?|workshops?|facilities)\b/i)&&!next(/^ (?:of|for a|skills?|game|stats)/i))return 'base'
      }
      if(hit(/^(?:place|plant|arrange|build|lay out|design)/i)&&hit(/plants?|gardens?|flowers?|trees|parks?/i)&&any(/\b(?:town|village|house|neighbou?rhood|city|cottages?|buildings?|homes?)\b/i))return 'green'
      break
    }
    case 'price':if(!any(/\b(?:stock prices?|stock market|fuel|airline|aircraft|housing|rental|tenants?|landlord|hotel|passengers|routes?|stocks|booking|plane|shipping|tickets?|fare|auction|gas|electricity|rent|interest|fares?|taxes?|shares?)\b/i)&&hit(/price/i)&&any(/\b(?:goods|customers?|sell|selling|shelves|store|product|products|items|shop|business|retail|merchandise|wares|market)\b/i))return 'quote';break
    case 'sale':
      if(hit(/^(?:trade|offer|deliver|supply)/i)||!any(tangible)&&!hit(/sell/i)||any(/\b(?:players?|friends?|cryptocurrency|coins for|cash shop|steam|platform|online|real[- ]world|trading cards?|stock exchange|real money)\b/i))break
      if(any(/\b(?:fluctuating|prices? (?:rise|change|drop|fall)|good price|best price|price fluctuations?|market prices?|right time|supply and demand)\b/i))return 'market'
      if(hit(/buy (?:and|or) sell/i)||other('buy'))return 'exchange'
      if(any(/\b(?:customers?|clients?|patrons?|guests?)\b/i))return 'vendor'
      if(hit(/sell/i))return 'goods'
      break
    case 'store':
      if(hit(/(?:fill|fulfill?|complete|process|take|handle|deliver|prepare) .*(?:orders?|requests?)/i)&&any(/\b(?:customers?|clients?|restaurant|bakery|kitchen|shop|deliveries|diner|cafeteria|cafe|bar|pub|produce|food|merchandise)\b/i)&&!any(/\b(?:military|commands?|direct orders?|take orders? from|online|pre[- ]?orders?)\b/i))return 'fulfil'
      if(!hit(/customers?|clients?|guests?|patrons?/i))break
      if(other('cook')||any(/\b(?:dishes|meals|recipes|food|cooking|kitchen|coffee|cafe|restaurant|cakes?|pastries|bread|drinks)\b/i)&&hit(/^(?:feed|serve|prepare)/i))return 'cook'
      if(hit(/sell/i)||other('sale'))return 'vendor'
      break
    case 'cook':
      if(hit(/^serve/i)&&any(/\b(?:guests?|customers?|clients?|patrons?)\b/i)||other('store'))return 'cook'
      break
    case 'gather':
      if(hit(/^(?:harvest|pick|collect|grow and harvest|plant and harvest|gather)/i)&&hit(/crops?|fruits?|vegetables|wheat|berries|apples?/i))return 'gather'
      if(other('process')&&craft.test(s.slice(companion('process').verb,companion('process').end)))return 'process'
      break
    case 'process':
      if(hit(/^(?:turn|convert|transform|refine|process)/i)&&next(/^ (?:into|to) .{0,28}\b(?:goods|products|food|wares|meals|items|juice|dishes|potions)\b/i))return 'produce'
      break
    case 'machine':
      if(hit(/^(?:upgrade|improve|automate|expand|optimize|modernize)/i)&&any(/\b(?:higher|increase|boost|more|improve|enhance|maximize|greater)\b.{0,24}\b(?:production|output|productivity|profit|income|efficiency|production speed)\b/i)&&!any(/\b(?:vehicles?|weapons?|powerful attacks|combat|defense|attack speed|equipment slots?)\b/i))return 'machines'
      break
    case 'barter':
      if(next(/^ (?:for|with [^,]{0,12} for) (?:other |new |more |rare |different |better |valuable |essential )?(?:goods|items|resources|food|tools|supplies|materials)\b/i)&&!any(multiplayer))return 'barter'
      break
    case 'deck':
      if(hit(/^(?:add|swap|replace|remove|choose|pick|draft|collect|select|acquire)/i)&&next(/^.{0,20}\b(?:to|from|in|into|for) (?:a|the|your) deck\b/i))return 'alter'
      if(hit(/^(?:play|combine|chain|mix)/i)&&any(/\b(?:combos?|chains?|combinations?|sequence|specific order|play order|order you play|synergies)\b/i))return 'hand'
      break
    case 'fuse':if(any(/\b(?:identical|same|matching)\b/i)&&next(/^.{0,42}\b(?:higher|level up|evolve|upgrade|better|stronger|new)\b/i))return 'fuse';break
    case 'beat':if(hit(/^(?:hit|press|tap|click)/i)&&any(/\b(?:to the beat|in time|to the rhythm|rhythm|music|beat of)\b/i))return 'beat'
  }
}

export function english(source){
  const hits=[]
  for(const sentence of sentences(source)){
    const {value,at}=sentence
    const frames=[]
    for(const [id,re] of definitions){
      for(const m of value.matchAll(re)){
        const proof=witness(sentence,m,id==='own'||id==='because')
        if(proof)frames.push({id,...proof})
      }
    }
    for(const frame of frames){
      const code=select(frame,frames,value)
      if(!code)continue
      const begin=at+value.length-value.trimStart().length
      const size=at+value.trimEnd().length-begin
      // 保留句内支撑“为何做、给谁做”的范围，过长句宁可不取。
      if(size<=320)hits.push({code,field:'store',at:begin,size,agent:frame.agent,actionAt:at+frame.verb,actionSize:frame.end-frame.verb})
    }
  }
  return hits
}
