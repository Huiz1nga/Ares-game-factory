import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {tapes as old} from '../../../studio/highlights/season17/takes.mjs'
import {tapes as incoming} from '../../../studio/highlights/season19/takes.mjs'
import {tapes as recent} from '../../../studio/highlights/season18/takes.mjs'
import {moments} from '../../../studio/highlights/moments.mjs'
import {lookup} from '../../../studio/highlights/model.mjs'
import {clipCommands} from '../../../studio/highlights/portable/cuts.mjs'
import {forkKit} from '../../../studio/highlights/portable/choice/engine.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {goalsFor} from '../../../production/goals/index.mjs'
import {factory} from '../../phase5c/playback.mjs'
const f=forkKit(),b=batonKit()
const read=p=>JSON.parse(readFileSync(new URL('../../../'+p,import.meta.url)))
const extra=[...read('studio/highlights/season18/branch.json'),...read('studio/highlights/season19/branch.json')]
const oldCopy=[
 ['最后一份油','只剩一份灯油，暖手炉分给谁？','暖小砚的翅','还有一份油，小砚能领船进港。再确认一次才收下结局。','暖阿柚的手','灯油不够，船停了。可以改口，也可以收下这个结局。'],
 ['最后一颗心','家门前只能放一盏灯，守哪边？','向左放灯','新灯和旧灯配合，进度加二，守住最后一心。','向右放灯','离家门太远，影兽先到了。最后一心没保住。'],
 ['先拍哪一颗','刚才拍四号没算，这回往哪挪？','向右找三号','三号接上了前两颗星，剩五次快门。','向左拍四号','跨过三号不算，剩四次快门。']
].map(([title,question,a,x,b,y])=>({title,question,choices:[{label:a,result:x},{label:b,result:y}]}))
export const cases=[]
for(const [i,t] of [...old,...recent,...incoming].entries()){
  const id='clip-'+(101+i),post=lookup.get(id),m=moments.get(id),copy=[...oldCopy,...extra][i]
  const lead=f.pack(f.unpack(t.lead))
  assert.deepEqual(clipCommands(id,b.tag(post.config)),lead)
  assert.equal(m.tick,f.count(lead))
  cases.push({id,recipe:post.recipe,copy,tape:[lead,t.main,t.other],frame:m.frame,season:i>=6?19:i>=3?18:17})
}
for(const path of ['studio/orchard/counter19','checks/phase6/turn19','checks/phase6/veer19']){
  const {recipe,lead,title,question,choices}=read(path+'/case.json')
  const id=readRecipe(recipe).config.engine
  cases.push({id,recipe,copy:{title,question,choices:choices.map(({label,result})=>({label,result}))},tape:[f.pack(f.unpack(lead)),...choices.map(q=>q.runs)]})
}
const examples={},launch={}
for(const row of cases){
  const {id,recipe,tape,copy}=row
  const masks=f.difference(tape[1],tape[2]).masks
  if(masks[0]===2&&masks[1]===1){
    // Keep the left and right choices in the same order as the game screen.
    ;[tape[1],tape[2]]=[tape[2],tape[1]];copy.choices.reverse();row.reversed=true
  }
  assert.equal(copy.choices.length,2)
  const base=readRecipe(recipe).config,make=await factory(base)
  const rows=examples[base.engine]??=[]
  const changed=goalsFor(base)?[{...base,challenge:'decision'}]:[]
  for(const c of [base,...changed]){
    const p=f.check(make,c,tape,b,copy)
    assert(p?.point,id+' did not yield a reproducible decision')
    assert.equal(b.valid(p.point.runs),f.count(tape[0]),id)
    if(c.challenge){
      const q=f.retrace(make,b,{config:base,point:b.seal(make,base,tape[0])},c)
      assert(q.ok&&q.point.end===p.point.end,id+' does not preserve the full causal history')
    }
    assert(p.impact.changed.length>0)
    const record={id,tag:b.tag(c),end:p.point.end,tape,copy,expected:p.impact.summary}
    rows.push(record)
    assert.equal(f.pick(make,c,b,{examples:[record]},p.point)?.id,id)
    if(!c.challenge)Object.assign(row,{config:c,point:p.point,summary:p.impact.summary,d:p.d})
  }
}
for(const row of cases)launch[row.id]={recipe:row.recipe,point:row.point}
const entries=new URL('../../../studio/highlights/portable/choice/start.mjs',import.meta.url)
const data='// Frozen editorial entries. Query strings only select an existing example.\n'+'export const starts='+JSON.stringify(launch,null,1)+'\n'
if(process.argv.includes('--write'))writeFileSync(entries,data)
else assert.equal(readFileSync(entries,'utf8').replaceAll('\r\n','\n')===data,true,'editor launch data changed')
const out=new URL('../../../studio/highlights/portable/choice/examples.mjs',import.meta.url)
const body='// Team-authored button takes and original commentary. No reference lists or test code.\nexport const examples={\n'+
  Object.entries(examples).map(([k,v])=>'  '+k+':'+JSON.stringify(v)).join(',\n')+'\n}\n'
if(process.argv.includes('--write'))writeFileSync(out,body)
else assert.equal(body===readFileSync(out,'utf8').replaceAll('\r\n','\n'),true,'examples out of date')
console.log('verified two paths',cases.length,'including advanced rules',Object.values(examples).flat().length)
