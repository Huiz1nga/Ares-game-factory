// Open synthetic controls. Hold world, controls, goal, seed, and mechanism constant across every finish.
import {writeFileSync} from 'node:fs'
import {paintRows} from './paint.mjs'
import {loadOne,loadPublic,options,must,root} from './plan.mjs'
import {mounted} from './clock.mjs'
import {tapProbe} from '../actions/drivers.mjs'
const {finishes}=await import(new URL('fusion/weave/appearance.mjs',root))
const api=await loadPublic()
const mod=await loadOne('production/forge/tactics/index.mjs')
const rows=Object.keys(finishes).sort().map((look,i)=>{
  const config={engine:'tactics',world:'alpine',feel:'flow',pattern:'sweep',tempo:'quick',look,...options}
  const r=mounted(api,mod.api.createScene,config,tapProbe,{cap:60})
  must(!r.drift.length,'clock drift')
  return {n:i+1,plan:{eligible:true,config},runtime:mod.hash,issues:[],artInput:{ticks:r.ticks,actual:r.actual}}
})
const start=performance.now()
paintRows(rows)
const stats={synthetic:true,rows:rows.length,ms:performance.now()-start,modules:api.modules,
  measured:rows.filter(r=>r.art?.lookOnly?.stable).length,
  edgeChanged:rows.filter(r=>r.art?.lookOnly?.pixels?.changed).length,
  geometryAndEdges:rows.filter(r=>r.art?.lookOnly?.geometryEffect).length}
console.log(JSON.stringify(stats))
if(process.argv[2]==='capture')writeFileSync(new URL('finishes.json',import.meta.url),JSON.stringify({stats,rows})+'\n',{flag:'wx'})
must(stats.measured===rows.length,'incomplete render')

