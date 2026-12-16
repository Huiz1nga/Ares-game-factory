
import {teamRun,cut,contest,comeback} from '../game/pass.js'
for(const lead of sports)test('连续四项与从高光接手 · '+lead,()=>{
 for(const scene of ['sunset','blue']){
   const r=teamRun({sport:lead,scene})
   assert.equal(r.sport,lead)
   assert.equal(r.team[0],lead)
   assert.deepEqual([...new Set(r.team)].sort(),['bike','board','ski','wing'])
   assert.equal(r.passed,36)
   assert(r.win&&r.t>=65&&r.t<=75&&r.marks===31)
   const replay=runReplay(r.cfg,r.log)
   assert.equal(replay.passed,36)
   assert.equal(replay.style,r.style)
   const idle=enter(r.cfg)
   while(!idle.done)step(idle)
   assert(!idle.win&&idle.passed===19)
   for(const tick of [80,2817,r.tick]){
      const c=cut(r,tick,'team'),a=comeback(c)
      assert.equal(a.index+3,c.end)
      assert.equal(a.tick,c.entry.at)
      assert.equal(c.opponent.score,3)
      assert.deepEqual(contest(c.entry),c)
      assert.throws(()=>contest({...c.entry,at:0}))
      assert.throws(()=>contest({...c.entry,log:[[1,124,0]]}))
   }
 }
})
