import {records} from '../live-catalog.mjs'
import {key,read,save,clean,load} from './panel.mjs'
import assert from 'node:assert/strict'
const used=new Set([...load('dev'),...load('check')].map(r=>r.key))
const remaining=records.filter(r=>r.summary&&!used.has(key(r)))
const broad=/人|伴|伙|队|协|搭|分头|分工|分路|切|换|递|传|轮|同时|共享|共用|一方|两|友|帮|并肩|相助|联动|接手|接力|联合|合力|合作|另一|一起|配合|组|多名|切换|指挥|支援|救|交替|分别|联手|角色|交接|同屏/
const implied=r=>broad.test([r.summary,r.genre,...r.play].join('|'))
const sorted=remaining.map(r=>({key:key(r),group:implied(r)?'action':'other',...clean(r)})).sort((a,b)=>a.key.localeCompare(b.key))
export const panel=sorted.map(({key,group})=>({key,group}))
export function reserve(){
  assert.deepEqual(JSON.parse(read('remaining.json')),panel)
  return sorted.map((r,i)=>({...r,n:i+1}))
}
if(import.meta.main){
 if(process.argv[2]==='freeze')save('remaining.json',panel)
 else if(process.argv[2]==='show')for(const r of reserve().slice((+process.argv[3]||1)-1,+process.argv[4]||sorted.length))console.log(r.n,r.summary)
 else console.log({held:panel.length,near:remaining.filter(implied).length})
}
