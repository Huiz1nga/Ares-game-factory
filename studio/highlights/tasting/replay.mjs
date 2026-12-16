// 离线生成与重演。墙钟每 1/60 秒读取一次真实方向键和空格状态。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {tastings} from './manifest.mjs'
import {compact,readRecipe,validatePicks} from '../../forge/all.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../forge/runtime.mjs'
import {assemble} from '../../forge/export.mjs'
import {decorate} from '../../forge/finish.mjs'
import {lighting} from '../../../fusion/weave/color.mjs'
import {assess} from '../../../library/intent-review/index.mjs'
import {records} from '../../../library/live-catalog.mjs'

export const root=rel=>new URL(rel,import.meta.url)
export const work=fileURLToPath(root('../../../.local/tasting/'))
export const output=fileURLToPath(root('./reels/'))
export const paths=['a','b'],hz=60,fps=30
export const sha=b=>createHash('sha256').update(b).digest('hex')
const hash=x=>sha(JSON.stringify(x))
const read=url=>readFileSync(url,'utf8')
const names=['left','right','up','down','action']
const encode=input=>typeof input==='number'?input:names.reduce((n,k,i)=>n+(input[k]?1<<i:0),0)
const decode=m=>Object.fromEntries(names.map((k,i)=>[k,!!(m&1<<i)]))
const diff=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])).sort()
export function expand(runs){
  return runs.flatMap(([m,n])=>{
    assert.ok(Number.isInteger(n)&&n>0&&n<3600)
    assert.ok(Number.isInteger(m)&&m>=0&&m<32&&(m&3)!==3&&(m&12)!==12)
    return Array(n).fill(m)
  })
}
function rle(values){
  const runs=[]
  for(const v of values){
    if(runs.at(-1)?.[0]===v)runs.at(-1)[1]++
    else runs.push([v,1])
  }
  return runs
}

async function prepare(side){
  const {ids,options}=side
  assert.equal(new Set(ids).size,3)
  assert.ok(validatePicks(ids,options.picks)&&options.picks.every(k=>typeof k==='string'&&!k.startsWith('@')))
  const p=readRecipe({version:1,ids,options})
  assert.equal(p.status,'ready')
  assert.deepEqual(p.tentative,[])
  assert.deepEqual(p.missing,[])
  const evidence=p.selections.map((v,i)=>{
    const row=p.rows[i]
    assert.equal(row.id,ids[i])
    assert.equal(v.key,options.picks[i])
    assert.ok(row.available[i].some(x=>x.key===v.key&&x.mode===v.mode))
    assert.ok(['rule','dossier'].includes(v.mode))
    assert.equal(v.proof.decision,'pass')
    assert.ok(v.cues.length&&v.source)
    if(v.mode==='rule')assert.equal(compact(p).options.picks[i],v.key)
    const record=records.find(r=>r.id===row.id)
    const guard=assess(record,i,v)
    assert.equal(guard.decision,'pass',row.id+' / '+v.key+' / '+guard.issue)
    if(v.grade){
      const original=lighting(record)
      assert.equal(i,1)
      assert.equal(v.field,'画风')
      assert.equal(v.origin,'画风与取色')
      assert.notEqual(v.look,'spectrum')
      assert.deepEqual(v.measurement,original.measurement)
      assert.deepEqual(v.grade,original.grade)
      assert.deepEqual(p.config.grade,v.grade)
    }
    const {key,mode,rule,source,origin,cues,proof,measurement,grade}=v
    return {id:row.id,title:row.title,key,mode,rule,source,origin,cues,proof,guard,...(grade?{measurement,grade}:{})}
  })
  const {config}=p
  const {html,recipe}=await assemble({version:1,ids,options},read)
  assert.equal(sha(html),recipe.sha256)
  assert.deepEqual(recipe.applied,config)
  assert.deepEqual(readRecipe(recipe).config,config)
  assert.deepEqual(readRecipe(recipe).selections,p.selections)
  const {createScene}=await import('../../../production/forge/'+config.engine+'/index.mjs')
  const make=config.look?decorate(createScene,'legacy'):createScene
  return {recipe,html,config,evidence,start:()=>make(config)}
}

// 同步墙钟，保持引擎固定步长。按键沿缓冲、奖分短停和节奏均使用工作台运行时。
function simulate(lane,source,limit){
  const g=lane.start(),edges=edgeBuffer(),states=[g.snapshot()]
  const raw=[],logical=[],rates=[],scores=[],steps=[0]
  let debt=0,award=0
  assert.equal(states[0].status,'playing')
  assert.equal(states[0].score,0)
  for(let i=0;i<limit&&states.at(-1).status==='playing';i++){
    const before=states.at(-1)
    const m=encode(source(before,i))
    raw.push(m)
    edges.push(m)
    const rate=clockRate(lane.config,!!m,award)
    rates.push(rate)
    award=Math.max(0,award-1000/hz)
    debt=advanceClock(debt,rate/hz,dt=>{
      const buttons=edges.take()
      logical.push(buttons)
      g.step(dt,decode(buttons))
    })
    steps.push(logical.length)
    const s=g.snapshot()
    if(s.score!==before.score)scores.push([i+1,s.score])
    if(s.score>before.score)award=124
    states.push(s)
  }
  const end=states.at(-1)
  return {states,raw,steps,logical,record:{
    runs:rle(raw),rates:rle(rates),logical:rle(logical),
    wall:raw.length,ticks:logical.length,scores,status:end.status,score:end.score,
    startHash:hash(states[0]),endHash:hash(end),stateHash:hash(states)
  }}
}
function play(lane,keys,n=keys.length){return simulate(lane,(_,i)=>keys[i]??0,n)}
const position=s=>s.z===undefined?[s.x,s.y]:[s.x,s.y,s.z]
const round=x=>Math.round(x*100)/100

export async function produce(item,saved){
  const {id,kind,index,frames,posterFrame}=item
  const wall=(frames-1)*2
  assert.ok(posterFrame>0&&posterFrame<frames)
  const lanes=await Promise.all(paths.map(k=>prepare(item[k])))
  const [a,b]=lanes
  assert.deepEqual(diff(item.a.ids,item.b.ids),[String(index)])
  for(const i of [0,1,2])if(i!==index)assert.deepEqual(a.evidence[i],b.evidence[i])
  const changed=diff(a.config,b.config)
  assert.deepEqual(changed,({play:['pattern'],grade:['grade'],brush:['grade','look'],world:['world'],
    feel:a.config.tempo?['feel','tempo']:['feel']})[kind])
  for(const k of ['seed','difficulty','target','engine'])assert.equal(a.config[k],b.config[k])
  let first
  const videos=[],full=[]
  for(const [i,lane] of lanes.entries()){
    const savedLane=saved?.takes[i]
    if(saved){
      full.push(play(lane,expand(savedLane.solution?.runs||savedLane.video.runs)))
    }else if(i&&kind!=='play'){
      full.push(play(lane,first))
    }else{
      const {driver}=await import('./inputs.mjs')
      full.push(simulate(lane,driver(kind,lane.config,lane.start()),kind==='play'?2400:wall))
      first=full[i].raw
    }
    const video=play(lane,full[i].raw.slice(0,wall))
    assert.equal(video.record.wall,wall)
    assert.equal(video.record.status,'playing')
    assert.ok(video.raw.some(Boolean)&&video.record.score>=0)
    assert.deepEqual(expand(video.record.runs),video.raw)
    assert.deepEqual(video.states,full[i].states.slice(0,wall+1))
    videos.push(video)
  }
  const [x,y]=videos
  if(kind!=='play')assert.deepEqual(x.raw,y.raw)
  if(index===1){
    assert.deepEqual(x.states,y.states)
    assert.deepEqual(x.logical,y.logical)
    assert.ok(x.record.score>0)
  }
  const takes=lanes.map((lane,i)=>{
    const video=videos[i],other=full[1-i]
    const result={recipe:lane.recipe,evidence:lane.evidence,video:video.record}
    if(kind==='play'){
      assert.equal(full[i].record.status,'won')
      assert.notDeepEqual(video.raw,videos[1-i].raw)
      assert.ok(video.record.score>=2)
      result.solution=full[i].record
      const crossed=play(lane,other.raw,Math.max(other.raw.length,full[i].raw.length))
      assert.notEqual(crossed.record.status,'won')
      const {status,score,stateHash,wall}=crossed.record
      result.crossed={status,score,stateHash,wall}
    }
    return result
  })
  let movement
  if(kind==='feel'){
    assert.notEqual(x.record.score,y.record.score)
    const at=n=>videos.map(v=>position(v.states[n]).map(round))
    const distance=n=>{const [a,b]=at(n);return Math.hypot(...a.map((v,i)=>v-b[i]))}
    const peak=Array.from({length:frames},(_,i)=>2*i).reduce((p,n)=>distance(n)>distance(p)?n:p,0)
    movement={poster:at(2*posterFrame),peak,peakDistance:round(distance(peak)),end:at(wall)}
    assert.ok(distance(2*posterFrame)>10)
    if(a.config.engine==='fly'){
      assert.deepEqual(videos.map(v=>v.record.rates),[[[1.12,wall]],[[.82,wall]]])
      assert.deepEqual(videos.map(v=>[v.record.score,v.states.at(-1).misses]),[[2,0],[0,1]])
    }else{
      assert.deepEqual(x.logical,y.logical)
      assert.deepEqual(x.record.rates,[[1,wall]])
      assert.deepEqual(y.record.rates,x.record.rates)
      assert.ok(x.raw[47]&1&&x.states[48].vx<0&&y.states[48].vx>0)
      assert.ok(x.raw[92]&16&&x.states[92].cooldown===0&&y.states[92].cooldown>0)
      movement.turnVx=videos.map(v=>round(v.states[48].vx))
      movement.beforeDashCooldown=videos.map(v=>round(v.states[92].cooldown))
      movement.dashes=videos.map(v=>v.states.at(-1).dashes)
      assert.deepEqual(movement.dashes,[3,2])
    }
  }
  const segment={id,kind,index,changed,frames,duration:frames/fps,posterFrame,wall,takes,...(movement?{movement}:{})}
  if(saved){
    const {media,...stored}=saved
    // 保存的 HTML 对保存的摘要，新生成的 HTML 对 assemble 返回的摘要。
    // 工作台导出代码可独立演进。跨版本仍逐项核对配置、按键、证据和整段状态。
    const withoutBuildHash=p=>({...p,takes:p.takes.map(t=>{
      const {sha256,...recipe}=t.recipe
      return {...t,recipe}
    })})
    assert.deepEqual(withoutBuildHash(segment),withoutBuildHash(stored))
  }
  return {segment,lanes,videos}
}

export async function replay(){
  const ledger=JSON.parse(read(root('./replays.json')))
  assert.equal(ledger.pairs.length,tastings.length)
  assert.deepEqual([ledger.hz,ledger.fps],[hz,fps])
  const results=[]
  for(const [i,item] of tastings.entries()){
    const saved=ledger.pairs[i]
    const result=await produce(item,saved)
    for(const [j,k] of paths.entries()){
      const frozen=saved.takes[j].recipe
      assert.equal(sha(readFileSync(root(item[k].game))),frozen.sha256)
      assert.deepEqual(JSON.parse(read(root(item[k].recipe))),frozen)
      for(const f of [item[k].video,item[k].poster]){
        const data=readFileSync(root(f))
        assert.deepEqual(saved.media[f],{sha256:sha(data),bytes:data.length})
      }
    }
    results.push(result)
  }
  return results
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const results=await replay()
  for(const {segment:s} of results)console.log(s.id,s.changed.join('+'),s.takes.map(t=>t.video.score+' 分 / '+t.video.ticks+' 步').join(' | '))
}
