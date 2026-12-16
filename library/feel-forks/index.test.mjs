// Public, local scene and controller entry points only. These fixtures
// inspect synthetic input and never run an external test bundle.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../../fusion/weave/components.mjs'
import {createGestures} from '../../studio/forge/controls.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../studio/forge/runtime.mjs'
import {makeDemo} from '../../studio/forge/lens/index.mjs'
import {describeChoice} from './index.mjs'
import {choicesFor} from './using.mjs'
import {replay,tapeFor,taps} from './playback.mjs'
const patterns=['sweep','switch','pulse'],feels=['flow','snap','weight']
const base={engine:'drive',world:'ink',seed:42,pattern:'sweep',difficulty:'normal',target:5,feel:'flow'}
const factories={}
for(const engine of Object.keys(games))factories[engine]=(await import('../../production/forge/'+engine+'/index.mjs')).createScene
const step=(s,k={})=>s.step(1/60,{left:false,right:false,down:false,up:false,action:false,...k})
test('无完整配置、非法选择或演示没有差异时留空',()=>{
 for(const c of [undefined,null,{},...Object.entries({world:'invalid',seed:0,target:4,tempo:'fast',
   engine:'constructor',pattern:'custom',difficulty:'fast',feel:'unknown',challenge:'unknown'}).map(([k,v])=>({...base,[k]:v}))]){
   assert.equal(describeChoice(c,'flow'),null)
 }
 assert.equal(describeChoice(base,'quick'),null)
 assert.equal(describeChoice({...base,challenge:'decision'},'snap'),null)
 const flat=choicesFor(c=>factories.drive({...c,feel:'flow'}),base)
 assert.ok(feels.every(f=>flat[f]===null))
 const tied=choicesFor(c=>factories.drive({...c,feel:c.feel==='weight'?'weight':'flow'}),base)
 assert.equal(tied.snap,null)
 assert.equal(tied.weight.measurement.reference,'flow')
})
test('补选可省当前档，读数和按键不依赖调用顺序，不能倒写原参数',()=>{
 const config=Object.freeze({...base,feel:null})
 const a=describeChoice(config,'weight')
 assert.equal(a.measurement.comparedToCurrent,false)
 assert.equal(a.measurement.reference,'flow')
 const snapshot=structuredClone(a)
 a.measurement.intervals[0][0]=100
 assert.deepEqual(describeChoice(config,'weight'),snapshot)
 const {measurement:m}=describeChoice({...base,feel:'weight'},'snap')
 assert.equal(m.reference,'weight')
 assert.equal(m.comparedToCurrent,true)
 assert.equal(m.picked.afterRelease.until-m.picked.afterRelease.frame,6)
})
test('三档重放用完全相同的 60 Hz 屏幕按键，同步摘录各段起止帧',()=>{
 for(const engine of Object.keys(games))for(const pattern of patterns){
   const c={...base,engine,pattern}
   const menu=choicesFor(factories[engine],c)
   const guide=makeDemo(c)
   for(const feel of feels){
     const m=menu[feel].measurement
     assert.equal(m.frames,guide.frames)
     assert.equal(m.hz,60)
     assert.deepEqual(m.intervals,menu.flow.measurement.intervals)
     assert.deepEqual(menu[feel].action,menu.flow.action)
     assert.equal(m.picked.ticks,m.frames)
     assert.notEqual(m.reference,feel)
   }
 }
})
test('同一帧的组合键一起送入，降速下不足一步的点按和松开不能被吞掉',()=>{
 const b=edgeBuffer()
 b.push(2|16);b.push(0);b.push(2|16)
 assert.deepEqual([b.take(),b.take(),b.take()],[18,0,18])
 const observed=[]
 replay(()=>({snapshot:()=>({status:'playing',score:0}),step:(_,k)=>observed.push(k.action)}),
   {...base,tempo:'relaxed'},[16,0,16,0,0,0],()=>{})
 assert.deepEqual(observed,[true,false,true,false])
 assert.equal(clockRate({...base,tempo:'think'},true),1)
 assert.equal(clockRate({...base,tempo:'think'},false),.38)
 assert.equal(clockRate({...base,tempo:'watch'},false),.64)
 assert.equal(clockRate({...base,tempo:'strike'},false,1),.44)
})
test('滑行遇阻可有多次尝试，不能算成多走了几格',()=>{
 const c={...base,engine:'logic',pattern:'pulse'}
 const {measurement:m,result}=describeChoice(c,'snap')
 assert.equal(m.type,'attempts')
 assert.equal(m.picked.turn,m.against.turn)
 assert.notEqual(m.picked.attempts,m.against.attempts)
 assert.match(result,/棋局相同/)
})
test('节拍对照不变速，实际测试首音提前和延后边界，长音松手同样判定',()=>{
 for(const difficulty of ['easy','normal','hard'])for(const pattern of patterns)for(const feel of feels){
   const c={...base,engine:'pulse',difficulty,pattern,feel,tempo:'quick'}
   const {measurement:m}=describeChoice(c,feel)
   const {next,earlyTicks:a,lateTicks:b}=factories.pulse(c).snapshot()
   assert.equal(m.picked.earlyTicks,a)
   assert.equal(m.picked.lateTicks,b)
   assert.equal(m.picked.ticks,m.frames)
   assert.deepEqual(m.picked,describeChoice({...c,tempo:'relaxed'},feel).measurement.picked)
   for(const tail of pattern==='sweep'?[false,true]:[false]){
     for(const delta of [-a-1,-a,b,b+1]){
       const s=factories.pulse(c)
       const t=(tail?next.end:next.start)+delta
       for(let i=1;i<=t;i++)step(s,{[next.key]:tail?i>=next.start&&i<t:i===t})
       const r=s.snapshot(),ok=delta>=-a&&delta<=b
       assert.equal(r.misses,ok?0:1)
       assert.equal(r.holding||r.hits===1,ok)
     }
   }
 }
 const c={...base,engine:'pulse',difficulty:'hard',pattern:'switch',feel:'weight',seed:815}
 const row=describeChoice(c,'snap')
 assert.equal(row.measurement.type,'window')
 assert.equal(row.measurement.sameEnd,true)
 assert.match(row.result,/同判/)
 assert.match(row.measurement.limit,/右轨/)
})
test('剧情改向可撤回窗口，两边界逐步实测',()=>{
 for(const feel of feels){
   const c={...base,feel,engine:'story'}
   const n=describeChoice(c,feel).measurement.picked.confirmWindow
   for(const delay of new Set([1,n||1,n+1])){
     const s=factories.story(c)
     step(s,{action:true})
     for(let i=1;i<delay;i++)step(s)
     step(s,{right:true})
     // After immediate acceptance the right side is already selected.
     assert.equal(s.snapshot().cancelled,delay<=n)
   }
 }
})
test('调度起飞至靠岸按局内步数计，末帧到港不等于完成订单',()=>{
 for(const feel of feels)for(const pattern of patterns){
   const c={...base,feel,engine:'dispatch',pattern}
   const s=factories.dispatch(c)
   const m=describeChoice(c,feel).measurement
   const n=m.picked.flight
   if(pattern==='switch'){step(s,{left:true});for(let i=0;i<20;i++)step(s)}
   for(let i=1;i<=n;i++){
     step(s,{action:i===1})
     assert.equal(s.snapshot().crew[0].mode,i===n?'docked':'flight')
   }
   assert.equal(s.snapshot().score,0)
 }
})
test('同一工位，两次短按不等于长按，点按对照没有提交订单',()=>{
 for(const feel of feels){
   const c={...base,engine:'workshop',feel}
   const {measurement:m}=describeChoice(c,feel)
   const t=tapeFor(c),s=factories.workshop(c)
   for(const code of taps(t.tape))step(s,{left:!!(code&1),right:!!(code&2)})
   const after=s.snapshot()
   assert.equal(after.score,0)
   assert.equal(after.goods,0)
   assert.equal(m.picked.tap.moves,2)
   assert.ok(m.picked.moves>m.picked.tap.moves)
   assert.ok(m.picked.tap.label.includes(after.station))
 }
})

// One synthetic pointer-up at the centre of a public control. Use the
// same location for all three feels. Direct gestures may include movement
// and one confirmation; no browser profile or background service is needed.
function points(c,s){
 const grid=(w,h,f)=>Array.from({length:w*h},(_,i)=>f(i%w,Math.floor(i/w)))
 switch(c.engine){
 case 'workshop':return [[130,389]]
 case 'idle':return [[132,463],[364,463],[596,463],[828,463]]
 case 'deck':return [[199,332],[480,332],[761,332]]
 case 'story':return [[713,474]]
 case 'quest':return [[247,462],[713,462],[89,462],[871,462]]
 case 'dispatch':return [[157,224],[480,206],[803,224]]
 case 'deduce':return [[170,430]]
 case 'settle':return grid(5,3,(i,j)=>[338+(i-2)*(108+j*7),189+j*104+j*j*3])
 case 'logic':return s.previews.filter(v=>v.block===null).map(v=>[152+82*(v.to%9),140+72*Math.floor(v.to/9)])
 case 'merge':return grid(6,5,(i,j)=>[275+82*i,125+82*j])
 case 'tactics':return grid(7,5,(i,j)=>[480+(i-3)*(92+1.8*j),132+78*j])
 case 'circuit':{
   const k=c.pattern==='switch'?92:119
   return grid(s.cols,s.rows,(i,j)=>[480+(i-(s.cols-1)/2)*k,269+(j-(s.rows-1)/2)*k])
 }
 case 'collect':{
   const room=c.pattern==='sweep',sort=c.pattern==='switch'
   const pitch=sort?Math.min(169,746/s.cols):room?106:135
   return grid(s.cols,s.rows,(i,j)=>[480+(i-(s.cols-1)/2)*pitch*(sort?1:.95+.042*j),
     room?173+j*103:sort?181+j*109:s.rows===4?151+70*j:s.rows===3?157+93*j:189+135*j])
 }
 default:return []
 }
}
test('13 类直点控制器，单击与演示按键互不混用，待处理时保持输入时钟',()=>{
 const enabled=new Set()
 let tried=0
 for(const engine of Object.keys(games))for(const pattern of patterns){
   const c={...base,engine,pattern,tempo:'think'}
   const initial=factories[engine](c).snapshot()
   const g=createGestures(c)
   const text=describeChoice(c,'flow')?.measurement.input
   if(!g){if(text)assert.match(text,/用方向或动作按钮/);continue}
   if(text)assert.match(text,/直点画面可能直接执行操作/)
   enabled.add(engine)
   const point=points(c,initial).find(([x,y])=>g.tap(x,y,initial))
   assert.ok(point,engine+' '+pattern)
   for(const feel of feels){
      const config={...c,feel}
      const pad=createGestures(config),s=factories[engine](config)
      assert.equal(pad.tap(...point,s.snapshot()),true)
      let confirms=0,inputs=0,debt=0
      for(let i=0;i<70&&pad.pending();i++){
         const rate=clockRate(config,pad.pending())
         assert.equal(rate,1)
         debt=advanceClock(debt,rate/60,()=>{
           const cmd=pad.step(s.snapshot())
           if(cmd){inputs++;confirms+=Number(!!cmd.action)}
           step(s,cmd||{})
         })
      }
      assert.equal(pad.pending(),false)
      assert.ok(inputs>0&&confirms<=1,engine+' '+pattern+' '+feel)
      if(engine==='workshop'){
         assert.equal(confirms,1)
         assert.ok(s.snapshot().raw>0)
      }
      assert.equal(clockRate(config,pad.pending()),.38)
      tried++
   }
 }
 assert.equal(enabled.size,13)
 assert.equal(tried,117)
})
