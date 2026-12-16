// 自造局面。仅读生产工厂，不引入任何现成题目、用户配方或浏览器数据。
import {createScene as deduce} from '../../production/forge/deduce/index.mjs'
import {createScene as story} from '../../production/forge/story/index.mjs'
import {createScene as quest} from '../../production/forge/quest/index.mjs'
import {createScene as dispatch} from '../../production/forge/dispatch/index.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

const base={world:'alpine',feel:'snap',difficulty:'normal',target:3,seed:29}
const engines={deduce,story,quest,dispatch}
function play(engine,pattern,second){
  const scene=engines[engine]({...base,engine,pattern})
  const n=engine==='dispatch'?211:engine==='quest'?106:90
  const first=scene.snapshot()
  function run(){
    for(let t=0;t<n;t++){
      const input=engine==='dispatch'?
        {action:t===1||t===28,right:second&&t===15,left:!second&&pattern==='switch'&&t===15}:
        {right:second&&t===0,action:t===15||engine==='quest'&&t>=90}
      scene.step(1/60,input)
    }
    return scene.snapshot()
  }
  const result=run()
  scene.reset()
  assert.deepEqual(scene.snapshot(),first)
  assert.deepEqual(run(),result)
  return result
}
export function compare(){
  const both=(e,p,view)=>[false,true].map(b=>view(play(e,p,b)))
  const proof=both('deduce','switch',s=>({excluded:s.proof[0],errors:s.errors,lives:s.lives,step:s.phase}))
  assert.ok(proof[0].errors===1&&proof[1].errors===0&&proof[0].lives<proof[1].lives&&proof[0].step<proof[1].step)
  const answer=both('story','switch',s=>({correct:s.verdict,oil:s.stock.oil,clues:s.clues}))
  assert.ok(!answer[0].correct&&answer[1].correct&&answer[0].oil<answer[1].oil&&answer[0].clues<answer[1].clues)
  const team=both('quest','switch',s=>({companion:s.active[1].trait,height:s.height,capacity:s.maxStamina}))
  assert.ok(team[0].height>team[1].height&&team[0].capacity<team[1].capacity)
  const jobs=both('dispatch','switch',s=>({lanes:s.lanes.map(v=>v.assigned),stock:s.lanes.slice(0,2).map(v=>v.stock),pack:s.lanes[2].stage}))
  assert.ok(jobs[0].stock.every(Boolean)&&!jobs[1].stock[0]&&jobs[1].pack==='needs')
  const site=both('dispatch','sweep',s=>({delivered:s.score,assigned:s.lanes.map(v=>v.assigned)}))
  assert.ok(site[0].delivered===1&&site[1].delivered===0&&site[1].assigned.filter(x=>x===1).length===2)
  return {config:base,proof,answer,team,jobs,site}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(compare(),null,2))
