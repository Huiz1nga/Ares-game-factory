// Mechanics only, not a language model or a lookup keyed to a particular game.
// Never execute product text. A hit is a lead for a playable slice, not a claim
// about the controls of the original title. Keep code + offsets, not store prose.
export const lexicon={
  swift:/\b(?:fast[- ](?:paced|moving|action|reflexes)|quick (?:reflexes|reactions)|split[- ]second|lightning[- ]fast|reflex(?:es)?|twitch (?:action|controls)|quick thinking)\b/i,
  timing:/\b(?:precise timing|perfectly[- ]timed|precis(?:e|ion) (?:jumps?|movement|platforming|timing|controls?|aim)|time (?:your |each )(?:moves?|shot|attack|jump|swing|actions)|timing (?:is|your|and)|rhythm[- ]based|to the beat)\b/i,
  free:/\b(?:at your (?:own )?pace|no time (?:limit|pressure)|without (?:a )?time (?:limit|pressure)|stress[- ]free|slow[- ]paced|relaxing|leisurely|tranquil|unwind|take your time)\b/i,
  plan:/\b(?:strategi[sz]e|tactical planning|carefully (?:choose|plan|manage)|plan (?:ahead|your|each|every|out)|think (?:ahead|strategically|carefully)|before you (?:act|move|strike)|pause (?:and|to)|every (?:choice|decision|move) (?:counts|matters)|weigh (?:your|the)|deliberate(?:ly)? (?:action|combat|decisions))\b/i,
  physical:/\b(?:inertia|momentum[- ]based|weighty|momentum|build up speed|traction|realistic (?:physics|handling)|physics[- ](?:driven|based)|weight distribution|acceleration|gravitational pull|realistic driving)\b/i,
  fluid:/\b(?:fluid (?:movement|combat|controls|motion|platforming|animations)|smooth (?:movement|controls|flight|flying|gliding)|keep (?:your|the) momentum|flowing movement|freely (?:fly|explore|traverse|roam)|glid(?:e|ing) (?:around|through|across))\b/i,
  reactive:/\b(?:responsive controls|instant(?:aneous)? (?:response|feedback|movement)|quickly (?:react|dodge|switch|respond)|react (?:fast|quickly|to)|demanding (?:combat|platforming)|rhythmic (?:action|combat)|precise controls)\b/i,
  decisions:/\b(?:turn[- ]based|in turns|take turns|per turn|each turn|end (?:a|the|your) turn|on your turn|next turn|action points?|grid[- ]based|tile[- ]based)\b/i,
  strategy:/\b(?:strategy game|strategic (?:combat|battles?|placement|planning|decisions|choices)|tactical (?:battle|combat|moves|decisions|gameplay|choices)|tactics game|outmaneuver|command (?:your|an|a)|plan your (?:next )?move)\b/i,
  deploy:/\b(?:recruit|deploy|position (?:your|the)|place (?:the|your) (?:units?|towers?|troops?)|territor(?:y|ies)|command (?:a|your) (?:squad|team|army)|control (?:a|your) (?:squad|team|army)|units? in (?:battle|combat))\b/i,
  defense:/\b(?:tower[- ]defen[cs]e|defend (?:your |the |a )?(?:base|town|city|home|village|castle|kingdom|core|garden|settlement)|waves? of (?:enemies|foes|monsters|creatures|invaders)|set (?:up )?(?:towers?|traps))\b/i,
  travel:/\b(?:explore|exploring|exploration|trek (?:through|across)|roam (?:the|through|freely)|hike|traverse|wander (?:through|across)|journey (?:through|across))\b/i,
  waypoints:/\b(?:navigate|find your way|reach the (?:top|end|goal|exit)|pathfinding|find (?:a|the) (?:path|exit|way)|choose your (?:route|path)|solve the maze|uncharted lands|discover (?:hidden |new )?(?:areas|places|locations)|uncover (?:secrets|mysteries)|checkpoints?|landmarks?)\b/i,
  shelter:/\b(?:survive|survival|scaveng(?:e|ing)|collect (?:supplies|resources)|gather (?:food|materials|resources)|find (?:food|supplies|shelter)|manage (?:your )?(?:fuel|supplies|stamina|resources))\b/i,
  avoid:/\b(?:dodge|dodging|avoid (?:the |your )?(?:enemy|enemies|danger|obstacles|attacks?|bullet|trap|threat|monster|hazard)|evade|evading|escape (?:from|the)|flee|outrun|stay alive|hide from|sneak past|stay out of sight)\b/i,
  horde:/\b(?:bullet hell|hordes?|swarms?|endless waves|waves of enemies|waves of monsters|auto[- ]attacks?|survivors[- ]like)\b/i,
  reward:/\b(?:pick up|power[- ]ups?|upgrades?|level[- ]up|choose (?:your|an?) (?:upgrade|abilit|skill)|loot|collect (?:bonuses|gems|coins|items|orbs|stars|tokens))\b/i,
  combo:/\b(?:combos?|chain (?:attacks?|moves?|hits?)|counters?|counterattack|parry|parrying|block(?:ing)? (?:and |or )?(?:dodge|parry|attacks?)|counter[- ]attack|perfect dodge|dashing|master (?:the|a) (?:moves|timing)|timed (?:blocks?|dodges?))\b/i,
  duel:/\b(?:fight(?:ing)? (?:against|your|a |the )|close[- ]quarters|hand[- ]to[- ]hand|action[- ]rpg|action[- ]adventure|beat[ -]'?em[ -]up|martial arts|brawlers?|hack[- ](?:and|n)[- ]slash|melee combat|fighting game|boss (?:fights?|battles?)|action (?:game|combat)|action role[- ]playing)\b/i,
  aim:/\b(?:test your aim|take aim|aim(?:ing)? (?:at|and|for|with|carefully|precisely)|hit (?:the|your|moving) targets?|moving targets?|track (?:moving|your) targets?|point and shoot|line up (?:your|the) shot|crosshairs?|precision aiming|photo(?:graphy)? (?:mode|game)|take (?:a )?(?:photo|picture)s? of)\b/i,
  shooter:/\b(?:first[- ]person shooter|third[- ]person shooter|top[- ]down shooter|shooter game|shoot[- ]'em[- ]up|shooting game|twin[- ]stick|tactical shooter|arcade shooter|competitive fps)\b/i,
  platform:/\b(?:platformers?|platforming|platform jumps?|precision platformer|double[- ]jump|jump (?:over|from|across|on|between|through|your way)|wall[- ]jump|parkour|jumping (?:puzzles|between|from))\b/i,
  flight:/\b(?:flying (?:through|across|around)|soar (?:through|across|above)|pilot (?:your|an? |the )|gliding|flight simulat(?:or|ion)|fly (?:through|across|over|your|around)|take to the skies)\b/i,
  cars:/\b(?:racing (?:game|car|simulator)|race (?:the|across|through|against)|drift(?:ing)?|behind the wheel|driver['’]s seat|take the wheel|drive (?:a|an|the|your)|rally cars?|kart (?:racing|racer)|drive through|hit the road)\b/i,
  rotate:/\b(?:rotate|rotating|flip and|turn the tiles?|connect (?:the|matching)|connect pipes?|align (?:the|your)|guide the (?:light|beams?)|circuit[s]? puzzles?|link (?:the|two)|rotate and|sliding (?:block|tile)|move (?:the|a) (?:blocks?|pieces?|tiles?))\b/i,
  logic:/\b(?:logic(?:al)? puzzles?|puzzle[- ](?:platformer|game|solving|adventure)|solve (?:[a-z]+ ){0,3}puzzles?|puzzlers?|puzzle mechanics|environmental puzzles|brain teasers?|spatial reasoning|solve (?:the )?riddles?)\b/i,
  pair:/\b(?:match[- ](?:three|3|two|pairs?)|tile[- ]matching|matching (?:pairs?|games?|puzzles?|tiles?)|sort(?:ing)? (?:the |your )?(?:items|objects|blocks|colors|cards)|merge (?:two|the|items|objects)|organize (?:items|your)|rearrange (?:the|your)|find (?:the )?hidden objects|hidden[- ]object)\b/i,
  builder:/\b(?:city[- ]builder|build (?:the |a |your )?(?:own )?(?:city|town|village|base|world|empire|colony|house|settlement|factory|farm|home|park|garden)|construct (?:a |your )?(?:city|buildings|base|colony|settlement)|base[- ]building|city[- ]building|construction game|place (?:tiles|buildings)|build and manage)\b/i,
  craft:/\b(?:craft(?:ing)? (?:new|tools|your|items|weapons|materials|equipment|a |and|system|resources)|production (?:line|chain|process)|manufactur(?:e|ing)|collect (?:raw )?(?:materials|resources)|gather (?:raw )?(?:resources|materials)|produce (?:goods|products|food)|process (?:the|your|raw)|extract resources|automate (?:the|your|production))\b/i,
  business:/\b(?:sell|prices?|customer[s]?|profits?|trading|deliver (?:goods|orders)|earn (?:coins|money|cash|gold)|shopkeep(?:er|ing)|run (?:a|the|your) (?:business|restaurant|shop|store|company|farm)|open (?:a|your) (?:shop|restaurant)|management game|manage (?:a |your )?(?:store|business|restaurant|company|shop|farm|city|factory|colony)|economy|supply chain)\b/i,
  harvest:/\b(?:farm(?:ing)? (?:game|simulat|life)|grow (?:a |your |different )?(?:crops|plants|garden|vegetables)|gardening|harvest|plant and|cook(?:ing)? (?:delicious|food|dishes|meals|game)|ingredients|bake (?:a|your)|plant (?:seeds|crops))\b/i,
  outfit:/\b(?:decorate|decorating|furniture|dress[- ]up|design (?:a|your) (?:home|house|room|garden|outfit)|dress (?:your|the)|decorations|combine (?:outfits|items)|arrange (?:your|the)|customi[sz]e (?:your|the|a) (?:space|room|home|outfit|garden|house))\b/i,
  collect:/\b(?:collect(?:ing)? (?:the |all |different |unique |rare |various |[0-9]+ ){0,4}(?:cards?|creatures|items|pets|characters|animals|monsters|treasures|artifacts|collectibles|pieces|relics|objects|flowers)|collection of items|complete (?:a|your|the) collection|add to your collection|find (?:all|hidden) (?:items|objects|collectibles))\b/i,
  story:/\b(?:visual novel|narrative[- ]driven|interactive (?:novel|story|fiction|drama|adventure)|branching (?:narrative|story)|story[- ]driven|storytelling|story[- ]rich|dialogue|conversations?)\b/i,
  branching:/\b(?:choices?|multiple endings|consequences|shape (?:the|your) (?:story|future|destiny)|make (?:your |difficult |important |meaningful )?decisions?|choose (?:between|how to)|different endings|affect (?:the|your) (?:story|ending))\b/i,
  social:/\b(?:relationships?|befriend|friendship|romance|romantic|love story|dating (?:sim|game)|bonds? with|fall in love|bonding)\b/i,
  mystery:/\b(?:clues?|investigat(?:e|ion)|detective|deduction|evidence|solve (?:a|the) (?:mystery|case)|uncover (?:the )?truth|interrogat(?:e|ion))\b/i,
  deck:/\b(?:card (?:game|battle|combat)|deck[- ]?building|cards? in (?:your )?hand|build (?:a |your )?(?:own )?deck|play (?:your |the )?cards|card[- ]based|deckbuilder|draw cards?|deck of cards|draft(?:ing)? cards?)\b/i,
  rhythm:/\b(?:rhythm game|music[- ]based|music[- ]driven|in sync with|to the beat|to the rhythm|hit the notes|beatmaps?|rhythm[- ]action)\b/i,
  idle:/\b(?:idle game|incremental game|clicker game|idle rpg|offline (?:progress|earnings|production)|while (?:you['’]re |you are )?(?:away|offline)|automate (?:the |your )?(?:gathering|production|process))\b/i,
  sport:/\b(?:kick the ball|pass the ball|score goals|make a shot|dribble|shoot hoops|score a goal|swing your|play tennis|penalty (?:shootout|kick)|football game)\b/i
}
const negative=/\b(?:not|never|no|without|wish(?:list)?|coming soon|planned|we plan|non[- ]interactive|does not|isn.t|not just|other games|check out|in (?:a )?future updates?)\b/i
function extractLine(text,begin,out){
  if(!text||typeof text!=='string')return
  for(const m of text.matchAll(/[^.?!;|:\r\n]+/g)){
    const line=m[0]
    if(line.length>800)continue
    for(const [id,re] of Object.entries(lexicon)){
      if(Object.hasOwn(out,id))continue
      const hit=re.exec(line)
      if(!hit)continue
      const at=hit.index
      const nearby=line.slice(Math.max(0,at-40),at+hit[0].length)
      if(negative.test(nearby)&&!(id==='free'&&/no time|without (?:a )?time/i.test(hit[0])))continue
      out[id]=[begin+m.index+at,hit[0].length]
    }
  }
}
export function extract(row){
  const hits={}
  extractLine(row.summary,0,hits)
  extractLine(row.description,row.summary.length+1,hits)
  return hits
}
const key=t=>String(t||'').replace(/[®™©]/g,'').normalize('NFKD').toLowerCase().replace(/[\s\p{P}\p{S}\u0300-\u036f]/gu,'')
export function matches(record,snapshot){
  return snapshot.id===record.steamId&&Boolean(key(snapshot.name))&&[record.en,record.title,...(record.aliases||[])].some(alias=>key(alias)===key(snapshot.name))
}
