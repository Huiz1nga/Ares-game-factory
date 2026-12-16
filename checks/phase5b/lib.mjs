import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,dirname,sep} from 'node:path'
import {createScene as drive} from '../../production/forge/drive/index.mjs'
import {createScene as jump} from '../../production/forge/jump/index.mjs'
import {createScene as fly} from '../../production/forge/fly/index.mjs'
export const dir=dirname(fileURLToPath(import.meta.url)),root=resolve(dir,'../..')
export const factories={drive,jump,fly}
export const sha=b=>createHash('sha256').update(b).digest('hex')
export const sum=obj=>sha(JSON.stringify(obj))
export const read=filename=>JSON.parse(readFileSync(resolve(root,filename),'utf8'))
export const now=()=>new Date().toISOString()
export function save(name,value){
  if(!name)return
  assert.match(name,/^[a-z][a-z0-9-]+\.json$/)
  const dest=resolve(dir,name)
  assert(dest.startsWith(dir+sep))
  writeFileSync(dest,JSON.stringify(value)+'\n',{flag:'wx'})
}
export const hashFiles=files=>Object.fromEntries(files.map(f=>[f,existsSync(resolve(root,f))?sha(readFileSync(resolve(root,f))):null]))
export const modules=['library/dna/index.mjs','fusion/forge/index.mjs','studio/forge/recipe.mjs','studio/forge/discover.mjs',
  ...Object.keys(factories).map(k=>'production/forge/'+k+'/index.mjs')]
export function counts(xs){
  const entries=Object.entries(Object.groupBy(xs,x=>x)).map(([k,v])=>[k,v.length])
  entries.sort(([a,u],[b,v])=>v-u||a.localeCompare(b,'en'))
  return Object.fromEntries(entries)
}
export const key=c=>[c.engine,c.world,c.pattern,c.feel].join('/')
export const mode=c=>[c.engine,c.pattern,c.feel].join('/')
export const empty={left:false,right:false,up:false,down:false,action:false}
export function stat(xs){
  const table=counts(xs)
  const n=xs.length,vals=Object.values(table)
  return {n,unique:vals.length,top:Object.entries(table)[0]??null,maxPercent:n?100*vals[0]/n:null,
    collisionPct:n>1?100*vals.reduce((s,v)=>s+v*(v-1),0)/n/(n-1):null,table}
}
