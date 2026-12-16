// This script uses only the paired prompts written for this directory.
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash, randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
export const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim()
export const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export const load=name=>JSON.parse(read(name))
export const save=(name,data)=>writeFileSync(new URL(name,import.meta.url),JSON.stringify(data,null,2)+'\n',{flag:'wx'})
const file='phrases.txt'
const prompts=read(file).split('\n').map((s,i)=>{
 const [label,a,b]=s.split('|')
 assert.ok(label&&a&&b&&a!==b)
 const kind=label==='-'?'none':label.startsWith('+')?'part':'exact'
 const want=kind==='none'?[]:label.replace(/^\+/,'').split(',')
 return {i:i+1,kind,want,variants:[a,b]}
})
const keys=new Set(prompts.filter(p=>p.kind==='exact').flatMap(p=>p.want))
assert.equal(keys.size,75)
assert.equal(new Set(prompts.flatMap(p=>p.variants)).size,prompts.length*2)
assert.ok(prompts.every(p=>p.want.every(k=>keys.has(k))))
function pick(seed){
 return prompts.map(p=>parseInt(hash([seed,p.i])[0],16)%2)
}
const language='../../studio/forge/language.mjs'
async function baseline(){
 const digest=hash(read(language))
 const {anchorIdea}=await import(language)
 const {byId}=await import('../../fusion/weave/catalog.mjs')
 const pairs=prompts.map(({variants})=>variants.map(s=>{
  const a=anchorIdea(s,{matched:false,ids:[null,null,null],spec:{}})
  const p=a.matched&&byId.get(a.ids?.[0])
  const code=p?(a.picks?.[0]?.replace(/^[@~]/,'')||p.available[0][0]?.key):null
  return [code||null,a.explicit>0?'title':a.matched?'keyword':a.problem?'stop':'empty']
 }))
 assert.equal(hash(read(language)),digest)
 return {digest,pairs}
}
if(process.argv[2]==='--prepare'){
 const seed=randomBytes(16).toString('hex')
 const orig=await baseline()
 save('initial.json',{created:new Date().toISOString(),seed,source:hash(read(file)),method:hash(read('frame.mjs')),orig})
 console.log('Frozen before development',prompts.length,orig.digest)
}
export const frozen=load('initial.json')
assert.equal(frozen.source,hash(read(file)))
assert.equal(frozen.method,hash(read('frame.mjs')))
const split=pick(frozen.seed)
export function rows(isFinal=false){
 return prompts.map((p,i)=>{
  const j=Number(isFinal)^split[i]
  const [before,route]=frozen.orig.pairs[i][j]
  return {ref:(isFinal?'R':'D')+p.i,kind:p.kind,want:p.want,text:p.variants[j],before,route}
 })
}
if(process.argv[2]==='--baseline-check'){
 const live=await baseline()
 const drift=live.pairs.flat().filter((p,i)=>hash(p)!==hash(frozen.orig.pairs.flat()[i])).length
 console.log({sourceChanged:live.digest!==frozen.orig.digest,changed:drift})
 if(hash(live)!==hash(frozen.orig))process.exitCode=1
}
