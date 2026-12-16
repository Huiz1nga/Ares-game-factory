import assert from 'node:assert/strict'
import {plan,readRecipe,profiles} from '../../forge/all.mjs'
import {byId as original} from '../../forge/extended.mjs'
import {signature,channels} from '../model.mjs'
import {posts} from './catalog.mjs'
import {act,sha,stride,fps} from './performance.mjs'
export * from './performance.mjs'
const byId=new Map(profiles.map(row=>[row.id,row]))
import {cuts} from './manifest.mjs'
export {cuts}

export function resolve(post){
  const {ids,options,id}=post
  assert.equal(new Set(ids).size,3)
  const [engine,pattern]=cuts[id]
  const manual=options.picks[0].startsWith('@')
  const key=(manual?'@':'')+engine+'.'+pattern
  assert.deepEqual(options,{difficulty:'normal',seed:42,target:5,picks:[key,...options.picks.slice(1)]})
  const p=plan(ids,options)
  assert.equal(p.status,'ready',id)
  const [a,b,c]=ids.map(key=>byId.get(key))
  assert.deepEqual(p.tentative,[])
  assert.deepEqual(p.selections.map(x=>x.key),options.picks)
  assert.deepEqual(p.selections.map(x=>x.mode),[manual?'custom':'rule','dossier','dossier'])
  if(post.tag)assert.equal(manual,post.tag==='作者改编')
  if(manual){
    const v=p.selections[0]
    assert.deepEqual([p.coverage,v.rule,v.confidence,v.cues],['custom','manual-variant','manual',[]])
    assert.ok(a.available[0].some(x=>x.engine===engine&&x.mode==='rule'&&x.proof?.decision==='pass'&&x.source&&x.cues.length))
  }else assert.ok(p.selections[0].cues.length&&p.selections[0].source,id+' 缺少玩法判据')
  for(const [i,row] of [a,b,c].entries()){
    if(manual&&!i)continue
    const v=p.selections[i]
    assert.equal(v.proof.decision,'pass',id+' 需要已通过的来源')
    assert.deepEqual(v,row.available[i].find(x=>x.key===options.picks[i]))
    if(i)assert.ok(original.has(row.id)&&row.editorial)
  }
  const {difficulty,seed,target}=options
  assert.deepEqual(p.config,{engine,pattern,world:p.selections[1].world,feel:p.selections[2].feel,difficulty,seed,target})
  // 默认键在 compact() 中可被省略。这里保留原始三选，防止同一条目的优先级调整后变成另一种游戏。
  const recipe={version:1,ids,options}
  assert.deepEqual(readRecipe(recipe).config,p.config)
  return {...post,config:p.config,recipe}
}

export function timelineOf({recipe,runs}){
  const {id,ids,options,cut:{firstTick,lastTick,frames,stride}}=recipe
  const sig=signature(resolve({id,ids,options}).recipe)
  return {firstTick,lastTick,frames,stride,ids,sig,runs}
}

export async function sources(){
  assert.equal(posts.length,Object.keys(cuts).length)
  const roll=[]
  for(const [i,post] of posts.entries()){
    const {id,ids,options,config}=resolve(post)
    assert.equal(id,'clip-'+(53+i))
    const [,,firstTick,lastTick,stillTick,handoffTick]=cuts[id]
    const frames=1+(lastTick-firstTick)/stride
    assert.ok(Number.isInteger(frames)&&frames/fps>=3&&frames/fps<=8)
    for(const t of [stillTick,handoffTick])assert.ok(t>=firstTick&&t<=lastTick&&(t-firstTick)%stride===0)
    assert.ok(channels.has(post.author))
    const {states,inputs,scores,runs,moduleURL,modulePath,moduleSha256}=await act(config)
    const tick=states.length-1,s=states.at(-1),events=[]
    for(let t=firstTick;t<=lastTick;t++){
      const prev=states[t-1],now=states[t]
      assert.equal(now.status,'playing')
      if(inputs[t-1]||now.serial!==prev.serial||now.score!==prev.score||now.phase!==prev.phase)
        events.push({tick:t,mask:inputs[t-1],score:now.score,selected:now.selected,
          event:now.event??now.phase,detail:now.message||now.feedback,stock:now.stock,proof:now.proof})
    }
    assert.ok(inputs.slice(firstTick,lastTick).filter(Boolean).length>=2)
    assert.ok(lastTick+18<=tick,id+' 片尾留出操作余量')
    const cut={firstTick,lastTick,frames,stride,seconds:frames/fps,stillTick,handoffTick,
      scores:scores.filter(([t])=>t>firstTick&&t<=lastTick),events:JSON.parse(JSON.stringify(events))}
    assert.ok(cut.scores.length>0)
    const proof={inputHash:sha(JSON.stringify(runs)),totalTicks:tick,scores,finalHash:sha(JSON.stringify(s))}
    roll.push({recipe:{id,ids,options,config,modulePath,moduleSha256,proof,cut},runs,moduleURL})
  }
  return roll
}
