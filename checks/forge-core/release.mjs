// Repeat the recorded first choice without drawing another one, including the modified three-point editions.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {assemble} from '../../studio/forge/export.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const root=process.env.ZAOCHANG_ORIGIN||'http://127.0.0.1:47361'
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-accelerated-2d-canvas']})
const data=JSON.parse(await readFile('docs/pm/evidence/phase5/experience.json','utf8'))
const dir=resolve('.local/phase5-release')
await mkdir(dir,{recursive:true})
const updated={synthetic:true,recordedInput:true,cases:[]}
const sha=b=>createHash('sha256').update(b).digest('hex')
try{
  for(const [idx,recipe] of [...data.cases.map(r=>r.recipe),data.random.after].entries()){
    const build=await assemble(recipe,url=>readFile(url,'utf8'))
    assert.deepEqual(build.recipe.applied,recipe.applied)
    const p=await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:968}})
    p.setDefaultTimeout(8000)
    await p.goto(root+'/studio/forge/',{waitUntil:'domcontentloaded'})
    await p.locator('canvas').waitFor()
    await p.setInputFiles('#file',{name:'input.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(recipe))})
    await p.waitForFunction(()=>/组件有更新|已按配方还原/.test(document.querySelector('#notice').textContent))
    await p.locator('canvas').waitFor()
    const pixels=sha(await p.locator('canvas').evaluate(el=>el.toDataURL()))
    if(idx<3)assert.equal(pixels,data.cases[idx].revised)
    for(const ext of ['html','json']){
      const event=p.waitForEvent('download');await p.click('#'+ext)
      const download=await event, dest=dir+'/'+download.suggestedFilename()
      await download.saveAs(dest)
      if(ext==='html')assert.equal(sha(await readFile(dest)),build.recipe.sha256)
      else assert.deepEqual(JSON.parse(await readFile(dest,'utf8')),build.recipe)
    }
    if(idx===3)updated.random={after:build.recipe}
    else updated.cases.push({type:recipe.applied.engine,recipe:build.recipe})
    console.log(build.slug,pixels.slice(0,14))
    await p.close()
  }
  await writeFile(dir+'/experience.json',JSON.stringify(updated,null,2))
}finally{await browser.close()}
