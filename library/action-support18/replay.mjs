// 同一组输入同时驱动两个生产场景。无需浏览器，测试不篡改任何场景状态。
import {createScene as duel} from '../../production/forge/duel/index.mjs'
import {createScene as pulse} from '../../production/forge/pulse/index.mjs'
import {createScene as sport} from '../../production/forge/sport/index.mjs'
import {createScene as jump} from '../../production/forge/jump/index.mjs'
import {createScene as drive} from '../../production/forge/drive/index.mjs'
import {createScene as idle} from '../../production/forge/idle/index.mjs'
import {probeInput} from './probe.mjs'
import {describe} from './contract.mjs'
const engines={duel,pulse,sport,jump,drive,idle},dt=1/60
export const setup=(engine,pattern,feel='snap',seed=77,difficulty='normal',target=5,world='ink')=>({engine,pattern,feel,seed,difficulty,target,world})
export function replay(c,variant){
  const {engine,pattern}=c
  const offer={...describe(variant),type:'ask',scene:engine+'.'+pattern,evidence:{variant}}
  const [a,b]=offer.pair.map(feel=>engines[engine]({...c,feel}))
  let x=a.snapshot(),y=b.snapshot(),n=0,at10=null
  while(n<600){
    const keys=probeInput(offer,c,x,n+1)
    // 一侧已计分时另一侧的窗口可能尚未关闭。只送空帧等待同一轮的两个结论。
    if(!keys&&engine!=='pulse'&&!(variant==='guard'&&!y.score&&!y.misses))break
    if(engine==='pulse'&&x.hits+x.misses&&y.hits+y.misses)break
    const input=Object.freeze(keys||{})
    a.step(dt,input)
    b.step(dt,input)
    x=a.snapshot();y=b.snapshot()
    n++
    if(n===10)at10=[x,y]
  }
  const result=(field,better,one=x,two=y)=>({field,left:one[field],right:two[field],n,ok:better(one[field],two[field])})
  const more=(a,b)=>a>b,less=(a,b)=>a<b
  if(variant==='guard')return result('score',(i,j)=>i===1&&j===0&&y.misses===1&&y.reason==='early')
  if(variant==='beat')return result('hits',(i,j)=>i===1&&j===0&&y.misses===1&&x.period===y.period)
  if(variant==='response'&&engine==='duel')return result('airborne',(i,j)=>i&&!j)
  if(variant==='response')return result('steering',less,...at10)
  if(variant==='turn')return result('steering',more)
  if(variant==='power')return result('power',(i,j)=>i<j&&x.shots===1&&y.shots===1)
  if(variant==='carry')return result('releaseTravel',more,{releaseTravel:x.x-at10[0].x},{releaseTravel:y.x-at10[1].x})
  throw Error('未知演练')
}
export function allRuns(){
  const out=[]
  for(const [variant,engine] of [['turn','drive'],['response','drive'],['response','duel'],['carry','jump'],['guard','duel'],['beat','pulse'],['power','sport']]){
    const cases=[]
    for(const pattern of engine==='sport'?['pulse']:['sweep','switch','pulse']){
      for(const [seed,target,world] of [[1,3,'ink'],[77,5,'alpine'],[9999,7,'neon'],[523,5,'dusk']])for(const d of ['easy','normal','hard']){
        const c=setup(engine,pattern,'snap',seed,d,target,world)
        const r=replay(c,variant)
        cases.push({pattern,seed,d,...r})
      }
    }
    out.push({variant,engine,count:cases.length,failures:cases.filter(v=>!v.ok),example:cases.find(v=>v.d==='normal'&&v.seed===77&&v.pattern==='pulse')})
  }
  return out
}
export function repeats(){
  return ['snap','flow','weight'].map(feel=>{
    function run(held){
      const scene=idle(setup('idle','pulse',feel))
      for(let i=0;i<18;i++)scene.step(dt,{action:held||i%4===0})
      return scene.snapshot().charge
    }
    return {feel,taps:run(false),held:run(true)}
  })
}
