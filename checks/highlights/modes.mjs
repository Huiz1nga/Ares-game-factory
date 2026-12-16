// Black-box acceptance for the two new forge modes. It intentionally imports no game modules.
import {createRequire} from 'node:module'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW||'playwright')
const origin=process.env.ZAOCHANG_ORIGIN||'http://127.0.0.1:47361'
const output=resolve('.local/highlights/modes')
await mkdir(output,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-accelerated-2d-canvas']})
const result={synthetic:true,humanEvidence:false,origin,cases:[],errors:[]}
const digest=value=>createHash('sha256').update(value).digest('hex')
const png=page=>page.locator('canvas').evaluate(el=>el.toDataURL()).then(digest)
const filename=(mode,form,family)=>resolve(output,mode+'-'+family+'-'+form+'.html')
const shot=(page,mode,family,phase)=>page.screenshot({path:resolve(output,mode+'-'+family+'-'+phase+'.jpg'),type:'jpeg',quality:90,fullPage:true})

function observe(page,label){
  page.setDefaultTimeout(12000)
  page.on('pageerror',error=>result.errors.push(label+': '+error.message))
  page.on('console',message=>{
    if(message.type()==='error')result.errors.push(label+': console '+message.text())
  })
}

async function ready(page){
  await page.locator('.zcplay[data-state="ready"]').waitFor()
  await page.locator('canvas').waitFor()
}

async function runKeyboard(page,mode){
  const before=await png(page)
  await page.click('[data-start]')
  const keys=mode==='survive'?['ArrowRight','ArrowDown','Space']:['ArrowRight','ArrowUp','Space']
  for(const key of keys)await page.keyboard.down(key)
  await page.waitForTimeout(320)
  for(const key of keys)await page.keyboard.up(key)
  const after=await png(page)
  assert.notEqual(after,before,mode+' PC input did not change the rendered scene')
  await page.keyboard.press('KeyP')
  await page.locator('.zcplay[data-state="paused"]').waitFor()
  return {before,after}
}

async function runTouch(page,mode){
  const before=await png(page)
  await page.tap('[data-start]')
  const pressed=mode==='survive'?['right','down','action']:['right','up','action']
  const points=[]
  for(const [index,key] of pressed.entries()){
    const box=await page.locator('[data-key="'+key+'"]').boundingBox()
    assert.ok(box,key+' mobile button is not visible')
    points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:index+1})
  }
  const session=await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points})
  await page.waitForTimeout(320)
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  const after=await png(page)
  assert.notEqual(after,before,mode+' touch input did not change the rendered scene')
  await page.tap('[data-pause]')
  await page.locator('.zcplay[data-state="paused"]').waitFor()
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone has horizontal overflow')
  return {before,after}
}

async function download(page,mode,form,family){
  const pending=page.waitForEvent('download')
  await page.click('#'+form)
  const file=await pending
  const target=filename(mode,form,family)
  await file.saveAs(target)
  assert.ok((await readFile(target)).length>4000,mode+' '+form+' was unexpectedly small')
  return target
}

async function offlinePage(file,mode,label){
  const context=await browser.newContext({offline:true})
  const page=await context.newPage()
  observe(page,label)
  const requests=[]
  page.on('request',request=>{if(/^https?:/u.test(request.url()))requests.push(request.url())})
  await page.goto(pathToFileURL(file).href)
  await page.locator('canvas').waitFor()
  if(await page.locator('[data-start]').count())await runKeyboard(page,mode)
  assert.deepEqual(requests,[],label+' made an external request')
  await context.close()
}

try{
  for(const mode of ['survive','traverse']){
    for(const [family,options] of [['pc',{viewport:{width:1440,height:980},acceptDownloads:true}],['phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true}]]){
      const page=await browser.newPage(options)
      observe(page,mode+' '+family)
      await page.goto(origin+'/studio/forge/?mode='+mode,{waitUntil:'domcontentloaded'})
      await ready(page)
      assert.match(await page.locator('#badge').innerText(),mode==='survive'?/俯视生存/u:/山野探路/u)
      await shot(page,mode,family,'initial')
      const input=family==='pc'?await runKeyboard(page,mode):await runTouch(page,mode)
      const standard=await download(page,mode,'html',family)
      const portable=await download(page,mode,'portable',family)
      await writeFile(resolve(output,mode+'-'+family+'.json'),JSON.stringify({mode,family,input,standard,portable},null,2))
      await offlinePage(standard,mode,mode+' '+family+' standard offline')
      await offlinePage(portable,mode,mode+' '+family+' portable offline')
      await shot(page,mode,family,'after')
      result.cases.push({mode,family,standard,portable})
      await page.close()
    }
  }
  assert.deepEqual(result.errors,[])
  console.log('PASS',JSON.stringify(result.cases))
}catch(error){
  result.failure={name:error?.name,message:String(error?.message||error)}
  console.error('FAIL',JSON.stringify(result.failure))
  process.exitCode=1
}finally{
  await writeFile(resolve(output,'result.json'),JSON.stringify(result,null,2))
  await browser.close()
}
