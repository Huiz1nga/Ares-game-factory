// 先查动作和宾语，再独立验证主语、极性与局部语境。禁止匹配标题和题材。
// 动宾之间最多容许四个限定词。限定词本身不触发候选。
const modifiers=[
  'the|your|their|a|an|our|some|more|this|these|own|new|different|various',
  'mighty|perfect|unique|first|small|growing|entire|dream|powerful|diverse|custom|very|each|other',
  'all|multiple|best|large|most|of|individual|range|party|squad|friendly|loyal|strongest|available',
  'special|favorite|favourite|playable|random|local|next|current|advanced|additional|hidden|massive|challenging|several',
  'valuable|rare|basic|character[’\\x27]s|town[’\\x27]s|party[’\\x27]s|characters[’\\x27]|city[’\\x27]s|enemies[’\\x27]|enemy[’\\x27]s|enemy|magical|specific|key',
  'tactical|nearby|opposing|strategic|critical|essential|important|incoming|deadly|increasingly|hostile|endless|abandoned|open',
  'dangerous|unforgiving|beautiful|high|low|long|single|fully|modern|procedurally|generated|vast|complex|dynamic',
  'limited|precious|scarce|surplus|excess|necessary|automatic|automated|public|residential|commercial|defensive|sprawling|winding',
  'treacherous|dark|narrow|missing|mysterious|lost|moving|wild|colorful|wilderness|desert|snowy|mountain|difficult',
  'right|carefully|exact|correct|matching|identical|same|energy|land|farm|raw|story|dialogue|moral',
  'tough|hard|meaningful|crucial|life-changing|card|musical|surprise|well-timed|precise|upgraded|timed|varied|customized',
  'traveling|training|high-speed|sports|race|rolling|flying|safe|scattered|maze-like|indoor|adjacent|falling|faster',
  'rival|many|dozens|hundreds|variety|over|\\d+|thriving|bustling|survival|remote|tiny|medieval|cozy',
  'cosy|little|humble|underground|seaside|self-sufficient|flourishing|productive|wooden|makeshift|high-tech|secure|home|sustainable',
  'personal|desired|specialised|vibrant|efficient|prosperous|fledgling|out-of-the-way|city-sized|living|young|enormous|large-scale|rural',
  'urban|busy|coastal|riverside|independent|spacious|ideal|infinite|ancient|surrounding|gloomy|haunted|eerie|crumbling',
  'dense|unexplored|twisted|labyrinthine|intricate|deep|windy|wider|intense|nasty|character-specific|passive|active|upgradable',
  'devastating|incredible|awesome|cool|extraordinary|potent|epic|supernatural|permanent|exceptional|useful|innovative|impressive|fancy',
  'legendary|up|to'
].join('|')
const lead='(?:(?:'+modifiers+') ){0,4}'
const flags='gi'
export const words={}
function add(code,verb,noun){
  const source=noun?'(?:'+verb+') '+lead+'(?:'+noun+')':verb
  words[code]=new RegExp('\\b(?:'+source+')\\b',flags)
}
add('job','accept|take on|undertake|pick up','quests?|commissions?|errands?|requests? from (?:the |your )?(?:locals|villagers)')
add('hire','recruit|enlist|befriend and recruit|hire','companions?|allies|heroes|adventurers?|party members?|followers?|teammates?|characters?|crew members?|mercenaries|squad members?|champions?')
add('party','assemble|build|form|create|choose|pick|select|put together|customize|compose|organize|gather|handpick','(?:part(?:y|ies)|squads?|teams?|groups?|roster) of (?:[a-z0-9-]+ ){0,4}(?:heroes|characters|companions|adventurers|champions|warriors|mercenaries|fighters|allies|monsters)|party members|squad members|adventuring party|party composition|team composition')
add('swapTeam','switch|swap|change|rotate','party members|team members|teammates|party composition|active party')
add('train','train|level up|strengthen|improve|upgrade|develop','companions?|heroes|allies|adventurers?|party members|teammates|team members|followers')
add('skill','spend skill points to upgrade|improve|upgrade|develop|level up|enhance|strengthen|invest in|train|increase','skills?|abilities|talents?|attributes?|character stats|characters?')
add('talent','unlock|learn|acquire|gain','skills?|abilities|talents?|powers|perks?')
add('stamina','manage|conserve|replenish|recover|restore|monitor','stamina|fatigue|exhaustion')
add('chainDodge','(?:chain|perform) (?:multiple |successive |consecutive |a series of )?(?:dodges|evasions) (?:and|to) (?:counter|strike back|build up)')
add('counter','(?:dodge|evade|parry|block) (?:[^.!?,;:]{1,33} )?(?:and |then |to |before |, )+(?:counter(?:attack)?|strike back|retaliate|fight back)|(?:dodge|parry|block), (?:then |and )?(?:counter(?:attack)?|strike back)')
add('readMove','(?:read|anticipate|watch|spot|recognize|react to) (?:[a-z’\\x27-]+ ){0,4}(?:telegraphs?|tells|attack patterns|incoming attacks|movements? of (?:the |your )?(?:foes?|enemies|opponents?))')
add('parry','(?:time (?:your )?(?:parries|blocks|deflections)|parry (?:[a-z’\\x27-]+ ){0,3}(?:at (?:just )?the right (?:time|moment)|with precise timing)|(?:deflect|reflect|bounce back|return) (?:[a-z’\\x27-]+ ){0,3}(?:projectiles|attacks|shots|spells))')
add('respond','(?:parry|deflect)(?=,| and | or | to |[.!])|(?:block|parry|deflect) (?:[a-z’\\x27-]+ ){0,3}(?:attacks?|strikes?|blows?|projectiles|hits)')
add('evade','evade|escape|outrun|run from|flee from|dodge','pursuers?|chasers?|predators?|chasing enemies|hordes|chasing monsters|pursuit|pursuing enemies')
add('dodge','dodge|evade|duck|dodge and evade|roll away from|roll to avoid|dash to avoid|sidestep','attacks?|strikes?|enemies|foes|monsters|blows?|hits|obstacles|hazards|projectiles|traps|dangers?|enemies[’\\x27] attacks')
add('bullet','dodge|weave through|avoid|evade','(?:barrages? of |hail of |waves? of |storms? of |swarms? of |curtains? of |sea of )?(?:bullets|bullet patterns|projectiles|barrages)')
add('wave','dodge|avoid|outrun|evade|weave through|escape','(?:hordes?|waves?|swarms?) of (?:[a-z-]+ ){0,3}(?:enemies|monsters|foes|creatures|attackers|zombies|demons)')
add('claim','capture|expand|conquer|claim|seize|take over|secure|occupy|control','territor(?:y|ies)|provinces?|control points?|territorial borders')
add('land','capture|claim|occupy|conquer|control|take over','tiles?|hexes|squares on (?:the |a )?(?:board|map|grid)')
add('position','position|reposition|deploy|place|move|maneuver|manoeuvre|arrange','units?|troops|squads?|characters|forces|soldiers|heroes|pieces|companions|party members|fighters|allies|champions')
add('grid','move|position|place|deploy|maneuver|manoeuvre|march','(?:units?|troops|squads?|characters|heroes|pieces|party members|forces|soldiers|fighters|pawns|champions) (?:across|on|around|along|over) (?:[a-z-]+ ){0,4}(?:tiles?|grids?|board|hexes|squares?|hex map)')
add('tower','build|place|deploy|position|construct|erect|set up|upgrade and place','(?:defense |defence |guard |arrow |magic |defensive |powerful )?towers')
add('defense','place|build|deploy|set up|position|construct|arrange|lay out','defenses|defences|fortifications|defense towers|defensive structures|turrets|defense systems|barricades')
add('city','build|develop|plan|construct|design|grow|found|establish|expand|rebuild|create|lay out','cit(?:y|ies)|towns?|settlements?|villages?|townships?|metropol(?:is|ises)|colon(?:y|ies)|civilizations?')
add('town','plan|place|lay out|zone|build|arrange|design','neighbou?rhoods?|city blocks|housing districts?|residential areas?|residential zones?|housing for|public services|city layout|residential buildings')
add('houses','build|place|construct|rebuild','houses?|homes?|housing|dwellings?|cottages?|apartment buildings?')
add('base','build|design|construct|expand|establish|set up|develop|create|place|rebuild|lay out','bases?|outposts?|headquarters|home base|space stations?|settlement base|operations base|strongholds?|colonial bases?')
add('powerGrid','connect|lay out|place|build|set up|design','power grids?|power networks?|power lines|power plants?|electricity networks?|energy grids?|electric grids?|power generators?')
add('facility','place|construct|build|set up|design|establish','mines|workshops?|factories|factory|production buildings|manufacturing plants|processing plants|industrial buildings')
add('garden','decorate|design|lay out|create|place|plant|build|arrange|landscape','gardens?|parks|flower beds|outdoor spaces?|village gardens|orchards')
add('district','plan|lay out|arrange|place|design','streets|districts|parks and houses|village layout|buildings and gardens|houses and gardens')
add('capacity','upgrade|expand|improve|increase','production capacity|warehouses?|workshops?|storage facilities|storage capacity|production facilities|sawmills?')
add('lumber','chop|cut down|mill|process|harvest|gather|collect|turn','trees|wood|timber|lumber|logs')
add('sell','sell','goods|products?|produce|wares|items|merchandise|creations|crafts|crops|harvest|wares|food|commodities')
add('price','set|adjust|change|decide|determine|negotiate|choose','(?:selling |retail |product |item |sale )?prices?')
add('retail','buy (?:[a-z-]+ ){0,3}and sell (?:[a-z-]+ ){0,4}(?:goods|products|items|produce|wares|merchandise|commodities)|buy low (?:and |, )?sell high')
add('merchant','run|open|own and manage|manage|operate|expand|start|take over','(?:grocery |retail |convenience |book |card |coffee |small |bakery |pet |potion )?(?:shops?|stores?|supermarkets?|baker(?:y|ies))')
add('orders','(?:prepare|cook|bake|craft|make(?! sure)) (?:[a-z-]+ ){0,5}(?:orders|and (?:serve|deliver|sell) (?:them )?(?:to )?(?:your )?(?:customers|guests))')
add('deliver','fulfill|fulfil|deliver|take|complete|serve|satisfy|process|fill','(?:customer |customer[’\\x27]s |customers[’\\x27] |food |restaurant |delivery |client |shop |special |customer )orders')
add('harvest','harvest|pick|gather|grow and harvest|collect','crops?|fruit|fruits|produce|vegetables|apples|berries|grapes|grain|wheat|harvest')
add('process','(?:process|transform|turn|convert|refine) (?:[a-z-]+ ){0,3}(?:crops|fruits?|ingredients|raw materials|produce|harvest|resources) into (?:[a-z-]+ ){0,3}(?:products?|juice|goods|food|dishes|meals|delicacies|items)')
add('auto','automate|set up automated|build automated|create automated|design automated|establish automated','production|factories|factory|assembly lines|processes|manufacturing|crafting|resource gathering|resource collection|supply chains?|production lines?|production chains?|mining|industrial processes|workflows')
add('factory','upgrade|improve|optimize|expand','machines|machinery|factories|factory|production lines?|production chains?|mines|production speed|production rates?|production efficiency')
add('priority','allocate|distribute|reroute|divert|balance|prioritize','power|energy|production resources|electricity|production priorities|resources between|resources among')
add('balance','optimize|manage|balance|coordinate|adjust|plan','production lines|assembly lines|production chains|supply chains|manufacturing processes|production and consumption|resource flows?')
add('market','(?:sell|trade) (?:[a-z-]+ ){0,4}(?:goods|commodities|resources|products) (?:at|when|on|for) (?:[a-z-]+ ){0,4}(?:market|prices?|profit)')
add('tap','(?:tap|click) (?:away |repeatedly |rapidly |the [a-z-]+ )?(?:to|and) (?:earn|generate|gain|produce|collect|harvest|mine|gather|accumulate) (?:[a-z-]+ ){0,2}(?:money|resources|income|points|coins|gold|cash|energy|ore)')
add('choices','(?:make|face|take) (?:[a-z-]+ ){0,4}(?:choices|decisions) (?:that |which |to |and |with )+(?:[a-z-]+ ){0,4}(?:shape|change|determine|decide|impact|influence|affect|alter|lead|consequences|outcomes|endings)|(?:choose|decide|shape|determine|influence|change) (?:[a-z-]+ ){0,3}(?:ending|how the story (?:ends|unfolds)|course of the story)|(?:your (?:choices|decisions)|(?:every |each |the )?(?:choices?|decisions?) you make) (?:[a-z-]+ ){0,3}(?:change|shape|determine|affect|impact|influence|alter|decide|changes|shapes|determines|affects|impacts|influences|alters|decides|lead to|leads to) (?:[a-z-]+ ){0,5}(?:ending|endings|story|plot|outcome|outcomes|narrative|events|storyline|fate|course of the story|consequences)')
add('dialog','choose|pick|select|decide','dialogue options?|dialog options?|dialogue choices?|responses?|replies|what to say|how to respond|how to reply|conversation options')
add('trust','(?:choose|decide) (?:who|whom) to (?:trust|help|befriend|side with)|(?:your (?:choices|decisions)|decisions you make) (?:[a-z-]+ ){0,3}(?:shape|change|determine|influence|affect|impact) (?:[a-z-]+ ){0,3}(?:relationships?|friendships?|trust|bonds?)')
add('clues','piece together|connect|compare|combine|analyze|analyse|interpret|cross-reference|examine|study|decipher','clues?|evidence|testimonies|statements|contradictions')
add('barter','(?:trade|barter|exchange|swap) (?:[a-z-]+ ){0,4}(?:resources|goods|supplies|items|food|materials|wares) (?:for|with)')
add('ration','ration|allocate|distribute|divide|share|split|conserve','food|supplies|rations|water|food supplies|medicine|provisions')
add('foot','(?:travel|traverse|explore|journey|navigate|venture|set out|cross) (?:[a-z-]+ ){0,6}on foot|(?:walk|hike|trek|wander) (?:across|through|over|along|around) (?:[a-z-]+ ){0,4}(?:mountains?|trails?|wilderness|forests?|hills|valleys|woods|landscapes?|paths?|countryside|island|terrain|world)')
add('path','(?:find|make|pick|forge|chart|choose|discover|uncover) (?:[a-z-]+ ){0,3}(?:way|path|route) (?:through|across|over|out of|around|between|to the (?:exit|summit))')
add('detour','(?:find|choose|plan|scout|discover|take) (?:[a-z-]+ ){0,3}(?:alternate routes?|alternative routes?|paths? around|detours?|route around|ways? around|paths? to avoid|routes? to avoid)|(?:weave|maneuver|navigate|walk) (?:your way )?(?:around|past|between) (?:[a-z-]+ ){0,3}(?:obstacles|rocks|trees|hazards)')
add('navigate','navigate|navigate through|traverse|cross|trek through|find your way through|make your way through|hike through|make your way across|explore the paths through|find a path through','mazes?|labyrinths?|caverns?|winding paths?|caves?|mountain passes?|terrain|mountains?|forests?|wilderness|mountain ranges?|valleys?|treacherous landscapes?|narrow passages?')
add('supply','scavenge for|search for|look for|find|hunt for','supplies|food and water|provisions|fuel|rations')
add('sneak','sneak past|avoid patrolling|sneak by patrolling|slip past|creep past|sneak around|sneak by|evade|hide from|avoid','guards?|patrols?|sentries|patrolling enemies|patrolling guards|security cameras')
add('avoidSight','stay out of|avoid|evade|escape|remain out of|sneak past','detection|line of sight|spotlights?|searchlights?|sight of (?:your |the )?(?:enemies|guards)|watchful eyes')
add('shadow','hide in|stick to|move through|stay in|keep to|lurk in|sneak through|use|slip into','shadows|darkness to (?:hide|avoid|sneak)|cover of darkness')
add('patrol','(?:wait|watch|look) for (?:[a-z-]+ ){0,4}(?:guards?|patrols?|lights) to (?:pass|leave|move|turn|switch)')
add('push','push|shove','boxes|box|crates?|blocks?|boulders?|cubes?')
add('switches','(?:activate|press|flip|hit|step on|trigger|use|pull|toggle) (?:[a-z-]+ ){0,3}(?:switches|switch|levers?|buttons?|plates?|mechanisms?) (?:[a-z-]+ ){0,3}(?:open|unlock|raise|lower|change|connect|reveal) (?:[a-z-]+ ){0,3}(?:bridges?|doors?|paths?|passages?|routes?|gates?)')
add('plate','activate|press|flip|step on|trigger|use|pull|toggle|manipulate|interact with','pressure plates?|floor switches|levers|switches|ancient mechanisms')
add('slide','(?:slide|glide|skate) (?:on|across|over) (?:[a-z-]+ ){0,3}(?:ice|icy surfaces|icy tiles)|slide until you (?:hit|reach)')
add('rotate','(?:rotate|turn) (?:[a-z-]+ ){0,3}(?:tiles?|pieces?|pipes?|blocks?|mirrors?) (?:[a-z-]+ ){0,3}(?:link|connect|direct|guide|reflect|route|redirect|complete)')
add('pipes','connect|link|align|rotate|rearrange','pipes|pipe pieces|wires|circuits|light beams|paths|circuit pieces')
add('gear','rotate|turn|spin','gears|cogs|cogwheels')
add('shift','shift|slide|move|rotate','columns?|rows? of (?:blocks|tiles|pieces|stones|gems)')
add('mana','(?:manage|use|spend|balance) (?:[a-z-]+ ){0,3}(?:mana|energy) (?:[a-z-]+ ){0,4}(?:play|cast|draw) (?:[a-z-]+ ){0,3}cards')
add('deck','build|craft|create|assemble|design|construct|customize|form|shape|develop|compose|forge|put together|tailor','decks?|deck of cards')
add('draft','(?:add|draft|choose|pick|remove|select|collect|upgrade|combine|draw) (?:[a-z-]+ ){0,4}cards? (?:to|into|for|in|from) (?:[a-z-]+ ){0,3}decks?|draft (?:[a-z-]+ ){0,3}cards')
add('combo','(?:play|chain|combine|link|sequence|string together) (?:[a-z-]+ ){0,3}cards (?:[a-z-]+ ){0,5}(?:combos?|chains?|sequence|order|synergies)')
add('card','play|choose and play|draw and play','cards|hand of cards')
add('furnish','place|arrange|move|rearrange|buy and place|position','furniture|decorations|furnishings|decor|furniture items')
add('sort','sort|organize|tidy up|put away|pack|unpack|arrange','objects|belongings|items|rooms|possessions|things|clothes|toys')
add('pair','(?:match|find|select|remove|pick) (?:[a-z-]+ ){0,2}pairs of (?:[a-z-]+ ){0,3}(?:objects|tiles|items|pictures|symbols|cards)')
add('three','(?:match|connect|swap|align|line up) (?:three|3) (?:or more )?(?:[a-z-]+ ){0,3}(?:gems|tiles|pieces|blocks|fruits|candies|symbols|objects|items|colors)')
add('merge','(?:merge|combine) (?:[a-z-]+ ){0,3}(?:items|objects|tiles|units|pieces|fruits|blocks|numbers|balls) (?:[a-z-]+ ){0,3}(?:create|get|upgrade|make|form|evolve|level up)')
add('link','(?:link|connect|chain|join) (?:[a-z-]+ ){0,3}(?:gems|tiles|dots|blocks|fruits|balls|pieces) (?:[a-z-]+ ){0,3}(?:same colou?r|matching colou?r)')
add('drive','drive|steer|race|take the wheel of|take control of|pilot','cars?|vehicles?|trucks?|buses|motorcycles?|racecars?|racing cars?|automobiles?|off-road vehicles?|rally cars?|supercars?|karts?|vans?')
add('corner','(?:drift|race|drive|steer|speed|slide) (?:your way )?(?:through|around|into|across) (?:[a-z-]+ ){0,3}(?:bends|corners|turns|curves|hairpins)')
add('slalom','(?:drive|steer|drift|race|swerve) (?:[a-z-]+ ){0,3}(?:through traffic|around obstacles|between cones|past obstacles)')
add('pilot','fly|pilot|steer|take control of|take to the skies in|take the controls of','planes?|aircraft|airplanes?|planes|helicopters?|gliders?|jets?|fighter jets?|airships?|spacecraft|spaceships?|drones?|starships?|aircrafts?')
add('glide','(?:glide|soar|fly) (?:freely |high )?(?:through|across|over|between|above) (?:[a-z-]+ ){0,4}(?:skies|sky|clouds|mountains|canyons|treetops|landscapes|air)')
add('ring','(?:fly|glide|soar|pilot) (?:[a-z-]+ ){0,5}through (?:[a-z-]+ ){0,3}(?:rings|gates|checkpoints)')
add('jump','(?:jump|leap|hop|bounce) (?:[a-z-]+ ){0,3}(?:platforms?|from platform to platform|between platforms)')
add('ascend','(?:jump|leap|hop|bounce) (?:[a-z-]+ ){0,3}(?:higher and higher|upwards?|to the top|to higher platforms)')
add('gap','(?:jump|leap|hop|vault) (?:[a-z-]+ ){0,3}(?:gaps|obstacles|chasms|pits|spikes|ravines)')
add('photo','take photos of|photograph|take pictures of|capture photos of|take snapshots of','animals|birds|wildlife|creatures|subjects|monsters|objects|landscapes|scenery|nature|fish|characters|cats|insects')
add('hidePhoto','find|locate|spot|search for|discover|look for','hidden objects|hidden items|concealed objects')
add('sequence','(?:photograph|capture photos of|take photos of) (?:[a-z-]+ ){0,3}(?:targets|animals|objects) in (?:[a-z-]+ ){0,3}(?:order|sequence)')
add('hold','hold (?:down )?(?:[a-z-]+ ){0,3}(?:notes|long notes)|press and hold (?:[a-z-]+ ){0,4}(?:long notes|notes)')
add('lane','(?:tap|hit|press) (?:[a-z-]+ ){0,3}(?:arrows|notes|keys) (?:[a-z-]+ ){0,4}(?:tracks|lanes|directions)')
add('beat','(?:tap|click|hit|press|move) (?:[a-z-]+ ){0,4}(?:to the beat|to the rhythm|in rhythm|in time with the music|on the beat)')
add('goal','(?:kick|shoot|curl) (?:[a-z-]+ ){0,4}(?:ball into the goal|free kicks|penalties|soccer ball|football)')
add('tennis','return|serve|hit','tennis ball|tennis balls|opponent[’\\x27]s serve')
add('golf','(?:putt|sink|hit) (?:[a-z-]+ ){0,4}(?:golf ball|ball into the hole|putts|hole in one)')


add('branch','(?:choose|pick|decide|select) (?:[a-z-]+ ){0,4}(?:story paths?|story routes?|branching paths|narrative paths?|story branches|story decisions|dialogue choices|how (?:the |your )?(?:story|tale) (?:ends|unfolds|progresses|plays out))|(?:make|face) (?:[a-z-]+ ){0,4}(?:decisions|choices) (?:[a-z-]+ ){0,6}(?:story|plot|ending|narrative|storyline|fate of the characters)')
add('help','(?:choose|decide|determine) (?:which (?:characters?|friends?|companions?)|who|whom) (?:you |you will |to )(?:side with|befriend|save|help|support|trust|protect|betray|rescue|survives?)')
add('dodging','(?:dodge|evade|sidestep)(?=,| and | or | to |[.!])|(?:use|perform|execute) (?:[a-z-]+ ){0,3}(?:dodge rolls?|evasive maneuvers?|dodges)|(?:roll|dash|move|jump) (?:[a-z-]+ ){0,3}to dodge')
add('xp','(?:spend|assign|allocate|use|invest|distribute|put) (?:[a-z-]+ ){0,4}(?:skill points|attribute points|experience points|stat points|xp|talent points)')
add('block','(?:defend|protect|hold|guard) (?:[a-z-]+ ){0,4}(?:control points?|choke points?|chokepoints?|strategic positions?|defensive positions?|key positions?)')

