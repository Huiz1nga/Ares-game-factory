// 仅在内存中给生产挑战工厂加入本季的三条编辑文案与判定。不会写入片库，不读取玩家输入。
import assert from 'node:assert/strict'
import {challengeKit} from '../portable/choice/challenge.mjs'
import {choicesFor} from '../portable/choice/index.mjs'
import {batonKit} from '../portable/baton.mjs'
import {additions} from './examples.mjs'
import {goals} from './goals.mjs'
import {clips} from './manifest.mjs'
import {moments} from './moments.mjs'
import {decode,expand} from './choreography.mjs'
import {decorate} from '../../forge/finish.mjs'

const names="'budget','lamp','wind'"
const cases=`      case 'clip-110':
        add('budget','卖掉第二块蛋糕，别被退单','看预算，点一下 ↓ 报四币，再点确认。',s=>s.score>b.score&&s.rejected===b.rejected,s=>s.rejected>b.rejected);break
      case 'clip-111':
        add('lamp','先点金灯，别先回蓝泉','先按左约一秒，再按上，进金圈就松手站稳。',s=>s.score>b.score&&s.visited===b.visited,s=>s.visited>b.visited);break
      case 'clip-112':
        add('wind','下一枚拿提速，别掉心','按住上，吃到青色双箭头就松手。',s=>s.wind>b.wind&&s.hp===b.hp,s=>s.gold>b.gold||s.hp<b.hp);break`
if(process.argv.includes('--snippet'))console.log('allowed 新增',names,'\n'+cases)
const source=challengeKit.toString()
const example=source.replace('new Set([','new Set(['+names+',').replace('switch(id){','switch(id){\n'+cases)
const factory=(await import('data:text/javascript;base64,'+Buffer.from('export '+example).toString('base64'))).challengeKit
const trial=factory(),kit=batonKit()
for(const [i,{id,engine,config}] of clips.entries()){
  const {createScene}=await import('../../../production/forge/'+engine+'/index.mjs')
  const create=decorate(createScene,true)
  const {fork,data}=choicesFor(config)
  const [row]=additions[engine]
  const examples=[...(data.examples||[]).filter(x=>x.id!==id),row]
  const point=kit.seal(create,config,row.tape[0],54)
  const turn=fork.pick(create,config,kit,{...data,examples},point)
  assert.ok(turn?.here&&turn.id===id)
  const task=trial.list({create,c:config,kit,fork,turn,point,extra:data.extra}).find(x=>x.key===goals[i].key)
  assert.ok(task)
  assert.deepEqual([task.title,task.hint],[goals[i].title,moments.get(id).lead])
  assert.deepEqual(trial.clean(task.ticket,kit,config,point),task.ticket)
  assert.equal(trial.clean({...task.ticket,from:'start'},kit,config,point),null)
  for(const [n,path] of [row.tape[1],row.tape[2],[[0,fork.count(row.tape[1])]]].entries()){
    const judge=trial.judge(task),{s,scene}=kit.open(create,config,point)
    for(const key of expand(path)){
      const k=decode(key)
      scene.step(1/60,k)
      const state=scene.snapshot()
      assert.equal(task.met(state),goals[i].test(state,s))
      assert.equal(task.miss(state),goals[i].miss(state,s))
      judge.step(state,k)
    }
    const result=judge.read().result
    if(n===2)assert.notEqual(result,'won')
    else assert.equal(result,n?'miss':'won')
  }
  console.log(id,'隔离模拟接线，候选、验签、两路与空操作通过',task.key)
}
