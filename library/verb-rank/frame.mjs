// Offline only. No library rows or user inputs. Register before model work.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {describeMechanism} from '../decision-contracts/index.mjs'
export const text=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n').trim()
export const hash=file=>createHash('sha256').update(text(file)).digest('hex')
export const write=(file,x)=>writeFileSync(new URL(file,import.meta.url),x+'\n',{flag:'wx'})
export const read=file=>JSON.parse(text(file))
export const families='drive jump fly traverse survive aim duel pulse stealth story workshop quest tactics idle logic circuit deck sport collect merge settle dispatch deduce construct expedition'.split(' ')
export const codes=families.flatMap(e=>['sweep','switch','pulse'].map(p=>e+'.'+p))
export const dev=codes.map(code=>{
 const [engine,pattern]=code.split('.')
 return {group:'目录',sentence:describeMechanism({engine,pattern}).verb,ok:[code],allow:true}
})
export const cases=text('concepts.txt').split('\n').filter(x=>x&&!x.startsWith('#')).map((line,i)=>{
 const [,group,expected,certainty,sentence]=line.match(/^(\S+) (\S+) ([+?-]) (.+)$/u)
 const ok=expected==='-'?[]:expected.split('/')
 assert.ok(ok.every(c=>codes.includes(c)))
 return {n:i+1,group,sentence,ok,allow:certainty==='+'}
})
assert.deepEqual(cases.filter(x=>x.group==='场景').flatMap(x=>x.ok).sort(),[...codes].sort())
assert.equal(new Set([...cases,...dev].map(x=>x.sentence)).size,cases.length+dev.length)
const groupCounts=Object.fromEntries([...new Set(cases.map(x=>x.group))].map(g=>[g,cases.filter(x=>x.group===g).length]))
const spec={method:hash('frame.mjs'),phrases:hash('concepts.txt'),base:hash('../verb-index/index.mjs'),contracts:hash('../decision-contracts/index.mjs'),
 dev:dev.length,check:cases.length,groupCounts,criteria:'Separate author-created challenge. Measure top1, any, set noise, wrong-on-empty and strong. Never borrow or train on external tests. Do not revise frozen scores.'}
if(process.argv.includes('--register'))write('registered.json',JSON.stringify({...spec,time:new Date().toISOString()},null,2))
const {time,...registered}=read('registered.json')
assert.deepEqual(spec,registered,'对照源发生变化，保留旧版本结果')
if(process.argv.includes('--register'))console.log(registered)
