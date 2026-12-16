import assert from 'node:assert/strict'
import {extra,worlds,patterns,config,setup,center} from './scenes.mjs'
import {writeFileSync} from 'node:fs'

const rows=[]
let configurations=0,actions=0
for(const engine of extra)for(const pattern of patterns){
  const row={engine,pattern,configs:0,taps:0,slowestFrame:0,minOptions:Infinity,maxOptions:0}
  for(const world of worlds)for(const difficulty of ['easy','normal','hard'])
    for(const feel of ['flow','snap','weight'])for(const target of [3,5,7]){
      const cfg=config(engine,pattern,{world,difficulty,feel,target,seed:1+(configurations*571)%9999})
      const {g,a}=setup(cfg),s=g.snapshot()
      const label=JSON.stringify(cfg)
      const choices=engine==='settle'?s.cells.filter(c=>c.kind==='empty').map(c=>c.id):
        engine==='logic'?s.previews.filter(m=>m.block===null).map(m=>m.to):[0,1]
      assert.ok(choices.length>0,label)
      row.minOptions=Math.min(row.minOptions,choices.length)
      row.maxOptions=Math.max(row.maxOptions,choices.length)
      function click(pt){
        assert.equal(a.pending(),false)
        assert.equal(a.tap(...pt,g.snapshot()),true,label)
        assert.equal(a.pending(),true)
        const keys=[]
        for(let i=0;i<36;i++){
          const before=g.snapshot(),input=a.step(before)
          if(input){
            assert.deepEqual(Object.values(input),[true])
            if(input.action)assert.ok(!before.move&&!before.pending)
            keys.push(Object.keys(input)[0])
            row.slowestFrame=Math.max(row.slowestFrame,i)
          }
          g.step(1/60,input||{})
        }
        assert.equal(a.pending(),false)
        assert.ok(keys.length&&keys.filter(k=>k==='action').length<=1,label)
        actions++;row.taps++
        return g.snapshot()
      }
      const i=choices[configurations%choices.length]
      const first=click(center(cfg,s,i))
      if(engine==='settle'){
        assert.equal(first.cursor,i);assert.equal(first.mode,'choose')
        assert.deepEqual(first.tiles,s.tiles)
        const j=(row.configs+1)%3
        const second=click([814,252+j*81])
        assert.equal(second.mode,'map');assert.equal(second.placed,1)
        assert.equal(second.tiles[i],s.options[j])
        assert.equal(second.money,s.money-s.costs[s.options[j]])
      }else if(engine==='logic'){
        assert.equal(first.turn,1);assert.equal(first.player,i);assert.equal(first.presses,1)
        const undo=click([472,508])
        assert.equal(undo.turn,0);assert.equal(undo.player,s.player);assert.equal(undo.rewinds,1)
        assert.deepEqual(undo.boxes,s.boxes)
      }else{
        // Compare both explicit options on independent runs, no automated travel.
        g.reset()
        const second=click(center(cfg,s,1-i))
        for(const [v,j] of [[first,i],[second,1-i]]){
          assert.equal(v.phase,'run');assert.equal(v.event,'depart')
          assert.equal(v.jumps,0);assert.equal(v.x,s.x);assert.equal(v.score,0)
          if(pattern==='switch')assert.ok(v.active.some(p=>p.id===s.options[j].id))
          else assert.equal(v.mission.decision,s.options[j].kind)
        }
      }
      configurations++;row.configs++
    }
  rows.push(row)
}
assert.equal(configurations,972)
assert.equal(actions,1944)
const summary={configurations,actions,rows}
console.log(JSON.stringify(summary,null,2))
if(process.argv.includes('--save'))writeFileSync(new URL('../evidence/extra-matrix.json',import.meta.url),
  JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
