// Run after experience.mjs. Exercise only exported HTML, keyboard listeners and a stepped display clock.
import {createRequire} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {trace,displaySchedule,runKeyboard,virtualClock} from '../phase5c/playback.mjs'
const dir=resolve(process.argv[2]||'.local/experience5')
const data=JSON.parse(await readFile(dir+'/experience.json','utf8'))
assert.equal(data.cases.length,3)
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true})
const report={synthetic:true,mode:'offline, stepped frames, keyboard events, no scene injection',cases:[]}
try{
  const random=data.random.after
  for(const {type,recipe} of [...data.cases,{type:random.applied.engine,recipe:random}]){
    const file=dir+'/zaochang-'+type+'-'+recipe.sha256.slice(0,10)+'.html'
    assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'),recipe.sha256)
    const proof=await trace(recipe.applied)
    const p=await browser.newPage({offline:true})
    const requests=[]
    p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
    assert.equal(proof.status,'won')
    assert.ok(proof.reset)
    await p.addInitScript(virtualClock)
    await p.goto(pathToFileURL(file).href)
    const result=await p.evaluate(runKeyboard,displaySchedule(recipe.applied,proof))
    assert.deepEqual(requests,[])
    assert.deepEqual(result.scores,proof.events.map(([,score])=>score+' / '+proof.target))
    assert.equal(result.outcome,'won')
    assert.deepEqual(result.restart,{state:'playing',score:'0 / 3'})
    assert.equal(result.elapsed,proof.frame)
    report.cases.push({type,sha256:recipe.sha256,requests,...result})
    console.log(type,result.outcome,result.elapsed,result.scores,result.restart)
    await p.close()
  }
  await writeFile(dir+'/offline-wins.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
