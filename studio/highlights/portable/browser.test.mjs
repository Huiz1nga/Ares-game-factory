import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {makePortable} from './index.mjs'

const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW||'playwright')
const recipe={version:1,ids:['F2','west-cyberpunk-2077','F1'],options:{difficulty:'normal',seed:42,target:5}}

test('portable game opens offline, remixes, exports, and reopens',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'zaochang-portable-'))
  const original=join(dir,'original.html')
  const second=join(dir,'second.html')
  const {html}=await makePortable(recipe)
  writeFileSync(original,html)
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-accelerated-2d-canvas']})
  try{
    const context=await browser.newContext({offline:true,acceptDownloads:true})
    const page=await context.newPage()
    const requests=[]
    page.on('request',request=>{if(/^https?:/u.test(request.url()))requests.push(request.url())})
    await page.goto(pathToFileURL(original).href)
    await page.locator('canvas').waitFor()
    assert.match(await page.locator('#state').innerText(),/夜色都市/u)
    await page.selectOption('[data-change="world"]','ink')
    await page.selectOption('[data-change="feel"]','weight')
    await page.selectOption('[data-change="difficulty"]','hard')
    assert.match(await page.locator('#state').innerText(),/水墨江山.*惯性.*挑战/u)
    const download=page.waitForEvent('download')
    await page.click('#download')
    await (await download).saveAs(second)
    assert.equal(requests.length,0)
    assert.doesNotMatch(readFileSync(second,'utf8'),/极限竞速|赛博朋克|极品飞车/u)
    const replay=await context.newPage()
    await replay.goto(pathToFileURL(second).href)
    await replay.locator('canvas').waitFor()
    assert.match(await replay.locator('#state').innerText(),/水墨江山.*惯性.*挑战/u)
    await replay.selectOption('[data-change="world"]','neon')
    await replay.click('#restore')
    assert.match(await replay.locator('#state').innerText(),/水墨江山.*惯性.*挑战/u)
    await context.close()
  }finally{
    await browser.close()
    rmSync(dir,{recursive:true,force:true})
  }
})
