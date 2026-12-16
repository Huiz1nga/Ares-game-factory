// Development data only. No catalogue or service needed for a settled group.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {openingPrompt} from './index.mjs'
import {plans,groups,locked} from '../../../checks/phase6/first-decision/freeze.mjs'
import {createPair} from '../../../checks/phase6/first-decision/index.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'
import {decorate} from '../finish.mjs'

const local=p=>new URL(p,import.meta.url)
const read=p=>readFileSync(local(p),'utf8')
const sha=x=>createHash('sha256').update(x).digest('hex')
const stamp=p=>sha(read(p))
const creators=new Map()
const origin='../../../checks/phase6/first-decision/'
const files=['index.mjs','probe.mjs','../runtime.mjs','../finish.mjs','../../../production/goals/index.mjs',
  ...['index.mjs','facts.mjs','takes.mjs','group.json','observations.json'].map(p=>origin+p)]
for(const {engine} of groups){
  const p='../../../production/forge/'+engine+'/index.mjs'
  files.push(p)
  const {createScene}=await import(local(p))
  creators.set(engine,decorate(wrapGoal(createScene)))
}
const hashes=()=>Object.fromEntries(files.map(p=>[p,stamp(p)]))
const source=hashes()
const record=JSON.parse(read(origin+'observations.json'))
export const base=key=>plans.find(x=>x.key===key).config
export const make=c=>creators.get(c.engine)(c)
export const readPrompt=(c,g)=>openingPrompt(c,g.snapshot())
export function key(g,k='',ticks=1,rest=0){
  for(let i=0;i<ticks+rest;i++)g.step(1/60,{left:i<ticks&&k.includes('l'),right:i<ticks&&k.includes('r'),
    up:i<ticks&&k.includes('u'),down:i<ticks&&k.includes('d'),action:i<ticks&&k.includes('a')})
  return g.snapshot()
}
export const tap=(g,k)=>key(g,k,2,23)
const seeds=[1,2,7,89,233,1469,7811,9999]
const levels=['easy','normal','hard'], targets=[3,5,7]
export function* matrix(){
 for(const {key,config} of plans) for(const [i,seed] of seeds.entries()) for(const [j,difficulty] of levels.entries()) for(const [k,target] of targets.entries()){
   yield {key,c:{...config,seed,target,difficulty,world:['alpine','neon','ink','dusk'][(i+j+k)%4],feel:['flow','snap','weight'][(j+2*k+i)%3]}}
 }
}

function checkFormat(q){
  assert.deepEqual(Object.keys(q),['question','check','limit'])
  assert.ok(q.question.endsWith('？'))
  assert.ok(Object.values(q).every(t=>t&&t.length<=20&&!/undefined|NaN|[<>\n]/.test(t)))
}
function sample(){
  const rows=[],variety={},omissions=[],maxChars=[0,0,0]
  let total=0
  for(const {key:k,c} of matrix()){
    const g=make(c),s=g.snapshot()
    const text=JSON.stringify(s)
    const q=openingPrompt(c,s)
    total++
    if(!q){omissions.push({key:k,c});continue}
    assert.equal(JSON.stringify(s),text)
    assert.equal(JSON.stringify(g.snapshot()),text)
    assert.deepEqual(q,openingPrompt(c,JSON.parse(text)))
    checkFormat(q)
    Object.values(q).forEach((v,i)=>maxChars[i]=Math.max(maxChars[i],v.length))
    ;(variety[k]??=new Set()).add(JSON.stringify(q))
  }
  for(const {key:k,kind,config:c} of plans){
    const ref=record.entries.find(x=>x.key===k)
    const scenes=[]
    const pair=createPair(c,v=>{const g=make(v);scenes.push(g);return g})
    assert.ok(pair)
    const first=readPrompt(c,scenes[0])
    checkFormat(first)
    const flags=[0,1].map(()=>({changed:null,hidden:null}))
    const traces=[[],[]]
    while(pair.step()){
      const shot=pair.snapshot()
      scenes.forEach((g,i)=>{
        const s=g.snapshot(),q=openingPrompt(c,s),f=flags[i]
        if(q){
          checkFormat(q)
          assert.equal(s.status,'playing');assert.equal(s.score,0)
          if(!f.changed&&JSON.stringify(q)!==JSON.stringify(first))f.changed={frame:pair.frame,q}
        }else f.hidden??=pair.frame
        traces[i].push(JSON.stringify(shot[i].state))
      })
    }
    assert.deepEqual(traces.map(x=>sha(x.join('\n'))),ref.digestTakes,k)
    const ends=pair.snapshot().map(x=>x.line)
    rows.push({key:k,kind,first,seen:variety[k]?.size||0,flags,actions:[ref.left,ref.right],ends})
  }
  return {total,omissions,maxChars,rows}
}
function examples(){
  const shows=[]
  const take=(name,keys)=>{
    const c=base(name),scene=make(c),trace=[]
    function frame(input,n){
      const s=scene.snapshot()
      const keys={
        dispatch:['window','upcoming','crew','available','order','stock','misses'],
        story:['phase','selected','confirming','stock','committed','verdict'],
        workshop:['station','coins','available','raw','goods','restock'],
        idle:['coins','available','charge','crystals','quarry','furnace','burst'],
        deck:['energy','light','selected','resting','recycle','chain'],
        quest:['phase','selected','stamina','maxStamina','experience'],
        stealth:['current','lamps'],jump:['platform','grounded','x','vx'],
        pulse:['next','holding','hits'],construct:['stock','selected','built']
      }[c.engine]
      trace.push({input,n,score:s.score,fields:Object.fromEntries(keys.map(k=>[k,s[k]])),prompt:openingPrompt(c,s)})
    }
    frame('',0)
    for(const [k,n] of keys){key(scene,k,n);frame(k,n)}
    shows.push({name,c,trace})
  }
  take('dispatch.pulse',[['l',1],['',20],['a',1],['',20],['a',1],['',80],['',280]])
  take('dispatch.pulse',[['a',1],['',18],['a',1],['',20]])
  take('dispatch.switch',[['a',1],['',190]])
  take('idle.sweep',[['a',1],['',20],['a',1],['',205]])
  take('idle.pulse',[['a',1],['',22],['a',1],['r',1],['',22],['a',1]])
  take('workshop.switch',[['a',1],['r',1],['',22],['a',1]])
  take('story.sweep',[['r',1],['',22],['a',1],['',22],['a',1],['',22]])
  take('story.pulse',[['a',1],['',22],['a',1],['',22]])
  take('story.switch',[['r',1],['',22],['a',1],['',22]])
  take('deck.pulse',[['a',1],['l',1],['',22],['a',1]])
  take('quest.pulse',[['r',1],['',22],['a',1]])
  take('jump.switch',[['r',18],['ra',5]])
  take('stealth.pulse',[['',85],['',10]])
  take('pulse.sweep',[['',143],['a',54],['',2]])
  take('construct.sweep',[['a',1],['',22],['a',1]])
  return shows
}
export function inspect(){
  const data=sample(),shows=examples()
  assert.deepEqual(source,hashes(),'来源在检查期间发生变化')
  const {rows,total,omissions,maxChars}=data
  const routes=rows.flatMap(x=>x.flags)
  const stats={total,actual:total-omissions.length,maxChars,group:rows.length,
    routes:routes.length,changedOrHiddenRoutes:routes.filter(f=>f.changed||f.hidden).length,
    staticRoutes:rows.flatMap(r=>r.flags.flatMap((f,i)=>f.changed||f.hidden?[]:[r.key+':'+(i?'B':'A')])),
    sameOpening:rows.filter(x=>x.seen===1).map(x=>x.key),
    changed:rows.filter(x=>x.flags.some(f=>f.changed)).length,
    neverChangedOrHidden:rows.filter(x=>!x.flags.some(f=>f.changed||f.hidden)).map(x=>x.key)}
  return {stats,source,groupSha:locked.sha256['group.json'],seeds,levels,targets,omissions,rows,shows}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const start=new Date().toISOString()
  const r=inspect()
  console.log(r.stats)
  if(process.argv.includes('--record')){
    writeFileSync(local('evidence.json'),JSON.stringify({start,end:new Date().toISOString(),...r},null,2)+'\n',{flag:'wx'})
  }else if(!process.argv.includes('--inspect')){
    const {start,end,source:s,...prior}=JSON.parse(read('evidence.json'))
    const {source,...current}=r
    console.log('文件指纹变化',Object.keys(s).filter(k=>s[k]!==source[k]))
    assert.equal(sha(JSON.stringify(current)),sha(JSON.stringify(prior)),'本次输出与既存证据不同，保留原记录')
  }
}

