import {profiles} from '../../studio/forge/all.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
import {reviewFor} from './index.mjs'
import {compare} from './replay.mjs'

const enabled=process.argv.includes('--show')
const totals=new Map(),notes=[],unique=new Set()
for(const row of profiles)for(const [index,choice] of row.available[0].entries()){
  const scope=decisionScope(row,choice)
  if(scope.kind!=='part')continue
  const key=choice.key
  const group=totals.get(key)||{key,count:0,first:0}
  group.count++
  if(index===0)group.first++
  totals.set(key,group)
  const proposal=reviewFor(row,choice,scope,enabled)
  if(proposal)notes.push({title:row.en,...proposal})
}
const top=[...totals.values()].sort((a,b)=>b.count-a.count).slice(0,3)
for(const row of profiles)if(row.available[0].some(v=>top.some(t=>t.key===v.key)&&decisionScope(row,v).kind==='part'))unique.add(row.id)
console.log(JSON.stringify({enabled,rows:profiles.length,top,unique:unique.size,notes:notes.length}))
if(enabled){
  for(const n of notes)console.log(JSON.stringify(n))
  for(const key of new Set(notes.map(n=>n.key)))console.log(JSON.stringify({key,seed:83,paths:compare(key)}))
}
