// 使用正式手柄映射。以下为构造的标准 Gamepad 读数，不代表实体设备测试。
import assert from 'node:assert/strict'
import {decorate} from '../../forge/finish.mjs'
import {writeFileSync} from 'node:fs'
import {padInput} from '../../forge/runtime.mjs'
import {batonKit} from '../portable/baton.mjs'
import {read,base,expand,decode,digest,pack} from './choreography.mjs'
import {clips} from './manifest.mjs'
const inputs=read('./timeline.json'),choices=read('./choices.json')
const kit=batonKit(),rows=[]
function virtual(mask,stick){
  const buttons=Array.from({length:16},()=>({pressed:false}))
  for(const [bit,key] of [[1,14],[2,15],[4,12],[8,13],[16,0]]){
    if(!stick||key===0)buttons[key].pressed=!!(mask&bit)
  }
  const axes=stick?[Number(!!(mask&2))-Number(!!(mask&1)),Number(!!(mask&8))-Number(!!(mask&4))]:[0,0]
  return {buttons,axes}
}
for(const [i,{id,firstTick,config,handoff:{tick}}] of clips.entries()){
  const c=choices[i],prefix=expand(c.beforeRuns)
  const {createScene:raw}=await import('../../../production/forge/'+config.engine+'/index.mjs')
  const createScene=decorate(raw,true)
  assert.deepEqual(prefix,expand(inputs[id].runs).slice(0,tick))
  const actions=prefix.flatMap((k,t)=>t>=firstTick&&k&&k!==prefix[t-1]?[t+1]:[])
  assert.ok(actions.length>0)
  const play=(keys,stick=false)=>{
    const scene=createScene(config)
    let prior={}
    for(const mask of keys){
      const current=padInput(virtual(mask,stick),prior)
      assert.deepEqual(current,decode(mask))
      scene.step(1/60,current)
      prior=current
    }
    return scene.snapshot()
  }
  for(const stick of [false,true]){
    assert.equal(digest(play(prefix,stick)),c.startHash)
    assert.equal(digest(play(prefix.concat(expand(c.afterRuns)),stick)),c.endHash)
    assert.equal(digest(play(prefix.concat(expand(c.alternateRuns)),stick)),c.altHash)
  }
  // 去掉片内交接前全部操作，保留同一段时间。不应再复现该局面，也不能冒充已签出的接力点。
  const blank=prefix.map((key,t)=>t<firstTick?key:0)
  const missed=play(blank)
  assert.notEqual(digest(missed),c.startHash)
  const visible=s=>'offRoad'in s?[s.score,s.offRoad,s.kmh,Math.round(10*s.offset)/10]:'gateIndex'in s?[s.score,s.misses,s.gateIndex]:[s.score,s.platform,s.jumps]
  assert.notDeepEqual(visible(missed),visible(c.before))
  const point=kit.seal(createScene,config,c.beforeRuns,54)
  assert.ok(point)
  assert.equal(kit.open(createScene,config,{...point,runs:pack(blank)}),null)
  rows.push({id,tick,firstTick,firstActiveTick:prefix.findIndex(Boolean)+1,visibleActionTicks:actions,
    before:visible(c.before),blanked:visible(missed),tamperedRejected:true,buttonsAndAxes:true,bothRoutes:true})
  console.log(id,'片中交接前按键起点',actions,'交接',visible(c.before),'移除操作',visible(missed))
}
const report={synthetic:true,physicalPad:false,rows}
if(process.argv.includes('--record'))writeFileSync(base('pad.json'),JSON.stringify(report,null,2)+'\n')
else assert.deepEqual(report,read('pad.json'))
