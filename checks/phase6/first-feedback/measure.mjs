import {entries,make,bits,frames,path} from './group.mjs'
import {plan,driver,compress,expand} from './input.mjs'
import {facts,signal} from './signals.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const local=p=>new URL(p,import.meta.url)
const read=p=>readFileSync(local(p),'utf8')
const sha=x=>createHash('sha256').update(x).digest('hex')
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const pilot=JSON.parse(read('pilot.json'))
const hashSources=()=>Object.fromEntries([
 ...entries.filter(v=>v.c.pattern==='sweep').map(({c})=>[c.engine,sha(readFileSync(path(c.engine)))]),
 ...['group.mjs','PLAN.md','input.mjs','signals.mjs','measure.mjs','pilot.json','../../../fusion/weave/components.mjs'].map(file=>[file,sha(read(file))])
])
const digest=hashSources()
function timeline(c,role,r,tape){
  const g=make(c),choose=driver(c,role,r),buttons=[]
  const initial=g.snapshot(),states=[facts(c,initial)],events=[null]
  const loaded=tape?expand(tape):null
  if(loaded)assert.equal(loaded.length,frames)
  let s=initial,press=null,point=null
  for(let t=0;t<frames;t++){
    const input=loaded?loaded[t]:s.status==='playing'?choose(s,t):'.'
    if(input!=='.')press??=t+1
    buttons.push(input)
    if(s.status==='playing'){
      g.step(1/60,bits(input))
      s=g.snapshot()
    }
    if(s.score>initial.score)point??=t+1
    events.push(signal(c,initial,s))
    states.push(facts(c,s))
  }
  return {label:r.what,keys:compress(buttons),states,events,point,press,hash:sha(JSON.stringify([events,states]))}
}
export function review(entry,saved=null){
  const {id,c,label,action}=entry,raw=plan(c)
  const all=Object.fromEntries(Object.entries(raw).map(([role,seq])=>[role,timeline(c,role,seq,saved?.[role]?.keys)]))
  const roles=Object.keys(all)
  const frame=t=>Object.fromEntries(roles.map(k=>[k,all[k].states[t]]))
  const idle=all.idle
  assert.ok(roles.every(k=>equal(all[k].states[0],idle.states[0])))
  assert.ok(idle.events.every(e=>!e),'自然变化误判为主动结果 '+id)
  const tracks={}
  for(const [role,r] of Object.entries(all)){
    // A camera update or a resource tick never qualifies. First require a
    // whitelisted event absent in the synchronous, untouched copy.
    const onset=r.events.findIndex((e,t)=>e&&r.press&&t>=r.press&&!idle.events[t])
    const first=onset>0?onset:null
    const keep=[...new Set([r.press,first,first&&Math.min(frames,first+30),r.point,frames].filter(Boolean))]
    if(['workshop','traverse','survive'].includes(c.engine))keep.push(30,72,88,96,125,145,155,185,216,300,325,352,370,402)
    tracks[role]={label:r.label,keys:r.keys,first,event:r.events[first]||null,press:r.press,point:r.point,
      checkpoints:Object.fromEntries(keep.map(t=>[t,r.states[t]])),digest:r.hash}
  }
  const {first,point}=tracks.action
  const common=first&&Math.min(frames,first+30)
  const distinctAtFirst=first?(!all.wrong.events[first]||!equal(all.action.states[first],all.wrong.states[first])):null
  const prior=pilot.find(p=>p.id===id).lanes.action.first
  return {id,c,label,action,initial:frame(0).idle,tracks,
    pilotPoint:prior,first,point,earlier:!!first&&!!point&&first<point,
    firstVsWrong:distinctAtFirst,atFirst:first?frame(first):null,after30:first?frame(common):null,atPoint:point?frame(point):null}
}
export function run(saved=null){
  const rows=entries.map((e,i)=>review(e,saved?.[i]?.tracks))
  const count=f=>rows.filter(f).length
  const ids=f=>rows.filter(f).map(v=>v.id)
  const stats={rows:rows.length,totalLanes:rows.reduce((n,r)=>n+Object.keys(r.tracks).length,0),
    first:count(x=>x.first),point:count(x=>x.point),earlier:count(x=>x.earlier),
    together:count(x=>x.point&&x.point===x.first),firstOnly:ids(x=>x.first&&!x.point),noEvidence:ids(x=>!x.first),
    wrongAlso:ids(x=>x.tracks.wrong.first),wrongScore:ids(x=>x.tracks.wrong.point),sameAtFirst:ids(x=>x.firstVsWrong===false),
    idleScore:ids(x=>x.tracks.idle.point),before3s:count(x=>x.first&&x.first<=180),scored3s:count(x=>x.point&&x.point<=180),
    before5s:count(x=>x.first&&x.first<=300),scored5s:count(x=>x.point&&x.point<=300),pilotNoScore:ids(x=>!x.pilotPoint)}
  assert.deepEqual(digest,hashSources(),'本次复验期间来源已变化')
  return {stats,rows}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const when=new Date().toISOString(),out=run()
  console.log(out.stats)
  if(process.argv.includes('--record')){
    writeFileSync(local('evidence.json'),JSON.stringify({when,digest,...out},null,1)+'\n',{flag:'wx'})
  }else if(!process.argv.includes('--inspect')){
    const old=JSON.parse(read('evidence.json'))
    console.log('来源变化',Object.keys(digest).filter(k=>digest[k]!==old.digest[k]))
    const control=run(old.rows)
    for(const data of [out,control]){
      assert.equal(sha(JSON.stringify(data.rows)),sha(JSON.stringify(old.rows)),'按键回放或轨迹已变化，保留旧数据')
      assert.deepEqual(data.stats,old.stats)
    }
    console.log('重新决策与逐帧固定按键两路结果相同')
  }
}
