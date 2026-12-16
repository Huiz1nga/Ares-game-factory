// 两支策略都从同一公开快照出发。只生成按键，不改写配置、选项、资源、分数或结果。
import {makeDriver as goalPolicy} from '../../../production/goals/tests/replay.mjs'
import {goalsFor} from '../../../production/goals/index.mjs'
import {dt,pad,follow,packed,base,settings,seeds,setup,patterns} from './play.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'

const forkNames={
  settle:[['水塔旁先放住宅','水塔旁先放公园'],['风塔后建矿场','风塔后先建工坊'],['沿景观有效方向建房','换一侧建房']],
  tactics:[['先连地','等到红藤进家再连地'],['先拦截','漏过第一只再拦截'],['先布灯','漏过第一只再布灯']],
  workshop:[['双份发货','随做随发'],['看预算报价','一律报低价','先超预算再按预算卖'],['精酿配大单','单份发货']],
  deck:[['等满能','优先点灯'],['先加后换','只加不换'],['凑三色','首张绿牌后回收一次']],
  idle:[['先开双产','只扩矿炉'],['等高价卖','首两次都卖四币','四币卖过再等六币'],['五格爆发','两格爆发']],
  quest:[['先接果园','先接追星'],['找老搭档','优先新组合'],['先学双收','先野炊']],
  story:[['末幕交接','末幕同伴'],['按线索走','首幕绕路','走错后改口'],['留油点灯','留绳架桥']],
  traverse:patterns.map(()=>['先绕蓝泉','第一段走近路','全走近路']),
  survive:patterns.map(()=>['先拿金光','先拿青光']),
  logic:patterns.map(()=>['继续走','第一步后撤销再走']),
  duel:patterns.map(()=>['拍心回应','亮窗即回','错过首拍后再接']),
  sport:[['绿区松手','首脚提前松手'],['打空当','回到对手一侧'],['绿区松手','首杆提前松手']]
}
export const branches=Object.fromEntries(Object.entries(forkNames).flatMap(([k,a])=>a.map((v,i)=>[k+'.'+patterns[i],v])))
const choose=(s,i,n=2)=>s.selected===i?{action:true}:n===4?(i-s.selected+4)%4===3?{left:true}:{right:true}:i>s.selected?{right:true}:{left:true}
const station=(s,i,wait=.28)=>s.pending||s.move||s.age<wait?{}:choose(s,i,4)

function policy(m,c,index){
  const {engine,pattern:p}=c
  const normal=m.controller(c)
  const expert=goalsFor(c)?goalPolicy(c):normal
  const a=p==='sweep',b=p==='switch'
  if(engine==='traverse')return s=>m.driver.route(s,index===2||index===1&&s.score===0?'near':'spring')
  if(engine==='survive'){
    const wind=m.driver.steer(c,'wind')
    return (s,t)=>index===1&&!s.score?wind(s,t):normal(s,t)
  }
  if(engine==='story')return (s,t)=>{
    if(s.confirming||s.held||s.settling||s.age<.5)return {}
    if(a&&index&&s.score===s.target-1&&s.phase==='choice')return choose(s,s.options.findIndex(o=>o.actor===s.history[0].actor))
    if(b&&!s.score&&index){
      if(s.phase==='reply'&&index===2&&s.verdict===false&&s.revisions)return choose(s,0)
      if(s.phase==='choice'){
        const clue=s.clue
        const correct=clue.pairs.find(o=>(o.mark===clue.mark)===(clue.negative===clue.reversed))
        const pick=s.options.findIndex(o=>o.object===correct.object)
        return choose(s,index===2&&s.revisions===0?pick:1-pick)
      }
    }
    if(p==='pulse'&&s.phase==='choice'&&s.score>=s.target-2){
      const resource=index?'rope':'oil'
      const last=s.score===s.target-1
      const value=o=>o.warning?-100:last?Number(o.actor===index):o.delta[resource]
      return choose(s,Number(value(s.options[1])>value(s.options[0])))
    }
    return expert(s,t)
  }
  if(engine==='quest')return (s,t)=>{
    if(s.phase==='contract'&&!s.score||s.phase==='supply'&&!s.score||b&&s.phase==='pair'&&index){
      if(s.phaseTick<22||s.held)return {}
      if(b){
        const min=Math.min(...s.options.map(o=>o.skills.bond))
        return choose(s,s.options.findIndex(o=>o.skills.bond===min))
      }
      const pick=a?(index?'star':'fruit'):(index?'rest':'train')
      return choose(s,s.options.findIndex(o=>o.kind===pick))
    }
    return expert(s,t)
  }
  if(!index)return expert
  if(engine==='tactics')return (s,t)=>{
    if(s.hp<s.maxHp)return normal(s,t)
    if(t%12!==0)return {}
    const x=s.waitCell%s.cols-s.cursor%s.cols,y=Math.floor(s.waitCell/s.cols)-Math.floor(s.cursor/s.cols)
    return x?{left:x<0,right:x>0}:y?{up:y<0,down:y>0}:{action:true}
  }
  if(engine==='settle')return (s,t)=>{
    if(s.placed!==1)return normal(s,t)
    if(s.pending||s.move||s.age<.22)return {}
    const i=s.tiles.findIndex(x=>x!=='rock'&&x!=='empty')
    const x=k=>k%s.cols,y=k=>Math.floor(k/s.cols)
    const coord=s.tiles.findIndex((v,j)=>v==='empty'&&Math.abs(x(j)-x(i))+Math.abs(y(j)-y(i))===1&&
      (a||b||(s.tiles[i]==='tree'?x(j)===x(i):y(j)===y(i))))
    if(coord<0)throw Error('没有可比较的相邻格')
    if(s.phase==='map'){
      const dx=x(coord)-x(s.cursor),dy=y(coord)-y(s.cursor)
      return dx?{left:dx<0,right:dx>0}:dy?{up:dy<0,down:dy>0}:{action:true}
    }
    const want=s.options.indexOf(a?'park':b?'mill':'home')
    return s.tool===want?{action:true}:{down:true}
  }
  if(engine==='workshop'){
    if(!b)return normal
    return (s,t)=>{
      if(!s.move&&!s.pending&&s.age>=.24&&s.selected===2&&s.goods){
        const high=index===2&&(!s.rejected||s.order.budget>=s.order.high)
        return high===s.order.premium?{action:true}:high?{up:true}:{down:true}
      }
      return expert(s,t)
    }
  }
  if(engine==='deck'){
    if(a)return normal
    let broken=false
    return (s,t)=>{
      const key=expert(s,t)
      if(s.pending||s.move||s.age<.32)return key
      if(b&&s.phase==='draft')return s.add?{action:true}:{down:true}
      if(!b&&!broken&&s.phase==='play'&&s.chain===1){
        if(!s.hand[s.selected].playable)return {right:true}
        if(!s.recycle)return {down:true}
        broken=true
        return {action:true}
      }
      return key
    }
  }
  if(engine==='idle'){
    return (s,t)=>{
      const needsRoom=s.capacity<s.buildCrystals
      if(a){
        if(s.available[3])return station(s,3)
        if(s.available[0]&&(!s.quarry||needsRoom))return station(s,0)
        if(s.available[1]&&(!s.furnace||needsRoom))return station(s,1)
        return {}
      }
      if(b){
        if(s.sold<2&&s.available[2]){
          const price=index===2&&s.sold===1?6:4
          if(s.price===price&&s.nextPriceIn>(2*s.travel+3)/60)return station(s,2)
          return {}
        }
        return expert(s,t)
      }
      if(s.available[3])return station(s,3)
      if(needsRoom&&s.available[2])return station(s,2)
      if(s.charge>=2)return s.available[1]?station(s,1):{}
      return s.available[0]?station(s,0):{}
    }
  }
  if(engine==='logic')return (s,t)=>{
    if(!s.rewinds&&s.turn===1)return s.motionFrames?{}:{action:true}
    return normal(s,t)
  }
  if(engine==='sport')return (s,t)=>{
    const input=normal(s,t)
    if(b&&input.action&&!s.shots)return {action:true,left:input.right,right:input.left}
    if(!b&&s.phase==='charge'&&!s.shots)return {}
    return input
  }
  if(engine==='duel')return (s,t)=>{
    if(index===1&&s.canReturn&&!s.actionHeld)return {action:true}
    const input=normal(s,t)
    if(index===2&&!s.misses&&input.action)return {}
    return input
  }
  throw Error('未实现的分支')
}

const fields={
  settle:'score money placed population output ore power homes streets',
  tactics:'score turn hp lost cut denied faded',
  workshop:'score shipped goods level revenue profit rejected penalty batches',
  deck:'score energy light plays recovered swaps additions deckSize bonus chains bursts chain',
  idle:'score coins capacity invested sold income double refined produced consumed heat charge taps bursts boost burst',
  quest:'score active stars fruits stamina experience charges casts levelUps link',
  story:'score committed clues revisions ending',
  logic:'score turn presses rewinds remaining player',
  survive:'score gold wind shield speed recharge radius hp hits',
  traverse:'score visited fuel travel spent',
  duel:'score hp dodges combo perfects misses quality beatOffset',
  sport:'score hp shots attempt'
}
const view=(s,e)=>{
  const out={}
  for(const k of fields[e].split(' ')){
    const v=s[k]
    out[k]=typeof v==='number'?Math.round(v*1000)/1000:k==='ending'?v?.id??null:v
  }
  if(e==='story')out.leaders=s.history.map(x=>x.actor)
  if(e==='workshop')out.extra=s.upgrade.bonus
  if(e==='quest')out.active=s.active.map(x=>x.id)
  if(e==='settle'){
    out.stock=s.tiles.filter(x=>x!=='empty'&&x!=='rock')
    out.waiting=s.networks.reduce((n,v)=>n+v.waiting,0)
  }
  if(e==='tactics')out.placed=s.land.length
  if(e==='quest'){
    out.job=s.mission?.kind||null
    out.maxBond=Math.max(0,...s.history.map(x=>x.bond))
    out.need=[s.mission?.stars,s.mission?.fruit].map(x=>x??null)
  }
  if(e==='sport')out.result=s.last?.reason||null
  if(e==='story'&&s.phase==='reply')out.provisional=s.stock
  return out
}
// 同等进度节点，不把错开几帧的两张截图当成不同结果。
function checkpoint(c,s){
  switch(c.engine){
    case 'settle':return s.placed>=2
    case 'tactics':return s.score>0||s.lost>0
    case 'quest':return s.phase==='run'&&!s.cursor&&s.score===(c.pattern==='switch'?1:0)
    case 'logic':return s.rewinds>0||s.turn>=2
    case 'story':return s.score===(c.pattern==='sweep'?c.target:c.pattern==='switch'?1:c.target-1)
    case 'duel':return !!(s.misses||s.score)
    case 'sport':return !!s.last
    case 'idle':return c.pattern==='pulse'?s.bursts>0:c.pattern==='switch'?s.sold>=2:s.score>=2
    case 'deck':return c.pattern==='switch'?s.additions+s.swaps>=3:s.score>=2
    case 'workshop':return s.score>=2
    default:return s.score>=1
  }
}
export async function compare(key,m,c,capture=false){
  const paths=branches[key].map((label,i)=>{
    const use=policy(m,c,i)
    let at=null,prev,shortBreaks=0,overturns=0,minSpare=Infinity
    const {s,tape}=follow(m,c,{use:(state,tick)=>{
      if(!at&&checkpoint(c,state))at={frames:tick-1,...view(state,c.engine)}
      if(c.engine==='deck'&&prev?.chain===1&&state.chain===0&&state.event==='recycle')shortBreaks++
      if(c.engine==='logic'&&state.rewinds>prev?.rewinds&&state.remaining===prev.remaining+1)overturns++
      if(c.engine==='idle'&&state.produced>prev?.produced+1)minSpare=Math.min(minSpare,prev.capacity-prev.crystals)
      prev=state
      return use(state,tick)
    }})
    const end={frames:tape.length,...view(s,c.engine)}
    if(c.engine==='deck')end.broken=shortBreaks
    if(c.engine==='logic')end.refund=overturns
    if(c.engine==='idle')end.openAtDouble=Number.isFinite(minSpare)?minSpare:null
    return {label,at:at||end,end,status:base(s),...(s.goal?.baseStatus?{advanced:s.status,progress:s.goal.progress}:{}),tape}
  })
  const [a,b]=paths
  let first=0
  while(first<Math.min(a.tape.length,b.tape.length)&&a.tape[first]===b.tape[first])first++
  assert.ok(first<Math.min(a.tape.length,b.tape.length),key+' 没有不同操作')
  const same=m.createScene(c)
  for(let i=0;i<first;i++)same.step(dt,pad[a.tape[i]])
  const start=view(same.snapshot(),c.engine)
  assert.equal(a.status,'won',key+' 首路径未通过')
  return {seed:c.seed,first,start,paths:paths.map(({tape,...p})=>({...p,input:tape[first],...(capture?{runs:packed(tape)}:{})}))}
}
export async function collect(capture=false){
  const result={}
  for(const engine of Object.keys(forkNames)){
    const m=await setup(engine)
    for(const pattern of patterns){
      const key=engine+'.'+pattern,rows=[]
      for(const seed of seeds){
        rows.push(await compare(key,m,{...settings,seed,engine,pattern},capture))
      }
      result[key]=rows
    }
  }
  return result
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const output=await collect(process.argv.includes('--capture'))
  const capture=process.argv.includes('--capture')
  const dest=new URL(capture?'../../../.local/gameplay-depth/branches.json':'./branches.json',import.meta.url)
  if(capture||process.argv.includes('--record'))await writeFile(dest,JSON.stringify(output)+'\n')
  else assert.deepEqual(output,JSON.parse(await readFile(dest,'utf8')))
  console.log(Object.keys(output).length,'个分支对照，每项',seeds.length,'局')
}
