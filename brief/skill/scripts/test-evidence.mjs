import test from 'node:test'
import assert from 'node:assert/strict'
import {checkEvidence} from './gate.mjs'
test('reject mislabeled HUD, missing observations, repeated evidence and unused input',()=>{
 const run={shots:[{text:'Three flowers',events:0},{text:'No water left',events:1},{text:'Day 2',events:2}]}
 const ok=[[1,'No water'],[2,'Day 2']]
 const verify=paths=>checkEvidence(['blocked','recovery'],paths,run)
 verify(ok)
 for(const paths of [[ok[0]],[ok[0],ok[0]],[[0,'Three flowers'],ok[1]],[[1,'Day 2'],ok[1]],[ok[0],[4,'Day 2']],[ok[0],[2,'']],[ok[0],['2','Day 2']],[ok[0],[2,'.*']]])assert.throws(()=>verify(paths))
})
