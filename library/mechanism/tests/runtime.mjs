// 只驱动本次实际返回的切片，按引擎公开测试控制器重放。零分静置作对照。
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {records} from '../../live-catalog.mjs'
import {mechanismsFor} from '../index.mjs'
import {games} from '../../../fusion/weave/components.mjs'

const keys=[...new Set(records.flatMap(r=>mechanismsFor(r).map(v=>v.engine+'.'+v.pattern)))].sort()
const cfg={world:'ink',feel:'flow',difficulty:'normal',target:3,seed:4286}
const data=[]
for(const key of keys){
  const [engine,pattern]=key.split('.')
  assert.ok(games[engine]?.variants[pattern])
  const config={engine,pattern,...cfg}
  const root=new URL('../../../production/forge/'+engine+'/',import.meta.url)
  const url=new URL('index.mjs',root)
  const {createScene}=await import(url)
  const h=await import(new URL('tests/replay.mjs',root))
  const scene=createScene(config)
  const initial=scene.snapshot()
  for(let i=0;i<180;i++)scene.step(1/60,{})
  const idle=scene.snapshot()
  assert.equal(idle.score,0)
  scene.reset()
  assert.deepEqual(scene.snapshot(),initial)
  const drive=h.makeDriver?.(config)??(engine==='survive'?h.steer(config):engine==='jump'?h.controls:
    engine==='traverse'?s=>h.route(s):s=>h.steer(s,config.feel))
  let f=initial,t=0
  const scores=[]
  const moves=new Set()
  while(f.status==='playing'&&t<7200){
    const input=drive(f,t++)
    for(const key of ['up','down','left','right','action'])if(input[key])moves.add(key)
    scene.step(1/60,input)
    const next=scene.snapshot()
    if(next.score!==f.score)scores.push(next.score)
    f=next
  }
  scene.reset()
  assert.deepEqual(initial,scene.snapshot())
  data.push({key,status:f.status,score:f.score,idle:idle.score,frames:t,scores,inputs:[...moves],hash:createHash('sha256').update(await readFile(url)).digest('hex')})
}
const report={synthetic:true,human:false,config:cfg,keys:data.length,won:data.filter(v=>v.status==='won').length,data}
console.log('routes',report.keys,'won',report.won,'lost',data.filter(v=>v.status!=='won'))
if(process.argv.includes('--write'))await writeFile(new URL('../runtime.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
assert.equal(report.keys,report.won)
