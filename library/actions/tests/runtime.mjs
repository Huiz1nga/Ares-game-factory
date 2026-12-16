// 以公开控制器逐个验证目标局，跳过不产生动作候选的旧档案与集成层。
import {writeFile,readFile} from 'node:fs/promises'
import {transfers} from '../routes.mjs'
import {games} from '../../../fusion/weave/components.mjs'
import {sha} from '../build.mjs'
import assert from 'node:assert/strict'
const data=[]
for(const [key,{engine,pattern,change}] of Object.entries(transfers)){
  assert.ok(games[engine]?.variants?.[pattern],key)
  const prefix=new URL('../../../production/forge/'+engine+'/',import.meta.url)
  const sceneFile=new URL('index.mjs',prefix)
  const {createScene}=await import(sceneFile)
  const h=await import(new URL(engine==='drive'?'tests/driver.mjs':'tests/replay.mjs',prefix))
  const config={engine,pattern,world:'ink',feel:'flow',difficulty:'normal',seed:6721,target:3}
  const scene=createScene(config),initial=scene.snapshot()
  const scoreSteps=[]
  let f=initial
  if(engine==='drive'){
    const r=h.run(scene,config)
    f=r.state;scoreSteps.push(...r.scores)
  }else{
    const driver=h.makeDriver?.(config)??(engine==='survive'?h.steer(config):engine==='jump'?h.controls:
      engine==='traverse'?s=>h.route(s):s=>h.steer(s,config.feel))
    for(let t=0;t<7200&&f.status==='playing';t++){
      const k=driver(f,t)
      scene.step(1/60,k)
      const next=scene.snapshot()
      if(next.score!==f.score)scoreSteps.push(next.score)
      f=next
    }
  }
  scene.reset()
  assert.deepEqual(scene.snapshot(),initial)
  data.push({key,change,status:f.status,scoreSteps,scene:sha(await readFile(sceneFile))})
}
const report={config:'ink flow normal 6721 target=3',synthetic:true,human:false,routes:data.length,won:data.filter(x=>x.status==='won').length,data}
console.log(report.routes,report.won,data.filter(x=>x.status!=='won').map(x=>x.key))
if(process.argv.includes('--write'))await writeFile(new URL('../runtime.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
