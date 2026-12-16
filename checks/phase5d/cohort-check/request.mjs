// Optional presentation model. Input contains ONLY three anonymous S/W/G masks and explicit choices.
// It does not pick a candidate, run a game, change a recipe, or infer that the author said yes.
import assert from 'node:assert/strict'
import {choose,identity} from './counts.mjs'
const names=['玩法','画面','手感']
const prompts=[
  '这局想让玩家做什么？',
  '希望画面呈现哪种场景？',
  '希望操作有什么感觉？'
]
export function request(codes,{order='fixed',locked=[],resolved=[null,null,null]}={}){
  assert.ok(['fixed','suggest','permitted'].includes(order))
  assert.ok(Array.isArray(resolved)&&resolved.length===3)
  const locks=new Set(locked)
  for(const i of identity){
    const answer=resolved[i]
    assert.ok(answer===null||answer==='custom'||answer==='confirmed')
    if(answer==='confirmed')assert.equal(codes[i][i],'W','只能确认已有推测，缺项需要作者指定')
    if(answer)locks.add(i)
  }
  const variants=choose(codes,[...locks])
  const describe=x=>{
    const unanswered=identity.filter(i=>!resolved[i]&&x.shape[i]!=='S')
      .sort((a,b)=>Number(x.shape[a]!=='G')-Number(x.shape[b]!=='G')||a-b)
    return {sourceBySlot:[...x.order],evidence:x.shape,customOrConfirmed:[...resolved],
      fields:unanswered.map(i=>({slot:i,role:names[i],kind:x.shape[i]==='G'?'specify':'confirm',
        question:x.shape[i]==='G'?prompts[i]:'接受这一项'+names[i]+'推演，还是另选方向？'}))}
  }
  const initial=describe(variants.original)
  const allowed=order==='permitted'&&variants.permitted.moved>0
  const proposed=order==='suggest'&&variants.protected.moved>0
  const proposal=proposed?describe(variants.protected):null
  return {original:initial,active:allowed?describe(variants.permitted):initial,proposal,
    needsReorderApproval:proposed,locks:[...locks].sort(),explicitPreference:order}
}

