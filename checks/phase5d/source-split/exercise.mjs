import {sha} from './snapshot.mjs'
import {indices,roles,grade,count} from './counts.mjs'
import assert from 'node:assert/strict'
const ref=p=>sha(p.id).slice(0,16)
const signature=x=>sha(JSON.stringify(x))
const config=x=>x?[x.engine,x.pattern,x.world,x.look,x.grade,x.feel,x.tempo]:null
const patterns=['sweep','switch','pulse']
function oldOptions(api,row,i){
  const list=row.available[i]
  const entries=list.map(x=>['rule',x.key])
  const branch=api.question(row,i)
  if(branch)entries.push(...branch.choices.map(c=>['answer','?'+c.value]))
  const manual=[api.available,['alpine','dusk','neon','ink'],['flow','snap','weight']]
  if(!list.length)entries.push(...manual[i].map(k=>['manual','@'+k]))
  if(i===0)for(const e of new Set(list.length?list.map(x=>x.engine):api.available))
    for(const k of patterns)if(list.length||k!=='sweep')entries.push(['variation','@'+e+'.'+k])
  return entries.filter(([,k])=>api.offer(row,i,k))
}
function observed(p){
  if(p.status==='blocked')return 0
  assert.equal(p.status,'ready')
  if(p.tentative.length)return 1
  return Math.min(...p.selections.map(grade))
}
export function exercise({full,reduced},m){
  const a=full.api,b=reduced.api,n=a.profiles.length
  const changes=new Set(m.deltas.map(r=>r.id+r.role))
  const keys=[],lost=[],mismatches=[],missingQuestion=[],changed=[]
  const pools=indices.map(j=>b.profiles.filter(q=>grade(b.offer(q,j))===3&&
    signature(b.offer(q,j))===signature(a.offer(a.byId.get(q.id),j))).map(r=>r.id))
  const idsFor=(i,id)=>{
    const ids=[null,null,null]
    ids[i]=id
    for(const k of indices)if(k!==i)ids[k]=pools[k].find(x=>!ids.includes(x))
    assert.equal(new Set(ids).size,3)
    return ids
  }
  const pairs=new Map()
  function check(ids){
    const result=[]
    for(const api of [b,a]){
      const p=api.plan(ids)
      const expected=ids.map((id,i)=>api.offer(api.byId.get(id),i))
      assert.equal(signature(p.selections),signature(expected))
      assert.equal(observed(p),Math.min(...expected.map(grade)))
      if(p.status==='ready'){
        const reread=api.readRecipe(api.compact(p))
        assert.deepEqual(reread.config,p.config)
      }
      result.push(observed(p))
    }
    const key=ids.join('\0')
    pairs.set(key,result)
    return result
  }
  for(const [k,row] of b.profiles.entries()){
    const id=ref(row),current=a.byId.get(row.id)
    check([row.id,b.profiles[(k+1)%n].id,b.profiles[(k+2)%n].id])
    for(const i of indices){
      const role=roles[i],applicable=changes.has(id+role)
      const ids=idsFor(i,row.id)
      if(applicable){
        const [before,after]=check(ids)
        const code=m.tags[k][i]
        assert.deepEqual([before,after],[code>>2,code%4])
      }
      for(const [type,key] of oldOptions(b,row,i)){
        const prev=b.offer(row,i,key),now=a.offer(current,i,key)
        keys.push({type,applicable})
        if(now&&type==='answer'&&!a.question(current,i,now)?.choices.some(c=>'?'+c.value===key))
          missingQuestion.push({id,role,key})
        if(!applicable&&now)continue
        const picks=[null,null,null]
        picks[i]=key
        const p=b.plan(ids,{picks})
        assert.equal(p.status,'ready')
        const recipe=b.compact(p)
        assert.deepEqual(b.readRecipe(recipe).config,p.config)
        const entry={id,role,type,key}
        if(!now){
          const accepted=a.validatePicks(ids,recipe.options.picks)
          let error
          try{a.readRecipe(recipe)}catch(e){error=e.message}
          lost.push({...entry,accepted,error,recipe,oldConfig:p.config})
          continue
        }
        const q=a.readRecipe(recipe)
        if(signature(config(prev))!==signature(config(now))||signature(config(p.config))!==signature(config(q.config)))mismatches.push(entry)
        changed.push(type)
      }
    }
  }
  return {checks:{pairedPlans:pairs.size,byState:count([...pairs.values()],p=>p.join('>')),
    oldKeys:count(keys,x=>x.type),oldKeysInChanged:count(keys.filter(x=>x.applicable),x=>x.type),
    changedReadBack:count(changed,x=>x),lostAnswers:lost.length,acceptedButMenuMissing:missingQuestion.length,
    configChanges:mismatches.length},lost,missingQuestion,mismatches}
}
