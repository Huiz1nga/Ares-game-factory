import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../src/rules.js'
import {validate,defaults} from '../src/config.js'
const drive=(delay=0,cfg={},steer=()=>0)=>{
 const r=new Run(cfg)
 for(let i=0;i<delay+1800&&!r.finished;i++)r.advance({gas:i>=delay,steer:steer(i)})
 return r
}
test('no automatic score or contact at spawn over two complete traffic cycles',()=>{
 const r=new Run()
 for(let i=0;i<4200;i++)r.advance()
 assert.equal(r.score,0);assert.equal(r.count,0);assert.equal(r.crash,undefined)
 assert.equal(r.hits.length,0)
 assert.equal(r.hero.b.getPosition().y,78)
})
test('chain propagates, cars rotate and damage records are local',()=>{
 const r=drive()
 assert.equal(r.finished,true);assert.ok(r.count>=4);assert.ok(r.score>0)
 for(const kind of ['正碰','侧撞','传递','擦碰','滚桶'])assert.ok(r.hits.some(h=>h.type===kind))
 assert.ok(r.cars.some(m=>m.flow&&m.damage.length&&Math.abs(m.b.getAngle())>1.8))
 assert.ok(r.cars.some(m=>m.tipped))
 assert.ok(r.cars[0].damage.length)
})
test('wait and change speed or line, reset is deterministic',()=>{
 const now=drive(),late=drive(410),slow=drive(0,{acceleration:8}),off=drive(0,{},i=>i>105&&i<264?1:0)
 assert.ok(late.count<defaults.goal)
 assert.ok(off.finished&&off.score===0)
 assert.notEqual(now.count,slow.count)
 assert.notEqual(now.score,late.score)
 assert.deepEqual(now.hits,drive().hits)
 const fresh=new Run()
 assert.equal(fresh.tape.length,1);assert.equal(fresh.score,0);assert.equal(fresh.hits.length,0)
 assert.ok(fresh.cars.every(c=>c.damage.length===0))
})
test('history holds this run only and is unaffected by rewind',()=>{
 const r=drive(320),result=JSON.stringify(r.tape.at(-1))
 const early=r.sample(r.crash-.6)
 assert.equal(early.count,0);assert.equal(early.cars[0].d,0)
 const end=r.sample(r.t)
 assert.equal(end.count,r.count);assert.equal(end.score,r.score)
 assert.equal(end.cars[0].d,r.hero.damage.length)
 assert.equal(JSON.stringify(end),result);assert.ok(r.tape.length<=368)
})
test('release drift, brake and reverse, keep driving in free mode',()=>{
 const r=new Run();r.free=true
 for(let i=0;i<180;i++)r.advance({gas:true})
 for(let i=0;i<19;i++)r.advance({steer:-1,drift:true})
 assert.ok(r.skid&&r.hero.b.getAngle()<0)
 for(let i=0;i<350;i++)r.advance({brake:true})
 assert.ok(r.hero.b.getLinearVelocity().y>0)
 for(let i=0;i<900;i++)r.advance({gas:true})
 assert.equal(r.score,0);assert.ok(!r.finished)
})
test('allowed values and defaults',()=>{
 assert.deepEqual(validate({goal:200,acceleration:NaN,trafficSpeed:'12',key:'bad'}),defaults)
 assert.deepEqual(validate({goal:5}),{...defaults,goal:5})
})
