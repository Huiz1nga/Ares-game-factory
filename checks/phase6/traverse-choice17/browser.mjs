import assert from 'node:assert/strict'
import {createRequire}from'node:module'
import {mkdir,readFile,writeFile}from'node:fs/promises'
import {fileURLToPath}from'node:url'
import {createHash}from'node:crypto'
import {assemble}from'../../../studio/forge/export.mjs'
const url=f=>new URL(f,import.meta.url),path=f=>fileURLToPath(url(f))
const read=f=>readFile(url(f),'utf8')
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||'playwright')
const out=process.argv.includes('--evidence')?'images/':'tmp/latest/'
for(const dir of ['tmp/',out])await mkdir(path(dir),{recursive:true})
process.env.TMP=process.env.TEMP=path('tmp/')
const facts=JSON.parse(await read('facts.json'))
const browser=await chromium.launch({channel:'msedge',headless:true})
const report={version:browser.version(),screens:[],exports:[],errors:[],network:[]}
const click=(p,sel,mobile)=>mobile?p.locator(sel).tap():p.locator(sel).click()
async function check(width,height){
  const mobile=width<700
  const c=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    reducedMotion:width===320?'reduce':'no-preference',offline:true,acceptDownloads:true})
  c.setDefaultTimeout(8000)
  c.on('page',p=>p.on('pageerror',e=>report.errors.push(e.message)))
  c.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(new URL(r.url()).origin)})
  const p=await c.newPage()
  await p.goto(url('compare.html').href)
  assert.equal(await p.evaluate(()=>navigator.onLine),false)
  const press=selector=>click(p,selector,mobile)
  const shot=async name=>{
    const data=await p.evaluate(()=>({
      overflow:document.documentElement.scrollWidth>innerWidth,
      height:document.documentElement.scrollHeight,
      tinyButtons:[...document.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().height<43.9||b.scrollWidth>b.clientWidth+1).map(b=>b.innerText),
      reading:[...document.querySelectorAll('output')].map(e=>e.innerText),
      result:[...document.querySelectorAll('.pick span')].map(e=>e.innerText)
    }))
    report.screens.push({width,name,...data})
    await p.screenshot({path:path(out+width+'-'+name+'.jpg'),fullPage:true,type:'jpeg',quality:87})
    assert.ok(!data.overflow)
    assert.deepEqual(data.tinyButtons,[])
    return data
  }
  for(const engine of ['traverse','fly']){
    if(engine==='fly')await press('[data-engine="fly"]')
    await p.locator('#limit').filter({hasText:engine==='fly'?'过门':'蓝泉'}).waitFor()
    assert.ok(await p.locator('#download').isDisabled())
    const row=facts.engines[engine]
    if(width===1366){
      await press('#start')
      await p.locator('#step').filter({hasText:'演示结束'}).waitFor({timeout:15000})
    }
    await press('#stop')
    assert.equal(await p.locator('#time').inputValue(),'55')
    assert.match(await p.locator('#step').innerText(),/已松手/)
    const coast=await shot(engine+'-release')
    assert.ok(+coast.reading[1]>+coast.reading[0])
    await press('#end')
    assert.equal(await p.locator('#time').inputValue(),'270')
    const result=await shot(engine+'-result')
    assert.deepEqual(result.result,engine==='fly'?['漏掉首门','已穿过首门']:['蓝泉已补油','停在泉外'])
    const options=width===1366?['snap','weight','keep']:width===320?['snap']:['weight']
    for(const answer of options){
      await press('[data-choice='+answer+']')
      const expected=await assemble(row.choices[answer].recipe,read)
      const [file]=await Promise.all([p.waitForEvent('download'),press('#download')])
      assert.equal(file.suggestedFilename(),expected.slug+'.html')
      const filename='tmp/'+width+'-'+engine+'-'+answer+'.html'
      await file.saveAs(path(filename))
      const bytes=await readFile(path(filename))
      const sha=createHash('sha256').update(bytes).digest('hex')
      assert.equal(sha,expected.recipe.sha256);assert.ok(bytes.equals(Buffer.from(expected.html)))
      const game=await c.newPage()
      await game.goto(url(filename).href)
      await click(game,'[data-start]',mobile)
      await game.locator('.zcplay[data-state=playing]').waitFor()
      if(mobile)await game.locator('[data-key=right]').tap()
      else await game.keyboard.press('ArrowRight')
      assert.equal(await game.locator('[data-score]').innerText(),'0 / 5')
      await game.close()
      report.exports.push({width,engine,answer,title:expected.recipe.title,sha,bytes:bytes.length,started:true})
    }
    console.log(width,engine,coast.reading,result.result,options.length)
  }
  await c.close()
}
try{
  for(const [w,h] of [[390,844],[320,700],[1366,900]])await check(w,h)
  assert.equal(report.exports.length,10)
  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.network,[])
  report.passed=true
}finally{
  await browser.close()
  await writeFile(path(out+'browser.json'),JSON.stringify(report,null,2)+'\n')
}
