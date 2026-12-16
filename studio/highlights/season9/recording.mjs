import assert from 'node:assert/strict'
import {specs,play,pack,digest,decode} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
function facts(s,tick){
  const fields='status score hint event phase selected turn hp last unit cursor context prompt options revisions stock order message transfers transferFrom tool money homes streets goods level coins light need energy denied resting'.split(' ')
  return {tick,...Object.fromEntries(fields.filter(k=>k in s).map(k=>[k,s[k]]))}
}
// 公开状态与本季文案对应。此处只断言读到的事实，不更改选择、得分或状态。
function prove(main,other,h){
  const s=main.states[h],a=main.states.at(-1),b=other.states.at(-1)
  const {bit,from,through}=main.change
  assert.deepEqual([s.status,a.status],['playing','playing'])
  assert.ok(a.score>s.score&&a.score>b.score)
  assert.ok(b.status==='lost'||b.status==='playing')
  assert.deepEqual(main.inputs.flatMap((m,i)=>i<other.inputs.length&&m!==other.inputs[i]?[i+1]:[]),[from,from+1,through])
  assert.equal(digest(main.states.slice(0,from)),digest(other.states.slice(0,from)))
  assert.notEqual(digest(main.states[from]),digest(other.states[from]))
  assert.deepEqual(other.inputs,main.change.other.slice(0,other.inputs.length))
  const path=main.states.slice(h)
  switch(main.config.engine){
    case 'story':
      assert.deepEqual([bit,s.options[0].label,s.options[s.selected].label,s.revisions,a.revisions],[1,'改口','收下结局',1,0])
      assert.ok(path.some(p=>p.options?.[p.selected]?.label==='听小砚靠右'))
      assert.ok(a.stock.owl>0&&a.context.includes('穿过了急流')&&b.status==='lost'&&b.stock.owl===0)
      assert.equal(b.hint,'小砚独自飞走了')
      break
    case 'dispatch':
      assert.deepEqual([bit,s.order,s.stock,s.transferFrom,s.selected,a.transfers,b.transfers,b.stock],
        [8,[2,1],[1,2],1,0,2,1,[1,3]])
      assert.ok(path.some(p=>p.message.includes('纸坊 → 果园')))
      assert.equal(a.event,'delivered')
      break
    case 'settle':
      assert.deepEqual([bit,s.homes,a.homes,a.streets,a.last.after,a.last.people,b.homes,b.streets,b.last.after],
        [4,1,3,1,'tree',2,1,0,'home'])
      break
    case 'workshop':
      assert.deepEqual([bit,s.goods,s.order.units,s.coins,a.level,a.coins,b.level,b.coins],[8,1,2,5,1,3,0,5])
      assert.ok(path.some(p=>p.order.units===1&&p.revenue===4&&p.coins===9))
      break
    case 'tactics':
      assert.deepEqual([bit,s.hp,a.hp,b.hp,a.unit,b.unit],[1,1,1,0,s.unit-1,s.unit])
      assert.ok(s.foes.some(f=>f.next[0]===a.unit)&&path.some(p=>p.last?.earned===1))
      break
    case 'deck':
      assert.deepEqual([bit,s.need-s.light,s.resting,s.hand[s.selected].name,a.last.name,a.last.lit,b.denied,b.light],[2,1,s.selected,'月贝','露芽',true,1,5])
      assert.ok(!s.hand[s.selected].playable&&s.hand[s.selected+1].playable)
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
    evidence:{id,proposal:main.proposal,omission:{from:main.change.from,through:main.change.through,bit:main.change.bit,fullRuns:pack(main.change.other.slice(0,lastTick))},opening:facts(main.states[firstTick],firstTick),before:facts(before,h),after:facts(after,lastTick),alternate:facts(alt,other.inputs.length),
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
