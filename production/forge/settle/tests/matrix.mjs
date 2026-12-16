// 只用公开接口。去掉方向/确认保留同一局的原始操作时序，模拟到真实超时。
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

export const cfg={engine:'settle',world:'ink',difficulty:'normal',feel:'flow',pattern:'sweep',seed:73,target:5}
const dt=1/60
const worlds=['ink','dusk','alpine','neon'],patterns=['sweep','switch','pulse']
export function replay(config,alternate=false){
  const scene=createScene(config),driver=makeDriver(config,alternate),trace=[],events=[]
  const initial=scene.snapshot()
  let f=initial
  for(let tick=0;tick<initial.seconds*60+2&&f.status==='playing';tick++){
    const keys=driver(f,tick)
    trace.push(keys)
    scene.step(dt,keys)
    const g=scene.snapshot()
    if(g.serial!==f.serial&&['place','remove','replace'].includes(g.event)){
      assert.ok(f.preview?.legal&&f.preview.changed)
      const p=f.preview
      assert.equal(g.money,f.money-p.cost)
      assert.equal(g.money,g.funds-g.tiles.reduce((cost,t)=>cost+g.costs[t],0))
      assert.ok(g.money>=0)
      assert.equal(g.score,p.score)
      assert.equal(g.value-f.value,p.delta)
      assert.equal(g.population-f.population,p.people)
      assert.equal(g.output,p.output)
      assert.deepEqual(p.affected,g.last.affected)
      events.push({tick,id:g.cursor,kind:g.last.after,score:g.score,population:g.population,money:g.money})
    }
    f=g
  }
  assert.equal(f.status,'won',JSON.stringify({config,alternate,events}))
  assert.equal(f.score,config.target)
  assert.ok(f.placed>=3)
  scene.step(dt,{action:true})
  assert.deepEqual(scene.snapshot(),f)
  scene.reset()
  assert.deepEqual(scene.snapshot(),initial)
  return {f,initial,trace,events}
}

export function matrix(){
  const report={configs:0,wins:0,previews:0,controls:{idle:0,held:0,confirmOnly:0,noDirection:0,noAction:0},routes:{}}
  for(const pattern of patterns){
    const row=report.routes[pattern]={wins:0,minPlaced:99,maxPlaced:0,slowest:0}
    for(const feel of ['snap','flow','weight'])for(const difficulty of ['easy','normal','hard'])
    for(const seed of [1,73,9999])for(const target of [3,5,7]){
      const config={...cfg,pattern,feel,difficulty,seed,target}
      const {f,trace,initial,events}=replay(config)
      report.previews+=events.length
      row.minPlaced=Math.min(row.minPlaced,f.placed)
      row.maxPlaced=Math.max(row.maxPlaced,f.placed)
      row.slowest=Math.max(row.slowest,+f.time.toFixed(3))
      if(feel==='flow'&&difficulty==='normal'&&seed===73&&target===5)row.example=events
      for(const world of worlds){
        const sim=createScene({...config,world})
        report.configs++
        for(const input of trace)sim.step(dt,input)
        assert.deepEqual(sim.snapshot(),{...f,world})
        row.wins++;report.wins++
      }
      const none={},hold={action:true}
      for(const [key,keys] of Object.entries({
        idle:()=>none,held:()=>hold,confirmOnly:i=>i%8===0?hold:none,
        noDirection:i=>trace[i]?.action?hold:none,
        noAction:i=>trace[i]?{...trace[i],action:false}:none
      })){
        const scene=createScene(config)
        for(let i=0;i<=initial.seconds*60;i++)scene.step(dt,keys(i))
        const end=scene.snapshot()
        assert.equal(end.status,'lost',key)
        assert.equal(end.score,0,key)
        assert.equal(end.population,0,key)
        scene.reset()
        assert.deepEqual(scene.snapshot(),initial)
        report.controls[key]++
      }
    }
  }
  return report
}
export function layouts(){
  const report={seedsPerDifficulty:9999,boards:0,wins:0,different:0,terrain:{}}
  for(const difficulty of ['easy','normal','hard']){
    const terrain=new Map()
    for(let seed=1;seed<=report.seedsPerDifficulty;seed++){
      const f=createScene({...cfg,seed,difficulty}).snapshot()
      const key=f.tiles.map(t=>t==='rock'?'#':'.').join('')
      if(!terrain.has(key))terrain.set(key,seed)
    }
    report.boards+=terrain.size
    const data=report.terrain[difficulty]={count:terrain.size,different:{}}
    for(const pattern of patterns){
      let distinct=0
      for(const seed of terrain.values()){
        const config={...cfg,seed,pattern,difficulty,feel:'weight',target:7}
        const a=replay(config),b=replay(config,true)
        if(a.f.tiles.join()!==b.f.tiles.join())distinct++
        report.wins+=2
      }
      data.different[pattern]=distinct
      report.different+=distinct
    }
  }
  return report
}
if(process.argv.includes('--record')&&process.argv[1].endsWith('matrix.mjs')){
  const dir=new URL('../evidence/',import.meta.url)
  await mkdir(dir,{recursive:true})
  const source=createHash('sha256').update(await readFile(new URL('../index.mjs',import.meta.url))).digest('hex')
  const result={synthetic:true,human:false,source,matrix:matrix(),layouts:layouts()}
  await writeFile(new URL('matrix.json',dir),JSON.stringify(result,null,2)+'\n')
  console.log(JSON.stringify(result))
}
