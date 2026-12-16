import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {normalize,parse,model} from './normalize.mjs'
const policy=JSON.parse(readFileSync(new URL('./quota-only.json',import.meta.url),'utf8'))
const group={id:'case',ids:[5,9]}
const raw={components:[{key:'path',title:'转向',input:'点击',state:'转角',win:'通过',loss:'超时',ab:'交换按键'}],rows:[
 {n:5,fit:'partial',use:'path',why:'只支持转向',question:'怎么过关？',options:['看缺口','踩鼓点']},
 {n:9,fit:'gap',use:null,why:'尚未确认',question:'保留什么？',options:['静态窗景','动态风景']}
]}
const rec={actual:model,model,credits:false,exit:0,status:'SUCCESS',mode:'request-review',toolCounts:{}}
const deliver=()=>structuredClone([group,raw,rec,policy])
test('well-formed suggestions remain unverified and a gap never receives a component',()=>{
 const result=normalize(...deliver())
 assert.equal(result.proof,'unverified')
 assert.deepEqual(result.items.map(o=>o.use),['case/path',null])
 assert.throws(()=>parse('bad'))
 assert.deepEqual(parse(JSON.stringify(raw)),raw)
})
test('different model, credits, extra permission and unclean run are never imported',()=>{
 for(const mutate of [
  (c,p)=>{p.useG1Credits=true},(c,p)=>{p.permissions.deny=[]},
  c=>{c.credits=true},c=>{c.actual='other'},c=>{c.model='other'},
  c=>{c.exit=1},c=>{c.mode='auto'},c=>{c.status='PENDING'},c=>{c.toolCounts={read_file:1}}
 ]){
   const args=deliver();mutate(args[2],args[3]);assert.throws(()=>normalize(...args))
 }
})
test('missing ids, stale references, unsupported confidence or malformed options cannot silently pass',()=>{
 for(const mutate of [
   p=>p.rows.pop(),p=>p.rows[1].n=5,p=>p.rows[1].n=99,p=>p.rows[1].use='path',
   p=>p.rows[0].use='unknown',p=>p.rows[0].fit='supported',p=>p.rows[0].options=['看','看'],
   p=>p.rows[0].options=['看',' '],p=>p.rows[0].options.push('第三项'),
   p=>p.rows[1].why='https://example.invalid',p=>p.rows[1].question='<b>test</b>',
   p=>p.components.push(p.components[0]),p=>p.components[0].key='../file'
 ]){
  const args=deliver();mutate(args[1]);assert.throws(()=>normalize(...args))
 }
})
