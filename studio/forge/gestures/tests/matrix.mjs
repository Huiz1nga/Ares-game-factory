import assert from 'node:assert/strict'
import {names,worlds,patterns,config,cell,center,setup,frames} from './scenes.mjs'

let configurations=0,storyEnds=0
const results=[]
for(const engine of names){
  let count=0,actions=0,slowestFrame=0,maxDirections=0
  for(const pattern of patterns)for(const world of worlds)
    for(const difficulty of ['hard','normal','easy'])for(const feel of ['flow','snap','weight'])
      for(const target of [3,5,7]){
        const cfg=config(engine,pattern,{world,difficulty,feel,target,seed:1+configurations*17%9999})
        const {g,a}=setup(cfg)
        for(const again of [false,true]){
          // Let rent arrive before a second upgrade, as a player would.
          if(again&&engine==='idle'&&pattern!=='pulse')frames(g,null,195)
          const before=g.snapshot(),i=cell(cfg,before,again)
          const description=JSON.stringify({cfg,again,i})
          assert.equal(a.tap(...center(cfg,before,i),before),true,description)
          let confirms=0,arrows=0
          for(let tick=0;tick<42;tick++){
            const s=g.snapshot(),input=a.step(s)
            if(input){
              const [k]=Object.keys(input)
              assert.equal(Object.keys(input).length,1)
              assert.equal(input[k],true)
              if(k==='action'){
                const actual=s.cursor??s.selected
                const expected=engine==='circuit'&&pattern==='pulse'?s.cols+i%s.cols:i
                assert.equal(actual,expected,description)
                assert.ok(!s.move&&!s.settling&&!s.animating)
                slowestFrame=Math.max(slowestFrame,tick)
                confirms++
              }else{
                assert.ok(['up','down','left','right'].includes(k));arrows++
              }
            }
            g.step(1/60,input||{})
          }
          maxDirections=Math.max(maxDirections,arrows)
          assert.equal(confirms,1,description)
          const after=g.snapshot()
          if(engine==='merge')assert.deepEqual(after.selection,again?[]:[i],description)
          else assert.equal(after.serial??after.turn,again?2:1,description)
          if(engine==='story'){
            assert.equal(after.phase,!again?'reply':after.status==='playing'?'choice':'end',description)
            if(after.phase==='end')storyEnds++
          }
          if(engine==='tactics')assert.equal(after.last.cell,i,description)
          actions++
        }
        configurations++;count++
      }
  results.push({engine,count,actions,slowestFrame,maxDirections})
}
assert.equal(configurations,2592)
console.log(JSON.stringify({configurations,storyEnds,results},null,2))
