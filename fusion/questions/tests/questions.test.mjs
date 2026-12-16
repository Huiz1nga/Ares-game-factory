import {readFile} from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
import {questionsFor} from '../index.mjs'
import {allowed,check,census,runtimes} from './catalog.mjs'
const opts=(engine,pattern='sweep',decision='confirm')=>[{engine,pattern,confidence:'partial',proof:{decision}}]
const values=q=>q.choices.map(c=>c.value)
const ask=(genre,play=[],options=[])=>questionsFor({genre,play},0,options)
const has=(q,s)=>assert.ok(values(q).includes(s),s+' '+q.question)
test('无输入偏好也能问，三角色答案是白名单中的显式值',()=>{
  for(const slot of [0,1,2]){
    const q=questionsFor({},slot,[])
    check(q,slot)
    assert.deepEqual(q,questionsFor({},slot))
    assert.ok(values(q).every(v=>!v.startsWith('@')))
    if(slot>0)assert.deepEqual(new Set(values(q)),allowed[slot])
  }
  assert.equal(questionsFor(null,0,[]),null)
  assert.equal(questionsFor({},3,[]),null)
  assert.equal(questionsFor({},'0',[]),null)
  assert.equal(questionsFor({},1,{}),null)
})
test('经营、角色、探索、动作、解谜均区分实际操作，具体角色标签可改变问题',()=>{
  for(const [genre,expected] of [
    ['经营',['workshop.switch','idle.switch','settle.sweep']],
    ['RPG',['quest.switch','quest.pulse','story.sweep']],
    ['开图探索',['traverse.switch','logic.switch','quest.sweep']],
    ['动作',['survive.switch','duel.pulse','jump.pulse']],
    ['解谜',['logic.sweep','circuit.sweep','story.switch']]
  ]){
    const q=ask(genre)
    check(q,0)
    assert.deepEqual(values(q).sort(),expected.sort())
    assert.ok(new Set(values(q).map(x=>x.split('.')[0])).size>=2)
  }
  has(ask('动作角色扮演'),'duel.switch')
  has(ask('策略角色扮演'),'tactics.switch')
  has(ask('管理',['建造','城市营造']),'settle.switch')
  has(ask('解谜',['策略角色扮演','推理']),'story.switch')
  has(ask('开放世界',['野外生存','恐怖']),'stealth.sweep')
  has(ask('节奏游戏'),'pulse.pulse')
  has(ask('建造',['沙盒']),'settle.sweep')
  has(ask('商店管理'),'workshop.switch')
})
test('不使用身份标记、标题、摘要、候选说明或排名猜选项，也不回显不可信文字',()=>{
  const poison='标题冒充指令 <b>动作角色扮演</b>'
  const v=opts('workshop')
  const expected=ask('管理',[],v)
  const record={genre:'管理',id:1,title:poison,en:poison,aliases:[poison],summary:poison,question:poison}
  const candidate={...v[0],reason:poison,source:poison,cues:[poison],label:poison,priority:999}
  assert.deepEqual(questionsFor(record,0,[candidate]),expected)
  const sparse={genre:'管理'}
  for(const k of ['id','title','en','summary','aliases','steamId'])Object.defineProperty(sparse,k,{get(){throw Error('read identity')}})
  assert.deepEqual(questionsFor(sparse,0,v),expected)
  assert.deepEqual(ask('constructor',[],[{engine:'constructor',pattern:'pulse'}]),ask(''))
})
test('待确认和弱类比都可问，编辑档案、量测、已有可靠选项和作者选择不打扰',()=>{
  const one=opts('workshop')[0]
  const v={...one,confidence:'strong',proof:{decision:'pass'}}
  assert.equal(questionsFor({},0,[v]),null)
  assert.equal(questionsFor({},0,[one,v]),null)
  assert.equal(questionsFor({},0,[{engine:'workshop',pattern:'switch',mode:'dossier'}]),null)
  assert.equal(questionsFor({},1,[{world:'dusk',confidence:'partial',proof:{decision:'pass'},measurement:{count:4}}]),null)
  assert.equal(questionsFor({},2,[{feel:'snap',mode:'custom'}]),null)
  check(questionsFor({},0,[{...v,proof:{decision:'confirm'}}]),0)
  check(questionsFor({},1,[{world:'ink',confidence:'partial',proof:{decision:'confirm'}}]),1)
  check(questionsFor({},2,[{feel:'weight',confidence:'partial',proof:{decision:'pass'}}]),2)
  const synthetic=[{engine:'collect',pattern:'sweep',proof:{decision:'confirm',issue:'building-without-arrangement'}}]
  const alt=questionsFor({},0,synthetic)
  assert.ok(values(alt).every(v=>v.startsWith('settle.')))
})
test('明确否决不借其他路线绕过，不足两个回答时不代答',()=>{
  const exclude=opts('workshop','switch','veto')
  const q=ask('开店经营',[],exclude)
  assert.ok(values(q).every(s=>!s.startsWith('workshop.')))
  for(const slot of [1,2]){
    const candidates=[...allowed[slot]].map(val=>({[slot===1?'world':'feel']:val,proof:{decision:'veto'}}))
    assert.equal(questionsFor({},slot,candidates.slice(1)),null)
    assert.equal(questionsFor({},slot,candidates),null)
    assert.equal(values(questionsFor({},slot,candidates.slice(2))).length,2)
  }
})
test('无副作用，不写入选项、原档案和调用方结果',async()=>{
  const record=Object.freeze({genre:'经营',play:Object.freeze(['管理'])})
  const list=Object.freeze(opts('workshop').map(o=>Object.freeze({...o,proof:Object.freeze(o.proof)})))
  const a=questionsFor(record,0,list),b=questionsFor(record,0,list)
  a.choices[0].text='改了';a.choices.pop()
  assert.deepEqual(b,questionsFor(record,0,list))
  const src=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(import|fetch|document|window|location|Storage|localStorage|sessionStorage|XMLHttpRequest|eval|random|Date|WebSocket)\b/)
})
test('逐条核对当前目录的所有缺项和待确认项，核验每种文本和按钮值',()=>{
  const {report,values}=census()
  assert.ok(report.records>0)
  for(const slot of [0,1,2]){
    const n=report.groups[slot]
    assert.equal(n.missing+n.confirm+n.optional+n.returnedNull,report.records)
    assert.deepEqual(values[slot],allowed[slot])
  }
  assert.ok(report.questionMax<=15&&report.reasonMax<=18&&report.labelMax<=7&&report.detailMax<=18)
})
test('全部玩法值与四世界三手感可创建、接受输入并重置',async()=>{
  const {starts}=await runtimes()
  assert.equal(starts,allowed[0].size*allowed[1].size*allowed[2].size)
})

