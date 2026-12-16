// Boolean veto for already extracted, source-verified English evidence.
// Input is the store snapshot, never a catalogue ID or a game name.
// Offsets use JS UTF-16 code units over summary + '\n' + description.
const advertising = /\b(?:buy(?: now|ing the game| the game)|pre[- ]?order|wish[- ]?list|add to (?:your )?cart|purchase|discount|on sale|retail price|free (?:trial|demo|weekend|update)|coming soon|available (?:now|for|separately)|out now|early access|join (?:our|the) (?:discord|community)|discord|follow us|support (?:the|our) (?:team|developer|game)|steam (?:trading cards?|community|deck|store)|store page|funding|crowdfunding|kickstarter|developer commentary|reviews?|quotes?|testimonials?|recommended for|(?:perfect|designed|ideal) for (?:players|those|fans)|those who (?:enjoy|love|like)|(?:people|players) who (?:enjoy|love|like)|i (?:like|love|enjoy|played|recommend)|awards?|accolades|critics|press quotes?|developer(?:s|'s)? of|creators? of|makers of|publisher|best[- ]selling|sold (?:over|more than)|check (?:out|our)|stay tuned|roadmap|upcoming|coming (?:in|to)|planned|plans? to (?:add|introduce)|future updates?|work in progress|trailer|beta test|playtest|patch notes?|system requirements?|hardware requirements?|subscribe|sign up|not yet|contact us)\b/i
const editions = /\b(?:dlcs?|add[- ]?ons?|editions?|versions?|remaster(?:ed)?|remakes?|bundles?|anthology|season pass|expansion(?:s| pack)?|soundtracks?|art ?book|bonus content|content pack|supporter (?:pack|kit)|packs? (?:bundle|includes?|features?)|pack [a-z ]{1,32}pack|premium content|add-on content|the included games|anthology|collection contains|game of the year|double pack|franchise|demo(?:s|nstration)?|prequel|sequel|predecessor|spin[- ]?off|trilogy|(?:original|classic|other|previous|first|second|third|last|earlier|two|both|base|full) (?:games?|titles?|releases?|installments?)|(?:series|collection) of (?:\w+ ){0,2}(?:games|titles)|(?:this|the) (?:series|saga)|fan[s]? (?:favorite|favourite)|soundtrack album|as seen (?:on|in)|multiplayer and single[- ]player versions?|games? in (?:the|this) series|(?:features?|includes?|contains?) (?:the )?(?:original|both games|two games)|(?:console|pc|mobile) release|inspired by|based on the (?:classic|game|novel|movie)|games? (?:like|such as)|similar to|fans of|unlike|compare[ds]? to|if you (?:liked?|love[ds]?|enjoyed))\b/i
const refused = /\b(?:no|none|neither|nor|not|never|nothing|without|cannot|nobody|nowhere|won't|can't|don't|doesn't|isn't|aren't|wasn't|weren't|doesn[’']t|didn[’']t|can[’']t|won[’']t|isn[’']t|don[’']t|wouldn[’']t|shouldn[’']t|lacks?|lacking|removed|missing|absent|excluded|disabled|unsupported|impossible|instead of|rather than|non[- ]interactive|yet to be|used to be|may include|might include|we (?:want|hope|aim|intend|plan)|we're planning|would like to)\b/i
const spectator = /\b(?:in the background|background (?:music|story|scenery)|backstory|legend (?:says|has it)|lore of|historically|long ago|years ago|once upon|inspired (?:the|this)|watch (?:as|the|how|your)|sit back and watch|cut[- ]?scenes?|cinematics?|non[- ]playable|npc[- ]only|controlled by (?:the )?(?:ai|computer)|plays itself|behind the scenes|concept art|tutorial video|screenshots?|music video|documentary|movie trailer|video footage|loading screen)\b/i
const crossHeading = /\b(?:edition|dlc|bundle|expansion pack|season pass|remastered|demo|other games|check out|wishlist|pre[- ]?order|store page|includes both|bonus content|soundtrack|reviews?|franchise)\b/i
const actors = /\b(?:the |your |these |their |each |all |even |nearby )?(?:enemy|enemies|npcs?|villagers?|civilians?|rivals?|monsters?|foes?|creatures?|opponents?|customers?|inhabitants?|characters?|world|environment|people|residents?|ai|animals?|boss(?:es)?|guards?|they|he|she|it)(?: (?:will|can|may|must|might|that|who|also|always|even|to|and|dynamically|naturally|now|realistically|constantly|try to|have to|has to)){0,4}\s*$/i
const playVoice = /\b(?:you|your|player|players|play as|play(?:ing)? (?:the|a)|take (?:on|control)|can you|try to|must|you'll|you're|team up|work together|use the|yourself)\b/i
const body = (s,at,size) => s.slice(Math.max(0,at-size),at)
function context(code,item,span) {
  if (!item || typeof item.summary!=='string' || typeof item.description!=='string' ||
      (item.lang!==undefined && item.lang!=='english') || !Array.isArray(span) || span.length!==2 ||
      !span.every(Number.isSafeInteger)) return
  const [offset,length]=span
  const boundary=item.summary.length
  if (offset<0 || length<=0 || length>100 || (offset<=boundary && offset+length>boundary)) return
  const text=offset<boundary?item.summary:item.description
  const at=offset<boundary?offset:offset-boundary-1
  const end=at+length
  if (end>text.length || /\w/.test(text.charAt(at-1)) ||
      (/\w/.test(text.charAt(end-1)) && /\w/.test(text.charAt(end)))) return
  const raw=text.slice(at,end)
  if (!/[a-z]/i.test(raw) || /[.?!;|:\r\n]/.test(raw)) return
  const word=raw.toLowerCase().trim()
  // Keep colons and semicolons in scope. A heading can explain all following bullets.
  const left=body(text,at,900).split(/[.?!\r\n]/).pop()
  const right=text.slice(end,end+900).split(/[.?!\r\n]/)[0]
  if (left.length+right.length>1100) return
  const line=(left+raw+right).replace(/[’‘]/g,"'").toLowerCase()
  const before=left.slice(-130).toLowerCase()
  const after=right.slice(0,130).toLowerCase()
  const close=before+raw.toLowerCase()+after
  const prev=body(text,at-left.length,135)
  const negationText=code==='free' && /^(?:no|without(?: a)?) time (?:limit|pressure)$/i.test(word)
    ? (left+' '+right).replace(/[’‘]/g,"'") : line
  if (advertising.test(line) || editions.test(line) || refused.test(negationText) ||
      spectator.test(line) || crossHeading.test(prev) || /\bnon[- ]$/i.test(left) ||
      /\b(?:is|are|was|were) (?:just |only )?(?:a )?(?:metaphor|concept|illusion)\b/i.test(after)) return
  if (/^[^a-z]*$/i.test(left) && /^[^a-z]*$/i.test(right) && !/^(?:turn[- ]based|platformer|deckbuilder|parkour|tower defense|bullet hell|match-3|rhythm game)$/i.test(word)) return
  // Title-like references, testimonials and purely historical descriptions.
  if (/^\s*(?:19|20)\d{2}\b/.test(after) && /^[A-Z]\w+(?: [A-Z]\w+)+/.test(raw)) return
  if (/\b(?:he|she|they|who|which|it|the [a-z]{3,15}) (?:had|was|were|ended|used to|once|was once|decided to|had been)\b/i.test(before) &&
      !/\b(?:you|your|play as|must)\b/.test(before)) return
  if (/(?:^|\s)[“"][^”"]*$/.test(left) && /^[^“"]*[”"]/.test(right) && /\b(?:i|we|this game|a great|excellent|amazing|perfect|incredible|love|enjoy|like|recommend|best)\b/i.test(line)) return
  const following=text.slice(end+right.length,end+right.length+100)
  if (/^\.\s+(?:i|we) (?:love|like|played|recommend|enjoyed)\b/i.test(following) && /[”"]/.test(following)) return
  const actor=actors.test(before)
  const agency=playVoice.test(close) || !/[a-z]/i.test(left) || /(?:[,:;]| and| or| then| to| &)\s*$/i.test(left)
  return {word,before,after,line,close,actor,agency}
}

// Require local anchors for ambiguous nouns and metaphors. Generic genre labels
// only survive if they identify a player mechanic in their own right.
export function keepEvidence(code,item,span) {
  const c=context(code,item,span)
  if (!c) return false
  const {word:w,before:b,after:a,line:s,close:t,actor,agency}=c
  const movement=/\b(?:walk|climb|run|move|fly|land|jump|ride|sail|reach|travel|discover|roam|search|find|venture|wander|map|collect|explore|traverse|cross|visit|descend|ascend|navigate|embark|dig|routes?|journey)\b/i
  const place=/\b(?:worlds?|lands?|realm|landscapes?|levels?|areas?|universe|galax(?:y|ies)|space|planets?|stars?|planetoids?|dungeons?|ruins?|temples?|cities|city|towns?|villages?|maps?|islands?|roads?|valleys?|outdoors|mountains?|regions?|wilderness|wilds?|terrain|forests?|locations?|countryside|environment[s]?|caves?|valleys?|kingdoms?|castles?|rooms?|streets?|planets?|seas?|oceans?|deserts?|territor(?:y|ies)|stations?|dimensions?|mazes?|labyrinths?|biomes?|spaces?|corridors?|floors?|water[s]?|school|underground|gardens?|continents?|paths?|routes?|tunnels?|houses?|mansions?|neighborhoods?|districts?|buildings?|depths|fortress|woods|settlements?|zones?|towers?|trails?|parks?|shores?|destinations?|scenery|moon|expanse|expanses|lakes?|waterways?|archipelago|frontier|facility|factories|jungle|pirates?|rivers?|heights|hills?|wasteland|wastelands|snow|halls?|horizon|environments?|stages?|base|volcano|hillside|historical sites?)\b/i
  const combat=/\b(?:duels?|combat|fight(?:s|ing)?|battles?|boss(?:es)?|enemies|foes?|enemy|strike[s]?|punch(?:es)?|kicks?|attacks?|damage|brawl(?:ing)?|melee|block|dodge|evade|parry|counterattack|warriors?|defeat|opponents?|monsters?|creatures?|hordes?|invasions?|zombies?|survive)\b/i
  const playerAct=/\b(?:avoid|find|escape|build|control|take|make|drive|fly|defeat|explore|battle|craft|manage|keep|save|defend|dodge|jump|gather|learn|lead|choose|search|fight|collect|navigate|guide|race|unlock|survive|try|play|upgrade|create|overcome|use|solve|command|help|discover|master)\b/i
  const explicit=agency || playerAct.test(t)
  const materials=/\b(?:weapons?|tools?|armor|armour|resources?|equipment|gear|products?|materials?|potions?|items?|goods|recipes?|components?|food|furniture|ingredients?|artifacts?|machines?|supplies|vehicles?|buildings?|stations?|factories|factory|bases?|structures?|houses?|production|shelter|farms?|devices?|equipment|workshops?|clothes|crops?|things|metals?|objects?|gadgets?|wood|ore|conveyors?|industry|construction|cooking|mining|systems?|supplies|blueprints?|automation|conveyor|fuel|water|build|gather|harvest|processes|workflows?)\b/i
  const cadence=/\b(?:gameplay|action|fights?|combat|battle[s]?|dodge|match(?:es)?|platform(?:er|ing)|racing|movement|timing|jumps?|levels?|puzzles?|moves?|game|runs?|challenge[s]?|shooter|speed|attacks?|reflexes|arcade|race[s]?|paced|strategy|run|survival|shooter|controls?|dashes?|play|rpg|adventure|roguelite|roguelike|action|tournament[s]?|competition[s]?|sprint|arcade)\b/i
  const movementWords=/\b(?:explore|relax|travel|walk|movement|swim|ride|research|build|grow|design|discover|pick|decorate|take|move|tend|complete|play|uncover|manage|progress|fish|fish(?:ing)?|focus|learn|craft|enjoy|solve|go|harvest|create|unravel|farm|wander|puzzle[s]?|roam)\b/i
  switch (code) {
    case 'travel':
      return !actor && !/\b(?:themes?|concepts?|emotions?|ideas?|relationship|identity|meaning|strategies|options|mechanics|features?|opportunities|possibilit(?:y|ies)|lore|history|topics?|complexities|psyche|trauma|narratives?|feelings|beauty of|past|story|inner self|human nature|characters?|politics)\b/i.test(a.slice(0,40)) &&
        (place.test(t) || (/exploration/.test(w) && /\b(?:open[- ]world|adventure|dungeon|exploration game|survival|sandbox|expedition)\b/i.test(t)))
    case 'waypoints':
      if (/choose your|navigate/.test(w) && /\b(?:adaptation|feelings|grief|conversation|intrigue|quandaries|tensions|challenges of|society|future|friendship|ethics|emotions|destiny|uncertainties)\b/.test(a)) return false
      if (actor || /\b(?:rankings?|leaderboard|politics|conversation|social|choices|relationships?|destiny|decisions|menu|moral|intrigue|dialogue|challenges of|complexities|life|market|career|society|hierarchy|truth)\b/i.test(a.slice(0,65))) return false
      return /^(?:solve the maze|find the exit|find your way|pathfinding|checkpoints?)$/.test(w) ||
        (place.test(t) && (agency || movement.test(t))) ||
        /(?:navigate|find|reach)/.test(w) && /\b(?:through|obstacles?|terrain|out of|traps?|hazards?|passages?|exit|escape|escape route)\b/i.test(a)
    case 'shelter':
      if (actor || /survival (?:horror|instincts?|of the fittest)|chance of survival|survival of (?:the|humanity)|survive the truth/i.test(t)) return false
      if (!/^surviv/.test(w)) return explicit || materials.test(t)
      return /\b(?:scavenge|craft|base[- ]building|resources|build|battle|fight|stay alive|zombies?|defend|gather|explore|survival (?:game|sandbox|simulator|skills|mechanics)|hordes?|hunger|thirst|supplies|wilderness|starvation|survival[- ]crafting|food|endure|dangers?|waves?|monsters?|last as long|how long can you|nights?|weather)\b/i.test(t)
    case 'avoid':
      if (actor || /\b(?:escape (?:the |from )?(?:ordinary|mundane|routine|past|reality|daily|real world|fate|stress)|fleeing|dodge (?:charger|challenger))\b/i.test(t)) return false
      return /^(?:dodge|dodging|evade|evading|outrun|sneak past|hide from|avoid )/.test(w) ||
        (agency && (combat.test(t)||place.test(t)||/\b(?:traps?|escape room|pursuers?|killer|predators?|obstacles?|prison|chase|hide|horrors?|danger|grasp|clutches)\b/i.test(t)))
    case 'horde':
      return /^(?:bullet hell|survivors[- ]like|auto[- ]attacks?)$/.test(w) ||
        /\b(?:face|fight|battle|fend|defend|defeat|survive|against|hold|dodge|destroy|attack|evade|confront|escape|clear|avoid|repel|outlast|take on|obliterate|destroy|dismantle|vanquish|lead|control|command|slay|overcome|through|facing|fighting|fending|protect|eliminate|outmaneuver|deal with|resist|waves? of)\b/i.test(t)
    case 'reward':
      if (actor || /pick up (?:and play|where|the pieces|the pace|a copy|the story|the game|from where)|upgrade (?:to|from) (?:the |a )?(?:premium|deluxe|full|standard)|upgrade pack|download|level up (?:the |your )?(?:fun|game|experience)|power up (?:the |a )?(?:station|generator)/i.test(t)) return false
      if (/^pick up$/.test(w)) return materials.test(a) || /\b(?:coins?|orbs?|stars?|gems?|drops?|treasures?|bonuses?|loot|power[- ]ups?|health|tokens?|rewards?)\b/i.test(a)
      return /power[- ]ups?|level[- ]up/.test(w) || explicit || /\b(?:loot|skill|powers?|bonuses|stats|abilities|items?|earn|drops?|equipment|gear|collect|purchasable|crafting|rewards?|customization|leveling|perks?|unlockable|abilities|character|progression)\b/i.test(b+' '+a)
    case 'duel':
      if (actor || /\b(?:conquest|campaigns?|grand strategy|strategy game|manage (?:a|your) kingdom|command (?:armies|your army)|conquer (?:the|your)|troops?|fight the war)\b/.test(t) || /fight (?:your (?:fears|demons|anxiety)|against (?:the )?(?:time|corruption|injustice|fate|poverty))/.test(t)) return false
      if (/^(?:action|martial arts|close[- ]quarters)/.test(w)) return combat.test(b+' '+a)
      return /fight|brawler|boss|combat|hand[- ]to[- ]hand|hack|beat/.test(w) && (agency || combat.test(t))
    case 'combo':
      if (actor || /(?:avoid|defend (?:from|against)|dodge|evade|escape|block) (?:a |the |their |an? enemy(?:'s)? )?$/.test(b) || /(?:counter[- ]?(?:top|terror|clockwise|balance|intelligence)|behind (?:a|the) counter|at the counter|card combos?|combo of|combos? of (?:cards|items|ingredients|dice|tiles)|ticket counter|dashing (?:young|man))/.test(t)) return false
      return /parry|counterattack|counter-attack|timed (?:blocks?|dodges?)|perfect dodge|chain (?:hits|attacks)|block.*(?:dodge|attacks)/.test(w) ||
        combat.test(t) && /\b(?:action|damage|hits?|fighting|chain|dodge|attack[s]?|moves?|strike[s]?|melee|timing|attacking|parry|counterattack|guard|block|combat|fighter[s]?|skills?|abilities|slash|kicks?|punches|enemy|enemies|brawler)\b/.test(t)
    case 'aim':
      if (/^(?:hit |.*targets?)/.test(w) && !/\b(?:throw|aim|shoot|strike|balls?|range|shots?|arrows?|fire|accuracy|crosshair|precision|hit moving|targets|moving target|darts?)\b/i.test(t)) return false
      if (actor || /photo(?:graphy)? (?:mode|game)|aim(?:ing)? for (?:the |a |an )?(?:top|best|high|record|victory|glory|perfect|first|highest)|aim(?:ing)? (?:at|for) (?:players|fans|those|all ages)|\bwe aim\b/.test(t)) return false
      return /crosshairs?|your aim|targets?|point and shoot|line up|precision aiming|take aim|take (?:a )?(?:photo|picture)/.test(w) ||
        /\b(?:shots?|shoot(?:ing)?|targets?|throw|shooters?|hit|score a goal|accuracy|bullseye|precision|balls?|fire|arrows?)\b/.test(t)
    case 'shooter':
      return /shooter|shooting|shoot[- ]|fps|twin[- ]stick/.test(w)
    case 'platform':
      if (/^jump/.test(w) && /\b(?:death|life|died|story about|history of)\b/.test(t) && !/\b(?:you|player|platform|obstacles?|run)\b/.test(t)) return false
      return !actor && !/jump (?:on (?:the |a )?(?:train|bandwagon|server|bike|motorcycle)|from (?:one )?(?:character|game|story|mission))|parkour videos|history of platformers/.test(t) &&
        (/platform|parkour|double[- ]jump|wall[- ]jump|jumping puzzles/.test(w) || /\b(?:obstacles?|traps?|walls?|gaps?|platforms?|ledges?|enemies|roofs?|pit[s]?|climb|run|hop|rail[s]?|islands?|avoid|balance|leap|ledges?|platforming)\b/.test(t))
    case 'flight':
      return !actor && !/flight of fancy|(?:soar|fly) through (?:the )?(?:ranks|time|history|levels of)|flies? (?:past|by)|pilot (?:a |the )?(?:company|business)/.test(t) &&
        (/flight simulat|take to the skies|gliding/.test(w) || /\b(?:air|plane[s]?|aircraft|jet[s]?|sky|skies|flight|obstacles|skyline|clouds?|airplane[s]?|land|bird[s]?|balloons?|spaceships?|ships?|starships?|fighters?|rocket[s]?|machines?|hover|planets?|mountains?|wings?|spacecraft|helicopters?|drones?|craft|landscape[s]?|terrain|dogfights?|flying|galaxy|space|glide|soar|glider|shuttle)\b/.test(t))
    case 'cars':
      if (actor || /race against (?:the )?(?:clock|time)|drive (?:the |a |your )?(?:story|plot|company|economy|industry|business|narrative|enemy|enemies|forces|opponent|invaders|empire|fear|darkness)|drift(?:ing)? (?:off|away|in space|through space)|(?:continental|snow) drift/.test(t)) return false
      return /(?:racing (?:game|simulator|car)|rally cars?|kart rac|behind the wheel|take the wheel)/.test(w) ||
        /\b(?:cars?|motorcycles?|motorbikes?|vehicles?|trucks?|buses|bus|roads?|highways?|kart[s]?|rally|circuit[s]?|tracks?|racing|racers?|races?|driving|wheels?|off[- ]road|tyres?|tires?|tuning|motorsport|chassis|engines?)\b/.test(t)
    case 'decisions':
      return /turn[- ]based|take turns|action points?|grid[- ]based|tile[- ]based|each turn|per turn|in turns|on your turn|end .*turn|next turn/.test(w) && !/next turn (?:in the road|around|of events)|tile[- ]based (?:visuals|graphics)|turn[- ]based (?:games?|series) (?:you|we) (?:know|love)/.test(s)
    case 'strategy':
      if (actor || /strategic (?:choices|decisions) (?:made|by)|(?:command|outmaneuver) (?:a |your )?(?:company|business|fleet of trucks|boardroom|political)/.test(t)) return false
      return /tactic|strateg/.test(w) || combat.test(t) || /\b(?:army|units|forces|squad|troops|team|fleet|soldiers|strategy|tactics|factions?|squadron)\b/.test(t)
    case 'deploy':
      if (actor || /(?:as|an?|new|young|latest|fresh|recent) recruit\b|recruit (?:a |your )?(?:friend|players?|employees?|staff|customers?|workers?|testers?)|deploy (?:the |your |a )?(?:tools?|software|server)|position (?:your|the) (?:cursor|mouse|camera|body)/.test(t)) return false
      if (/territor/.test(w)) return !/\b(?:invaded|occupied|their|foreign|enemy controlled|uncharted|untamed)\s*$/.test(b) &&  /\b(?:seize|capture|conquer|defend|protect|take|expand|control|gain|fight for|invade|claim|occupy|reclaim|secure|hold)\b/.test(b)
      return /\b(?:army|armies|units?|teams?|heroes|hero|warriors?|soldiers?|fighters?|crew|troops?|companions?|forces?|allies|squad|monsters?|characters?|party|legions?|defen[sc]es?|minions?|mercenaries|towers?|champions?|army|battlefields?|members|fleet|battalions?|reinforcements?|generals?)\b/.test(t)
    case 'defense':
      return /tower[- ]defen[cs]e|defend |set (?:up )?(?:traps?|towers?)/.test(w) ||
        /\b(?:protect|base|defen[cs]e|build|defend|hold off|fortify|fortress|castle|settlement|guard|towers?|siege|barricades?)\b/.test(t)
    case 'builder':
      if (actor || /build (?:your |a |the )?(?:own )?(?:world of|home page|empire of (?:cards|words))/.test(t)) return false
      return !/build and manage/.test(w) || /\b(?:empire|park|city|town|factory|economy|settlement|farm|zoo|prison|colony|hospital|base|station|village|kingdom|buildings?|museum|shelter|ranch|restaurant|hotel|island|inn|camp|cafe|resort|school)\b/.test(a)
    case 'craft':
      if (/manufactur/.test(w) && !/\b(?:construct|produce|create|produce|build|develop|run|manage|products?|goods|materials?|production|supply chain|automation|automate|industry game|manufacturing game|manufacturing simulator)\b/.test(t)) return false
      if (actor || /craft(?:ing)? (?:a |your |the )?(?:own )?(?:story|tale|legend|strategy|plan|destiny|experience|deck|playstyle|character|path|future|adventure|narrative|team|party|style|journey|reputation|fate|identity|dream|perfect (?:team|strategy))|manufacturing (?:date|defect)|process (?:the |your )?(?:data|information|feelings)/.test(t)) return false
      return /production|(?:gather|collect|extract) (?:raw )?(?:resources|materials)|produce (?:goods|products|food)|craft(?:ing)? (?:items|system|tools|materials|equipment|weapons)/.test(w) || materials.test(t)
    case 'business':
      if (actor || /(?:at |for |pay |paying |what |terrible |heavy |high |ultimate |terrifying |steep |terrible |blood |fixed |retail |discounted |suggested |low |reduced |small |purchase |the )price(?: of | to | for |$)|price (?:tag|of|to pay)|trading cards?|trading card game|customer (?:reviews?|support|service team)|sell (?:your |their )?(?:soul|out)|non[- ]?profit|global economy|economy (?:class|of scale[s]?)|trading places/.test(t)) return false
      return /\b(?:run|open|manage|earn|deliver) (?:a |the |your )?|shopkeep|management game|supply chain/.test(w) ||
        /\b(?:buy|buying|harvests?|trade|shop|supply|orders?|products?|goods|produce|money|cash|market[s]?|shopkeeper|store|business|paying|company|empire|restaurant|storefront|stock|funds|revenue|profits?|economics|costs?|sales|demand|industries|merchants?|marketplace|serve|satisfy|pay|crops?|customers?|clients?|inventory|selling|price[s]?|earn|warehouse|build|manage|coins?|gold|resources?|tycoon|factory|services?|items?|equipment|food|materials?|craft|wares|harvest)\b/.test(b+' '+a)
    case 'harvest':
      if (actor || /(?:key|essential|core|main|secret|perfect|right|classic) ingredients? (?:for|of)|harvest (?:of|moon|festival)|ingredients? (?:of|for) (?:an? )?(?:great|perfect|good|success|adventure)|bake (?:a |your )?game/.test(t)) return false
      return /(?:farm|grow |cook|plant |gardening|bake )/.test(w) ||
        /\b(?:resources?|seeds?|plants?|fruit[s]?|trees?|vegetables?|crops?|fields?|food|dishes?|gather|recipes?|ingredients?|mix|farm|plant|craft|gardens?|vegetation|fishing|goods|own|materials?|eat|buy|sow|collect|bake|produce|find|sell|grow|cooking|cook|make|combine|brew|meals?)\b/.test(b+' '+a)
    case 'outfit':
      if (actor || /(?:dress up as|dress (?:your|the) wounds|arrange (?:your|the) (?:team|deck|cards?|forces|units?|schedule|army|troops?|inventory)|furniture (?:factory|shop|store))/.test(t)) return false
      if (/^(?:furniture|decorations?|arrange )/.test(w)) return /\b(?:decorate|place|design|furnish|arrange|customi[sz]e|choose|buy|craft|house|home|rooms?|bedroom|own|interior|apartment|garden|shop|household|furniture|outfits?|costumes?|layout)\b/.test(b+' '+a)
      return /dress|design|decorat|customi[zs]e|combine outfits/.test(w)
    case 'collect':
      return !actor && !/(?:collection of (?:games|bonus|dlc|digital)|add to your collection (?:now|today)|collector.s|collection includes|trading cards? (?:and|available)|loyalty rewards?)/.test(t) &&
        (!/collection/.test(w) || /\b(?:cards?|creatures?|treasures?|items?|pets?|collectibles?|characters?|objects?|artifacts?|relics?|animals?|monsters?)\b/.test(t))
    case 'rotate':
      if (/link the|connect the/.test(w) && /\b(?:gate|gates|worlds?|islands?|cities|communities)\b/.test(a) && !/\b(?:puzzles?|shapes?|pieces?|lines?|beams?|tiles?)\b/.test(t)) return false
      if (actor || /\b(?:rotating (?:selection|roster|schedule|events|seasons|shops?|maps?|camera|mode)|camera|viewpoint|connect the (?:dots|world)|link the (?:worlds?|past|story)|align your(?:self| (?:interests|team|forces|army)))\b/.test(t)) return false
      return /\b(?:blocks?|circuit[s]?|light|laser[s]?|puzzles?|pipes?|light[s]?|pieces?|mirrors?|beams?|cubes?|tiles?|paths?|shapes?|grids?|boards?|mechanisms?|switches?|platforms?|gates?|bridges?|gears?|squares?|lines?|segments?|connectors?|patterns?|nodes?|rotations?|routes?|chains?|colors?|colours?|objects?)\b/.test(t)
    case 'pair':
      return !actor && (/match|sorting|hidden[- ]object/.test(w) ||
        /\b(?:tiles?|items?|shapes?|pieces?|rooms?|furniture|shelves|objects?|books?|puzzles?|goods|cards?|blocks?|colors?|inventory|closet|storage|gear|collections?|shelves|cabinet|drawers?|belongings)\b/.test(a))
    case 'logic':
      return !actor && /puzzle|puzzler|brain teasers?|spatial reasoning|riddles?/.test(w)
    case 'deck':
      return !actor && /deck|cards?/.test(w) && !/graphics card|card (?:payment|reader)|gift cards?|playing cards? (?:sold|included)/.test(t)
    case 'rhythm':
      return /rhythm game|rhythm[- ]action|beatmaps?|hit the notes/.test(w) ||
        /\b(?:music|song[s]?|rhythm|notes?|sound|dance|sync|beats?|gameplay|actions?|timing|buttons?|attack|move|jump|shoot|dodge|mechanics?)\b/.test(b+' '+a)
    case 'idle':
      return /idle |clicker game|incremental game|offline (?:progress|earnings|production)/.test(w) ||
        /\b(?:earn|gain|profit|coins|resources?|accumulate|automated|automation|auto|offline|incremental|idle|passive|generate|keep|progress|continue|gather)\b/.test(b+' '+a)
    case 'sport':
      if (/^score (?:a )?goals?$/.test(w) && !/\b(?:team|soccer|football|ball|hockey|goalkeeper|pitch|dribble|stick|net|pass|match|puck|opposing|opponents?|sports?)\b/.test(t)) return false
      return !actor && (!/swing your/.test(w) || /\b(?:golf|clubs?|bats?|racke?ts?|ball|tennis|sports?|baseball|batting)\b/.test(a))
    case 'story':
      if (/presentation|artwork|style graphics|illustrations|presentation style/.test(a.slice(0,40))) return false
      if (actor && !/visual novel|interactive/.test(w)) return false
      return /visual novel|interactive |branching /.test(w) ||
        /\b(?:choose|choices?|conversation options?|decisions?|dialogue trees?|multiple endings|branching|paths?|choices? matter|shape|influence|talk|speak|interact|dialogue options?|interrogate|uncover|investigate|interview|responses?|consequences|solve|discover)\b/.test(t)
    case 'branching':
      if (actor || /\b(?:of (?:your|their|my|his|her|our) choice|choice of (?:over|more|weapons|characters|cars|playstyles|difficulty)|(?:weapons?|builds?|gear|loadout|controls?|language|color|classes|game modes?|strategy|deck|equipment) choices?|choose between (?:different )?(?:weapons|classes|characters|modes|cars|builds|races|maps)|player.s choice award|by choice|have no choice|good choice|natural choice|obvious choice|best choice|top choice)\b/.test(t)) return false
      return /(?:multiple|different) endings|shape (?:the|your)|affect (?:the|your)/.test(w) ||
        /\b(?:endings?|narrative|branching|story|outcomes?|dialogue|consequences?|relationships?|moral|dilemmas?|decisions? matter|choices? matter|choices? (?:will |can )?(?:affect|influence|change|impact|shape|determine|alter|lead)|fate|future|destiny|alignment|decisions? (?:will |can )?(?:shape|affect|change))\b/.test(b+' '+a) ||
        /choices? (?:will |can )?(?:matter|affect|influence|change|impact|shape|determine|alter|lead)/.test(t)
    case 'social':
      return !actor && (/^befriend|dating (?:sim|game)|bond with/.test(w) ||
        /\b(?:build|develop|forge|deepen|form|pursue|create|find|foster|grow|improve|strengthen|nurture|choose|manage|make|date|dating|romance options?|friendship system|affection|court|marry|cultivate|raise|interact|influence|shape)\b/.test(t))
    case 'mystery':
      if (/uncover the truth/.test(w)) return !actor && /\b(?:mystery|case|disappearances?|clues?|investigate|investigation|evidence|deduction|detective|piece together|puzzles?|question|examine|interview|interrogate|solve)\b/.test(t)
      return !actor && (/(?:solve (?:a|the) (?:case|mystery)|interrogate|investigate)$/.test(w) ||
        /\b(?:collect|piece|solve|gather|find|follow|analy[zs]e|search|investigate|discover|investigation game|detective game|interrogate|use|examine|reveal|unravel|deduce|uncover|look|explore|interview|track|seek|connect|unearth|inspect|investigating|puzzles?|draw conclusions|accuse|social deduction)\b/.test(t))
    case 'swift':
      return !actor && !/fast[- ](?:moving|paced) (?:story|storytelling|narrative|music|soundtrack|plot|cutscenes|animation)|reflex (?:mode|technology|support|latency)|low latency|lightning[- ]fast (?:loading|load|ssd)|reflexes of (?:your|the)/.test(t) &&
        (cadence.test(b+' '+a) || /quick (?:reactions|reflexes)|split[- ]second|twitch controls|your reflexes|quick thinking/.test(t))
    case 'timing':
      return !actor && !/timing (?:and|is) (?:comedy|funny|humor)|comic timing|comedic timing/.test(t) &&
        (/precis|time (?:your|each)|rhythm|the beat|timed/.test(w) || cadence.test(b+' '+a) || /timing is (?:key|everything|crucial|critical|essential)/.test(t))
    case 'free':
      if (/^(?:relaxing|tranquil|unwind|leisurely|stress[- ]free)$/.test(w) && !/\b(?:fish(?:ing)?|walk(?:ing)?|exploration|explore|tend|growing|puzzles?|gardening|paint(?:ing)?|build(?:ing)?|design(?:ing)?|decorate|decorat(?:ing|ion)|craft(?:ing)?|manage|collect|progress|farm(?:ing)?|play at)\b/.test(t)) return false
      if (/(?:relaxing|tranquil|leisurely|stress[- ]free) (?:atmosphere|sound[s]?|music|setting|landscape|vibes?|scenery|art|visuals?|aesthetic|story|world|environment|mood)|relaxing (?:and )?(?:soothing|peaceful)|relaxing experience/.test(t)) return false
      return /(?:at your|time limit|time pressure|take your time|slow[- ]paced)/.test(w) ||
        (movementWords.test(t) && !/^(?:tranquil|unwind)$/.test(w))
    case 'plan':
      return !actor && !/plan (?:your |a )?(?:weekend|purchase|vacation|trip to)|pause (?:and|to) (?:enjoy|admire|listen|appreciate)|before you (?:act|move) on/.test(t) &&
        (agency || /strategi[sz]e|tactical planning|every (?:decision|move|choice)|plan ahead|think strategically|carefully plan/.test(w) ||
         /\b(?:planning|moves?|resources?|attacks?|strategies|tactics|routes?|steps?|strategy|carefully|manage|before|actions?|risks?|priorities|turns?|approach|decisions?|battle|gameplay)\b/.test(t))
    case 'physical':
      if (/^physics[- ]based$/.test(w) && /^\s+on\b/.test(a)) return false
      return !actor && !/momentum (?:of|in) (?:the )?(?:game|battle|team|story|campaign)|keep the momentum going|physics[- ]based (?:animation|rendering)|hardware acceleration|market|graphical|weighty (?:story|decisions?|themes?|choices?)/.test(t) &&
        (/realistic (?:driving|handling)|inertia|traction|weight distribution|build up speed|momentum[- ]based/.test(w) ||
        /\b(?:movement|drive|cars?|race|racing|swing|speed|control|move|objects?|gravity|forces?|climb|jumps?|jumping|vehicle[s]?|run|rolling|bounce|air|balance|engine|building|build|destruction|collisions?|simulation|platformer|platforming|combat|motion|puzzle[s]?|gameplay|ball|sandbox|environment|acceleration)\b/.test(b+' '+a))
    case 'fluid':
      return !actor && !/fluid animations?|fluid (?:motion|movement) (?:graphics|animation)|liquid simulation|smooth (?:camera|animations?|performance)|free camera/.test(t) &&
        (/fluid |smooth |flowing |glid|momentum|fly|traverse|roam/.test(w) || place.test(t))
    case 'reactive':
      if (actor || /\b(?:world|environments?|enemies|opponents?|ai|npcs?|characters?|citizens|creatures?|monsters?|villagers|animals|people|inhabitants|they|others|residents|foes|townsfolk|surroundings|music|soundtrack|crowds?|objects?)\b[^,;:.!?]{0,42}$/.test(b) && !/\byou\b[^,;:.!?]{0,22}$/.test(b)) return false
      if (w==='react to') return agency && !/^\s*(?:you|the player|what you|all your|how you|each other|every (?:choice|move|decision))/i.test(a)
      return /controls|quick|react fast|instant|demanding|rhythmic/.test(w)
    default:
      return false
  }
}
