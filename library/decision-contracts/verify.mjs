// 只在 phase6/ 留存新增材料，封存的历史记录始终只读。
import assert from 'node:assert/strict'
import {checkAll} from './phase6/run.mjs'
import {replayStored} from './phase6/replay.mjs'

const options=process.argv.slice(2)
if(options.length&&!(options.length===1&&options[0]==='--record'))throw Error('用法 node verify.mjs [--record]')
const report=await checkAll({record:options[0]==='--record'})
const replay=await replayStored()
assert.deepEqual(replay,{pairs:report.pairs,tracks:report.tracks,frames:report.frames})
console.log({...replay,historicalPairs:report.archive.pairs,historicalFrames:report.archive.frames,
 sharedExamples:report.common.results.length,newFrames:report.newFrames,
 historicalPairings:report.archive.totals.paired,current:report.current})
