// Targeted follow-up on the tied starting moves. These explain later divergence,
// not a second population estimate. All three siblings receive the same buttons.
import {plans} from './freeze.mjs'
import {execute,combine} from './measure.mjs'
import {expand} from './recipes.mjs'
import {decorate} from '../../../studio/forge/finish.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file=f=>new URL(f,import.meta.url)
const observed=JSON.parse(readFileSync(file('observations.json')))
const trials=[
 ['jump','落稳后第二跳不助跑','r20 ra31 .40 ra30 .76'],
 ['fly','过第一环后往右下压','ru55 .155 rd40 .217'],
 ['fly','过第一环后先向左下，再向下','ru55 .155 ld34 d37 .191'],
 ['traverse','绕泉后往右前方走一段，停稳等灯','ul90 u62 .20 ur175 .96'],
 ['survive','拿到右侧光团后往左上走','ru17 r61 ul100 .36'],
 ['survive','拿到右侧光团后平移向左','ru17 r61 l100 .36'],
 ['workshop','连续取三次原料','a2 .15 a2 .15 a2 .30'],
 ['deck','先出绿牌，再接蓝牌','a3 .15 l3 .15 a3 .42'],
 ['idle','先升矿，等晶石出来再按第三项','a3 .368 r2 .15 r2 .15 a2 .55']
]
const trialsByEngine=[]
for(const [engine,show,script] of trials){
 const create=decorate(wrapGoal((await import('../../../production/forge/'+engine+'/index.mjs')).createScene))
 const siblings=plans.filter(x=>x.config.engine===engine)
 const seq=expand(script)
 const result=execute(siblings[0].config,create,seq,seq.length)
 const arms=siblings.map(({key,config})=>{
   const x=execute(config,create,result.keys,result.keys.length,true)
   return {key,states:x.states,steps:x.steps,final:JSON.parse(x.states.at(-1)),hint:x.s.hint}
 })
 const opened=[]
 for(const [a,b] of observed.stats.matchingTrace.filter(([k])=>k.startsWith(engine+'.'))){
   const [x,y]=[a,b].map(k=>arms.find(t=>t.key===k))
   const n=Math.min(x.steps.length,y.steps.length)
   if(x.states.at(-1)!==y.states.at(-1)&&x.steps[n-1]!==y.steps[n-1])opened.push([a,b])
 }
 trialsByEngine.push({engine,show,script,frames:result.keys.length,commands:combine(result.keys),opened,
  observations:arms.map(({states,steps,...s})=>s)})
}
const uncovered=observed.stats.matchingTrace.filter(([a,b])=>!trialsByEngine.some(t=>t.opened.some(([k,l])=>k===a&&l===b)))
const report={uncovered,trialsByEngine}
const f=file('extended.json')
if(process.argv.includes('--new'))writeFileSync(f,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(report,JSON.parse(readFileSync(f)))
console.log('尚未分开的组合',uncovered)
for(const {engine,show,opened} of trialsByEngine)console.log(engine,show,opened.length)

