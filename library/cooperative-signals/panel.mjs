// Sampling only. Hash the published description and tags, never the title, id or recommendation.
import {records} from '../live-catalog.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
export const file=p=>new URL(p,import.meta.url)
export const read=p=>readFileSync(file(p),'utf8')
export const sha=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex')
export const save=(p,x)=>writeFileSync(file(p),JSON.stringify(x,null,2)+'\n',{flag:'wx'})
const near=/接力|切人|换人|换上|换下|轮换|切换|轮流|轮番|交替|传[递球接给]|交[接给]|分[工路头担身队]|彼此|各自|一起|互[相助换]|同[伴行步屏]|合作|搭[伴档]|[两双另各四三]人|组队|队[员友长]|全队|伙伴|朋友|好友|帮忙|配合|协[同作助]|联[动手机]|救[援人回下]|支援|共[用享同]|分享|并肩|接替|互补|援护|双方|一方|另[一边]|兄[弟妹]|姐妹|小队|接手|救起|交棒|帮[他队同伙]|递[给交送]|携手|[双两]角|[两多]名|两个[主玩角]|组合技|一人/
const related=/接力|双人|队友|同伴|配合|接棒|队员|切换|两人|伙伴|双主|共用|分工|协[作同助]|合作|同屏|角色轮换|援护|传递|接替|换人|支援|分路|多角色|搭档|共享|切人|交替|分身|联手/
const tags=/合作|联机|多人|本地|双人|在线|组队|同屏|协作|团队|分路|联手|联动|四人|4 人/
export const clean=r=>({summary:r.summary||'',genre:r.genre||'',play:r.play||[]})
const salt='two-roles/portable-A'
export const key=r=>sha([salt,clean(r)]).slice(0,20)
const pools={near:[],other:[],tag:[],plain:[]}
for(const row of records){
 const t=[row.genre,...row.play].join('|')
 const type=row.summary?near.test(row.summary)||related.test(t)?'near':'other':tags.test(t)?'tag':'plain'
 pools[type].push(row)
}
const counts={near:[160,160],other:[40,60],tag:[18,30],plain:[12,20]}
const panel={source:sha(records.map(clean)),sizes:{},dev:[],check:[]}
for(const [name,arr] of Object.entries(pools)){
 const [a,b]=counts[name],ordered=Array.from(new Map(arr.map(r=>[key(r),r])).keys()).sort()
 panel.sizes[name]={all:arr.length,unique:ordered.length,dev:a,check:b}
 assert.ok(ordered.length>=a+b)
 const pick=k=>({key:k,group:name})
 panel.dev.push(...ordered.slice(0,a).map(pick))
 panel.check.push(...ordered.slice(a,a+b).map(pick))
}
const byKey=new Map(records.map(r=>[key(r),clean(r)]))
export function load(which){
 const original=JSON.parse(read('split.json'))
 assert.deepEqual(panel,original,'Public content drifted. Do not overwrite split.json.')
 return original[which].map(({key,group},i)=>({n:i+1,key,group,...byKey.get(key)}))
}
if(import.meta.main){
 const part=process.argv[2]
 if(part==='freeze')save('split.json',panel)
 if(part==='dev'||part==='check'){
    const start=+process.argv[3]||1,end=+process.argv[4]||Infinity
    for(const r of load(part).filter(x=>x.n>=start&&x.n<=end))
      console.log(r.n,r.summary||[r.genre,...r.play].join('/'))
 }else console.log(panel.source,panel.sizes)
}
