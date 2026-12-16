
import {tests} from './patterns.mjs'
const unrelated=/\b(?:wishlist|wish[- ]list|buy now|subscribe|sign up|dlcs?|sequels?|prequels?|another game|next title|spin[- ]?off|predecessor|remakes?|remasters?|last game|upcoming sequel|demos?|pre[- ]?order|will feature|will include|plan to|would like to|coming soon|release trailer|game trailer|early access|inspired by|like (?:a |the )?(?:original|previous|other)|other games|elsewhere|in other titles|planned|plan to add|future update|upcoming|check out|season pass|expansion pack|supporter pack|available now|bonus content|patch notes|discount|recommended|download|edition|bundles?|soundtracks?|trailers?|reviews?|wishlisting|discord|developers?|roadmap|developers?|playtest|non[- ]interactive|passive effect|release date|cutscenes?|cinematic|backstory|in the background|lore|screenshot|artwork|spectate|background music|i love|we love|i played|award[- ]winning|we hope|we expect|we intend|will be added|planned for|previously|used to|system requirements|as seen in|price of|payment|real money|in[- ]app|credits?|unreleased|concept|hardware|our next game|franchise|spoilers?|our website|join us)\b/i
const negated=/\b(?:no|not|none|never|nowhere|nobody|nothing|neither|nor|without|cannot|lack(?:ing|s)?|disabled|disables|instead of|rather than|unlike|non[- ]|removed|remove|forbid|exclude|prevent|stop you|only watch|missing|unavailable|impossible|fails? to|unable to|too late to|imagine if|can no longer|does little to|avoids? having to|replaces? the need to)\b|n['’]t\b/i
const autonomous=/\b(?:automatically|autonomous(?:ly)?|on (?:its|their|his|her) own|on your behalf|auto[- ]?(?:pilot|play|battl\w*|combat|driv\w*|dodg\w*|attack\w*|run\w*|chess|movement)|controlled by (?:the )?(?:ai|computer)|ai[- ](?:driven|controlled)|plays itself|by itself|watch (?:as|how|your|a|the)|observe (?:how|as)|sit back|let (?:the|your|them)|passively|passive income|while you (?:are|sleep)|in your absence|for you|spectators?|on its own|on their own|other players? (?:can|must|will|may|do)|someone else|non[- ]player)\b/i
const actor=String.raw`\b(?:it|he|she|they|other players?|npcs?|enemies|enemy|allies|opponents?|people|companions?|monsters?|rivals?|soldiers?|pets?|animals?|customers?|residents?|guards?|civilians?|creatures?|foes?|agents?|villagers?|characters?|robots?|citizens?|ai|computer|bots?|bosses|boss|background|weather|environment|music|world|game|system|ships?|drivers?|units?|objects?|settlers?|team[- ]?mates?|passengers?|legends?|protagonists?|heroes|hero|colonists?|friendlies|mobs?|inhabitants?)\b`
const afterActor=new RegExp(actor+"(?:[ ,]+(?:will|to|can|also|may|must|might|should|shall|who|that|which|have|are|is|you|make|help|see|able|themselves|have|learn|try|begin|start|often|always|sometimes|now|even|still|just|naturally|each|then|including|and|all|constantly|easily|already|in|turn|randomly|regularly|tend|quickly|only|also|rapidly|must|cleverly|immediately|swiftly|their|own|they|when|while)){0,8}\\s*$","i")
const thirdParty=new RegExp(actor+"(?:\\W+\\w+){0,3}\\s+(?:can|will|may|must|might|should|are able|know how to|are free to|have to|try to|learn to|that|which|who|always|play on their own|to|each)\\b","i")
const player=/\b(?:you|you['’](?:ll|re)|the player|players|you and your (?:friends|allies|team|companions)|player)\s+(?:(?:are|now|also|can|will|must|may|should|shall|need to|have to|are able to|are free to|will have to|will need to|have the option to|can even|are going to|get to|have the freedom to|are tasked with|simply|want to|have a chance to|have the ability to|are given the option to|choose to|try to|must then|will be able to|need to carefully|then|strategically|carefully|learn to|just|fully|directly|quickly|freely|yourself|even|manually|personally)\s+){0,4}$/i
const command=/^(?:act|adapt|adjust|advance|allocate|arrange|assemble|avoid|balance|battle|be|be careful|beat|become|board|bring|build|buy|carry|challenge|change|choose|clear|climb|collect|combine|command|compete|complete|connect|conquer|construct|control|coordinate|craft|create|cross|customize|cut|dash|decide|defeat|defend|deploy|design|destroy|develop|direct|discover|dive|dodge|dominate|drift|drive|earn|engage|enjoy|enlist|enter|equip|escape|evade|expand|experience|exploit|explore|face|farm|fight|figure|find|find out|fly|forge|gain|gather|get|go|grab|grapple|grow|guide|help|hide|hire|hunt|imagine|immerse|improve|interact|interrogate|invest|investigate|join|jump|keep|land|lead|learn|look|maintain|make|manage|master|match|move|navigate|observe|open|optimize|organise|organize|outsmart|outwit|overcome|paint|participate|perfect|perform|pick|pilot|place|plan|play|prepare|progress|protect|pursue|race|raise|reach|recruit|research|restore|reveal|ride|rise|roam|roll|run|sail|scale|search|see|seize|select|sell|send|set|shape|share|skate|slash|sneak|solve|sort|spend|stand|start|stay|steer|step|study|survive|swap|swim|swing|take|tame|tap|team up|test|think|track|trade|train|transform|travel|traverse|turn|uncover|unleash|unlock|upgrade|use|utilize|visit|walk|watch out|wield|witness|work)\b/i
function playerActs(prefix,mode,raw){
  const lead=prefix.replace(/^[^a-z0-9]+/i,'')
  if(/\b(?:ordered?|tell|force|help|watch|let|make|command|see|encourage|allow|allows|allowing|guide|assist|hire|assign|train|have|convince|instruct|ask|teach|send|the|control) (?:the |a |your )?(?:[\w'-]+ ){0,3}(?:enemy|enemies|boss|them|characters?|npcs?|workers?|units?|allies|troops?|ships?|companions?|colonists?|citizens?|bots?) (?:to |as they )?$/i.test(lead))return false
  if(/\b(?:watch|see|observe) .{0,60}\b(?:as|how|while|and) $/i.test(lead))return false
  if(/\b(?:watch|see|observe|ask|tell|let|allow|help|order|instruct|enable|force|command|assign|send|teach|hire|encourage|have|make) (?:the |a |an |your |their |our |his |her )?(?:other |friendly |new |nearby |young )?(?:teammates?|guards?|them|allies|ally|villagers?|npcs?|citizens?|friends?|robots?|characters?|workers?|computer|opponents?|enemies|bots?|companions?|pets?|rivals?|soldiers?)\b[^;.!?]*$/i.test(lead)&&!/\byou (?:must|can|will|need to|have to|also) $/i.test(lead))return false
  if(lead&&afterActor.test(lead))return false
  if(/\b(?:the|a|an|your|our|their|all|its|other|one|two|these|his|her) (?:[\w'’-]+ ){0,3}(?:ally|friend|companion|avatar|character|defender|attacker|army|enemy|villager|worker|teammate|soldier|unit|vehicle|animal|agent|bird|customer|party member|opponent|pet|monster|object|boss|bosses|robot|creature|survivor|rider|guard|pilot|ai|npc|citizen|crowd|bot|dog|cat)s? (?:to |can |will |must |is able to |are able to |may |as they |as it |and |that |automatically |constantly |quickly |also |always |even |usually |often |themselves ){0,4}$/i.test(lead)&&!/\b(?:you |you'll |players? )$/i.test(lead))return false
  if(/\b(?:ask|order|assign|let|tell|command|help|have|allow|force|lead|guide|encourage|hire|instruct|watch|observe|see|make) (?:a |an |your |the |their |his |her |some )?(?:[\w-]+ ){0,4}(?:allies|ally|workers?|troops?|friends?|characters?|crew|companions?|units?|villagers?|guards?|heroes|monsters?|enemies|others?|npc|army|pets?|animals?|agents?) (?:to |as they |and )?$/i.test(lead))return false
  if(mode==='timed'){
    const start=raw.match(/^(?:turn[- ]based|real[- ]time)\b/i)?.[0]||''
    const body=raw.slice(start.length)
    if(/\b(?:enemy|enemies|ai|opponents?|non[- ]player|villagers|customers|the world|system|computer|they|npcs?|he|she|it|pets?|companions?)\b/i.test(body))return false
    if(!/\b(?:you|players?)\b/i.test(body)&&!/\b(?:action|battles?|combat|tactics|strategy)[ –:—-]+[A-Z][a-z]+\b/.test(body)&&!/\b(?:and|to) (?:command|lead|control|deploy|move|build|take control of|place|manage)\b/i.test(body))return false
    return true
  }
  if(mode==='beat'&&/\b(?:you|players?|rhythm game)\b/i.test(lead)&&!thirdParty.test(lead))return true
  if(mode==='effect'||mode==='direct'||mode==='turn'){
    if(/\b(?:npc|enemy|rival|other player|bot|ai|character|opponent|guard|companion|hero|computer|citizen|villager|monster|pet|animal|robot|they|he|she|foe|world|environment|character)s?(?:['’]s|['’])?(?: [\w'-]+){0,4}\s*$/i.test(lead))return false
    if(mode==='turn'&&/^(?:each|every|this|in each|every) turn,? (?!you |players? )/i.test(raw)&&lead.trim())return false
    if(mode==='effect'&&!/\b(?:your|you|players?)\b/i.test(raw+' '+lead))return false
    return true
  }
  if(!lead||player.test(lead))return true
  if(/\b(?:allows?|lets?|allowing|letting|enables?|helps?|gives?) (?:the )?(?:you|players?)(?: to)?\s+$/i.test(lead))return true
  if(/^(?:then |simply |carefully |freely |strategically |(?:as|with|in|on|during|after|before|at|from|once|by) [^,]{1,62}, (?:you (?:can |must |will )?)?|(?:and|or) |(?:how (?:do|will)|can|will) you )$/i.test(lead)&&!thirdParty.test(lead))return true
  if(!/(?:[,;:]| (?:and|or|to|then|while|but|&|must|can|also|even|will|can also))\s+$/i.test(lead))return false
  const recent=lead.slice(-116)
  if(thirdParty.test(recent)&&!/\byou (?:can |will |must )?[^,;:]{1,70}(?:,| and| or) $/i.test(recent))return false
  if(/\b(?:them|it|us|her|him|who|their|others|opponents?|teammates?|enemy|allies|units?|guards?|they|npc|computer|villagers?|enemies|bots?|he|she|someone|agents?|customers?|ai|creatures?|robots?)\b(?: [\w'-]+){0,3} to $/i.test(recent))return false
  return command.test(lead)||/\b(?:you(?:['’]ll)?|players?) (?:can |will |must |get to |have to )?[\w'-]+/i.test(recent)
}
function fit(code,phrase,line,before,after){
  if(code==='leisure'&&/\b(?:productivity|focus|studying|study session|motivation|productivity tool|focus sessions?|background|desktop|pomodoro|while you work|work at|work and study)\b/i.test(line))return false
  if(code==='beat'&&/groove|dance/i.test(phrase)&&!/\b(?:hit|jump|input|press|step|move|notes?|match|keys?|tap|controls?|commands?|dodge|dance moves?|hand|timing|kick|drum)\b/i.test(line))return false
  if(code==='impact'&&/\b(?:old version|previous|original game|other games?|cinematic|npcs?|enemies|computer|trailer|video|cutscene|wishlist|want|request|planned|should|would|may|might|used to|aim to|future|lack of|we plan)\b/i.test(line))return false
  if(code==='live'&&/\b(?:rendering|weather|streaming|economic data|sports data|ray tracing|commentary|replays?|events?|real[- ]time traffic|render|lighting|shadows|audio|replica|graphics|third party|pause|turn[- ]based)\b/i.test(line))return false
  if(code==='turn'&&/\b(?:replac\w*|unlike|instead|previous(?:ly)?|vs|compared to|real[- ]time)\b/i.test(phrase))return false
  if(code==='beat'&&/^(?:time to beat|time to the beat)$|to beat$/i.test(phrase))return false
  if(code==='beat'&&/\bmusic$/i.test(phrase)&&!/\b(?:beat|beatmap|rhythm|timing|sync|rhythmic)\b/i.test(line))return false
  if(code==='turn'&&/take turns playing$/i.test(phrase)&&/^\s+as\b/i.test(after))return false
  if(code==='fluid'&&/freely move/i.test(phrase)&&/^\s+(?:the |your |any )?(?:camera|cursor|objects?|items?|pieces?|icons?|furniture|blocks?|menu|tiles?)\b/i.test(after))return false
  if(code==='reaction'&&/builds?|designs?|layouts?|download|menu|input lag|latency|story|fate|costumes?|settings?|modes?|loadouts?|textures?|graphics|xp|destiny|outfits?|options menu|channels?/i.test(line))return false
  if(code==='response'&&/latency|input lag|monitor|hardware|game settings|graphics|menu\b|remote play/i.test(line))return false
  if(code==='coast'&&/\b(?:market|financial|business|stock|team momentum|campaign|economic|political|profit|story|economy)\b/i.test(line))return false
  if(code==='steer'&&/multiple planes|gravity[- ]defying sky|dive into (?:[\w'’-]+ ){0,2}island|(?:your|their|the|a) (?:car|airship|train|ship|drone|bus|vehicle) (?:your|their|the|a) /i.test(phrase))return false
  if(code==='steer'&&/\b(?:rental|company|management|fleet|dispatch|business|traffic|dealership|mechanic|vehicle simulator where|repairs?|for sale|train station)\b/i.test(line))return false
  if(code==='plan'&&/by spending|plan staff|select a|buy in|crafting recipes?|payment|manage (?:scarce|limited) (?:[\w-]+ ){0,3}(?:materials|resources) to (?:buy|unlock) the game/i.test(phrase))return false
  if(code==='budget'&&/set (?:the |your )?(?:water|food|staff|fuel|gold|energy|materials|inventory|supplies)|(?:spend|save|invest) (?:your )?(?:hard[- ]earned )?(?:money|cash) (?:on|to) (?:the game|dlcs?|a copy)/i.test(phrase+after.slice(0,50)))return false
  if(code==='dodge'&&/\b(?:while|who|which|but|that|set up|as a|as the|as your|through explosive bullet)\b/i.test(phrase))return false
  if(code==='sequence'&&/(?:for (?:all|the|that)|whole|follow|check out|dlc|already|battle pass|unlimited|while|getting|before|into the|for the|endless|team new)/i.test(phrase))return false
  if(code==='choice'&&/\bmatters?$/i.test(phrase)&&!/\b(?:consequences?|endings?|effects?|impacts?|affect|alter|shape|results?|influence)\b/i.test(line))return false
  if(code==='chain'&&/\b(?:winning combos|chain combos of|walk or run)\b/i.test(phrase))return false
  if(code==='chain'&&/\bcombos?\b/i.test(phrase)&&!/\b(?:moves?|fights?|fighting|combat|attacks?|punch\w*|kick\w*|brawl\w*|weapon\w*|abilities|skills?|action|physical|enemy|enemies|strike\w*|dodg\w*|defeat|battle|slash\w*|damage|jumps?|perform|special moves?|execut\w*|tricks?|aerial|dash\w*)\b/i.test(line))return false
  if(code==='fork'&&/how to (?:play|run|make|go|use|enjoy|take|do)\b/i.test(phrase))return false
  if(/\b(?:auto|non)[- ]$|(?:^|\s)(?:without|no|not|cannot|avoid|stop|prevent|never) $/i.test(before))return false
  if(/\b(?:because|when|during|while|that|which|help|to|after|where|before|or|then|when|who|players|story|they)\b/i.test(phrase)&&code==='steer')return false
  if(/\b(?:every|a|the) choice matters\b/i.test(phrase)&&!/\byour (?:choice|decision|actions?)|consequences|endings?\b/i.test(line))return false
  if(code==='coast'&&!/\b(?:mov\w*|vehicle\w*|driv\w*|momentum[- ]based|run\w*|accelerat\w*|drift\w*|corner\w*|brak\w*|swing\w*|ski\w*|skate\w*|control\w*|roll\w*|speed|steer\w*|jump\w*|fly\w*|cars?|racing|air|gravity|physics|bounc\w*|land\w*|curves?|inertia)\b/i.test(line))return false
  if(code==='fluid'&&/\b(?:camera|animation|framerate|graphics|train|ships? that|performance|music|flow of|going|forward in time)\b/i.test(phrase+' '+after.slice(0,23)))return false
  if(code==='budget'&&/\b(?:real[- ]world|real money|free to play|buy|purchases?|store page|deal damage|with friends|adjust the price of the game)\b/i.test(phrase+' '+after.slice(0,23)))return false
  if(code==='steer'&&/\b(?:command|build|design|repair|own|collect|management|manage|upgrade|sell|hire|customize|train|army|fleet|squad|team|turn[- ]based|business|transport company|trading|tycoon|dispatch|simultaneous|autonomous|motorcycle club|production|company|crew of|army of|control of|camera|path of|through the levels?|to the|off the|between the levels?|ship of|traffic|timetable)\b/i.test(phrase+' '+after.slice(0,23)))return false
  if(code==='sequence'&&/\b(?:steam|upper|below|flight|ship|sun|pool|double|boat|outside|cargo|landing|patio|wood|wooden|fence|outdoor|pirate|shipbuilding|aircraft|house)\b/i.test(line)&&/\bdecks?\b/i.test(phrase))return false
  if(code==='sequence'&&/\bdecks?\b/i.test(phrase)&&!/\b(?:cards?|deck[- ]?build\w*|trading card|card[- ]based|decks?|deck of|draw|hand|spells?|synergies)\b/i.test(line.replace(phrase,''))&&!/deck of cards|card deck/i.test(phrase))return false
  if(code==='chain'&&/\b(?:card|trading|match|puzzle|ingredient|deck|recipe|build|weapon|item|class|skills? and|gear|ability|tile|strategy|terrain|characters?|block|tower|synerg\w*)s?\b/i.test(line)&&/combos?/i.test(phrase))return false
  if(code==='inspect'&&/\b(?:time differences?|differences? between|find (?:the )?clues? (?:on how to|in your library)|evidence of purchase)\b/i.test(phrase+' '+after.slice(0,20)))return false
  if((code==='turn'||code==='reaction'||code==='window')&&/\b(?:time your|each turn|per turn|on your turn)\b/i.test(phrase)&&/\b(?:bend|corner|tracks?|driving|curves?|steering wheel|lapping|racing)\b/i.test(line))return false
  return true
}
export function fromStore(item){
  if(!item||typeof item.description!=='string'||typeof item.summary!=='string'||item.lang!=='english')return []
  const text=item.summary+'\n'+item.description
  const results=new Map()
  for(const m of text.matchAll(/[^.!?|\n]+[?]?/g)){
    const line=m[0]
    if(line.length>600||line.length<6||line.endsWith('?')||unrelated.test(line)||autonomous.test(line))continue
    const trimmed=line.replace(/\bwithout (?:a |any |the )?time (?:limits?|pressure|constraints?)\b/gi,'')
    if(negated.test(trimmed))continue
    const previous=text.slice(Math.max(0,m.index-125),m.index)
    if(/\b(?:dlc|trailer|other games|new expansion|coming soon|roadmap|wishlist|bundle|bonus content|previous edition|content pack|upcoming|developer interview|this demo|customer review|user review)\b/i.test(previous))continue
    for(const [code,pattern,mode] of tests){
      if(results.has(code))continue
      for(const hit of line.matchAll(pattern)){
        const phrase=hit[0],left=line.slice(0,hit.index),after=line.slice(hit.index+phrase.length)
        if(phrase.length>100||!playerActs(left,mode,phrase)||!fit(code,phrase,line,left,after))continue
        results.set(code,{code,at:m.index+hit.index,size:phrase.length})
        break
      }
    }
  }
  return [...results.values()]
}
