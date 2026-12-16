// Rebuild from public modules only. No images or network access.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {profiles,plan} from '../../all.mjs'
import {lighting} from '../../../../fusion/weave/color.mjs'
import {records} from '../../../../library/live-catalog.mjs'
import {planPair} from '../index.mjs'

const offers=profiles.flatMap(({id,title,available})=>available[1].map(v=>({id,title,v})))
const pure=offers.filter(a=>a.v.rule==='art.measured-lighting').sort((a,b)=>b.v.grade[4]-a.v.grade[4])
// Find the closest distinct public measurements at equal world and gradient direction.
const vectors=pure.map(({v})=>v.grade.slice(0,3).flatMap(h=>h.slice(1).match(/../g).map(k=>parseInt(k,16))).concat(v.grade.slice(3)))
let best=Infinity,near
for(let i=0;i<pure.length;i++)for(let j=i+1;j<pure.length;j++){
  const a=vectors[i],b=vectors[j]
  if(pure[i].id===pure[j].id||pure[i].v.world!==pure[j].v.world||Math.sign(a[12])!==Math.sign(b[12]))continue
  let d=0
  for(let k=0;k<a.length&&d<best;k++)d+=Math.abs(a[k]-b[k])
  if(d&&d<best){best=d;near=[pure[i],pure[j]]}
}
const cool=pure.find(q=>q.v.world==='ink'&&q.v.grade[6]<0)
const warm=pure.find(q=>q.v.world===cool.v.world&&q.v.grade[6]>0)
const mixed=offers.filter(({v})=>v.look!=='spectrum'&&v.grade&&v.proof?.decision==='pass').sort((a,b)=>b.v.grade[4]-a.v.grade[4])[0]
const style=offers.find(({v})=>v.mode==='rule'&&v.look&&!v.grade&&v.proof?.decision==='pass')
const dossiers=offers.filter(({v})=>v.mode==='dossier'&&v.world==='ink')
const cases=[
  ['duo','换一款参考',cool,warm],
  ['single','只看截图取色',pure[0]],
  ['mixed','取色叠加画法',mixed],
  ['style','只有画法线索',style],
  ['custom','作者自己设计',{...cool,v:{key:'~neon.noir'}}],
  ['near','色样接近',...near],
  ['same','不同作品，同配置',dossiers[0],dossiers[1]],
  ['local','局部取样',dossiers[0],null,'quiet'],
  ['stale','来源记录失配',pure[0]]
]
const reserved=new Set(cases.flatMap(row=>[row[2]?.id,row[3]?.id]))
const index=new Map(records.map(r=>[r.id,r]))
const data={games:{},proof:{},cases:cases.map(([key,label])=>({key,label})),sha256:{}}
const get=async rel=>readFile(new URL(rel,import.meta.url),'utf8')
async function embed(rel,key,names){
  const raw=await get(rel)
  data.sha256[key]=createHash('sha256').update(raw).digest('hex')
  assert.doesNotMatch(raw,/^import\s/m)
  return '(()=>{\n'+raw.replace(/^export function /gm,'function ')+'\nreturn {'+names+'}\n})()'
}
const games=[]
for(const engine of ['jump','collect','story']){
  const play=v=>v.engine===engine&&v.pattern==='sweep'
  const touch=v=>v.feel==='flow'&&!v.tempo
  const first=profiles.find(p=>!reserved.has(p.id)&&p.available[0].some(play))
  const last=profiles.find(p=>!reserved.has(p.id)&&p.id!==first.id&&p.available[2].some(touch))
  function art(item){
    if(!item)return null
    const {id,title,v}=item
    const picks=[first.available[0].find(play).key,v.key,last.available[2].find(touch).key]
    const p=plan([first.id,id,last.id],{picks,seed:467,target:5,difficulty:'normal'})
    assert.equal(p.status,'ready')
    assert.equal(p.config.engine,engine)
    assert.equal(p.selections[1].key,v.key)
    if(p.config.grade){
      const {grade,measurement}=lighting(index.get(id))
      data.proof[id]={grade,measurement}
    }
    const {mode,confidence,world,look,grade,rule,source,measurement,cues,field,scenery,proof}=p.selections[1]
    return {config:p.config,id,title,selection:{mode,confidence,world,look,grade,rule,source,measurement,cues,field,scenery:!!scenery,proof}}
  }
  data.games[engine]={}
  for(const [key,,a,b,startAt] of cases){
    const current=art(a),other=art(b)
    if(key==='stale')current.selection.measurement={...current.selection.measurement,count:current.selection.measurement.count+1}
    const pair=planPair(current,{other,resolve:id=>data.proof[id]})
    if(current.config.grade)assert.equal(pair.source.verified,key!=='stale')
    data.games[engine][key]={current,other,startAt}
  }
  games.push(engine+':'+await embed('../../../../production/forge/'+engine+'/index.mjs',engine,'createScene')+'.createScene')
}
const bundle='const games={'+games.join(',')+'}\nconst {decorate}='+await embed('../../finish.mjs','finish','decorate')+
  '\nconst {mountLookbook}='+await embed('../index.mjs','lookbook','mountLookbook')+
  '\nconst data='+JSON.stringify(data).replace(/</g,'\\u003c')+'\n'
const output=(await get('demo.html')).replace('/*BUNDLE*/',()=>bundle.replace(/<\/script/gi,'<\\/script'))
const dest=process.argv.includes('--recheck')?'../evidence/recheck.html':'../prototype.html'
await writeFile(new URL(dest,import.meta.url),output)
console.log({dest,bytes:Buffer.byteLength(output),pool:pure.length,best,keys:data.cases.length,sha256:data.sha256})
