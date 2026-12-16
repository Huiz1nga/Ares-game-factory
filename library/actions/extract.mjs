import {rules} from './routes.mjs'
import {words} from './english.mjs'
import {phrases} from './chinese.mjs'

// 截取当前语句，不把上个小标题或下一句的玩家主语借给当前动作。
const clamp=(s,a,b)=>s.slice(Math.max(0,a),b)
function context(source,at,size,zh){
  const split=zh?/[。！？；\n]/:/[.!?;\n]/
  const left=clamp(source,at-480,at).split(split).at(-1)
  const right=source.slice(at+size,at+size+280).split(split)[0]
  const hit=source.slice(at,at+size)
  return {left,right,hit,line:left+hit+right}
}
const passive=/\b(?:don['’]t|not|can['’]t|cannot|no|non[- ]|never|couldn['’]t|doesn['’]t|won['’]t|isn['’]t|aren['’]t|didn['’]t|without|unable|impossible|lack(?:s|ing)?|instead of|rather than|forget|unavailable|removed|disabled|no longer|refuse|forbidden|except|unlike|used to|wish|hope|would like|coming soon|upcoming|previously|future|avoid having to|planned|eventually add|stop|prevent|failed to)\b/i
const aside=/\b(?:optional|side[- ]?(?:quest|mission|activity|story|mode|game)s?|mini[- ]?games?|dlc|bonus (?:mode|level|content|game)|add[- ]on|sequel|previous games?|other (?:game|title)s?|expansion pack|trailers?|soundtrack|tutorials?|in development|coming updates?|roadmap|wishlist|designed by|mods?|workshop support|developer|season pass|demo only|concept art|not included|cutscenes?|patch notes|stretch goal|upcoming updates?|in the future|optional activity|playtested|planned features?|spin[- ]off|merchandise|merch store)\b/i
const third=/\b(?:opponents?|npcs?|guards?|adversar(?:y|ies)|boss(?:es)?|ai|bots?|friends?|enemies|enemy|villagers?|workers?|players? other than you|companions?|rivals?|allies|citizens?|foes?|teammates?|crew|monsters?|assistants?|computer|staff|employees?|pilots?|automat(?:ed|ically)|the game|he|she|they|that|who|which|we|developers?|autopilot|spectators?)\s+(?:(?:can|must|may|might|will|shall|also|even|sometimes|always|often|to|help you|automatically|then|themselves|easily|freely|now|only|randomly)\s+){0,4}$/i
const actor=/\b(?:you(?:['’]ll|['’]re (?:free|able) to)?|players?|the player|players? (?:are able|have|need|get|are free) to|lets? you|allows? you to|enables? you to|challenge[s]? you to|asks? you to|encourages? you to|tasks? you (?:with|to)|your (?:mission|job|task|goal|objective|challenge|duty) is to)\s+(?:(?:can|could|may|must|will|should|shall|need to|have to|are able to|are free to|get to|want to|decide to|choose to|learn to|be able to|be required to|be tasked to|try to|have the ability to|have the opportunity to|have the option to|have the freedom to|have the chance to|are tasked to|are expected to|also|even|then|strategically|actually|eventually|freely|actively|constantly|personally|carefully|directly|quickly|easily|either|now|only|first|finally|both|manually|simply|always|further|start to|still)\s+){0,5}$/i
const ownChoice=/^(?:your (?:choices|decisions)|(?:(?:each|every|the) )?(?:choice|decision)s? you make)\b/i
const command=/^(?:accept|activate|advance|adventure|allocate|analyze|answer|arm|arrange|assemble|assign|attack|avoid|balance|battle|be|become|begin|befriend|blend|block|boost|breed|bring|build|buy|capture|change|chase|choose|chop|claim|clean|clear|click|climb|collect|combine|command|complete|connect|conquer|construct|control|cook|craft|create|cultivate|customize|cut|dash|decide|defeat|defend|deliver|deploy|design|destroy|develop|dig|discover|dive|do|dodge|draft|draw|drive|earn|eat|embark|enjoy|equip|escape|establish|evade|evolve|expand|experience|experiment|explore|face|farm|fight|fill|find|fish|flee|fly|focus|forge|form|gather|get|give|go|grow|guide|handle|harvest|help|hide|hire|hit|hold|hunt|improve|interact|invest|join|jump|keep|lead|learn|level|live|look|make|manage|master|meet|mine|mix|move|navigate|open|optimize|organize|parry|pick|place|plan|plant|play|prepare|produce|protect|race|raise|reach|rebuild|recruit|research|ride|roll|run|save|scavenge|search|secure|select|sell|send|set|shape|show|solve|start|step|strategize|summon|survive|switch|take|test|time|trade|train|travel|traverse|turn|uncover|unlock|upgrade|use|visit|walk|win|work)\b/i
const trim=s=>s.trimStart().replace(/^(?:[-–—•*|★✓>■⚡·▪◆▶🔹🛠️⚔️🎮🎯🌟✦#\s]|\d+[)])+/u,'')
function active(left,hit){
  if(/\b(?:watch|spectate|see|either|complain|pretend|pretending|let|tell|force|ask|ask about|allow|train|teach|pay|order|send|assign|hire|your allies|your rivals|the antagonist|ai[- ]controlled|non[- ]player|a computer|auto[- ]pilot|another player|npcs?|my character|can they|he can|she can|they can)\b[^;:.!?]{0,55}$/i.test(left)&&!/^\s*(?:you |players? )?(?:watch|see) how$/i.test(left.trim()))return false
  if(ownChoice.test(hit))return true
  if(/\b(?:they|she|he|enemies|enemy|crew|allies|rivals?|opponents?|ai|staff|boss(?:es)?|minions|creatures|people|citizens|teams?|characters?|goblins|monsters|npcs?|your friends?|other players?|teammates?|workers?)\s*[:,—-]\s*$/i.test(left))return false
  if(third.test(left)||/\b(?:if|whether|unless|why|when|watch|other players|let|make|have|tell|help|allow|order|send|teach|ask)\s+(?:(?:the|a|your|other|npc|our|these|my|enemy) )?(?:players?|friends?|workers?|citizens|companions|villagers|employees|characters?|crew|opponents?|allies|soldiers|team|staff|ai|them)(?: to)?\s+$/i.test(left))return false
  if(actor.test(left))return true
  const pre=trim(left.split(/[:|•■▶]/).at(-1)).replace(/^(?:(?:now|first|then|strategically|carefully|quickly|simply|manually|also|freely|actively|further|finally|constantly|directly|and|or|next|even|gradually|just)[, ]+){1,3}/i,'')
  if(!pre)return true
  if(/^(?:in |during |as |after |once |to |for |at |when |from |on |if |with |before |through |by |using |under |outside |along |between )[^,]{3,58}, $/i.test(pre)&&/^[a-z]/.test(hit)&&!/automatic|spectator|other players?|enemy|companion|workers?|online|previous|developers?|assistants?|guided|sequel/i.test(pre))return true
  if(/^(?:[A-Z][\w’-]* ){1,4}$/.test(pre)&&/^[A-Z]/.test(hit)&&!/\b(?:The|Your|Our|To|And|With|Let|How|Why|Watch|In|When|Of|Can|Will|Not|Choose|Use|On|Make|See|Buy|An|More|No|Play|About|Become|For|By|If|Do|From|Please|Get|This|Learn|Have|Or|Players|Try|Game|Each|These|Enemies|Other)\b/.test(pre))return true
  // 枚举承接前一条已确认的祈使句或玩家主语。遇转折、使役、从句或切换主语则断开。
  if(!/(?:,\s*|\b(?:or|and|then|to|can|will|must|you) )$/i.test(pre))return false
  if(/\b(?:while|unless|as soon as|instead|through|but|have them|whether|they|she|he|it will|its|could you|who|whom|which|where|watch|hire|order|tell|teach|ask|force|train|allow|command|lead|instruct|employ|recruit|let|allowing|help|make them|send|enable|assist|other players|automatically|guards|enemies|villagers|workers|opponents?|the ai|npcs?|teammates|ai|staff|companions|employees|characters|monsters|creatures|bosses|citizens|soldiers|troops|friends|rivals?)\b/i.test(pre))return false
  if(command.test(pre))return true
  return /\b(?:you|players?) (?:can |must |will |may |need to |have to |get to )?[\w-]+/i.test(pre)
}
const chineseNegative=/不(?:再|能|用|可|允许|负责|需要|会|支持|可以|含|是|必|提供|包括|涉及|让|宜|去)|没有|无需|无须|无法|并非|而非|只能看|禁止|未能|未开放|取消|移除|免去|别去|未实现|不用|避免|未提供|无需/
const sideCN=/支线|附加模式|附赠|小游戏|预告|未来加入|即将|即将推出|即将上线|拓展包|扩展包|仅供观赏|旁支|额外活动|番外|原作中|前作|非核心|单独售卖|宣传|剧情过场|可选活动|其他游戏|模拟观战|自动完成|DLC|待加入/i
function actorCN(left){
  const clause=left.split(/[，、：；]/).at(-1).replace(/^然后|^随后|^之后|^接着/,'')
  if(/(?:敌人|怪物|对方|敌军|对手|同伴|助手|队友|电脑|雇员|村民|居民|客人|顾客|自动|首领|人工智能|系统|机器|AI|NPC|让他|教会|其他玩家|官方|他会|她会|他们|它们|旁观|观看|指挥).{0,15}$/i.test(clause))return false
  if(/(?:没法|能否|如何|是否|防止|阻止|交给|替你|帮助|用于|命令|派人|企图|取代|类似|要求对手|希望|看着|让|代替|被|会自己).{0,10}$/.test(clause))return false
  return !clause||/^(?:由你|你|玩家|自己|要|再|并|用|把|先|到|给|还|按|每|在|从|靠|当|沿|通过|可以|只要|需要|并且|选择|不断|亲自|自由|也|一边|为了|带着|利用|跟着|继续|收集|寻找|围绕|根据|逐步|能|一起|可|主动|随时|为|决定|学会|用来|同时|灵活|合理|及时|借|控制|操作|向|接着|开始|直接|快速|反复|尝试|抓住|一路|看准|完成|把握|带领|想要|展开|前往|探索|消耗|反复|挑战|花|前后|去|使用|紧接着)/.test(clause)
}
const car=/\b(?:bus|buses|car|cars|driving|trucks?|motorcycle|motorbike|motor racing|plane|aircraft|vehicles?|racing|pilot|spacecraft|airship|spaceships?|trains?|sail|sailing|yacht|ocean|seas|sea|ship|boats?|football|soccer|skateboard|bikes?|golf|bicycle|race track|rally|wheels?|underwater|diving)\b|载具|赛车|驾驶|开车|车辆|汽车|摩托|舰船|飞船|飞机|飞行|航海|海上|水下|潜水|帆船|骑行|驾驶舱|列车|球场/i
const vaguePath=/\b(?:politics|story|narrative|career|social|choices|business|destiny|success|society|court|elections|finance|sales|council|life|leadership|relationships|intrigue|dialogue|conversation|dating|corruption|mysteries|relationships?|language|music|economy|strategies|league|storyline|management|future|memories|challenges|perils|complexities|problems|crisis|conflicts|puzzles|traffic|industry|time|the ranks|adulthood|market|morality|dilemma|plot|political|of love|labyrinth of|maze of|hordes?|enemies|scores?)\b/i
function clash(code,{line,hit,left,right},zh){
  const engine=rules[code].engine
  if(engine==='jump'&&/\b(?:cross[- ]?(?:play|progression|platform|save)|cloud save|play anywhere|log in|data transfer|devices?|save data|save files?|pc|switch consoles|multiple platforms|operating systems?|campaign progress)\b/i.test(line))return true
  if(code==='merge'&&!/(?:\b(?:two|matching|identical|same|higher|equal|pairs of|more valuable|leveled|stronger|next level)\b|同级|同类|相同)/i.test(line))return true
  if(code==='hidePhoto'&&!/(?:\b(?:zoom|spot|picture|search|scenes?|hidden objects?|inspect|photos?|magnify|observe|locate)\b|隐藏的?物品|隐藏的?物件|藏在)/i.test(line))return true
  if(code==='factory'&&/\b(?:arm[yi]|troops?|vehicles?|cars?|ship|defensive|weapons?|military|war|siege|enemy|soldiers?|fleet|battle|guns?)\b|部队|改造战车|火力|武器/i.test(line))return true
  if(code==='merchant'&&!zh&&/^(?:open|expand|take over|start) /i.test(hit)&&!/\b(?:customers?|sell|manage|goods|supplies|products?|stock|buy|trading|merchant|business|items|wares|serve|shopkeeper|prices?|run your|profits?)\b/i.test(line))return true
  if(code==='merchant'&&/\b(?:shops? in|cosmetics|in-game shops?|gift shops?|microtransactions|online store)\b/i.test(line))return true
  if(code==='path'&&/选择落脚点/.test(hit))return true
  if(code==='claim'&&/\b(?:animals?|offspring|zoological|creatures?|wildlife|race|fps|shooters?|multiplayer|online battles?|team deathmatch)\b|第一人称射击|多人射击|多人对战|团队占点|大型多人在线|载具对战|枪战|射击/i.test(line))return true
  if(code==='sort'&&!zh&&/^arrange/i.test(hit)&&!/\b(?:stack|sort|organize|storage|placement|patterns?|correct|particular|order|organise|slots?|positions?)\b/i.test(line))return true
  if(code==='garden'&&/grow|raise|breed|farming|farm animals|harvesting|crafting|seeds/i.test(line))return true
  if(/(?:\bother players?\b|\bmultiplayer[- ]only\b|\bautomatically\b|by (?:the |your )?(?:ai|crew|employees)|in an optional|在.{0,3}支线|委托.{0,4}自动|由电脑|玩家间|联机模式中)/i.test(line)&&!['auto','factory'].includes(code))return true
  if(engine==='quest'){
    if(['hire','party','swapTeam','train'].includes(code)&&/\b(?:sales|customers|employees?|meet customers|brands|contractors?|shopping|your friends?|co-op with|reviewers?|staff|interview|musicians?|company|bands?|appoint|management sim|players?|teammates in|party chat)\b|球队|员工|店员|英雄卡|卡牌组成|商品|招募棋子|车队|公会招募|联机模式/i.test(zh?line:line.replace(/^(?:the )?players?\b/i,'')))return true
    if(code==='party'&&/^(?:choose|pick|select|gather) from|^gather your teammates|(?:挑选|选择)(?:角色|英雄).{0,4}(?:卡牌|套牌)|调整角色能力/i.test(hit+right))return true
    if((code==='talent'||code==='skill')&&(/^(?:learn from|master |hone |develop (?:your |the )?characters?\b)/i.test(hit)&&!/\b(?:builds?|levels?|skill points|experience|progression|stats?|character growth|classes|attributes|abilities|skill tree)\b/i.test(line)||/\b(?:points?|in real life|as a player|of the game|in a course)\b/i.test(right.slice(0,12))))return true
    if(code==='xp'&&/weapons?|vehicles?|technology|city|empire/i.test(line))return true
  }
  if(code==='dodging'&&!/\b(?:enemies|enemy|attacks?|danger|parry|block|dash|arrows|combat|bullets|counter|blows?|incoming|projectiles?|strike|fight|roll|threats?|dangers?|traps?|hazards?|hits?|boss(?:es)?)\b|躲开来招|闪身避开|翻滚逃开|闪身躲避/i.test(line))return true
  if(code==='sell'&&/stock market|auction|play(?:er)? to player|in-game items|real money/i.test(line))return true
  if(code==='retail'&&/in-game items|players?|skin|dlc|marketplace/i.test(right+hit))return true
  if(code==='card'&&/^\s+(?:right|games?|du[ae]l|with\b|online|against|from a different)/i.test(right))return true
  if(code==='card'&&!zh&&!/\b(?:hand|deck|turns?|draw|combos?|card game|discard|cards? in|energy|library|abilities|battle|effects?|table|strategy|tricks|mana)\b/i.test(line))return true
  if(code==='tower'&&/\b(?:housing|city|cities|builder|skyscrapers?|apartments?|puzzle|stack|floors?|tallest|heights?|stacking)\b/i.test(line))return true
  if(code==='defense'&&/ships?|shipyards?|deck building|automatic|repair stations?|cards?|fleet|舰艇|卡牌/i.test(line))return true
  if(engine==='story'&&code==='choices'&&!zh&&!/\b(?:main story|events of (?:the|your) story|story|stories|storyline|endings?|narrative|plot|relationships?|dialogues?|fates? of (?:the |your )?(?:characters?|companions?|family|friends?))\b/i.test(hit+' '+right.slice(0,60)))return true
  if(code==='trust'&&!zh&&/^(?:choose|decide) /i.test(hit)&&!/relationship|dialogue|story|friends?|trust|characters?|narrative|famil/i.test(line))return true
  if(code==='stamina'&&!zh&&/\b(?:sports|marathon|running|training program|real life)\b/i.test(line))return true
  if(zh&&code==='claim'&&/乘车|多人|地图上|赛季|联机|组队|小队|战场|对战/.test(line))return true
  if(zh&&engine==='traverse'&&/骑乘|兄弟|星球之间|乘坐|战车|潜艇|水底|迷宫机关|传送门/.test(line))return true
  if(code==='plate'&&/\b(?:payment|balance|kitchen|home automation|devices|turn off your|buttons on)\b/i.test(line))return true
  if(code==='supply'&&/backrooms|space stations?|weapons?|medical kit|horror|infected|garbage|in (?:a )?shop/i.test(line))return true
  if(code==='position'&&/^\s+of (?:the )?(?:super|special|[0-9])/i.test(right))return true
  if(code==='skill'&&/\b(?:professional|your own skill|improve your skills (?:with|by)|other people|skill-based|language learning|players? skills?|education|competitive skills?)\b/i.test(line))return true
  if(code==='clues'&&/follow/i.test(hit))return true
  if(code==='corner'&&!/\b(?:race|racing|vehicles?|cars?|drivers?|driving|drive|wheel|kart|rally|trucks?|tracks?)\b|驾驶|过弯/i.test(line))return true
  if(['traverse','survive','stealth','jump'].includes(engine)&&car.test(line))return true
  if(engine==='traverse'){
    if(!zh&&code==='path'&&!/\b(?:mountains?|roads?|hills?|streets?|forests?|trail|caves?|terrain|corridors?|maze|labyrinth|tunnels?|alleys|ruins|countryside|valleys?|wilds?|wilderness|obstacles|fields?|desert|snow|island|exit|woods|landscape|rocks?|paths?|peaks?|summit|jungle|passage|gates?|temple|gardens?|dungeons?)\b/i.test(right.slice(0,68)+' '+hit.match(/(?:exit|summit)$/i)?.[0]))return true
    if(vaguePath.test(line)||/错综关系|剧情|谜题|线索|职业|信息|精神|画中|寻找出口的/.test(line))return true
    if(code==='supply'&&!/\b(?:hike|travel|journey|scavenge|wilderness|on foot|survive|trek|explore|forest|through|land|mountains?|desert)\b|沿途|沿路|前进|赶路|行走|走路|穿越|路上|探索/i.test(line))return true
  }
  if(engine==='quest'){
    if(/\b(?:football|sports?|soccer|nba|hockey|trucks?|racing|car|policies|company|business|corporation|press|video editing|management software|ceo|publisher|game dev|developers?|tutorial|trading cards?)\b|球队|赛季|球员|经理|赛车|舰队|车辆|经营公司/i.test(line))return true
    if(['skill','talent'].includes(code)){
      if(/\b(?:abilities|skills?|talents?|attributes?) (?:of|on|for) (?:the |your |each |a )?(?:weapons?|ships?|towers?|vehicles|cards|buildings|items|guns?|machines?)\b/i.test(line))return true
      if(/\b(?:hone|master|learn|practice|test|develop) (?:your |the )?skills?\b/i.test(hit)&&!/\b(?:skill points?|level up|unlock|xp|leveling|characters?|heroes?|progression|skill tree|experience points?)\b/i.test(line))return true
      if(/\b(?:racing|driving|typing|coding|drawing|leadership|math|language|cooking|strategy|planning|management|puzzle|real life|gaming|social|creative|design|logical|grammar|player|motor|aiming|shooting|parkour|tactical|decision-making|communication|problem.solving|thinking|photography|reading|golf|writing|surgical|football|real.world) skills?\b|账号|厨艺|专业技能|操作能力|车辆|舰艇|装备|球员|卡牌|武器|装备等级/i.test(line))return true
      if(!zh&&/\bskills?\b/i.test(hit)&&!/\b(?:skill points?|xp|level(?:ing)?|characters?|heroes?|rpg|stats?|abilities|powers?|perks?|attributes?|experience|trees?|passive|progression|builds?|talents?|spells?|class|skills? (?:tree|system|points)|new skills?|upgrade your skills?|level up)\b/i.test(line))return true
    }
  }
  if(engine==='tactics'&&!zh&&code==='position'&&!/\b(?:battlefield|grid|tiles?|formation|flank|defend|position|reposition|board|tactical|tactics|strategically|battle map|battlefront|turn-based|hex(?:es)?|front lines?|high ground|choke points?)\b/i.test(line))return true
  if(['city','base','houses','facility'].includes(code)&&/\b(?:base of|fan base|customer base|base for (?:your )?(?:business|company)|database|base building games?|card game|playing cards|in your mind|of cards|houses of|haunted house|city of cards|base stats?|base of support|base (?:strength|stats|damage)|civilizations?|fanbase|home (?:of|for your|from|away)|community|homepage|customer|metaphor)\b|阵营基地管理|地基|身世|在家|卡牌|出牌/i.test(line))return true
  if(engine==='deck'&&!zh&&/\b(?:ships?|yacht|boats?|deck of (?:a|the|your) (?:ship|boat)|steam deck|porch|garden deck|decks? of wood|wooden deck|house|terrace|controller|sound cards?|graphics cards?|credit cards?|card shop|shop simulator|tabletop simulator)\b/i.test(line))return true
  if(code==='powerGrid'&&/\bpower lines? (?:in|on) (?:the|your) (?:road|car)\b/i.test(line))return true
  if(engine==='story'&&['choices','trust','dialog'].includes(code)&&/\b(?:deck|chess|greenlight|dlc|elections?|policy|political campaign|shipbuilding|racing|combat tactics|leaderboard|tactical decisions|economic decisions|financial decisions|strategic choices|strategic decisions|turn-based battles?|empire|tactical choices|management decisions|each move|weather|match result|build order)\b|队伍战斗|战斗结局|职业选择|选牌/i.test(line))return true
  if(code==='choices'&&!zh&&!/\b(?:story|stories|storyline|endings?|fates?|narrative|branching|plot|characters?|dialogue|decide who|interactive fiction|companions?|relationship|choices you make|future of (?:your|the) (?:hero|characters?|family|protagonist))\b/i.test(line))return true
  if(code==='dialog'&&!zh&&!/\b(?:dialog(?:ue)?|conversation|respond|say|reply|replies|relationships?|narrative|answers?|character|story)\b/i.test(line))return true
  if(code==='barter'&&/\b(?:players?|friends?|clans?|guilds?|online|steam)\b|玩家|好友|公会/i.test(right))return true
  if(code==='priority'&&!/\b(?:machines?|production|electricity|factory|industries|power plants?|power grid|power supply|generators?|mines?|mining|processing|buildings?|factories|industry|infrastructure|modules)\b|产业|生产|工厂|作坊|工坊|矿|建筑|电力|能源|设施|设备|产线/i.test(line))return true
  if(['sell','retail','merchant','price','deliver','orders','market'].includes(code)&&/\b(?:other players?|trading cards?|steam marketplace|dlc|real money|stock market|artwork|crypto|characters for|online auction|real estate|in-game store|cars?|weapon skins|football|bounties|loot crates?|loot boxes?|ingame currency|marketplace|microtransactions?)\b|玩家间|玩家交易|玩家之间|皮肤|游戏内购|股票|拍卖行/i.test(line))return true
  if(engine==='duel'&&/\b(?:bullet hell|decisions?|robots? automatically|turn-based|cards?|rhythm game|auto-battler|passive trait|your opponent will)\b|卡牌|节奏游戏|回合制|自动战斗/i.test(line))return true
  if(engine==='jump'&&/\b(?:time travel|jump through time|dimensions?|platforms? (?:including|like)|on all platforms|virtual reality|launch platforms?)\b/i.test(line))return true
  if(engine==='drive'&&/\b(?:dispatch|order|assign|manage|self-driving|driverless|autonomous|control tower|train driver|fleet management)\b|调度|自动驾驶|管理车队/i.test(line))return true
  if(engine==='fly'&&/\b(?:dispatch|manage|order|fleet|control tower|command|airline management|flights?|crew|pilots? will|air traffic controllers?|autopilot)\b|调度|航班|机场管理|自动驾驶|指挥/i.test(line))return true
  if(engine==='stealth'&&/\b(?:use shadows to|hide in the shadows of|politics|social|watch (?:others|them))\b/i.test(line))return true
  if(engine==='logic'&&code==='push'&&/\b(?:check|dialog|loot|mystery|mail|gift|text|tool|music|skill|writer|attack) boxes?\b/i.test(line))return true
  if(engine==='collect'&&/\b(?:inventory|items in (?:your|the) (?:bag|storage)|crafting|trading|stats|organize your team|sort items by|shop management)\b|背包|库存|队友|装备栏/i.test(line))return true
  if(engine==='pulse'&&code==='beat'&&/^move/i.test(hit))return true
  if(engine==='circuit'&&/\b(?:in battle|skill tree|tech tree|society|trade routes|railway|train lines?|railroads?)\b/i.test(line))return true
  return false
}

export function extract(record,source=''){
  const hits=new Map(),blocked=new Set()
  const add=(code,field,at,size,rank)=>{
    const prior=hits.get(code)
    if(!prior||prior.rank<rank)hits.set(code,{code,field,at,size,rank})
  }
  for(const [code,re] of Object.entries(words))if(source){
    re.lastIndex=0
    for(const m of source.matchAll(re)){
      const at=m.index,size=m[0].length,c=context(source,at,size,false)
      if(aside.test(c.line)||/(?:optional|side quest|bonus mode|mini.game|downloadable content|dlc|planned features|teaser|roadmap|coming soon|not available)[!.:?\s-]{1,5}$/i.test(source.slice(Math.max(0,at-64),at)))continue
      if(passive.test(c.line)){
        if(passive.test(c.left.slice(-55)))blocked.add(code)
        continue
      }
      if(!active(c.left,c.hit)||clash(code,c,false))continue
      if(/\b(?:for you|automatically|without input|on (?:your|their) own|instead of you|passively|as an example|as a spectator)\b/i.test(c.right.slice(0,68)))continue
      const clear=!c.left.trim()||actor.test(c.left)||ownChoice.test(c.hit)
      add(code,'store',at,size,clear?5:3)
    }
  }
  const text=record.summary||''
  for(const [code,re] of Object.entries(phrases)){
    if(text){
      const find=new RegExp(re.source,'g')
      for(const m of text.matchAll(find)){
        const at=m.index,size=m[0].length,c=context(text,at,size,true)
        if(sideCN.test(c.line))continue
        if(chineseNegative.test(c.line)){blocked.add(code);continue}
        if(!actorCN(c.left)||clash(code,c,true))continue
        add(code,'summary',at,size,4)
      }
    }
    for(const [i,tag] of (record.play||[]).entries()){
      const m=re.exec(tag)
      if(!m||m[0]!==tag||sideCN.test(tag)||chineseNegative.test(tag))continue
      const contextLine=[...(record.play||[]),text].join(' ')
      if(clash(code,{line:contextLine,hit:tag,left:'',right:''},true)||chineseNegative.test(text)||sideCN.test(text))continue
      add(code,'play',i,tag.length,2)
    }
  }
  const chosen=new Map()
  for(const [code,h] of hits){
    if(blocked.has(code))continue
    const r=rules[code]
    const priority=(r.confidence==='strong'?10:0)+h.rank
    const prior=chosen.get(r.engine)
    if(!prior||priority>prior.priority)chosen.set(r.engine,{...h,priority})
  }
  return [...chosen.values()].sort((a,b)=>b.priority-a.priority).map(({code,field,at,size})=>[code,field,at,size])
}

