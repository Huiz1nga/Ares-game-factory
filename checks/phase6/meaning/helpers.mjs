import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,dirname,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

export const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../../..')
export const sha=s=>createHash('sha256').update(s).digest('hex')
export const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
export const localName=f=>relative(root,fileURLToPath(f)).replaceAll('\\','/')
export const source=f=>new URL('../../../'+f,import.meta.url)
export const fingerprint=file=>sha(readFileSync(source(file)))
export function save(file,value){
  if(!process.argv.includes('--save'))return
  assert.match(file,/^[a-z-]+\.json$/)
  writeFileSync(new URL(file,import.meta.url),JSON.stringify(value,null,2)+'\n',{flag:'wx'})
}
export const engines=all=>Object.keys(all).filter(e=>e!=='survive')
export const patterns=['sweep','switch','pulse'],feels=['snap','flow','weight'],levels=['easy','normal','hard']
export const cfg=(engine,pattern='sweep',extras={})=>({engine,pattern,look:'mono',world:'ink',difficulty:'normal',target:5,feel:'flow',tempo:'steady',seed:42,...extras})
export function step(scene,key,count=1){
  const input=typeof key==='string'?{[key]:true}:key||{}
  for(let i=0;i<count;i++)scene.step(1/60,input)
  return scene.snapshot()
}
export const load=async c=>(await import(source('production/forge/'+c.engine+'/index.mjs'))).createScene(c)
export const compactScene=c=>{const {look,grade,tempo,...core}=c;return core}
export function design({profiles,offer,plan,compact},c){
  const picks=['~'+c.engine+'.'+c.pattern,'~'+c.world+'.'+(c.look||'base'),'~'+c.feel+'.'+c.tempo]
  const ids=[]
  for(const [i,k] of picks.entries()){
    const row=profiles.find(p=>!ids.includes(p.id)&&offer(p,i,k))
    assert(row,k)
    ids.push(row.id)
  }
  const p=plan(ids,{seed:c.seed,target:c.target,difficulty:c.difficulty,picks})
  assert.equal(p.status,'ready')
  assert.deepEqual(p.config,c)
  return {p,recipe:compact(p)}
}
