import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as module from './index.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {scene,loss,task} from './scenes.mjs'
const {explainFork}=module
const choice=(key,changes={})=>{
 const [engine,pattern]=key.split('.')
 return {key,engine,pattern,mode:'rule',confidence:'partial',proof:{decision:'pass'},...changes}
}
const records=Object.entries(games).flatMap(([e,g])=>Object.keys(g.variants).map(p=>choice(e+'.'+p)))
const pair=(...xs)=>({available:[xs.map(x=>typeof x==='string'?choice(x):x)]})
const freeze=x=>{
 if(x&&typeof x==='object'){for(const item of Object.values(x))freeze(item);Object.freeze(x)}
 return x
}
test('入口单一，全部 69 个动作都有短句与两种不同的代价',()=>{
 assert.deepEqual(Object.keys(module),['explainFork'])
 assert.equal(records.length,69)
 assert.equal(new Set(records.map(task)).size,53)
 for(const v of records){
   const {label,action,effect,cost}=scene(v)
   assert.ok(label.length>=2&&label.length<=8)
   assert.equal(new Set([action,effect,cost,loss(v)]).size,4)
   for(const text of [action,effect,cost,loss(v)]){
     assert.ok(text.length>=10&&text.length<=20,v.key+' '+text)
     assert.doesNotMatch(text,/原作|复刻|还原原|原版|undefined|https?:|[<>]/)
   }
 }
})
test('遍历有方向的全部操作对，不把换地图、角度、对象当成第二项',()=>{
 for(const a of records)for(const b of records){
  const row=pair(a,b)
  const q=explainFork(row,a)
  if(task(a)===task(b))assert.equal(q,null)
  else{
    assert.equal(q.crossFamily,a.engine!==b.engine)
    const [first,second]=q.choices
    assert.equal(first.key,a.key)
    assert.equal(second.key,b.key)
    assert.notEqual(first.action,second.action)
    assert.notEqual(first.cost,second.cost)
    assert.equal(first.loss,loss(b))
    assert.equal(second.loss,loss(a))
    assert.ok(q.choices.every(x=>x.level==='造场想法'))
  }
 }
})
test('跨类重合与同类重复均合并；真正不同的分工与报价可比较',()=>{
 for(const items of [['drive.sweep','fly.switch'],['collect.sweep','settle.pulse'],
 ['survive.pulse','survive.sweep'],['aim.sweep','aim.switch'],['sport.sweep','sport.pulse']])
    assert.equal(explainFork(pair(...items)),null)
 const row=pair('settle.sweep','collect.sweep','dispatch.switch')
 assert.deepEqual(explainFork(row).choices.map(x=>x.key),['settle.sweep','dispatch.switch'])
 assert.equal(explainFork(pair('workshop.switch','workshop.pulse')).crossFamily,false)
})
test('首选、次选、编辑与确认均按原候选，回答后不能降为默认项',()=>{
 const a=choice('story.sweep',{mode:'dossier',confidence:'editorial'})
 const b=choice('duel.switch',{proof:{decision:'confirm'}})
 const c=choice('quest.pulse')
 const row=freeze(pair(a,b,c))
 assert.equal(explainFork(row).choices[0].editorial,true)
 assert.equal(explainFork(row).choices[1].key,c.key)
 assert.deepEqual(explainFork(row,b.key),explainFork(row,b))
 const q=explainFork(row,b)
 assert.equal(q.selected,b.key)
 assert.equal(q.choices[0].needsConfirmation,true)
 assert.equal(q.choices[0].kind,'idea')
 q.choices[0].action='changed'
 assert.notEqual(explainFork(row,b).choices[0].action,'changed')
 for(const k of ['?quest.pulse','~quest.pulse','@story.sweep','wrong.key','',
   {key:c.key,mode:'custom'},{key:a.key,engine:'fly'},0])assert.equal(explainFork(row,k),null)
})
test('证据空白不会借用标题，确认和封禁不被提级',()=>{
 const a=choice('tactics.pulse',{proof:{decision:'confirm'},confidence:'strong'})
 const b=choice('workshop.pulse')
 const row={...pair(a,b),genre:'塔防',play:['采果','塔防'],title:'<div>任意标题',summary:'你需要部署防御塔，保护道路免遭入侵。'}
 const fork=explainFork(row)
 assert.deepEqual(fork.choices.map(x=>x.kind),['idea','idea'])
 assert.deepEqual(fork,explainFork({...row,id:'任意编号',title:'其他标题'}))
 assert.doesNotMatch(JSON.stringify(fork),/任意标题|任意编号|<div>/)
 for(const v of [undefined,null,{},pair(a),pair(a,a),pair(a,choice('unknown.x')),
    pair(a,choice('story.sweep',{mode:'custom'})),pair(a,{...b,proof:{decision:'veto'}}),
    pair({...a,proof:null},b),pair(a,{...b,key:'@workshop.pulse'})])assert.equal(explainFork(v),null)
})
const create=async(engine,pattern)=>{
 const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
 return createScene({engine,pattern,world:'ink',seed:23,target:5,feel:'flow',difficulty:'normal'})
}
function tap(s,key,n=24){
 for(let i=0;i<n;i++){
  const buttons={left:false,right:false,up:false,down:false,action:false}
  if(!i&&key)buttons[key]=true
  s.step(1/60,buttons)
 }
 return s.snapshot()
}
test('实际派工，果园满仓和两边都备好材料可以由分派改变',async()=>{
 for(const split of [true,false]){
   const s=await create('dispatch','switch')
   tap(s,'left')
   tap(s,'action')
   tap(s,split?'right':null)
   const result=tap(s,'action',300)
   assert.deepEqual(result.stock,split?[2,2]:[3,0])
   assert.equal(result.available,0)
 }
})
test('实际买卖，报价过高会留货、换客并扣时',async()=>{
 for(const high of [true,false]){
   const s=await create('workshop','switch')
   for(const key of ['action','right','action','right','up','action','left','action','right'])tap(s,key,32)
   assert.equal(s.snapshot().order.budget,4)
   tap(s,high?'up':'down',32)
   const {coins,goods,penalty,rejected}=tap(s,'action',32)
   assert.deepEqual([coins,goods,penalty,rejected],high?[7,1,4,1]:[11,0,0,0])
 }
})
test('实际剧情，改选回应时油和绳的余量相反',async()=>{
 const a=await create('story','pulse'),b=await create('story','pulse')
 tap(b,'right')
 const left=tap(a,'action').stock,right=tap(b,'action').stock
 assert.ok(left.oil<right.oil&&left.rope>right.rope)
})
test('实际回弹，蓄能数、站台数和时机窗口随玩法改变',async()=>{
 const [chain,turn,beat]=await Promise.all(['sweep','switch','pulse'].map(async p=>(await create('duel',p)).snapshot()))
 assert.ok(chain.requiredCharge>turn.requiredCharge)
 assert.ok(beat.pads.length<turn.pads.length)
 assert.ok(beat.earlyWindow<turn.earlyWindow)
})
