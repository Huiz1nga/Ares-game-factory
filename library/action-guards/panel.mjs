import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
export const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n').trim()
export const write=(f,s)=>writeFileSync(new URL(f,import.meta.url),s+'\n',{flag:'wx'})
export const hash=s=>createHash('sha256').update(s).digest('hex')
const tokens=t=>t==='-'?[]:t.split(' ').sort()
const items=read('cases.txt').split('\n').slice(1).map((line,n)=>{
 const [group,raw,pr,active,past,ignore,ask]=line.split('|')
 assert.ok(group&&raw&&['ask','ok'].includes(ask),line)
 const prior={}
 for(const token of tokens(pr)){
   const key=({'+':'required','-':'forbidden','=':'kept','~':'current'})[token[0]]
   if(key==='current')prior.current=token.slice(1)
   else (prior[key]??=[]).push(token.slice(1))
 }
 return {n:n+1,group,raw,prior,active:tokens(active),past:tokens(past),ignore:tokens(ignore),ask:ask==='ask'}
})
const groups=[...new Set(items.map(r=>r.group))]
assert.equal(new Set(items.map(r=>r.raw)).size,items.length)
const details={cases:hash(read('cases.txt')),protocol:hash(read('panel.mjs')),n:items.length,
 rank:hash(read('../verb-rank/safe.mjs')),verbs:hash(read('../verb-rank/index.mjs')),
 criteria:'Compare active rules exactly, retired codes, requested scope tags and whether clarification is required. Self-authored synthetic contexts. Do not redraw.'}
if(process.argv.includes('--register')){
 const seed=randomBytes(16).toString('hex')
 const held=groups.flatMap(g=>items.filter(x=>x.group===g).sort((a,b)=>hash(seed+a.raw).localeCompare(hash(seed+b.raw))).slice(0,5).map(x=>x.n))
 write('registered.json',JSON.stringify({seed,held,date:new Date().toISOString(),...details},null,2))
}
const {seed,held,date,...registered}=JSON.parse(read('registered.json'))
assert.deepEqual(registered,details)
export const panel=items.map(r=>({...r,side:held.includes(r.n)?'check':'dev'}))
if(process.argv.includes('--register'))console.log(items.length,held.length,groups)
