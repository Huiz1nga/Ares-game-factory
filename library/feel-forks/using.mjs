// Light adapter for a studio that already holds the engine factory.
// Returns the three cards in one pass; no cached scene or state escapes.
import {createGestures} from '../../studio/forge/controls.mjs'
import {controlScheme} from '../../studio/forge/runtime.mjs'
import {feels,tapeFor,taps,replay} from './playback.mjs'
import {changeKey,levels,names,pace,controlLimit,movement,reading,trade,clockText} from './phrases.mjs'

function normalize(input){
 if(!input||typeof input!=='object')return null
 const {engine,pattern,difficulty,world,seed,target,challenge,tempo='standard',feel}=input
 if(typeof engine!=='string'||typeof difficulty!=='string'||!Object.hasOwn(controlLimit,engine)||!['sweep','switch','pulse'].includes(pattern)||
    !Object.hasOwn(levels,difficulty)||!['alpine','ink','dusk','neon'].includes(world)||
    !Number.isInteger(seed)||seed<1||seed>9999||![3,5,7].includes(target)||!pace.includes(tempo)||
    (challenge!=null&&challenge!=='decision')||(feel!=null&&!feels.includes(feel)))return null
 return {engine,pattern,difficulty,world,seed,target,tempo,...(challenge?{challenge}:{})}
}
function change(before,after,field){
 if(field==='turn'||field==='steps')return Math.max(0,after[field]-before[field])
 return Number(after[field]!==before[field])
}
function observe(create,c,d,shortTape){
 const {demo,tape,intervals}=d,k=changeKey[c.engine]
 const right=intervals.find(t=>t[2]==='right')?.[1]
 const x={moves:0}
 let previous
 const trace=[]
 const run=replay(create,c,tape,(s,i,ticks)=>{
    if(i===0)x.initial=s
    if(right===i)x.release=s
    if(i===right+6)x.six=s
    if(k&&previous)x.moves+=change(previous,s,k)
    previous=x.end=s
    const board=c.engine==='logic'?JSON.stringify([s.player,s.boxes,s.lit,s.turn,s.status]):null
    trace.push({label:reading(c,s,demo),ticks,metric:demo.metric(s),board})
 })
 if(!run)return null
 if(k){
    let moves=0,prior
    const tapRun=replay(create,c,shortTape,s=>{
       if(prior)moves+=change(prior,s,k)
       prior=s
    })
    if(!tapRun)return null
    x.tap={moves,label:reading(c,prior,demo),ticks:tapRun.ticks}
 }
 const f=x.initial
 const details=k?{moves:x.moves,tap:x.tap,...(c.engine==='logic'?{attempts:x.end.presses,turn:x.end.turn}:{})}:c.engine==='pulse'?
   {earlyTicks:f.earlyTicks,lateTicks:f.lateTicks,period:f.period,holding:x.end.holding,firstLane:f.next.key}:
   c.engine==='duel'?{jumpFrames:f.jumpFrames}:c.engine==='story'?{confirmWindow:f.confirmWindow}:
   c.engine==='dispatch'?{flight:f.flight}:x.release?{release:right,atRelease:trace[right].label}:{}
 if(x.release){
   const axis=c.engine==='traverse'?'travel':c.engine==='sport'?(c.pattern==='switch'?'player':'aim'):c.engine==='drive'?'steering':'x'
   const after=c.engine==='drive'?x.six:x.end
   if(Number.isFinite(x.release[axis])&&Number.isFinite(after?.[axis])){
      details.afterRelease={axis,frame:right,from:x.release[axis],to:after[axis],until:c.engine==='drive'?right+6:demo.frames}
   }
 }
 const cost=trade(c,x)
 if(!cost||/NaN|undefined|Infinity/.test(cost))return null
 return {trace,cost,run,details}
}
function card(c,reference,feel,all,d,click){
 const {demo,intervals}=d
 const one=all[feel],two=all[reference]
 if(!one||!two)return null
 const diff=i=>one.trace[i].label!==two.trace[i].label
 const first=one.trace.findIndex((_,i)=>i>intervals[0][0]&&diff(i))
 const sameEnd=!diff(demo.frames)
 // Fixed end first. If the endpoint coincides, show the last *observed*
 // difference and disclose that it did not persist. Do not promote an
 // attempt count into movement, or a threshold into a hit.
 let at=demo.frames,type='end'
 if(sameEnd&&first>=0){
   while(!diff(at))at--
   type='during'
 }else if(sameEnd){
   if(c.engine==='pulse'&&one.cost!==two.cost)type='window'
   else if(c.engine==='logic'&&one.details.attempts!==two.details.attempts&&
     one.trace.every((s,i)=>s.board===two.trace[i].board))type='attempts'
   else if(one.details.tap&&one.details.tap.label!==two.details.tap?.label)type='tap'
   else return null
 }
 const value=x=>type==='tap'?x.details.tap.label:type==='attempts'?
   '试走'+x.details.attempts+'次，走出'+x.details.turn+'步':x.trace[at].label
 const result=type==='during'?(at/60).toFixed(2)+'秒时'+value(one)+'，最后读数相同':
    type==='attempts'?value(one)+'，棋局相同':
    type==='window'?'两档同判，'+value(one):type==='tap'?'按住结果相同，单点时'+value(one):value(one)
 const summary=x=>({...x.run,at:value(x),end:x.trace[demo.frames].label,
   metric:x.trace[demo.frames].metric,gameFrameAt:type==='tap'?x.details.tap.ticks:x.trace[at].ticks,...x.details})
 const measurement={
   config:{...c},feel,reference,type,action:demo.name,hz:60,frames:demo.frames,
   intervals:intervals.map(t=>t.slice()),at,first:first<0?null:first,sameEnd,
   picked:summary(one),against:summary(two),
   text:names[feel]+' '+(type==='window'?one.cost:value(one))+' / '+names[reference]+' '+(type==='window'?two.cost:value(two)),
   context:clockText(c),input:click?'演示用按键，直点画面可能直接执行操作':'本局用方向或动作按钮，画面不接受直点',
   limit:c.engine==='pulse'&&c.pattern==='switch'&&one.details.firstLane==='right'?
    '本段先按左键，首个音符在右轨':controlLimit[c.engine]
 }
 if(one.details.tap)measurement.tapRule='轻点按键与原按键同时起按，每次持续一个屏幕帧'
 return {action:movement(c,intervals),result,cost:one.cost,measurement}
}

export function choicesFor(create,config){
 const c=normalize(config)
 if(!c||typeof create!=='function')return null
 const d=tapeFor(c)
 if(!d||!controlScheme(c))return null
 const short=taps(d.tape)
 const click=!!createGestures({...c,feel:'flow'})
 const all=Object.fromEntries(feels.map(feel=>[feel,observe(create,{...c,feel},d,short)]))
 return Object.fromEntries(feels.map(feel=>{
   // Prefer the actual current feel, identify any substitute comparator.
   // A tied pair stays tied. Never imply author approval or a fixed baseline.
   const references=config.feel&&config.feel!==feel?[config.feel]:feels.filter(x=>x!==feel)
   for(const ref of references){
     const o=card(c,ref,feel,all,d,click)
     if(o){o.measurement.comparedToCurrent=ref===config.feel;return [feel,o]}
   }
   return [feel,null]
 }))
}
