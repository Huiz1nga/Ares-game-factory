// T0 是初始状态。每个逻辑步消耗一个输入。选段器只看键位和公开局面。
import {advanceClock,clockRate} from '../../forge/runtime.mjs'
export const bits=['left','right','up','down','action']
export const decode=m=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
export const insist=(ok,msg)=>{if(!ok)throw Error(msg)}
export function expand(runs){
  insist(Array.isArray(runs)&&runs.length,'缺少按键序列')
  const keys=[]
  for(const pair of runs){
    insist(Array.isArray(pair)&&pair.length===2,'每段需为 [掩码, 步数]')
    const [m,n]=pair
    insist(Number.isInteger(m)&&m>=0&&m<=31&&Number.isSafeInteger(n)&&n>0&&keys.length+n<=3600,'无效按键或超过 3600 个逻辑步')
    for(let j=0;j<n;j++)keys.push(m)
  }
  return keys
}
export function pack(keys){
  const a=[]
  for(const m of keys)if(a.at(-1)?.[0]===m)a.at(-1)[1]++
  else a.push([m,1])
  return a
}
export function play(create,keys,alter){
  const scene=create(),states=[structuredClone(scene.snapshot())]
  for(const [k,m] of keys.entries()){
    if(states.at(-1).status!=='playing')break
    const key=alter&&k>=alter.start&&k<alter.end?m&~alter.bit:m
    scene.step(1/60,decode(key))
    const s=structuredClone(scene.snapshot())
    insist(Number.isFinite(s.score)&&['playing','won','lost'].includes(s.status),'快照缺少有效分数或状态')
    states.push(s)
  }
  return states
}
// 给定的是逻辑步输入。按工作台的时钟在理想 60 Hz 显示器排布，不改变操作顺序。
export function schedule(config,states,keys){
  const ticks=[0]
  let debt=0,award=0,t=0
  for(let wall=1;t<states.length-1;wall++){
    const prev=states[t].score
    const rate=clockRate(config,!!keys[t],award)
    insist(rate>0&&wall<=14400,'时钟异常')
    award=Math.max(0,award-1000/60)
    debt=advanceClock(debt,rate/60,()=>{if(t<states.length-1)t++})
    if(states[t].score>prev)award=124
    if(wall%2===0&&states[t].status==='playing')ticks.push(t)
  }
  return ticks
}
const health=s=>s.hp??s.lives
const hurt=(a,b)=>health(b)<health(a)||b.score<a.score||b.misses>a.misses||b.hitsTaken>a.hitsTaken
const last=(a,b)=>health(b)===1&&health(a)!==1
export function observe(states){
  const events=[]
  for(let t=1;t<states.length;t++){
    const a=states[t-1],b=states[t]
    const add=(kind,why)=>events.push({tick:t,kind,why})
    if(b.score>a.score)add('gain','得分 '+a.score+' → '+b.score)
    if(hurt(a,b))add('risk',last(a,b)?'只剩一格机会':'受损或失分')
    if(b.blocks>a.blocks)add('block','挡住一次追击')
    if(b.dodges>a.dodges)add('dodge','成功闪避')
    if(b.rewinds>a.rewinds||b.revisions<a.revisions)add('undo','撤回了一步')
    if(b.repairs>a.repairs||health(b)>health(a))add('restore','恢复一格')
    if(b.landings>a.landings)add('land','落地')
    if(b.removed>a.removed)add('remove','收回材料')
  }
  return events
}
function edges(keys){
  const list=[]
  for(const [i,m] of keys.entries()){
    for(const bit of [16,1,2,4,8])if((m&bit)&&!(keys[i-1]&bit)){
      let end=i+1
      while(keys[end]&bit)end++
      list.push({start:i,end,bit})
    }
  }
  return list
}
export function choose(config,states,keys,create){
  const ticks=schedule(config,states,keys)
  insist(ticks.length>=120,'没有连续四秒可接手的画面')
  const events=observe(states),gains=events.filter(e=>e.kind==='gain'&&e.tick<=ticks.at(-1))
  const press=edges(keys)
  insist(press.length,'没有实际按键')
  insist(gains.length,'片内没有可验证的得分变化，不能把光标移动当成果')
  const candidates=[],rejected={},tests=new Map()
  const drop=reason=>{rejected[reason]=(rejected[reason]??0)+1}
  const frame=t=>ticks.findIndex(n=>n>=t)
  // 每次仅移去一段连续按住的单键，保留其余每一步。只验证该差异能否改变后果。
  function tryWithout(edge){
    if(tests.has(edge))return tests.get(edge)
    const end=Math.min(states.length-1,edge.start+336)
    const g=create(),rows=[]
    for(let k=0;k<end;k++){
      const mask=k>=edge.start&&k<edge.end?keys[k]&~edge.bit:keys[k]
      g.step(1/60,decode(mask))
      if(k>=edge.start){
        const s=g.snapshot()
        rows.push({score:s.score,status:s.status,hp:health(s)})
        if(s.status!=='playing')break
      }
    }
    tests.set(edge,rows)
    return rows
  }
  for(const gain of gains.slice(0,32)){
    const t=gain.tick,hero=frame(t)
    const possible=press.filter(e=>e.start<t&&e.start>=t-240&&e.end<=t+60)
    const picks=possible.sort((a,b)=>Number(b.bit===16)-Number(a.bit===16)||b.start-a.start).slice(0,18)
    if(!picks.length)drop('得分前无可定位的按键')
    for(const edge of picks){
      if(tests.size>=72&&!tests.has(edge)){drop('达到复演上限');continue}
      const at=frame(edge.start)
      let h=at
      while(h>0&&ticks[h]>edge.start)h--
      // 给接手者少许准备时间，优先选择松键处。按键发生在 T(start+1)。
      while(h>0&&at-h<7&&keys[ticks[h]-1]===keys[edge.start-1])h--
      if(ticks[h]<1||h<9||hero-h>187){drop('动作太靠边');continue}
      const recent=events.filter(e=>e.kind==='risk'&&e.tick<=ticks[h]&&t-e.tick<=300).at(-1)
      const setup=recent?Math.min(h-24,frame(recent.tick)-16):h-40
      const start=Math.max(0,Math.min(setup,hero-88,ticks.length-120))
      const stop=Math.min(ticks.length-1,Math.max(hero+24,start+119,frame(Math.min(edge.end,ticks.at(-1)))))
      const begin=Math.max(start,stop-239)
      if(stop-hero<14||h-begin<9||stop-begin<119||ticks[stop]<edge.end){drop('反馈或前奏不足');continue}
      if(states[ticks[h]].score>=states[ticks[stop]].score){drop('接手后没有净得分');continue}
      const alt=tryWithout(edge),k=ticks[stop]-edge.start-1
      const b=alt[Math.min(k,alt.length-1)],a=states[ticks[stop]]
      if(!b||k>=alt.length&&b.status==='playing'){drop('对照超出验证范围');continue}
      if(b.status!=='lost'&&b.score>=a.score){drop('少按此键仍能取得同等结果');continue}
      const ctx=events.filter(e=>e.tick>=ticks[begin]&&e.tick<=ticks[stop])
      const risk=ctx.some(e=>e.kind==='risk'&&e.tick<t)
      const skill=ctx.filter(e=>e.kind!=='gain'&&e.kind!=='risk')
      const after=ctx.filter(e=>e.kind==='gain'&&e.tick>ticks[h])
      const lost=b.status==='lost',critical=health(states[ticks[h]])===1
      const importance=10*Number(lost)+6*Number(critical)+9*Number(risk)+
        Math.min(5,skill.length*1.8)+Math.min(4,after.length*2)+Math.min(5,(a.score-b.score)*2)+
        (edge.bit===16?4:0)+(edge.end-edge.start<=15?2:0)-Math.abs(t-edge.start-80)/50-
        (stop-begin-120)/85-(keys[ticks[h]-1]&16?2:0)
      candidates.push({begin,stop,h,hero,edge,importance,ctx,risk,critical,low:b.score,lost})
    }
  }
  candidates.sort((a,b)=>b.importance-a.importance||a.begin-b.begin||a.edge.start-b.edge.start)
  const win=candidates[0]
  insist(win,'没找到能用一次按键验证的转折，或后续可玩时间不足')
  const {begin,stop,h,hero,edge,ctx,risk,critical,lost}=win
  const frameTicks=ticks.slice(begin,stop+1)
  const first=frameTicks[0],end=frameTicks.at(-1),handoff=ticks[h]
  const altKeys=keys.slice(0,end).map((m,i)=>i>=edge.start&&i<edge.end?m&~edge.bit:m)
  const alt=play(create,altKeys)
  const wrong=alt.at(-1),right=states[end]
  insist(alt.length-1>handoff&&(wrong.status==='lost'||wrong.score<right.score),'无法复现对照差异')
  // 变速配方少一个动作可能影响时钟。按对照自身的时钟重排，不沿用主片播放速度。
  const altTimeline=schedule(config,alt,altKeys)
  const ownTicks=altTimeline.slice(h)
  if(ownTicks.at(-1)!==alt.length-1)ownTicks.push(alt.length-1)
  const different=ownTicks.some((n,j)=>n!==Math.min(frameTicks[h-begin+j]??Infinity,alt.length-1))
  const action=bits[Math.log2(edge.bit)]
  const reasons=[risk?'失误后重新得分':critical?'只剩一格仍有机会':'操作后得分',
    lost?'少按这一下会出局':'少按这一下，片尾分数更低']
  return {firstTick:first,lastTick:end,frameTicks,frames:frameTicks.length,handoff,handoffFrame:h-begin,
    gain:ticks[hero],gainFrame:hero-begin,action,from:edge.start+1,through:edge.end,
    reasons,events:ctx,tries:tests.size,rejected,qualified:candidates.length,
    startScore:states[handoff].score,endScore:right.score,
    alternate:{...(different?{frameTicks:ownTicks}:{}),status:wrong.status,score:wrong.score,tick:alt.length-1,runs:pack(altKeys.slice(handoff,alt.length-1))}}
}
