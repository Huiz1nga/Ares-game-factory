import {profiles} from '../../fusion/weave/catalog.mjs'
import {records} from '../live-catalog.mjs'
import {recommend as earlier} from '../decision-rank/index.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
export const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim()
export const write=(f,s)=>writeFileSync(new URL(f,import.meta.url),s+'\n',{flag:'wx'})
export const load=f=>JSON.parse(read(f))
const source=new Map(records.map(x=>[x.id,x]))
const seed='U-action-comp-1'
const cmp=(x,y)=>x===y?0:x<y?-1:1
export function band(xs){
 if(xs.length<2)return 'single'
 if(xs.some(x=>x.mode!=='rule'))return 'protected'
 const n=xs.filter(x=>x.proof.decision==='pass').length
 return n>1?'several':n?'one':'none'
}
export const pool=profiles.map((profile,n)=>{
 const r=source.get(profile.id),xs=profile.available[0]
 const group=r.group,bin=band(xs)
 // Bind the text and the offer evidence used for this comparison. The ordinal only separates identical inputs.
 const tag=hash([n,group,r.genre,r.play,r.summary,xs.map(v=>[v.key,v.proof.decision,v.mode,v.confidence])]).slice(0,20)
 const sortKey=hash([seed,tag])
 const before=xs[0]?.key
 return {r,profile,xs,tag,group,bin,sortKey,before}
})
export const corpus=hash(pool.map(x=>x.tag))
export const old=x=>earlier(x.profile)?.after||null
export function sample(){
 const multiple=pool.filter(x=>x.xs.length>=2)
 const ordered=multiple.slice().sort((a,b)=>cmp(a.sortKey,b.sortKey))
 const pick=[]
 for(const bin of ['several','one','none','protected']){
  const groups=[...new Set(ordered.map(x=>x.group))].sort()
  for(const g of groups)pick.push(...ordered.filter(x=>x.group===g&&x.bin===bin).slice(0,bin==='several'?8:1))
 }
 const rows=pick.sort((a,b)=>cmp(hash(['reading',a.tag]),hash(['reading',b.tag]))).map(x=>x.tag)
 return {seed,corpus,count:pool.length,multiple:multiple.length,rows}
}
export function shuffled(x){
 const k=o=>hash(['order',seed,x.tag,o.key])
 return x.xs.slice().sort((a,b)=>cmp(k(a),k(b)))
}
export function show(rows,a,b){
 const tags=new Map(pool.map(x=>[x.tag,x]))
 for(let i=a-1;i<b&&i<rows.length;i++){
  const x=tags.get(rows[i])
  if(!x)throw Error('公开材料变化，未更换样本')
  const {r}=x
  const brief=(r.summary||'').replace(/《[^》]*》/g,'□').replaceAll(r.title,'□')
  const keys=shuffled(x).map((k,i)=>String.fromCharCode(i+65)+'='+k.key)
  console.log(i+1,[...new Set([r.genre,...r.play])].join('、'),brief,keys.join(' '))
 }
}
if(process.argv[2]==='--freeze'){
 const s=sample()
 write('panel.json',JSON.stringify({...s,created:new Date().toISOString(),method:hash(read('panel.mjs'))},null,2))
 console.log(s.rows.length,s.corpus,new Set(s.rows).size)
}
if(process.argv[2]==='--read')show(load('panel.json').rows,+process.argv[3],+process.argv[4])
