// Purely synthetic. Do not combine these checks with real-source counts.
import {existsSync,readFileSync} from 'node:fs'
import {challenge,count} from '../challenge.mjs'
import {pairs} from '../pairs.mjs'
import {exercise} from './contexts.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

const root=path=>new URL('../../../../'+path,import.meta.url)
const prior=root('.local/zh-challenge/copies/6b96ce25edda37a3/')
const candidate=root(process.argv.includes('--stage')?'.local/zh-challenge/n/':'library/store-zh/')

async function check(dir){
  const {sourceMarks}=await import(new URL('extract.mjs',dir))
  const rules=await import(new URL('rules.mjs',dir))
  const cases=challenge(sourceMarks,rules)
  const matrix=pairs(sourceMarks)
  const added=exercise(sourceMarks)
  const contrasts=JSON.parse(readFileSync(new URL('../SECOND.json',import.meta.url),'utf8')).contrasts
    .map(({name,limited,full,suffix})=>[name,...[limited,full].map(prefix=>sourceMarks(prefix+suffix).find(m=>m.name===name)?.strength||0)])
  const pairsByKind=kind=>count(matrix.trials.filter(t=>t.kind===kind),t=>t.level)
  const misses=matrix.trials.filter(t=>t.kind==='negative'?t.level>0:t.level!==2)
  return {single:cases.summary,paired:{positive:pairsByKind('positive'),negative:pairsByKind('negative'),
    failed:misses.length,skipped:matrix.summary.skipped,byFrame:matrix.summary.byFrame},
    newContexts:{cases:added.length,misses:added.filter(x=>x.failures.length).map(x=>[x.label,x.failures])},contrasts}
}

export async function verify(){
  const after=await check(candidate)
  assert.equal(after.single.byResult.suppressed,after.single.negative)
  assert.equal(after.single.byResult.retained,after.single.positive)
  assert.equal(after.single.byResult.outside,after.single.total-after.single.positive-after.single.negative)
  assert.deepEqual(after.single.uncovered,[])
  assert.equal(after.paired.failed,0)
  assert.deepEqual(after.paired.skipped,[])
  assert.deepEqual(after.newContexts.misses,[])
  for(const [name,limited,full] of after.contrasts)assert.deepEqual([limited,full],[1,2],name)
  return after
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const before=existsSync(prior)?await check(prior):null
  console.log(JSON.stringify({before,after:await verify()},null,2))
}
