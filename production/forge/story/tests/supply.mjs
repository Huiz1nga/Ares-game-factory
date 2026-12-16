// 同一屏幕间隔下独立比较。这里的样本按等间距自行生成，和审计分母分开。
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {defaults,run} from './matrix.mjs'
const hash=x=>createHash('sha256').update(x).digest('hex')
const dt=1/60
const source=hash(await readFile(new URL('../index.mjs',import.meta.url)))
const keys=(side,action)=>({left:side===0,right:side===1,up:false,down:false,action})
const feeds=['action','left','right','alternate','balance','driver','trade']
function old(s){
  function value({delta:d}){
    const oil=s.stock.oil+d.oil,rope=s.stock.rope+d.rope
    if(Math.min(oil,rope)<0)return -999
    return s.score===s.target-2?Math.max(oil,rope):Math.min(oil,rope)
  }
  return Number(value(s.options[1])>value(s.options[0]))
}
function exercise(config,style){
  const scene=createScene(config),decide=makeDriver(config)
  for(let i=0;i<2*config.target;i++){
    const s=scene.snapshot()
    if(s.status!=='playing')break
    let side
    if(style==='action')side=null
    else if(s.phase==='reply')side=1
    else if(style==='left'||style==='right')side=Number(style==='right')
    else if(style==='alternate')side=s.score%2
    else if(style==='balance')side=old(s)
    else if(style==='trade'){
      // 独立的另一种走法。无透支时优先拿到更多补给，终点尽可能走未获折扣的那条线。
      const value=o=>{
        if(o.warning)return -999
        if(s.score===s.target-1)return Number(!o.aided)
        return Math.max(o.delta.oil,o.delta.rope)+Number(o.actor===s.memory?.actor)*.1
      }
      side=Number(value(s.options[1])>=value(s.options[0]))
    }
    else{
      const cmd=decide(s,i*32)
      side=cmd.left?0:cmd.right?1:s.selected
    }
    scene.step(dt,keys(side,true))
    for(let k=1;k<32;k++)scene.step(dt,{})
  }
  return scene.snapshot()
}
const controls=[]
for(const pattern of ['sweep','switch'])for(const feel of ['snap','flow','weight'])for(const target of [3,5,7]){
  controls.push(run({...defaults,pattern,feel,target}))
}
// 只读成品的公开输入，记录逐帧快照摘要，不改剪辑、脚本和共用引擎。
const sourcePath=new URL('../../../../studio/highlights/season4/timeline.json',import.meta.url)
const timeline=JSON.parse(await readFile(sourcePath,'utf8'))
const archive=[]
for(const [id,{sig,runs,firstTick,lastTick}] of Object.entries(timeline)){
  if(!sig.startsWith('story/'))continue
  const [engine,world,feel,pattern,difficulty,seed,target]=sig.split('/')
  const scene=createScene({engine,world,feel,pattern,difficulty,seed:+seed,target:+target})
  const states=[scene.snapshot()]
  for(const [mask,length] of runs)for(let k=0;k<length;k++){
    scene.step(dt,{left:!!(mask&1),right:!!(mask&2),up:!!(mask&4),down:!!(mask&8),action:!!(mask&16)})
    states.push(scene.snapshot())
  }
  archive.push({id,sig,firstTick,lastTick,steps:states.length-1,keys:hash(JSON.stringify(runs)),states:hash(JSON.stringify(states))})
}
assert.ok(archive.length)
const totals=Object.fromEntries(feeds.map(k=>[k,0]))
const sample=[]
const seeds=Array.from({length:18},(_,i)=>1+i*547)
for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7]){
  const row={difficulty,target,n:seeds.length}
  for(const feed of feeds){
    const results=seeds.map((seed,i)=>exercise({...defaults,pattern:'pulse',difficulty,target,seed,feel:['flow','weight','snap'][i%3]},feed))
    const wins=results.filter(s=>s.status==='won').length
    row[feed]=wins;totals[feed]+=wins
  }
  sample.push(row)
}
const result={source,internal:true,humanEvidence:false,seeds,pressInterval:32,nonSupply:hash(JSON.stringify(controls)),archive,
  n:seeds.length*9,totals,sample}
console.log(JSON.stringify({n:result.n,totals,archive,normal5:sample[4]}))
const path=name=>new URL('../evidence/'+name+'.json',import.meta.url)
if(process.argv.includes('--baseline')){
  await writeFile(path('supply-before'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
}else{
  const baseline=JSON.parse(await readFile(path('supply-before'),'utf8'))
  for(const key of ['seeds','n','pressInterval','nonSupply','archive'])assert.deepEqual(result[key],baseline[key])
  for(const feed of ['left','right','action'])assert.equal(totals[feed],0)
  assert.equal(totals.driver,result.n)
  assert.equal(totals.trade,result.n)
  if(process.argv.includes('--record'))await writeFile(path('supply-after'),JSON.stringify(result,null,2)+'\n')
  else assert.deepEqual(JSON.parse(await readFile(path('supply-after'),'utf8')),result)
}
