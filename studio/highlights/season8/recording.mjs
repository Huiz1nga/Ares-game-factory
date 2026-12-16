import assert from 'node:assert/strict'
import {specs,play,pack,digest,decode} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
function facts(s,tick){
  const {status,score,hint,hp,lives,blocks,dashes,shield,event,phase,green,power,powerDir,aim,requiredAim,
    last,remaining,minimumRemaining,rewinds,grounded,platform,coyote,jumpKind,combo,repairs,holding,reason}=s
  return {tick,status,score,hint,hp,lives,blocks,dashes,shield,event,phase,green,power,powerDir,aim,requiredAim,
    last,remaining,minimumRemaining,rewinds,grounded,platform,coyote,jumpKind,combo,repairs,holding,reason}
}
function prove(main,other,h){
  const s=main.states[h],a=main.states.at(-1),b=other.states.at(-1)
  assert.equal(s.status,'playing')
  assert.equal(a.status,'playing')
  assert.equal(b.status,'lost')
  assert.ok(a.score>s.score)
  const path=main.states.slice(h)
  switch(main.config.engine){
    case 'survive':
      assert.deepEqual([s.hp,s.shield,s.blocks,a.dashes,a.blocks,a.hp,b.hp],[1,0,1,1,2,1,0])
      assert.ok(path.some(p=>p.shield===1&&p.score>s.score))
      assert.ok(main.states.some(p=>p.hint.includes('盾牌')&&p.hint.includes('双箭头')))
      break
    case 'sport':
      assert.equal(s.last.reason,'wall')
      assert.ok(s.aligned&&s.hp===1&&path.some(p=>p.powerDir<0&&p.power>s.green[1]))
      assert.ok(a.last.power>=s.green[0]&&a.last.power<=s.green[1]&&b.last.power>s.green[1])
      assert.deepEqual([a.last.reason,a.last.x>0,b.last.reason],['goal',true,'high'])
      break
    case 'logic':{
      assert.deepEqual([s.remaining,s.minimumRemaining,a.rewinds,a.remaining,a.minimumRemaining,b.remaining,b.score],[3,5,1,1,1,0,4])
      const game=main.createScene(main.config)
      for(const m of main.inputs.concat(2))game.step(1/60,decode(m))
      assert.equal(game.snapshot().status,'won')
      break
    }
    case 'jump':{
      assert.ok(!s.grounded&&s.coyote>0&&s.x>s.platforms[s.lastPlatform].x+s.platforms[s.lastPlatform].width)
      const land=path.find(p=>p.grounded)
      assert.equal(land.jumpKind,'coyote')
      assert.ok(Math.abs(land.x-land.platforms[land.platform].x)<3)
      assert.ok(land.score<a.score&&b.jumps===s.jumps)
      break
    }
    case 'pulse':
      assert.deepEqual([s.combo,s.lives,a.combo,a.repairs,a.lives,b.last],[3,1,4,1,2,'short'])
      assert.ok(path.some(p=>p.holding))
      break
    case 'duel':
      assert.deepEqual([s.hp,s.aim,s.requiredAim,a.hp,b.reason],[1,-1,1,1,'aim'])
      assert.ok(path.some(p=>p.canReturn))
      assert.deepEqual(main.inputs.slice(h).map(m=>m&16).slice(0,other.inputs.length-h),other.inputs.slice(h).map(m=>m&16))
      break
    default:throw Error('缺少动作断言')
  }
}
export async function record(i){
  const spec=specs[i],{id}=spec,info=slate[i]
  const [firstTick,h,still,lastTick]=tapes[i].cut
  const main=await play(i),other=await play(i,true)
  const frames=(lastTick-firstTick)/2+1
  assert.ok([h,firstTick,lastTick,still].every(v=>v%2===0))
  assert.ok(frames>=90&&frames<=240&&firstTick<h&&h<lastTick&&still>=firstTick&&still<=lastTick)
  assert.ok(main.inputs.length>=lastTick&&lastTick<3600)
  assert.deepEqual(main.inputs.slice(0,h),other.inputs.slice(0,h))
  assert.deepEqual(main.states[h],other.states[h])
  assert.ok(main.states.slice(firstTick,lastTick+1).every(s=>s.status==='playing'))
  const before=main.states[h],after=main.states[lastTick],alt=other.states.at(-1)
  prove(main,other,h)
  const copy=info
  const config=main.config
  const sig=[config.engine,config.world,config.feel,config.pattern,config.difficulty,config.seed,config.target].join('/')
  const timeline={firstTick,lastTick,frames,stride:2,ids:spec.ids,sig,runs:pack(main.inputs.slice(0,lastTick))}
  const clip={id,...copy,engine:config.engine,pattern:config.pattern,config,sourceKeys:spec.keys,
    video:'./reels/'+id+'.mp4',poster:'./reels/'+id+'.jpg',firstTick,lastTick,frames,duration:frames/30,
    hero:{...label(still,firstTick),image:'./stills/'+id+'.png'},
    handoff:{...label(h,firstTick),image:'./stills/'+id+'-play.png',prompt:info.prompt}}
  const tail=other.inputs.slice(h)
  const clean=v=>JSON.parse(JSON.stringify(v))
  return clean({clip,timeline,component:{path:main.modulePath,sha256:main.moduleHash},
    evidence:{id,opening:facts(main.states[firstTick],firstTick),before:facts(before,h),after:facts(after,lastTick),alternate:facts(alt,other.inputs.length),
      differencesAtStep:1+h+tail.findIndex((m,k)=>m!==main.inputs[h+k]),
      startHash:digest(before),endHash:digest(after),altHash:digest(alt),
      beforeRuns:pack(main.inputs.slice(0,h)),afterRuns:pack(main.inputs.slice(h,lastTick)),alternateRuns:pack(tail),
      maskEvents:main.events.filter(([t])=>t<=lastTick),alternateEvents:other.events.filter(([t])=>t>h),
      traceHash:digest(main.states.slice(0,lastTick+1).map(digest)),alternateTraceHash:digest(other.states.slice(h).map(digest))}})
}
export async function all(){
  const items=[]
  for(let i=0;i<specs.length;i++)items.push(await record(i))
  assert.equal(new Set(items.map(t=>t.clip.engine)).size,6)
  return items
}
