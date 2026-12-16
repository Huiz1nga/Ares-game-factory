import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

export const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')
export const get=name=>JSON.parse(read(name))
export const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex')
export function once(name,value){
  writeFileSync(new URL(name,import.meta.url),JSON.stringify(value,null,2)+'\n',{flag:'wx'})
}
export const reg=get('preregister.json')
export function ranked(list,...args){
  const key=r=>hash([reg.seed,...args,r.id].join('\n'))
  return list.map(r=>({r,h:key(r)})).sort((a,b)=>a.h<b.h?-1:a.h>b.h?1:0).map(x=>x.r)
}
export const ticket=(slot,state,n)=>'PAT'[slot]+(state==='confirm'?'C':'M')+String(n+1).padStart(2,'0')
