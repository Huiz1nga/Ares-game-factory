// 先验证落败一侧的第二次起跳，再原样保留入队、移动、第一次起跳，只将第二次跳延后。
import assert from 'node:assert/strict'
import {expand,pack,digest,decode} from './choreography.mjs'
export async function reprise(roll){
  const out=[]
  for(const {clip:c,component,evidence:q} of roll){
    if(q.before.phase!=='recruit'||q.alternate.reason!=='stars')continue
    const {createScene}=await import('../../../'+component.path)
    const original=expand([...q.beforeRuns,...q.alternateRuns])
    const jumps=q.alternateEvents.filter(v=>v[1]==='jump').map(v=>v[0])
    assert.equal(jumps.length,2)
    const at=jumps[1],start=at-42,delayed=at+18,keys=original.slice()
    for(let i=0;i<3;i++){
      assert.equal(keys[at-1+i],18)
      assert.equal(keys[delayed-1+i],2)
      keys[at-1+i]=2;keys[delayed-1+i]=18
    }
    keys.push(...Array(45).fill(0))
    const retry=createScene(c.config),initial=createScene(c.config)
    let startHash
    for(let i=0;i<keys.length;i++){
      retry.step(1/60,decode(keys[i]))
      if(i<original.length)initial.step(1/60,decode(original[i]))
      if(i===start-1)startHash=digest(retry.snapshot())
      if(i===at-2)assert.deepEqual(retry.snapshot(),initial.snapshot())
    }
    const s=retry.snapshot()
    assert.equal(digest(initial.snapshot()),q.altHash)
    assert.deepEqual([s.status,s.score,s.active[1].name,s.stars,s.history.at(-1).path],
      ['playing',1,'青豆',2,['star','fruit','star','fruit']])
    out.push({id:c.id,source:'alternate',start,startHash,oldJump:at,newJump:delayed,
      runs:pack(keys),tick:s.tick,score:s.score,status:s.status,hint:s.hint,endHash:digest(s),
      prompt:'按住右，过了果子再等一小下，到黄标起跳。',result:'青豆也过了！晚跳了 0.3 秒，两颗星都拿到了。'})
  }
  assert.equal(out.length,1)
  return out
}
