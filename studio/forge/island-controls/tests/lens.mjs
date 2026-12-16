import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {clockRate,edgeBuffer,advanceClock} from '../../runtime.mjs'
import {makeDemo,explainFeel} from '../index.mjs'
import {modes,create} from './play.mjs'

export const tempos=['standard','steady','quick','relaxed','watch','think','strike']
export const feels=['snap','flow','weight']
export function clip(config,demo=makeDemo(config)){
  const scene=create(config),buf=edgeBuffer()
  const start=scene.snapshot(),build=config.engine==='construct'
  let debt=0,held=start,first=null,repeat=null,press=0
  for(let t=0;t<demo.frames;t++){
    const k=demo.keys(t)
    assert.ok(!k.left&&!k.down&&!k.up&&!k.action)
    if(k.right)press++
    buf.push(k.right?2:0)
    debt=advanceClock(debt,clockRate(config,!!k.right,0)/60,dt=>{
      const right=!!(buf.take()&2)
      scene.step(dt,{right})
      const s=scene.snapshot()
      if(right)held=s
      if(build){
        if(s.selected!==start.selected)first??=s.tick
        if(s.selected>start.selected+1)repeat??=s.tick
      }
    })
  }
  const end=scene.snapshot()
  assert.equal(end.score,0)
  assert.equal(end.status,'playing')
  assert.equal(press,build?32:50)
  if(build){
    assert.equal(end.placed,0)
    assert.equal(held.selected,end.selected)
    if(config.tempo==='standard'){
      assert.equal(repeat-first,end.repeatDelay)
      assert.ok(explainFeel(config).how.includes(String(Math.round(1000*(repeat-first)/60))))
    }
    return {column:end.selected%7+1,delay:repeat===null?null:repeat-first,shown:demo.metric(end)}
  }
  assert.equal(end.load,0)
  assert.equal(end.y,end.home.y)
  return {total:Math.round(end.x-start.x),glide:+(end.x-held.x).toFixed(1),shown:demo.metric(end)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log('dusk / pulse / seed 4819 / normal / target 5 · 灵敏、平顺、惯性')
  for(const tempo of tempos){
    const sample=engine=>feels.map(feel=>clip({...modes.find(c=>c.engine===engine&&c.pattern==='pulse'),feel,tempo}))
    const b=sample('construct'),e=sample('expedition')
    console.log(tempo,'建造末列',b.map(x=>x.column).join('/'),'远征全程',e.map(x=>x.total).join('/'),'远征松键后',e.map(x=>x.glide).join('/'))
  }
}
