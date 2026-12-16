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

const names="'sixth','post','line'"
const cases=`      case 'clip-113':
        add('sixth','第六拍接上，别断连','下一枚箭头进左圈时，点一下 ←。',s=>s.combo>b.combo&&s.misses===b.misses,s=>s.misses>b.misses);break
      case 'clip-114':
        add('post','三颗心送到第一封信','先上两格，再往右走到金色信箱，点投信。',s=>s.score>b.score&&s.lives===b.lives,s=>s.lives<b.lives);break
      case 'clip-115':
        add('line','打穿右边空当，拿第三分','脚下变绿，按住 → 的同时点回击，打直线。',s=>s.score>b.score&&s.last?.reply===1,s=>s.hp<b.hp);break`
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
