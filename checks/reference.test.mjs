import test from 'node:test'
import assert from 'node:assert/strict'
import {compile,games} from '../lab/reference.mjs'
import {createGame} from '../production/rules.mjs'
import {makePlan} from '../studio/model.mjs'
const pick=(id,tag,priority='must')=>({gameId:id,momentId:games.find(g=>g.id===id).moments.find(m=>m.tag===tag).id,priority})
const trio=[pick('E2','garden'),pick('F1','neon'),pick('BAL','chain')]
const proposal=(picks,text='我想玩一小局，目标 3 个。')=>makePlan({text,picks},games,compile)
test('three-source answer and independent ablations',()=>{
 const full=proposal(trio)
 assert.equal(full.playable,true)
 assert.equal(full.engine,'garden');assert.equal(full.params.palette,'neon');assert.equal(full.chain,true);assert.equal(full.params.target,3)
 assert.equal(proposal(trio.slice(1)).playable,false)
 assert.equal(proposal([trio[0],trio[2]]).params.palette,'dusk')
 assert.equal(!!proposal(trio.slice(0,2)).chain,false)
 const run=plan=>{const g=createGame(plan);for(const a of ['berry','pear','ship','pear','grape','grape','ship','ship'])g.input(a);return g.state}
 assert.equal(run(full).retries,2)
 assert.equal(run(proposal(trio.slice(0,2))).retries,1)
 assert.equal(proposal([...trio,pick('SKY','calm')]).playable,false)
 assert.equal(proposal([trio[0],trio[2],pick('F7','strict')]).playable,false)
 assert.equal(proposal([trio[0],{...trio[2],priority:'exclude'}]).chain,undefined)
})
test('guard unimplemented must-haves and incompatible interaction',()=>{
 for(const text of ['我想让你帮我设计','用声音接单，画面关掉也能玩','走格子不要提示，但每步提供最佳走法','只听声音玩选路','果园不要倒计时，也别自动交货'])assert.equal(proposal([],text).playable,false,text)
 assert.equal(proposal([],'果园配货，别自动交货').playable,true)
 assert.equal(proposal([],'走格子收集 3 个').playable,true)
})
test('all catalog entries offer a bounded scope',()=>{
 assert.equal(games.length,59)
 assert.equal(games.flatMap(g=>g.moments).length,57)
 for(const g of games)assert.ok(g.question&&g.url.startsWith('https://'),g.id)
})

test('strict verbal constraint always wins before mount',()=>{
 const p=proposal([trio[2]],'走格子收集，不能失误')
 assert.equal(p.playable,false)
 assert.ok(p.conflicts.length>0)
})