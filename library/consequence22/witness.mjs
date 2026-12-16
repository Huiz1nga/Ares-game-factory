import {candidates,reviewCandidates} from './index.mjs'
const sameWords=(x,y)=>Array.isArray(y)&&x.length===y.length&&x.every((w,i)=>w===y[i])

// Optional branch of localizedWitness. Does not grant a scope, a role or a rank.
// Compare only the bound source fields, allowing the host to add its own metadata.
function match(list,record,slot,claim){
  if(slot!==0||claim?.extractor!=='localized'||typeof claim.rule!=='string'||
    !/^(?:en|zh)\.consequence22\.[a-z]+$/u.test(claim.rule)||claim.feel!==undefined||
    claim.world!==undefined||claim.tempo!==undefined)return []
  const item=list(record).find(x=>x.rule===claim.rule)
  if(!item||['engine','pattern','rank','source','reason','origin','limit','confidence'].some(k=>claim[k]!==item[k]))return []
  const store=claim.store
  if(!store||!Array.isArray(store.evidence)||store.evidence.length!==1||
    ['appid','locale','digest'].some(k=>store[k]!==item.store[k])||
    (store.lang!==undefined&&store.lang!==store.locale))return []
  const here=store.evidence[0],ref=item.store.evidence[0]
  if(!here||here.code!==ref.code||here.at!==ref.at||here.size!==ref.size||
     !sameWords(item.cues,claim.cues)||claim.witness?.relation!==item.witness.relation||
     !sameWords(item.witness.words,claim.witness?.words))return []
  return [...item.witness.words]
}
export function consequenceWitness(record,slot,v){
  return match(candidates,record,slot,v)
}
export function reviewWitness(record,slot,v){
  return match(reviewCandidates,record,slot,v)
}
