// Offline author tool: distil a single changed command from our own successful test inputs.
// The browser gets bounded runs, never the driver, expected scores, source IDs or game internals.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {factory,trace} from '../../phase5c/playback.mjs'
import {games} from '../../../fusion/weave/components.mjs'
import {forkKit} from '../../../studio/highlights/portable/choice/engine.mjs'
const {roll,unpack,pack,check}=forkKit()
const bank={},all=[]
const roots=Object.keys(games).concat('roster','promise')
const target=new URL('../../../studio/highlights/portable/choice/tapes.mjs',import.meta.url)
const rhythms=['flow','snap','weight']
const bothAxes=['traverse','fly','aim','survive','circuit','settle','tactics','stealth','collect','merge','logic','construct','expedition','dispatch']
const timing=['duel','jump','pulse','sport','drive','traverse','survive','aim','fly']
function masks(c,m,n){
  const out=[]
  const four=bothAxes.includes(c.engine)
  if(m&3)out.push(m^3)
  if(m&12)out.push(m^12)
  if(four&&n<15&&(m&15))out.push(...[4,8,1,2].map(x=>x|(m&16)))
  if((m&16)&&n>=10)out.push(m^16)
  if(timing.includes(c.engine)&&m)out.push(0)
  return [...new Set(out)].filter(x=>x!==m&&!(c.engine==='pulse'&&c.pattern!=='switch'&&x!==0))
}
function* paired(c,play,win){
  const seq=unpack(play.runs).slice(0,win)
  const post=['quest','duel','traverse','fly','drive'].includes(c.engine)?14:30
  for(let i=0;i<post;i++)seq.push(0)
  for(let end=win;end>0;){
    const m=seq[end-1]
    let start=end-1
    while(start&&seq[start-1]===m)start--
    if(seq.length-start>(c.engine==='dispatch'?445:292))break
    const mutations=[]
    if(!m&&c.engine==='drive'&&end-start>15){for(const mask of [1,2])mutations.push([mask,start,end])}
    if(m){
      for(const other of masks(c,m,end-start))mutations.push([other,start,end])
      // Where there is no cursor command in the original take, move just once
      // before the same commitment. Never omit the confirmation on a turn.
      if(m===16&&!timing.includes(c.engine)&&start>2){
        let x=start
        while(x&&seq[x-1]===0)x--
        const pause=start-x
        if(pause>=2&&!(c.engine==='story'&&start>74)){
          const keyAt=Math.max(x,start-18)
          for(const k of bothAxes.includes(c.engine)?[1,2,4,8]:[1,2])mutations.push([k,keyAt,keyAt+1])
        }
      }
    }
    end=start
    for(const [other,a,b] of mutations){
      let split=Math.max(0,a-15)
      if(seq.length-split<54)split=Math.max(0,seq.length-54)
      while(split>0&&seq[split-1]===seq[split]&&seq[split]&&a-split<33)split--
      if(split<40||!seq.slice(0,split).some(Boolean))split=0
      if(seq.length-split>490)continue
      const alt=seq.slice()
      alt.fill(other,a,b)
      const prefix=seq.slice(0,split)
      yield [pack(prefix),pack(seq.slice(split)),pack(alt.slice(split))]
    }
  }
}
async function derive(c){
  const make=await factory(c),proof=await trace(c)
  const event=proof.events.find(([i,n])=>n>0&&i>=55)||proof.events[1]
  if(!event||event[0]>1600)return []
  const candidates=[]
  if(c.engine==='drive'){
    const seq=unpack(proof.runs).slice(0,event[0])
    for(const n of [40,26,15,9])for(const distance of [110,85,145,62]){
      const begin=seq.length-distance,z=seq.slice(begin)
      const forward=pack(seq.slice(0,begin))
      const turn=m=>pack(z.map((a,i)=>i<18||i>=18+n?a:m).concat(Array(15).fill(0)))
      for(const buttons of [[1,2],[1,0],[2,0],[1,16],[2,16]]){
        const tape=[forward,...buttons.map(turn)]
        const q=check(make,c,tape)
        if(q&&q.pair[0].score!==q.pair[1].score){
          all.push({c,grade:25,impact:q.impact.changed,masks:q.d.masks})
          return [tape]
        }
      }
    }
  }
  let inspected=0
  for(const tape of paired(c,proof,event[0])){
    if(++inspected>80)break
    const q=check(make,c,tape)
    if(!q)continue
    const [a,b]=q.pair,score=a.score!==b.score
    const m=q.d.masks
    // Prefer opposing positive inputs over a missed beat.
    const grade=(score?18:0)+(m[0]&&m[1]?5:0)+(q.d.length>=60&&q.d.length<=220?2:0)+(q.initial.score?1:0)+
      (q.impact.changed.some(x=>['余心','结果'].includes(x))?3:0)
    candidates.push({tape,grade,impact:q.impact.changed,masks:m})
    if(grade>=25||candidates.length>=7)break
  }
  const picked=candidates.sort((a,b)=>b.grade-a.grade)[0]
  if(!picked)return []
  all.push({c,grade:picked.grade,impact:picked.impact,masks:picked.masks})
  return [picked.tape]
}
for(const engine of roots){
  const tables={}
  for(const pattern of ['roster','promise'].includes(engine)?['sweep']:['sweep','switch','pulse']){
    const slots=[]
    for(const feel of rhythms){
      const tapes=[]
      for(const seed of [73,149,251]){
        const c={engine,pattern,seed,feel,target:5,world:'ink',difficulty:'normal'}
        const [v]=await derive(c)
        if(v&&!tapes.some(t=>JSON.stringify(t)===JSON.stringify(v)))tapes.push(v)
        if(tapes.length>=2)break
      }
      slots.push(tapes)
    }
    const paths=[],variants=[]
    for(const tapes of slots)variants.push(tapes.map(t=>{
      const i=paths.findIndex(v=>JSON.stringify(t)===JSON.stringify(v))
      return i<0?paths.push(t)-1:i
    }))
    if(paths.length)tables[pattern]={paths,variants}
    else console.log('NO PROBE',engine,pattern)
  }
  if(Object.keys(tables).length)bank[engine]=tables
  console.log(engine,Object.values(tables).map(v=>v.paths.length).join('/'))
}
const text='// Generated by checks/phase6/choice19/calibrate.mjs. Compact local 60 Hz button runs only.\nexport const tapes={\n'+Object.entries(bank).map(([k,v])=>'  '+k+':'+JSON.stringify(v)).join(',\n')+'\n}\n'
console.log('calibration samples',all.length,'byte count',text.length)
if(process.argv.includes('--write')){
  writeFileSync(target,text)
  writeFileSync(new URL('../../../.local/p19/calibration.json',import.meta.url),JSON.stringify(all)+'\n')
}else assert.ok(text===readFileSync(target,'utf8').replaceAll('\r\n','\n'))
