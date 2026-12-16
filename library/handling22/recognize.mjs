// 只接受一个段落内的完整控制链。绝不使用商品名、编号或标签判断动作。
const rules=[
  ['burst',/\b(move|dash|travel) (?:forward and backward|in either direction|in a direction)(?: multiple times)? at (high speed)\. (?:You can |You must )?(activate|perform|trigger) (?:it|this move|the ability) by (tilting|moving) (?:the |your )?(Left Stick|control stick|stick) in (?:the |your )?(direction) (?:you wish to go |you want )?and (then) (pressing|tapping) (?:the )?(?:[A-Z] )?(button)\b/idu],
  ['intercept',/\b(?:[Ff]or (deflecting|parrying|countering), you (?:just )?(?:want|need) to |[Yy]ou (?:should|must|can|need to) |[Tt]ry to )(deflect|parry|counter) (prior to|just before|right before) (?:the |an )?(attack|hit|blow) (landing|connecting|arrives|lands|connects)\b/idu],
  ['autosync',/\b(no matter when) (you press|you tap) (?:the |a )?(button), (?:it['’]s going to|it will) (land|fall) (on the beat)\b/idu]
]
const refuse=/\b(?:isn['’]t|doesn['’]t|don['’]t|cannot|can['’]t|never|not|no longer|no need|instead of|removed|unavailable|unimplemented|disabled|obsolete|cancelled|cutscene|watch|npc|enemies|enemy will|opponent will|other players?|someone else|computer.controlled|foes?|teammates?|demo|prototype|previous game|earlier version|planned|wish|planning|future update|might|could|automatic(?:ally)?|on your behalf|for you|ai|simulate|supposed to|would|ignore|imagine(?:d|s)?|imagination|suppose|hypothetical|if only)\b/iu
export function extract(paragraph){
  if(typeof paragraph!=='string'||paragraph.length>4500||/[\r\n]/u.test(paragraph))return []
  const out=[]
  for(const [kind,rule] of rules){
    const m=rule.exec(paragraph)
    if(!m)continue
    const first=m.index,last=first+m[0].length
    const before=paragraph.slice(0,first)
    const lead=before.split(/[.!?]/u).at(-1)
    const tail=paragraph.slice(last).split(/[.!]/u)[0]
    const prior=before.trim().split(/[.!?]/u).at(-2)||''
    if(kind!=='autosync'&&(
      refuse.test(lead+" "+tail)||/[?]/u.test(tail)||/["“‘:] *$/u.test(lead)||
      /\b(?:this feature|this move|this advice|following|that ability)\b.{0,40}(?:unavailable|cancelled|obsolete|removed|disabled|incorrect|false)/iu.test(prior)||
      /^.{0,12}(?:this|it|that move|the ability) (?:was|is|has been) (?:disabled|removed|cancelled|not supported)/iu.test(paragraph.slice(last))||
      /\b(?:bots?|opponents?|he|she|they|the system|your rival|enemies|the boss|your assistant|npc)\b.{0,42}$/iu.test(lead)||
      /\b(?:in the trailer|example only|not implemented|in a sequel|not in the game|wishlist|in development|no matter when you press|if (?:only|it were possible)|would be able to|other edition)\b/iu.test(paragraph)
    ))continue
    const terms=[]
    for(const [i,pair] of m.indices.slice(1).entries())if(pair)terms.push([pair[0],m[i+1]])
    out.push({kind,at:first,size:m[0].length,terms})
  }
  // 同段若含自动对齐或多个不同的控制决定，不拆开取有利的一句。
  const auto=out.find(x=>x.kind==='autosync')
  return auto?[auto]:out.length===1?out:[]
}
