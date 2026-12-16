
test('用自定赛制看示范和接手后，速度、光照、门宽、出发装备都不退回默认值',()=>{
 for(const sport of sports)for(const scene of ['sunset','blue'])for(const [speed,gateWidth] of [[12,6],[18,13],[28,7],[36,16]]){
   const input=configure({course:'tour',sport,speed,gateWidth,scene,target:9})
   const run=teamRun(input)
   assert.deepEqual(run.cfg,input)
   assert(run.win&&run.tick<12000)
   for(const tick of [30,Math.floor(run.tick*.6),run.tick]){
     const v=cut(run,tick,'team')
     assert.deepEqual(v.entry.cfg,input)
     assert.deepEqual(comeback(v).cfg,input)
   }
 }
})
