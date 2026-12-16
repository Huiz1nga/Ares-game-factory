// 只绑定两套公开组件。使用组件交付的原按键策略和直点翻译器，不实现第二套选路。
import {createScene as island} from '../../../production/forge/construct/index.mjs'
import {createScene as dive} from '../../../production/forge/expedition/index.mjs'
import {makeDriver as builder} from '../../../production/forge/construct/tests/replay.mjs'
import {makeDriver as swimmer} from '../../../production/forge/expedition/tests/replay.mjs'
import {createGestures as tile} from '../../../production/forge/construct/adapter.mjs'
import {createGestures as swim} from '../../../production/forge/expedition/adapter.mjs'
import {clockRate} from '../../../studio/forge/runtime.mjs'

const dt=1/60
const names=['left','right','up','down','action']
export const toMask=input=>names.reduce((m,k,i)=>input[k]?m|1<<i:m,0)
export const buttons=mask=>Object.fromEntries(names.map((k,i)=>[k,!!(mask&1<<i)]))
const pad=Array.from({length:32},(_,i)=>Object.freeze(buttons(i)))
const validMask=m=>Number.isInteger(m)&&m>=0&&m<=31
function family(c){
  if(!['construct','expedition'].includes(c?.engine)||!['sweep','switch','pulse'].includes(c.pattern))
    throw new TypeError('仅支持礼岛、潜湾的六条路线')
  if(c.challenge)throw new TypeError('这两套组件没有附加目标')
  return c.engine==='construct'
}
export function factory(c){return family(c)?island:dive}
export function makeDriver(c){return family(c)?builder(c):swimmer(c)}
export const strategy=makeDriver
export function gesturesFor(c){return family(c)?tile(c):swim(c)}
function append(out,value){
  if(out.at(-1)?.[0]===value)out.at(-1)[1]++
  else out.push([value,1])
}
function validateRuns(runs){
  if(!Array.isArray(runs))throw new TypeError('runs 应是数组')
  let length=0
  for(const row of runs){
    if(!Array.isArray(row)||row.length!==2||!validMask(row[0])||!Number.isSafeInteger(row[1])||row[1]<=0)
      throw new TypeError('非法按键段')
    length+=row[1]
    if(!Number.isSafeInteger(length))throw new RangeError('回放过长')
  }
  return length
}
// 与共享协议的 apply 一样按整段走完。减键时若提前结局，ticksExecuted 仍指送入的步数。
export function apply(scene,script,remap=mask=>mask){
  const ticksExecuted=validateRuns(script)
  const changed=script.map(([m,n])=>{
    const k=remap(m)
    if(!validMask(k))throw new TypeError('重映射需要五键掩码')
    return [k,n]
  })
  for(const [m,n] of changed)for(let i=0;i<n;i++)scene.step(dt,pad[m])
  return {...scene.snapshot(),ticksExecuted}
}
// 预计算的按键也可像 makeDriver 一样使用。只索引帧，不缓存场景或改变按键时长。
export function fromRuns(runs){
  const length=validateRuns(runs)
  let n=0
  const stops=runs.map(([mask,count])=>[n+=count,mask])
  return (s,t=s?.tick)=>{
    if(s?.status!=='playing'||!Number.isInteger(t)||t<0||t>=length)return {}
    let l=0,r=stops.length
    while(l<r){const i=(l+r)>>1;if(t<stops[i][0])r=i;else l=i+1}
    return buttons(stops[l][1])
  }
}

// 每个坐标的时刻是调用 step 之前的逻辑帧，从 0 开始。跳帧不补发。
export function touchPlayer(c,taps){
  const nav=gesturesFor(c)
  if(!Array.isArray(taps))throw new TypeError('taps 应是数组')
  let last=-1
  const list=taps.map(p=>{
    if(!Array.isArray(p)||p.length!==3||!Number.isSafeInteger(p[0])||p[0]<=last||
       !Number.isFinite(p[1])||!Number.isFinite(p[2])||p[1]<0||p[1]>=960||p[2]<0||p[2]>=540)
      throw new TypeError('触点必须逐帧递增，位于 960 × 540 画布内')
    last=p[0];return [...p]
  })
  let pos=0,next=0
  return {
    step(s,frame=s.tick){
      if(s.status!=='playing'||s.tick!==frame||frame!==next)throw Error('触点回放中断于第 '+next+' 帧')
      const point=list[pos]
      if(point&&point[0]===frame){
        if(nav.pending()||!nav.tap(point[1],point[2],s))throw Error('触点未受理 '+point.join(','))
        pos++
      }
      next++
      const active=nav.pending()
      return {active,input:active?nav.step(s)||{}:{}}
    },
    reset(){nav.clear();pos=next=0},
    consumed(){return pos},
    pending(){return nav.pending()}
  }
}
export function applyTouches(scene,c,{taps,frame}){
  if(!Number.isSafeInteger(frame)||frame<0||taps.at(-1)?.[0]>=frame)throw new TypeError('触点超出记录')
  const play=touchPlayer(c,taps)
  for(let t=0;t<frame;t++){
    const {input}=play.step(scene.snapshot(),t)
    scene.step(dt,pad[toMask(input)])
  }
  return {...scene.snapshot(),ticksExecuted:frame}
}

// 兼容原回放的 SHA-256 规范化规则，浏览器只需要原生 Web Crypto。
const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)
  ?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export async function digest(value){
  const hash=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(value)))
  return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')
}
function recorder(c){
  const builder=c.engine==='construct'
  const taps=[],effects=[]
  let start=-1,last=0
  function record(a,b,mask){
    if(builder){
      if(mask&16){
        if(mask!==16||a.held||a.remaining)throw Error('无法还原同时移动或忙碌中的施工')
        const id=a.selected,x=id%7,y=Math.floor(id/7)
        // 直点横向再纵向移动，每格一按一松。向前排到恰好在原确认帧执行。
        const distance=Math.abs(x-last%7)+Math.abs(y-Math.floor(last/7))
        taps.push([a.tick-distance*2,76+100*x,88+81*y])
        last=id
      }
    }else{
      if(mask&&start<0)start=a.tick
      // 只观察按键和已发生的拾取/返船。不会查询下一潮或用候选坐标试跑。
      let p
      if(b.serial!==a.serial&&b.event==='pick')p=a.sites[b.cargo.at(-1).id]
      else if(!a.atCamp&&b.atCamp&&a.load)p=a.home
      if(p){
        if(start<0)throw Error('未找到本段的第一帧方向输入')
        taps.push([start,p.x,p.y]);start=-1
      }
    }
  }
  function observe(a,b){
    if(a.serial===b.serial&&a.score===b.score)return
    if(builder){
      // 礼岛仅剔除两项连续光标缓动，保留实际选格、库存、连通、配送、生命与时序。
      const {cursorX,cursorY,...logic}=b
      effects.push(logic)
    }else effects.push(b)
  }
  return {taps,effects,record,observe,initial(s){last=s.selected}}
}

async function capture(c,max,kind='keys',points=null){
  if(!Number.isSafeInteger(max)||max<0)throw new RangeError('帧数上限无效')
  const g=factory(c)(c),raw=kind!=='touch',start=g.snapshot()
  const drive=raw?makeDriver(c):null,player=raw?null:touchPlayer(c,points)
  const observer=kind==='keys'?null:recorder(c)
  observer?.initial(start)
  const events=[[0,start.score]],runs=[],activeRuns=[]
  let frame=0,award=0,ms=0,s=start
  while(frame<max&&s.status==='playing'){
    const step=raw?null:player.step(s,frame)
    const mask=toMask(raw?drive(s,frame):step.input)
    const active=raw?!!mask:step.active
    const elapsed=1000/(60*clockRate(c,active,award))
    ms+=elapsed;award=Math.max(0,award-elapsed)
    append(runs,mask)
    if(!raw)append(activeRuns,Number(active))
    g.step(dt,pad[mask]);frame++
    const b=g.snapshot()
    if(b.score!==s.score){
      events.push([frame,b.score])
      if(b.score>s.score)award=124
    }
    if(kind==='derive')observer.record(s,b,mask)
    observer?.observe(s,b)
    s=b
  }
  if(!raw&&player.consumed()!==points.length)throw Error('提前结算，尚有未发出的触点')
  const end=await digest(s)
  g.reset()
  const reset=canonical(g.snapshot())===canonical(start)
  const tape={status:s.status,score:s.score,target:s.target,reset,end,events,runs,frame,ms:Math.round(ms)}
  if(!raw)Object.assign(tape,{taps:points.map(p=>[...p]),activeRuns})
  return {tape,observer,s}
}
export async function trace(config,max=7200){return (await capture(config,max)).tape}
export async function tracePair(config,max=7200){
  const a=await capture(config,max,'derive')
  if(a.tape.status==='playing')return {keys:a.tape,touch:null,match:null,reason:'录制到帧数上限，未确认完整触点'}
  const b=await capture(config,max,'touch',a.observer.taps)
  const keys=a.tape,touch=b.tape
  const match={frames:keys.frame===touch.frame,scores:equal(keys.events,touch.events),
    effects:equal(a.observer.effects,b.observer.effects),inputs:equal(keys.runs,touch.runs),
    outcome:keys.status===touch.status&&keys.score===touch.score,end:keys.end===touch.end}
  const omit=({cursorX,cursorY,...logic})=>logic
  match.logic=family(config)?equal(omit(a.s),omit(b.s)):match.end
  return {keys,touch,match}
}

// 屏幕时间与逻辑帧分开。点击开始帧、手势结束帧、得分帧和顿挫结束时都拆段。
function schedule(c,tape,block,touch){
  const {runs,frame,events,taps,activeRuns}=tape
  if(!Number.isSafeInteger(block)||block<1||block>6)throw new RangeError('单次屏幕推进限 1..6 帧')
  if(validateRuns(runs)!==frame||!Array.isArray(events)||events[0]?.[0]!==0)throw Error('不完整的回放记录')
  if(touch){
    if(validateRuns(activeRuns)!==frame||activeRuns.some(([k])=>k>1))throw Error('缺少直点活动记录')
    touchPlayer(c,taps) // 校验格式，不推进场景。
    if(taps.at(-1)?.[0]>=frame)throw Error('触点越界')
  }
  const out=[]
  let tick=0,award=0,point=0,score=events[0][1],event=1
  for(const [mask,n] of touch?activeRuns:runs){
    const until=tick+n
    while(tick<until){
      let p
      if(touch&&taps[point]?.[0]===tick)p=taps[point++]
      const rate=clockRate(c,!!mask,award)
      const nextEvent=events[event]?.[0]??Infinity
      const nextPoint=touch?taps[point]?.[0]??Infinity:Infinity
      let size=Math.min(block,until-tick,nextEvent-tick,nextPoint-tick)
      if(award)size=Math.min(size,Math.max(1,Math.ceil(award*60*rate/1000)))
      if(size<1)throw Error('时间事件没有递增')
      const elapsed=size*1000/(60*rate)
      out.push(touch?[tick,p?.[1]??null,p?.[2]??null,size,elapsed]:[mask,size,elapsed])
      tick+=size;award=Math.max(0,award-elapsed)
      if(tick===nextEvent){
        const next=events[event++][1]
        if(next>score)award=124
        score=next
      }
    }
  }
  if(events.length!==event)throw Error('计分帧超出回放范围')
  return out
}
export const displaySchedule=(config,keys,block=3)=>schedule(config,keys,block,false)
export const touchSchedule=(config,touch,block=3)=>schedule(config,touch,block,true)
export async function touchTrace(c,max=7200){return (await tracePair(c,max)).touch}
