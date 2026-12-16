// 从句主体先行。纯语句分析不接收作品、题材、编号、上游分数或玩法候选。
const deny=/\b(?:no|not|never|none|neither|without|cannot|can['’]t|won['’]t|don['’]t|doesn['’]t|isn['’]t|wouldn['’]t|couldn['’]t|failed to|unable to|instead of|rather than|didn['’]t|lack(?:s|ing)?|avoid having to|removed?|prevent(?:s|ed)?|forbid\w*|impossible|used to|once could|wish(?:es)?|planned|plans? to|coming soon|upcoming|future update|roadmap|hope to|might|could have|would have|may one day|imagine|proposed|will be able to|want to add)\b/i
const ancillary=/\b(?:side[- ]?(?:quests?|missions?|activit\w*|games?)|mini[- ]?games?|bonus (?:mode|content|game)|optional (?:mode|activit\w*|challenge)|previous (?:title|games?)|expansion pack|dlc|trailer|cutscenes?|soundtrack|twitch|watch\w*(?! (?:the |your )?(?:paths?|roads?|steps?|trails?|terrain|footing|timing|surroundings)\b)|spectat\w*|achievements?|leaderboard|wishlists?|screenshots?|tutorial|digital art|art ?book|steam marketplace|microtransactions?|season pass|trading cards|mods?|modding|editors?|in the background|community|guides? on|coming to|beta test|demonstration|available separately|early access|optional extra|automatically|autoplay|on your behalf|for you|for real money)\b/i
const other=/\b(?:(?:your|other|enemy|opposing|computer|online|another|human|fellow|opponent['’]s)\s+players?|players?['’] (?:opponents?|teammates?|allies)|he|she|they|we|it|the player character|my|our|companions?|buddies|citizens?|villagers?|crews?|farmers?|enemies|enemy|characters?|heroes|guardians?|boss(?:es)?|units?|creatures?|monsters?|friends?|teammates?|allies|opponents?|rivals?|workers?|residents?|clients?|customers?|employees?|managers?|staff|people|children|soldiers?|army|team|npcs?|ai|robots?|pets?|bots?|assistants?|drones?|computers?|machines?|the game|system)\s+(?:(?:who|that|can|must|will|may|could|have|often|also|always|help|then|automatically|usually|to|even|sometimes|directly|all|are able to)\s+){0,5}$/i
const order=/\b(?:order|allow|assign|command|force|let|teach|pay|tell|make|hire|witness|enable|ask|send|help|have|rely on|make sure|see|cause|get)\s+(?:\w+[ -]){0,6}(?:companions?|workers?|them|others|friends?|players?|allies|characters?|npcs?|crew|employees?|staff|residents?|units?|villagers?|team|robots?|troops)(?: to)?\s*$/i
const explicit=/\b(?:you(?:['’]ll)?|players?|the player|as a player you|your task is to|your job is to|your goal is to|it['’]s up to you to|your mission is to)\s+(?:(?:can|will|must|may|have to|need to|get to|will have to|must also|should|might need to|have the option to|are able to|are free to|are tasked to|are tasked with|choose to|are required to|decide to|also|even|only|then|strategically|directly|freely|manually|yourself|carefully|gradually|now|quickly|finally|either|personally|to)\s+){0,5}$/i
const imperative=/^(?:act|adventure|avoid|battle|balance|become|begin|break|bring|build|buy|capture|change|choose|climb|collect|combine|command|complete|conquer|construct|control|craft|create|customi[sz]e|dash|decide|defend|design|destroy|develop|discover|dodge|drive|earn|equip|establish|evade|experience|expand|explore|face|fight|find|fly|follow|form|gain|gather|get|go|grow|guide|head|help|hide|hire|hunt|invest|investigate|join|jump|keep|learn|lead|level|live|look|loot|make|manage|master|meet|move|navigate|open|overcome|pick|place|plan|plant|play|prepare|protect|race|raise|read|recruit|restore|return|run|scavenge|search|select|sell|send|set|solve|start|step|stock|supply|survive|take|trade|train|refund|rotate|redistribute|reallocate|bake|brew|craft|serve|cook|brew|display|decorate|design|furnish|fulfill|deliver|travel|try|uncover|unlock|upgrade|use|venture|win|work)\b/i
function head(s){
  return s.replace(/^[\s•★✓*#\d:|▶–—-]*/u,'')
    .replace(/^(?:(?:now|then|manually|carefully|strategically|directly|freely|first|next|finally|also|gradually|quickly|simply|and|or|even|either)[, ]+){1,3}/i,'')
}
function subject(left){
  const s=head(left)
  if(!s)return 'command'
  if(other.test(s)||order.test(s)||/\b(?:other|enemy|remote|another|online|friends?|both|two|three|four|allied|opposing|more|fellow|co[- ]op) players?\s/i.test(s))return ''
  if(/\b(?:watch|see|tell|ask|pay|order|force|your enemies want|guide teaches|fictional)\b[^,;:]{0,54}$/i.test(s))return ''
  if(explicit.test(s))return 'direct'
  // 破折号后补充说明玩家可以执行的操作，前句必须明确指向玩家。
  if(/\b(?:you can|you will|you must|you['’]ll|you have to)\b[^.;:]{1,105}(?:--|—|:)\s*$/i.test(s)&&
    !/\b(?:they|workers?|characters?|npcs?|enemies (?:can|will|may)|tell|hire|allies|companions?|he|she|let)\b/i.test(s))return 'linked'
  if(/^(?:[^\p{L}\p{N}]*)(?:choices? matter|choices? and consequences|make choices|making decisions|shop management|sales|management|business|pricing|trading|level up|new skills)\s*:\s*$/iu.test(s))return 'command'
  const intro=s.replace(/^(?:in|on|during|when|as|after|before|at|with|using|through|from|to|once|along) [^,;:]{2,60},\s+/i,'')
  if(!intro)return 'command'
  if(/^(?:gameplay|features?|key features?|main features?|your objective|what you can do|your goal|controls|game features|how to play)\s*:\s*$/i.test(intro))return 'command'
  // 并列动作必须能回溯到本句的玩家主语或祈使句。阻断让其他人执行的指令及从句换主语。
  if(!/(?:,\s*|\b(?:and|then|or|to)\s+)$/i.test(intro)||intro.length>190)return ''
  if(/\b(?:who|that|which|where|whose|so (?:that|they)|while|although|but|instead|can also be|them|their|lets?|assign|instruct|commands?|order|tell|have them|asks?|allows?|forces?|make them)\b/i.test(intro))return ''
  if(/\b(?:friend|npc|ally|monster|enemy|they|staff|workers?|villagers?|crew|citizens?|companions?|members?|character|pet|army|teammates?|enemies)\b.{0,12}\b(?:will|can|to|must|may|helps?|start|automatically)\b/i.test(intro))return ''
  const first=/^(?:(?:you(?:['’]ll)?|players?|the player) (?:(?:will|must|can|may|get to|have to|need to|also) )*)/i.exec(intro)
  const pred=first?intro.slice(first[0].length):intro
  if(!imperative.test(pred))return ''
  return 'linked'
}

export function sentences(source){
  const out=[]
  if(typeof source!=='string')return out
  for(const m of source.matchAll(/[^.!?;\n]+/gu)){
    const value=m[0],at=m.index
    if(value.length>900||deny.test(value)||ancillary.test(value))continue
    if(source[at+value.length]==='?'&&/\b(?:would|could|what if|can you imagine|do you wish|did you|wouldn)\b/i.test(value))continue
    const prefix=source.slice(Math.max(0,at-55),at)
    if(/\b(?:side quests?|mini[- ]?games?|optional (?:mode|features?)|future plans?|coming soon|planned features?|trailer|spectator mode|next update|npc actions)\s*[:.!;\n–—-]+\s*$/i.test(prefix))continue
    out.push({value,at})
  }
  return out
}

// 坐标覆盖实际主语、动作和宾语。动词前不接受任意词，宾语前只允许有限修饰语。
const mod='(?:(?:a|an|the|some|different|new|own|your|their|these|our|each|various|special|same|unique|more|additional|other|better|entire|individual|stronger|hidden|valuable|powerful|personal|perfect|diverse|ultimate|small|entire|rare|extra|enough|larger|next|first|custom|key|important|useful|numerous|magical|multiple|several|all|two|three|four|five|six|seven|eight|up to|over|of|up|fresh|available|favorite|favourite|recruited|raw|large|beautiful|own|newly|talented|mighty|most|local|random|bigger|additional|varied|passive|active|precious|speciali[sz]ed|advanced|basic|high[- ]level|professional|critical|deadly|incoming|precise|mysterious|complex|challenging|deadly|variety|wide|vast|array|range|dozens|hundreds|countless|many|\\d+)[ -]){0,5}'
export function relation(verbs,objects){
  return new RegExp('\\b(?:'+verbs+') +'+mod+'(?:'+objects+')\\b','gi')
}

export function witness(sentence,match,owned=false){
  const {at,value}=sentence
  const left=value.slice(0,match.index)
  const agent=owned?'possessive':subject(left)
  if(!agent)return null
  const to=match.index+match[0].length
  const suffix=value.slice(to)
  if(/^\s+(?:for you|on your behalf|automatically|on (?:its|their) own|instead of you|by itself|in the background|while you sleep|is not|is only a dream|in cutscenes)\b/i.test(suffix))return null
  if(/^\s*(?:gameplay|simulator|expansion|trailer|edition|series|settings|pack|mode|season|guide|soundtrack)\b/i.test(suffix))return null
  const first=owned?match.index:agent==='direct'?left.search(explicit):left.length-left.trimStart().length
  const pos=Math.max(0,first)
  if(to-pos>248)return null
  return {agent,at:at+pos,size:to-pos,verb:match.index,end:to}
}
