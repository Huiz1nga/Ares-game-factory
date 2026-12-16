import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {relayActions,relayChoice,relayEngine,relayGame,relayPatterns,isRelayPlan,loadRelay,relayPlayerSource,relayControls} from './index.mjs'
import {createScene} from '../index.mjs'
import {controlScheme,openingPrompt} from '../author/index.mjs'
const runtime=readFileSync(new URL('../../../../studio/forge/runtime.mjs',import.meta.url),'utf8')
function manual(pattern){
  const picks=['~relay.'+pattern,'~ink.base','~flow.standard']
  const config={engine:'relay',world:'ink',feel:'flow',pattern,difficulty:'normal',target:5,seed:137}
  return {coverage:'custom',status:'ready',selections:[relayChoice(0,picks[0]),{world:'ink'},{feel:'flow'}],
    options:{seed:137,target:5,difficulty:'normal',picks},config}
}
test('只开放精确自选键，未选择、其他槽位、缺省引擎、改编入口全部拒绝',()=>{
  assert.equal(relayEngine,'relay')
  assert.deepEqual(relayPatterns,['sweep','switch','pulse'])
  assert.deepEqual(relayActions.map(x=>x.code),['relay.sweep','relay.switch','relay.pulse'])
  for(const key of [undefined,null,false,'relay','~relay','~relay.sweep ','~relay.switch\n','~relay.pulse.more',
    '@relay','@relay.sweep','?relay.sweep','~Relay.sweep','~relay.constructor','~drive.sweep','relay.pulse',{},['~relay.sweep']])
    assert.equal(relayChoice(0,key),null)
  for(const item of relayActions){
    const key='~'+item.code
    for(const i of [1,2,'0',null])assert.equal(relayChoice(i,key),null)
    const s=relayChoice(0,key)
    assert.equal(s.mode,'custom')
    assert.equal(s.rule,'author-design')
    assert.equal(s.confidence,'manual')
    assert.equal(s.reason,relayGame.variants[item.pattern])
    assert.equal(s.proof,undefined)
    assert.equal(s.engine,relayEngine)
    assert.deepEqual(s.cues,[])
    s.cues.push('改动')
    assert.deepEqual(relayChoice(0,key).cues,[])
    assert.ok(Object.isFrozen(item)&&Object.isFrozen(relayControls[item.pattern]))
  }
})
test('复算后的自选才加载真实场景，错位、进阶或来源伪装均不加载',async()=>{
  assert.equal(loadRelay(null),null)
  for(const p of relayPatterns){
    const plan=manual(p)
    assert.equal((await loadRelay(plan)).createScene,createScene)
    for(const edit of [q=>q.options.picks[0]=null,q=>q.config.engine='jump',q=>q.config.target=3,
      q=>q.config.seed=0,q=>q.config.pattern='foo',q=>q.config.challenge='decision',q=>q.options.challenge='guest',
      q=>q.config.feel='weight',q=>q.status='blocked',q=>q.coverage='rule',q=>q.selections[0].mode='dossier',
      q=>q.selections[0].rule='automatic',q=>q.options.picks=[],q=>q.selections[0].key='@relay.'+p]){
      const altered=structuredClone(plan)
      edit(altered)
      assert.equal(isRelayPlan(altered),false)
      assert.equal(loadRelay(altered),null)
    }
  }
})
test('单文件播放器三分支可互换，重开后触点清空，起始快照及提示完全恢复',async()=>{
  assert.equal(relayPlayerSource(runtime,{engine:'drive'}),null)
  assert.throws(()=>relayPlayerSource(runtime,{engine:'relay',pattern:'unknown'}))
  assert.throws(()=>relayPlayerSource('',manual('pulse').config))
  const source=relayPlayerSource(runtime,manual('sweep').config)
  assert.throws(()=>relayPlayerSource(source,manual('pulse').config))
  const player=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
  for(const p of relayPatterns){
    const {config:c}=manual(p)
    assert.equal(source,relayPlayerSource(runtime,c))
    assert.deepEqual(player.controlScheme(c),controlScheme(c))
    const scene=createScene(c),g=player.createGestures(c),initial=scene.snapshot()
    const first=player.openingPrompt(c,initial)
    assert.ok(first)
    const pos=p==='pulse'?{x:480,y:300}:initial.platforms[initial.active][initial.start+initial.direction]
    assert.ok(g.tap(pos.x,pos.y,initial))
    scene.step(1/60,g.step(initial))
    assert.notDeepEqual(scene.snapshot(),initial)
    g.clear()
    scene.reset()
    assert.equal(g.pending(),false)
    assert.deepEqual(scene.snapshot(),initial)
    assert.deepEqual(player.openingPrompt(c,scene.snapshot()),openingPrompt(c,initial))
  }
})
