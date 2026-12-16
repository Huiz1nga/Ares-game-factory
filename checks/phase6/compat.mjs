// Re-open every previously expressible selection. Saved manual picks remain manual.
import * as previous from '../../.local/weave/frozen-i/studio/forge/all.mjs'
import {primary,detailKeys} from '../../.local/weave/frozen-i/fusion/weave/intent.mjs'
import * as next from '../../studio/forge/all.mjs'
import {feed} from '../../studio/highlights/model.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const tick=(map,k)=>map[k]=(map[k]||0)+1
const report={titles:0,kept:{},broken:{},moved:{},everNew:{},firstHit:{},keptProof:{},oldPosts:0,missingKeys:[]}
const shape=(v,i)=>v&&[v.mode,...(i===0?[v.engine,v.pattern]:i===1?[v.world,v.look,v.grade]:[v.feel,v.tempo])]
for(const r of previous.profiles){
  const t=next.byId.get(r.id)
  assert.ok(t);report.titles++
  for(const i of [0,1,2]){
    const options=r.available[i],old=options[0],now=t.available[i][0]
    const verdict=v=>v?.proof?.decision||'gap'
    tick(report.moved,i+' '+verdict(old)+'->'+verdict(now))
    if(old?.key!==now?.key)tick(report.firstHit,i+' '+verdict(old)+'->'+verdict(now))
    if(old&&verdict(old)==='pass')tick(report.keptProof,i+' '+(old.key===now?.key?'same':'changed'))
    for(const item of t.available[i])if(!options.find(x=>x.key===item.key))tick(report.everNew,i+' '+item.extractor+' '+verdict(item))
    const candidates=options.map(v=>v.key)
    for(const q of previous.question(r,i)?.choices||[])candidates.push('?'+q.value)
    const keys=i===0?previous.available:i===1?['alpine','dusk','neon','ink']:['flow','snap','weight']
    if(!options.length)for(const k of keys)candidates.push('@'+k)
    if(i===0)for(const e of !options.length?keys:new Set(options.map(x=>x.engine)))for(const p of ['sweep','switch','pulse'])candidates.push('@'+e+'.'+p)
    for(const family of primary[i])for(const part of detailKeys(i,family))candidates.push("~"+family+"."+part)
    for(const k of new Set(candidates)){
      const a=previous.offer(r,i,k)
      if(!a)continue
      const b=next.offer(t,i,k)
      if(JSON.stringify(shape(a,i))===JSON.stringify(shape(b,i)))tick(report.kept,i+' '+a.mode)
      else{tick(report.broken,i+' '+a.mode);if(report.missingKeys.length<6)report.missingKeys.push([r.id,i,k])}
    }
  }
}
for(const f of feed){
  if(!previous.available.includes(f.config.engine))continue
  const old=previous.readRecipe(f.recipe)
  assert.deepEqual(old.config,f.config,f.id);report.oldPosts++
}
console.log(report)
await mkdir('.local/weave/compare',{recursive:true})
await writeFile('.local/weave/compare/compat-j.json',JSON.stringify(report,null,2)+'\n')
assert.equal(report.titles,3341)
assert.equal(Object.keys(report.broken).length,0)
