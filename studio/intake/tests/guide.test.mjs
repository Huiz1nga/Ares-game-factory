import test from 'node:test'
import assert from 'node:assert/strict'
import {samples,MAX_PICKS,choices,empty,choose,chosen,setPick,check,payload,preview,prompts,handoff,search,KEY,MAX_TEXT,DESTINATION} from '../guide.mjs'
import {games,compile} from '../../../library/explore.mjs'
import {project,restore} from '../../model.mjs'

const input=idea=>({...empty(),idea})
function ref(s,query,tag,priority) {
  const g=search(query)[0],moment=g.moments.find(m=>m.tag===tag)
  assert.ok(moment,query+' '+tag)
  return setPick(s,g.id,moment.id,priority)
}
test('从零开始，不填原话也能只挑一种玩法，没选择时没有默认参考',()=>{
  const s=empty()
  assert.throws(()=>payload(s))
  assert.equal(prompts(s)[0].kind,'action')
  for(const id of ['route','garden','grid']){
    const a=choose(s,'genre',id)
    assert.equal(preview(a).engine,id)
    assert.equal(check(a),'')
    assert.deepEqual(payload(a).picks,[])
    const b=choose(s,'action',id)
    assert.equal(preview(b).engine,id)
    assert.equal(prompts(b)[0].kind,'action')
    assert.deepEqual(choose(a,'genre',id),s)
  }
})
test('原话逐字保留，命名作品、搜索和编译均不能代选',()=>{
  const idea='\n  喜欢光遇，也喜欢星露谷，想和朋友联机开店。  \n'
  const s=input(idea)
  assert.equal(search('星露谷')[0].id,'E2')
  assert.equal(search('光遇')[0].id,'SKY')
  assert.deepEqual(search('无此游戏zx998877s'),[])
  assert.equal(preview(s).engine,'garden')
  assert.ok(preview(s).gaps.some(l=>l.includes('联机')))
  assert.deepEqual(payload(s),{text:idea,picks:[]})
})
test('创作室可读的配色、节奏、目标和容错，取消不影响其余行',()=>{
  for(const [field,options] of Object.entries(choices)){
    for(const [id] of options){
      const s=choose(empty(),field,id)
      assert.equal(chosen(s,field),id)
      assert.deepEqual(choose(s,field,id),empty())
      assert.ok(!check(s))
    }
  }
  let s=input('走方格。')
  for (const [key,id] of [['palette','dusk'],['palette','mint'],['pace','brisk'],['target','7'],['retry','strict']])s=choose(s,key,id)
  assert.equal(s.notes.includes('暮色'),false)
  const actual=preview(s)
  assert.equal(actual.playable,true)
  assert.deepEqual(actual.params,{palette:'mint',pace:'brisk',forgiving:false,target:7})
  assert.deepEqual(actual.params,compile(payload(s)).params)
  assert.ok(restore({...project(),...payload(s)},games))
  s.notes='我是作者。\n我只想要红色，不要蓝色。'
  const t=choose(s,'palette','neon')
  assert.ok(t.notes.startsWith(s.notes))
})
test('没有承诺做不到的玩法，非现成分类可独立交接',()=>{
  for (const [id] of choices.genre.slice(4)){
    const s=choose(empty(),'genre',id)
    assert.equal(preview(s).playable,false)
    assert.ok(preview(s).gaps.length)
    assert.equal(payload(s).text,s.notes)
  }
  const s=choose(choose(empty(),'genre','coop'),'action','garden')
  assert.ok(preview(s).gaps.some(l=>l.includes('联机')))
  assert.equal(preview(s).engine,'garden')
  assert.match(payload(s).text,/多人联机合作/)
})
test('追问不超过三项，已说明的目标不再询问，硬冲突先显示',()=>{
  for(const [idea,kind] of [
    ['我还没想好','action'],['开船','target'],['接三单，忙不过来就重试','boundary'],
    ['开船，必须快节奏，必须慢节奏','issue'],['开船，必须实时联机','issue'],['走格子，收集6个目标','issue']
  ]){
    const s=input(idea),qs=prompts(s)
    assert.ok(qs.length>0 && qs.length<=3)
    assert.equal(qs[0].kind,kind,idea)
    if(kind==='issue')assert.equal(preview(s).playable,false)
    assert.equal(payload(s).text,idea)
  }
})
test('三款上限按游戏计算，可排除、改优先级、移除重新添加',()=>{
  let s=ref(empty(),'星露谷','garden','must')
  s=ref(s,'星露谷','mint','prefer')
  s=ref(s,'光遇','calm','exclude')
  s=ref(s,'蔚蓝','forgiving','must')
  const original=structuredClone(s)
  assert.equal(payload(s).picks.length,4)
  assert.throws(()=>ref(s,'原神','unsupported','prefer'),/3 款/)
  assert.deepEqual(s,original)
  s=ref(s,'星露谷','garden','prefer')
  assert.equal(s.picks[0].priority,'prefer')
  assert.equal(s.picks[2].priority,'exclude')
  s=ref(s,'蔚蓝','forgiving',null)
  s=ref(s,'原神','unsupported','must')
  assert.equal(preview(s).playable,false)
  assert.ok(preview(s).gaps.some(t=>t.includes('原神')))
  assert.ok(!payload(s).picks.some(p=>p.gameId==='A1'))
  assert.deepEqual(restore({...project(),...payload(s)},games).picks,s.picks)
})
test('冲突与缺口不静默解除，原文与手选参考都保留',()=>{
  let s=ref(input('必须走方格。必须实时联机。'),'星露谷','garden','must')
  assert.ok(preview(s).conflicts.length)
  assert.ok(preview(s).gaps.length)
  assert.deepEqual(payload(s),{text:s.idea,picks:s.picks})
  assert.equal(preview(s).playable,false)
})
test('空白、超长、过期和重复参考不可带入，不截断原话',()=>{
  assert.equal(payload(input('字'.repeat(MAX_TEXT))).text.length,MAX_TEXT)
  const large=choose(input('字'.repeat(MAX_TEXT)),'pace','calm')
  const refState=ref(empty(),'星露谷','garden','prefer')
  const first=refState.picks[0]
  for(const s of [input('   '),large,{...empty(),picks:[first,first]},
    {...empty(),picks:[{...first,priority:'x'}]},{...empty(),picks:[{...first,momentId:'unknown'}]}]){
    const calls=[]
    assert.throws(()=>handoff(s,()=>calls.push(1),()=>calls.push(2)))
    assert.deepEqual(calls,[])
  }
  assert.equal(large.idea.length,MAX_TEXT)
  assert.equal(preview(large).playable,false)
})
test('只写入规定键和字段，且存储成功后才导航，失败不跳转',()=>{
  const s=ref(input('开船\n保留原话。'),'光遇','calm','prefer')
  s.picks[0].extra='不要传递'
  s.unselected=['SKY-dusk']
  const before=structuredClone(s)
  const events=[]
  handoff(s,(key,value)=>events.push([key,JSON.parse(value)]),url=>events.push(url))
  assert.equal(KEY,'zaochang.intake.v1')
  assert.equal(DESTINATION,'../?intake=1')
  assert.deepEqual(events,[[KEY,{text:s.idea,picks:[{gameId:'SKY',momentId:'SKY-calm',priority:'prefer'}]}],DESTINATION])
  assert.throws(()=>handoff(s,()=>{throw Error('quota')},()=>events.push('error')),/无法暂存/)
  assert.equal(events.length,2)
  assert.deepEqual(s,before)
})

test('例句可直接对应四类玩法，无缺口且不会代选任何作品',()=>{
  assert.equal(samples.length,4)
  const seen=new Set()
  for(const idea of samples){
    const s=input(idea)
    const p=preview(s)
    assert.equal(p.playable,true)
    assert.deepEqual(p.gaps,[])
    assert.deepEqual(payload(s),{text:idea,picks:[]})
    seen.add(p.engine)
  }
  assert.equal(seen.size,4)
})
test('接收端最多 24 项，同一款多个选择不重复计数，达到上限仍能改和删',()=>{
  const list=[...games].sort((a,b)=>b.moments.length-a.moments.length).slice(0,3)
    .flatMap(g=>g.moments.map(m=>[g.id,m.id]))
  let s=empty()
  for(const p of list.slice(0,MAX_PICKS))s=setPick(s,...p,'prefer')
  assert.equal(payload(s).picks.length,24)
  assert.throws(()=>setPick(s,...list[MAX_PICKS],'must'),/24 项/)
  s=setPick(s,...list[0],'exclude')
  assert.equal(payload(s).picks[0].priority,'exclude')
  assert.equal(setPick(s,...list[0],null).picks.length,23)
})

test('多人和建造分别标明待支持，不把人数或岛数当目标，原话能单独交接',()=>{
  for(const idea of ['和三个朋友同时在线建一座岛','和3个朋友一起在线建岛','三个人在线造一座岛','与六位好友联机建造一座小岛']){
    const s=input(idea),p=preview(s),[q]=prompts(s)
    assert.equal(p.playable,false,idea)
    assert.equal(p.engine,null)
    assert.equal(q.kind,'scope')
    assert.equal(q.offerAction,true)
    assert.equal(q.limits.length,2)
    assert.match(q.limits[0],/多人.*暂不支持/)
    assert.match(q.limits[1],/建造.*暂不支持/)
    assert.match(q.title,/保留设计单.*另选可试动作/)
    assert.doesNotMatch(JSON.stringify([p.gaps,p.applied,p.questions,q]),/目标数|目标 [357] 个|3、5/)
    assert.deepEqual(payload(s),{text:idea,picks:[]})
  }
  const s=input('和三个朋友同时在线建一座岛')
  const selected=choose(s,'action','grid')
  assert.equal(preview(selected).engine,'grid')
  assert.deepEqual(preview(selected).scope.limits,preview(s).scope.limits)
  assert.deepEqual(payload(selected),{text:s.idea+'\n先试走方格。',picks:[]})
  assert.deepEqual(choose(selected,'action','grid'),s)
})
test('人数、局时与收集数并存时只把收集数带入目标，仍拦截不支持的目标',()=>{
  const mixed=input('5个人一起走格子收集7颗晶石，3分钟内完成')
  const plan=preview(mixed)
  assert.equal(plan.params.target,7)
  assert.equal(plan.engine,'grid')
  assert.match(plan.scope.limits.join(' '),/多人.*3分钟/)
  assert.equal(prompts(mixed)[0].kind,'scope')
  assert.equal(payload(mixed).text,mixed.idea)
  for(const idea of ['一局3分钟，走格子。','和六个朋友联机走方格','建一座岛']){
    const s=input(idea)
    assert.equal(prompts(s)[0].kind,'scope')
    assert.doesNotMatch(preview(s).applied.join(' '),/→ 目标/)
  }
  assert.equal(prompts(input('不要联机，走方格。'))[0].kind,'target')
  const extra=preview(input('和三个朋友同时在线建一座岛，想要开放世界，还要排行榜。'))
  assert.ok(extra.gaps.some(s=>s.includes('开放世界')))
  assert.ok(extra.gaps.some(s=>s.includes('排行榜')))
  const six=input('和三个朋友同时在线建一座岛，收集六颗晶石。')
  assert.equal(preview(six).playable,false)
  assert.match(prompts(six)[0].title,/目标数/)
})
test('无倒计时配货保留冲突，不默认接受每单倒计时',()=>{
  const s=input('无倒计时配货'),p=preview(s)
  assert.equal(p.playable,false)
  assert.match(p.conflicts.join(' '),/倒计时，不能关闭/)
  assert.equal(prompts(s)[0].kind,'issue')
  assert.match(prompts(s)[0].title,/倒计时/)
  assert.deepEqual(payload(s),{text:s.idea,picks:[]})
})
test('零参考方格按已有的三颗晶石生成，不重复追问目标',()=>{
  const s=input('走方格，收集三颗晶石。'),p=preview(s)
  assert.equal(p.playable,true)
  assert.equal(p.engine,'grid')
  assert.equal(p.params.target,3)
  assert.deepEqual(p.gaps,[])
  assert.deepEqual(payload(s),{text:s.idea,picks:[]})
  assert.equal(prompts(s)[0].kind,'boundary')
})
