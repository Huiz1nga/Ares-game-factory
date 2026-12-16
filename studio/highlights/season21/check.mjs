// 在本目录内串行复验。默认核对产物、生产接手、分路和判题，--full 再起独立无头浏览器。
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {read} from './choreography.mjs'
import {moments} from './moments.mjs'
import {moments as registered} from '../moments.mjs'
const dir=fileURLToPath(new URL('./',import.meta.url))
const full=process.argv.includes('--full')
const run=(name,...flags)=>execFileSync(process.execPath,[name+'.mjs',...flags],{cwd:dir,stdio:'inherit',windowsHide:true})
if(full)run('verify')
else run('verify','--state-only')
const wired=process.argv.includes('--registered')?['--registered']:[]
run('episode',...wired)
run('branch-check',...wired)
if(!wired.length)run('integration')
for(const name of ['pad','first-try','alignment','thumbs'])run(name)
for(const [id,entry] of moments)if(wired.length||registered.has(id))assert.deepEqual(registered.get(id),entry)
const trials=read('first-try.json').rows
for(const r of trials){
  assert.equal(r.attempts,61)
  assert.equal(r.passed+r.failed.length,r.attempts)
  assert.equal(r.idle.success,null)
  assert.ok(r.win.success&&r.counter.miss)
}
const normal=read('hands.json'),grouped=read('grouped.json')
assert.deepEqual([normal.stepsPerPaint,grouped.stepsPerPaint],[1,3])
assert.equal(normal.rows.length,6)
assert.equal(grouped.rows.length,6)
const differences=[]
for(const [i,row] of normal.rows.entries()){
  const alternate=grouped.rows[i]
  assert.deepEqual([alternate.id,alternate.input,alternate.start],[row.id,row.input,row.start])
  assert.equal(row.noInput.nodeHash,trials.find(x=>x.id===row.id).idle.endHash)
  for(const [j,a] of [...row.outputs,row.noInput].entries()){
    const b=[...alternate.outputs,alternate.noInput][j]
    assert.deepEqual(a.delta,{pixels:0,max:0,total:0})
    assert.equal(a.frame,a.direct)
    assert.deepEqual([a.hash,a.nodeHash,a.direct,a.goal,a.tick,a.score],[b.hash,b.nodeHash,b.direct,b.goal,b.tick,b.score])
    if(b.delta.pixels)differences.push([row.id,row.input,b.cut,b.tick,b.delta.pixels])
  }
}
if(differences.length)console.warn('单列的三步合绘像素差异，状态与判题均一致',differences)
if(full)run('hands','--grouped')
if(full)for(const name of ['panel','board','contrast','hands','editor','loop','cadence','preview-check'])run(name)
console.log('完成第二十一季复验',read('acceptance.json').frames,'帧，模拟输入，不计真人验证')
