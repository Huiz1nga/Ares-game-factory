// Count an opportunity to choose, never an inferred author decision.
// With a fixed source title, only the existence of a viable art/feel allocation
// matters. Two codes from that source already satisfy the diversity predicate.
// Keep the exact single codes to catch an apparent choice between identical rules.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {profiles} from '../../studio/forge/all.mjs'
import {actionList,actionCode} from '../../studio/forge/action-menu.mjs'
const total=profiles.length*(profiles.length-1)*(profiles.length-2)
const stages={raw:r=>r.available[0].map(actionCode),menu:r=>actionList(r).map(x=>x.code)}
const sims={}
const zero=()=>({ready:0,distinct:0,atLeastTwoSources:0,allThreeSources:0,decisions:0})
const pct=x=>Math.round(x/total*1e7)/1e5
for(const [stage,options] of Object.entries(stages)){
  const groups=new Map(),ordered=zero(),fixed=zero(),free=zero(),individual={all:0,one:0,multiple:0}
  for(const row of profiles){
    const codes=[...new Set(options(row))],art=!!row.available[1].length,feel=!!row.available[2].length
    const code=codes.length>1?'many':codes[0]??''
    if(codes.length){individual.all++;individual[codes.length>1?'multiple':'one']++}
    const key=code+'/'+Number(art)+Number(feel)
    if(!groups.has(key))groups.set(key,{code,art,feel,count:0})
    groups.get(key).count++
  }
  const rows=[...groups.values()]
  const playable=(a,b,c)=>a.code&&((b.art&&c.feel)||(c.art&&b.feel))?a.code:''
  let check=0
  function count(r,n,x,y='',z=''){
    const count=Number(!!x)+Number(!!y)+Number(!!z)
    r.decisions+=n
    if(count)r.ready+=n
    if(count>=2)r.atLeastTwoSources+=n
    if(count===3)r.allThreeSources+=n
    const first=x||y||z
    if(x==='many'||y==='many'||z==='many'||(y&&y!==first)||(z&&z!==first))r.distinct+=n
  }
  for(const a of rows)for(const b of rows)for(const c of rows){
    const n=a.count*(b.count-Number(a===b))*(c.count-Number(a===c)-Number(b===c))
    if(n<=0)continue
    const x=playable(a,b,c),y=playable(b,c,a),z=playable(c,a,b)
    count(ordered,n,b.art&&c.feel?a.code:'')
    count(fixed,n,x)
    count(free,n,x,y,z)
    check+=n
  }
  assert.equal(check,total)
  for(const item of [ordered,fixed,free]){
    assert.equal(item.decisions,total)
    item.percent=Object.fromEntries(Object.entries(item).map(([k,x])=>[k,pct(x)]))
  }
  sims[stage]={groups:rows.length,titles:individual,ordered,fixed,free}
}
for(const k of ['ordered','fixed','free']){
  assert.ok(sims.menu[k].ready>=sims.raw[k].ready&&sims.menu[k].distinct>=sims.raw[k].distinct)
  console.log(k,sims.raw[k].percent.ready,'→',sims.menu[k].percent.ready,'2+ distinct',sims.raw[k].percent.distinct,'→',sims.menu[k].percent.distinct,'all 3',sims.menu[k].percent.allThreeSources)
}
const policy={schema:'action-menu-reach/1',total,description:'Distinct ordered public triples. Requires one playable action and the two other titles to have at least one image and feel choice, including speculative options. Each author-designed tag extension requires opt-in. Distinct counts >=2 different engine.pattern codes, not merely 2 titles. This is a menu upper bound, not observed success, attribution quality, enjoyment or consent.',...sims}
if(process.argv.includes('--save'))await writeFile('docs/pm/evidence/phase6/action-reach.json',JSON.stringify(policy,null,2)+'\n')
