import assert from 'node:assert/strict'
import test from 'node:test'
import {inspectGameplay,compareOffers,advise} from './index.mjs'

function option(engine,kind,extra={}) {
  return {engine,pattern:'sweep',key:engine+'.sweep',mode:'rule',confidence:'partial',
    proof:{decision:'pass'},kind,...extra}
}
const entry = (id,...play) => ({id,available:[play,[],[]]})
const h = option('jump','analogy')
const p = option('deck','part',{confidence:'strong',archive:{field:'summary',at:0,size:4}})
const d = option('story','dossier',{mode:'dossier'})
const a = entry('a',h,p), b = entry('b',p), c = entry('c',d)
const readers = {
  decisionScope:(_,v)=>({kind:v.kind,why:'动作取舍',loss:'缺少长线'}),
  scopeFor:(_,v)=>({kind:v.audit||v.kind}),
  describeMechanism:x=>({verb:x.engine,choice:'怎么做',cost:'代价',visible:'变化',limit:'限制'})
}
function instance(rows,indices,rank=1,extra={}) {
  const r=indices.map(i=>rows[i])
  const changes=indices.filter((n,i)=>i!==n).length
  return {order:indices,key:[0,0,0,rank,changes],changes,grounded:3,direct:true,lost:[],
    match:r[0].available[0][0].kind,plan:{ids:r.map(x=>x.id),rows:r,options:{},selections:[r[0].available[0][0],{},{}]},...extra}
}
const input = {context:'fresh-trio',allowRoles:true,allowAlternate:false,ids:['c','b','a'],pinned:[false,false,false]}
const rows = [c,b,a], orig=instance(rows,[0,1,2]), swap=instance(rows,[1,0,2])
const fake = list=>({...readers,arrangements:(_,opts)=>list.filter(o=>o.order.every((n,i)=>!opts.pinned[i]||n===i))})

test('cautious default refuses extra moves; explicit consent yields a comparison only',()=>{
  const f=fake([orig,swap]), before=JSON.stringify([orig,swap,input])
  assert.equal(advise(input,f),null)
  const result=advise({...input,allowMoreChanges:true},f)
  assert.deepEqual(result.originalIds,['c','b','a'])
  assert.deepEqual(result.proposedIds,['b','c','a'])
  assert.equal(result.from.kind,'dossier')
  assert.equal(result.to.kind,'part')
  assert.equal(result.requiresChoice,true)
  assert.equal(result.reason,'tied-part')
  assert.equal(JSON.stringify([orig,swap,input]),before)
})
test('role locks and an explicit primary survive even when equal to the original default',()=>{
  const f=fake([orig,swap])
  for(const pinned of [[true,false,false],[false,true,false],[true,true,true],[false,0,false],new Array(3)])
    assert.equal(advise({...input,pinned,allowMoreChanges:true,allowAlternate:true},f),null)
})
test('reject restored, answered, edited, challenge and absent author intent',()=>{
  for(const override of [{context:'recipe'},{context:null},{options:{}},{picks:[null,null,null]},
      {base:{}},{challenge:'decision'},{allowAlternate:undefined},{allowRoles:1},{allowMoreChanges:'yes'}]) {
    assert.equal(advise({...input,allowMoreChanges:true,...override},{}),null)
  }
  assert.equal(advise(input,fake([{...orig,lost:[0]},swap])),null)
  assert.equal(advise({...input,allowMoreChanges:true},fake([{...orig,plan:{...orig.plan,options:{picks:['x']}}},swap])),null)
  assert.equal(advise({...input,allowMoreChanges:true},fake([{...orig,plan:{...orig.plan,selections:[{mode:'custom'}]}},swap])),null)
})
test('a separate choice can keep all roles and preserve the original menu order',()=>{
  const sample=instance([a,b,c],[0,1,2],2)
  const req={...input,ids:['a','b','c'],allowRoles:false,allowAlternate:true}
  const result=advise(req,fake([sample]))
  assert.equal(result.reason,'optional-part')
  assert.deepEqual(result.proposedIds,req.ids)
  assert.equal(result.from.key,h.key)
  assert.equal(result.to.key,p.key)
  assert.equal(advise({...req,allowAlternate:false},fake([sample])),null)
  assert.equal(advise({...req,pinned:[true,false,false]},fake([sample])),null)
  assert.equal(a.available[0][0],h)
})
test('source span, pass, independent scope veto, uncertainty and editorial protections',()=>{
  assert.equal(inspectGameplay(a,readers).alternate,p.key)
  const other=option('merge','part',{confidence:'strong',archive:p.archive})
  const reject=[
    {...a,editorial:true},entry('x',d,p),entry('x',h,p,other),entry('x',{...h,confidence:'strong'},p),
    entry('x',{...h,proof:{decision:'confirm'}},p),entry('x',{...h,kind:'core'},p),
    ...[{archive:null},{archive:{field:'summary',at:-1,size:10}},{confidence:'partial'},{mode:'custom'},
      {proof:{decision:'confirm'}},{audit:'analogy'},{kind:'analogy'},{engine:'jump',key:'jump.sweep'},
      {archive:null,store:{appid:9,digest:'invalid',evidence:[{at:0,size:10}]}}].map(s=>entry('x',h,{...p,...s}))
  ]
  for(const row of reject)assert.equal(inspectGameplay(row,readers).alternate,null)
  const localized=entry('x',h,{...p,archive:null,store:{appid:9,digest:'a'.repeat(64),evidence:[{at:0,size:3}]}})
  assert.equal(inspectGameplay(localized,readers).alternate,p.key)
})
test('never sacrifice eligibility, original core, or existing partial fit to move roles',()=>{
  const es=rows.map(r=>inspectGameplay(r,readers))
  for(const override of [{match:'core'},{match:'part'},{match:'custom'},{grounded:2},{direct:false}])
    assert.equal(compareOffers([{...orig,...override},swap],es,true),null)
  for(const key of [[1,1,1,1],[0,1,0,1],[0,0,0,2]])assert.equal(compareOffers([orig,{...swap,key}],es),null)
  assert.equal(compareOffers([orig,swap],[es[0],{supported:false},es[2]]),null)
  assert.equal(compareOffers([],es),null)
})
test('renaming every title leaves the supported verb and choice unchanged',()=>{
  const alias={...a,id:'renamed',title:'unrelated',genre:'unrelated'}
  assert.deepEqual(inspectGameplay(alias,readers),inspectGameplay(a,readers))
})
