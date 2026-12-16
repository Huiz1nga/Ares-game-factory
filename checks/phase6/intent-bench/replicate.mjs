// Same public fixed-step probes for every applied scene. No input tailored to a task.
import {read,save,seal,sha,loc} from './common.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const obs=JSON.parse(read('observations.json'))
assert.equal(obs.seal,seal)
const commands={still:{},left:{left:true},right:{right:true},down:{down:true},action:{action:true},runJump:{right:true,action:true}}
const attrs='status score hint x y z platform landings jumps grounded gateIndex speed distance steering boost cursor selected station turn event phase visited'.split(' ')
const sample=s=>Object.fromEntries(attrs.filter(k=>k in s).map(k=>[k,typeof s[k]==='number'?Math.round(s[k]*1000)/1000:s[k]]))
const evidence=[]
for(const row of obs.items.filter(v=>v.actual)){
  const {config}=row.actual
  assert.match(config.engine,/^[a-z]+$/)
  const path='../../../production/forge/'+config.engine+'/index.mjs'
  const {createScene}=await import(pathToFileURL(loc(path)))
  const runs={}
  for(const [k,cmd] of Object.entries(commands)){
    const scene=createScene(config)
    const start=scene.snapshot()
    const trail=[{tick:0,...sample(start)}]
    for(let i=1;i<=120;i++){
      scene.step(1/60,{left:false,right:false,up:false,down:false,action:false,...cmd})
      if([12,30,45,60,90,120].includes(i)) trail.push({tick:i,...sample(scene.snapshot())})
    }
    scene.reset()
    assert.deepEqual(sample(scene.snapshot()),sample(start))
    runs[k]=trail
  }
  evidence.push({id:row.id,config,sceneHash:sha(read(path)),runs})
  console.log(row.id,config.engine,runs.runJump[0].hint,runs.runJump.map(t=>t.platform??t.z??t.speed??t.score).join(' '))
}
if(process.argv.includes('--check'))assert.deepEqual(evidence,JSON.parse(read('traces.json')))
else save('traces.json',evidence)
