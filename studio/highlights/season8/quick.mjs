// 无浏览器快检。既可在登记前独立验收，也能在主站登记后用 --registered 查回流和配方。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {read,base,digest,hash,decode,expand} from './choreography.mjs'
import {bundle} from './package.mjs'
import {clips} from './manifest.mjs'
import {takeOver} from '../takeover.mjs'
import {knownClip,clipFile} from '../series.mjs'
import {lookup,href,toPath,fromParams} from '../model.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {decorate} from '../../forge/finish.mjs'
const rows=await bundle(),timelines=read('./timeline.json'),origins=read('./origins.json'),choices=read('./choices.json')
const acceptance=read('./acceptance.json'),local=read('./local.json'),imports=read('./imports.json')
const ready=process.argv.includes('--registered')
assert.deepEqual(rows,clips)
for(const [i,c] of rows.entries()){
  const {id,config,recipe}=c,registered=knownClip(id)
  if(ready)assert.ok(registered,id+' 未登记')
  const p=registered?lookup.get(id):{id,config,recipe,ids:recipe.ids}
  assert.deepEqual(p.config,config)
  assert.deepEqual(p.ids,recipe.ids)
  if(registered){
    assert.equal(base('../'+clipFile(id)+'.mp4').href,base(c.video).href)
    const path=toPath(p.recipe,id)
    const route=fromParams(new URL(path,'http://127.0.0.1').searchParams)
    assert.equal(route.postId,id)
    assert.deepEqual(readRecipe(route.recipe).config,config)
    console.log(href(id),path)
  }
  const qa=acceptance.results[i],point=choices[i],o=origins[i]
  assert.deepEqual([o.id,qa.id,point.id,local.result[i].id,imports.results[i].id],Array(5).fill(id))
  assert.deepEqual([qa.frames,qa.seekMatched,qa.nextStepMatched],Array(3).fill(c.frames))
  for(const [path,expected] of Object.entries(o.media))assert.equal(hash(readFileSync(base(path))),expected)
  const {createScene}=await import('../../../'+o.component.path)
  for(const [runs,expected,status] of [[point.afterRuns,point.endHash,'playing'],[point.alternateRuns,point.altHash,'lost']]){
    const {scene,tick,frame}=takeOver(decorate(createScene,false),p,timelines,c.handoff.seek)
    assert.deepEqual([tick,frame,digest(scene.snapshot())],[c.handoff.tick,c.handoff.frame,point.startHash])
    for(const m of expand(runs))scene.step(1/60,decode(m))
    assert.equal(digest(scene.snapshot()),expected)
    assert.equal(scene.snapshot().status,status)
  }
  console.log(id,'F'+c.handoff.frame,'T'+c.handoff.tick,'正反例与接手点、配方和媒体通过',registered?'已登记':'独立交付')
}
