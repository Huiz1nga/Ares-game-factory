// From project root: node checks/phase6/turn22/verify.mjs
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {factory,apply,buttons} from '../../phase5c/playback.mjs'
import {compact,plan,readRecipe} from '../../../studio/forge/all.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import * as api from './compare.mjs'

const file=name=>new URL(name,import.meta.url)
const read=async name=>JSON.parse(await readFile(file(name),'utf8'))
const kit=batonKit()
const {compare}=api
assert.deepEqual(Object.keys(api),['compare'])
// A fresh module with no access to the test, catalogue or compare.mjs globals.
const url='data:text/javascript;base64,'+Buffer.from('export '+compare.toString()).toString('base64')
const isolated=(await import(url)).compare
function freeze(o){
  if(o&&typeof o==='object'){
    Object.values(o).forEach(freeze)
    Object.freeze(o)
  }
  return o
}
function check(c,a,b){
  const args=freeze(JSON.parse(JSON.stringify([c,a,b])))
  const message=compare(...args)
  assert.deepEqual(isolated(...args),message)
  if(message!==null){
    assert.deepEqual(Object.keys(message).sort(),['detail','headline'])
    assert.ok(message.headline.length>0&&message.detail.length>0)
  }
  return message
}
const expand=runs=>runs.flatMap(([m,n])=>Array(n).fill(m))
const sum=runs=>runs.reduce((s,[,n])=>s+n,0)
const distance=s=>Math.hypot(s.x-s.next.goal.x,s.z-s.next.goal.z)
const snap=(scene,runs)=>{apply(scene,runs);return scene.snapshot()}
const summary=s=>({tick:s.tick,status:s.status,score:s.score,visited:s.visited,dashes:s.dashes,
  fuel:s.fuel,spent:s.spent,travel:s.travel,x:s.x,z:s.z,branches:s.branches,distance:distance(s)})

async function exercise(name){
  const {recipe,lead,clip,alternative,fork}=await read(name+'.json')
  const p=plan(recipe.ids,recipe.options)
  assert.equal(p.status,'ready')
  assert.equal(new Set(recipe.ids).size,3)
  assert.deepEqual(p.tentative,[])
  assert.deepEqual(compact(p),recipe)
  const {config:c}=readRecipe(recipe)
  assert.equal(c.engine,'traverse')
  assert.deepEqual(c,p.config)
  const make=await factory(c),run=r=>snap(make(c),r)
  const n=sum(clip)
  assert.ok(n>=180&&n<=360&&sum(alternative)===n)
  for(const seq of [lead,clip,alternative,[...lead,...clip],[...lead,...alternative]]){
    assert.ok(kit.valid(seq)>0)
    assert.equal(kit.valid(seq),sum(seq))
  }
  const left=expand(clip),right=expand(alternative)
  const changed=left.flatMap((m,i)=>m===right[i]?[]:[i])
  assert.equal(changed[0],fork)
  assert.ok(fork>=60&&fork<=150&&changed.length===changed.at(-1)-fork+1)
  assert.equal(new Set(changed.map(i=>left[i]+','+right[i])).size,1)
  const prefix=kit.seal(make,c,lead,54)
  assert.ok(prefix)
  const sceneA=kit.open(make,c,prefix).scene,sceneB=kit.open(make,c,prefix).scene
  const start=sceneA.snapshot()
  assert.ok(start.travel>0)
  for(let i=0;i<fork;i++){
    sceneA.step(1/60,buttons(left[i]))
    sceneB.step(1/60,buttons(right[i]))
    assert.deepEqual(sceneA.snapshot(),sceneB.snapshot())
  }
  const shared=sceneA.snapshot()
  assert.equal(shared.tick,sum(lead)+fork)
  assert.equal(check(c,shared,sceneB.snapshot()),null)
  const cut=kit.seal(make,c,kit.pack([...expand(lead),...left.slice(0,fork)],sum(lead)+fork),54)
  assert.ok(cut)
  assert.deepEqual(kit.open(make,c,cut).s,shared)
  const endpoints=[left,right].map((mask,i)=>{
    const scene=kit.open(make,c,cut).scene
    const tail=kit.pack(mask.slice(fork),n-fork)
    const end=snap(scene,tail)
    const original=[...lead,...(i?alternative:clip)]
    assert.deepEqual(run(original),end)
    assert.deepEqual(snap(i?sceneB:sceneA,tail),end)
    assert.equal(end.tick,sum(original))
    assert.equal(end.status,'playing')
    assert.equal(check(c,end,run(original)),null)
    scene.reset()
    assert.deepEqual(snap(scene,original),end)
    assert.equal(snap(scene,[[0,54]]).score,end.score)
    return end
  })
  const [a,b]=endpoints
  const forward=check(c,a,b),reverse=check(c,b,a)
  assert.ok(forward&&reverse)
  assert.deepEqual(check(c,{...a,hint:'补给成功'},{...b,hint:'无关提示'}),forward)
  for(const invalid of [null,{},shared,run([...lead,...alternative,[0,1]]),
    {...b,visited:b.visited+1},{...b,fuel:null},{...b,next:null},{...b,target:7},
    {...b,spent:-1},{...b,status:'won'},run([[0,b.tick-2]])]){
    assert.equal(check(c,a,invalid),null)
    assert.equal(check(c,invalid,a),null)
  }
  assert.equal(check({...c,engine:'fly'},a,b),null)
  const evidence={config:c,fork,cut:cut.end,clipSteps:n,changed:changed.length,
    shared:summary(shared),original:summary(a),trial:summary(b),forward,reverse}
  return {evidence,c,make,run,lead,clip,alternative,a,b}
}

const snow=await exercise('example'),sand=await exercise('alternate')
const evidence={snow:snow.evidence,sand:sand.evidence}
{
  const {a,b,c,lead,clip,alternative,run,make,evidence:e}=snow
  assert.equal(c.pattern,'pulse')
  assert.equal(e.changed,90)
  assert.equal(a.score,1)
  assert.equal(b.score,1)
  assert.deepEqual([a.branches[1],b.branches[1]],['near','spring'])
  assert.deepEqual([a.springs[1],b.springs[1]],[false,true])
  assert.equal(a.spent,b.spent)
  assert.equal(a.travel,b.travel)
  assert.ok(distance(b)>distance(a)&&b.fuel>a.fuel)
  assert.deepEqual(e.forward,{headline:'蓝泉补给比原片多 1 次',detail:'耗油相同，余油 64（原片 41），离下一盏灯远了约 2.7 米。'})
  assert.deepEqual(e.reverse,{headline:'蓝泉补给比原片少 1 次',detail:'耗油相同，余油 41（原片 64），离下一盏灯近了约 2.7 米。'})
  const via=n=>run([...lead,...clip.slice(0,2),[6,n],[4,212-n]])
  const miss=via(50)
  assert.equal(miss.branches[1],'spring')
  assert.equal(miss.visited,0)
  e.miss={state:summary(miss),comparison:check(c,a,miss)}
  assert.match(e.miss.comparison.detail,/两边都没在这里补油/)
  assert.doesNotMatch(e.miss.comparison.headline,/补给/)
  const another=snap(make({...c,seed:43}),[...lead,...clip])
  assert.equal(another.score,a.score)
  assert.equal(check(c,a,another),null)
  for(let n=75;n<=105;n++){
    const trial=via(n)
    assert.ok(trial.visited===1&&trial.fuel>a.fuel&&distance(trial)>distance(a))
    assert.match(check(c,a,trial).headline,/补给比原片多/)
  }
  // Compare only simultaneous endpoints. Pad the earlier finish with stationary steps.
  const laterA=run([...lead,...clip,[0,54],[4,145],[0,103]])
  const laterB=run([...lead,...alternative,[0,54],[5,170],[4,24],[0,54]])
  assert.equal(laterA.tick,laterB.tick)
  e.rejoin=[summary(laterA),summary(laterB)]
  assert.deepEqual(e.rejoin.map(s=>s.score),[2,2])
  assert.ok(e.rejoin[1].travel>e.rejoin[0].travel)
  e.rejoinComparison=check(c,laterA,laterB)
  assert.ok(laterB.spent>laterA.spent&&laterB.fuel>laterA.fuel)
  assert.match(e.rejoinComparison.detail,/累计耗油多/)
}
{
  const {a,b,c,run,lead,clip,alternative,evidence:e}=sand
  assert.equal(c.pattern,'switch')
  assert.equal(e.changed,12)
  assert.deepEqual(expand(clip),expand(alternative).map(m=>m&15))
  assert.deepEqual([a.dashes,b.dashes,a.score,b.score],[0,1,0,1])
  assert.ok(b.spent>a.spent&&b.fuel<a.fuel)
  assert.ok(Math.abs((b.spent-a.spent)-(a.fuel-b.fuel)-4)<1e-6)
  assert.deepEqual(e.forward,{headline:'比原片多点亮 1 盏灯',detail:'冲刺多 1 次，累计耗油多约 5.6，余油 48（原片 49）。'})
  assert.deepEqual(e.reverse,{headline:'比原片少点亮 1 盏灯',detail:'冲刺少 1 次，累计耗油少约 5.6，余油 49（原片 48）。'})
  for(let n=65;n<=95;n++){
    const trial=run([...lead,[4,n],[20,12],[4,114-n],[6,110],[0,60]])
    assert.ok(trial.score===1&&trial.spent>a.spent&&trial.fuel<a.fuel)
  }
  e.rejoin=summary(run([...lead,...clip,[4,40],[0,54]]))
  assert.equal(e.rejoin.score,1)
}
// Separate negative control on a third route. Nothing in the hint is read.
{
  const c={...snow.c,pattern:'sweep'},make=await factory(c)
  const from=r=>snap(make(c),r)
  const exhausted=from(Array.from({length:12},(_,i)=>[i%2?1:2,120]))
  assert.equal(exhausted.status,'lost')
  const resting=from([[0,exhausted.tick]])
  assert.equal(check(c,resting,exhausted).headline,'这次灯油耗尽')
  assert.equal(check(c,exhausted,resting).headline,'原片灯油耗尽')
  assert.equal(check(c,resting,from([[4,1],[0,exhausted.tick-1]])),null)
}
if(process.argv.includes('--write'))await writeFile(file('evidence.json'),JSON.stringify(evidence,null,2)+'\n')
else assert.deepEqual(await read('evidence.json'),evidence)
for(const e of Object.values(evidence))console.log(e.config.pattern,e.clipSteps,e.fork,e.forward,e.reverse)
console.log('OK · 同步回放、换手、重开、正反向、空对照、序列化、错配与补救')

