import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {withHosts} from './hosts.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const executablePath=process.env.GAME_CHROME||undefined
const browser=await chromium.launch({executablePath,headless:true,args:[
  '--enable-unsafe-swiftshader','--disable-background-networking','--no-first-run','--mute-audio'
]})
const problems=[]

async function expectDownload(page,action,dir){
  const [download]=await Promise.all([page.waitForEvent('download'),action()])
  const file=join(dir,await download.suggestedFilename())
  await download.saveAs(file)
  return file
}

try{
  await withHosts(async({base,alpine,juice})=>{
    const context=await browser.newContext({acceptDownloads:true,viewport:{width:1280,height:840},serviceWorkers:'block'})
    context.on('weberror',event=>problems.push(event.error().message))
    const downloadDir=await mkdtemp(join(tmpdir(),'ares-game-factory-browser-'))
    try{
      // Discovery clip -> takeover -> authoring -> downloaded offline remix.
      const feed=await context.newPage()
      feed.setDefaultTimeout(18000)
      await feed.goto(base+'/studio/highlights/?clip=clip-101')
      await feed.locator('#take').click()
      await feed.locator('#playbox[open] #stage [data-start]').waitFor()
      assert.equal(await feed.locator('#playbox #stage [data-start]').innerText(),'接手游戏')
      await feed.locator('#playbox #stage [data-start]').click()
      const remixHref=await feed.locator('#after').getAttribute('href')
      assert.ok(remixHref?.startsWith('/'), '接手后应可进入创作页')
      const editor=await context.newPage()
      await editor.goto(base+remixHref)
      await editor.locator('#portable:enabled').waitFor()
      const originalTarget=await editor.locator('#target [aria-pressed="true"]').getAttribute('data-value')
      const alternateTarget=['3','5','7'].find(value=>value!==originalTarget)
      assert.ok(alternateTarget, '创作室应提供可切换目标')
      await editor.locator('#target button[data-value="'+alternateTarget+'"]').click()
      const file=await expectDownload(editor,()=>editor.locator('#portable').click(),downloadDir)
      {
        const offline=await context.newPage()
        await offline.goto(pathToFileURL(file).href)
        await offline.locator('#targets button[aria-pressed="true"]').waitFor()
        assert.equal(await offline.locator('#targets button[aria-pressed="true"]').innerText(),alternateTarget)
        const secondTarget=['3','5','7'].find(value=>value!==alternateTarget)
        await offline.locator('#targets button[data-target="'+secondTarget+'"]').click()
        const second=await expectDownload(offline,()=>offline.locator('#download').click(),downloadDir)
        const reopened=await context.newPage()
        await reopened.goto(pathToFileURL(second).href)
        await reopened.locator('#targets button[aria-pressed="true"]').waitFor()
        assert.equal(await reopened.locator('#targets button[aria-pressed="true"]').innerText(),secondTarget)
        await offline.close();await reopened.close()
      }
      await feed.close();await editor.close()

      // The juice host must boot both immutable player packages and switch their target.
      const juicePage=await context.newPage()
      await juicePage.goto(juice)
      await juicePage.locator('#status').filter({hasText:/0\/3 单/}).waitFor()
      await juicePage.locator('[data-version="v2"]').click()
      await juicePage.locator('#status').filter({hasText:/0\/5 单/}).waitFor()
      await juicePage.locator('[data-version="v1"]').click()
      await juicePage.locator('#status').filter({hasText:/0\/3 单/}).waitFor()
      await juicePage.close()

      // The alpine comparison host must start, pause, switch version, then dispose cleanly.
      const alpinePage=await context.newPage()
      const messages=[]
      await alpinePage.addInitScript(()=>{
        window.__aresMessages=[]
        addEventListener('message',event=>{
          if(event.data?.slug==='alpine-line')window.__aresMessages.push(event.data)
        })
      })
      await alpinePage.goto(alpine)
      await alpinePage.locator('#event').filter({hasText:'待出发'}).waitFor()
      const frame=alpinePage.frameLocator('iframe')
      await frame.locator('#start:enabled').click()
      await alpinePage.waitForFunction(()=>window.__aresMessages.some(m=>m.type==='ZAOCHANG_STARTED'))
      await frame.locator('#pause').click()
      await alpinePage.locator('#event').filter({hasText:'比赛暂停'}).waitFor()
      await alpinePage.locator('#remix').click()
      await alpinePage.locator('#event').filter({hasText:'待出发'}).waitFor()
      await alpinePage.locator('#quit').click()
      await alpinePage.locator('iframe').waitFor({state:'detached'})
      messages.push(...await alpinePage.evaluate(()=>window.__aresMessages.map(m=>m.type)))
      assert.ok(messages.includes('ZAOCHANG_PAUSED'))
      assert.ok(messages.includes('ZAOCHANG_DISPOSED'))
      await alpinePage.close()
      assert.deepEqual(problems,[])
    }finally{
      await rm(downloadDir,{recursive:true,force:true,maxRetries:3})
      await context.close()
    }
  })
  console.log('浏览器交付链路通过：接管、离线二次改版、果汁双包、滑雪切换与释放')
}finally{
  await browser.close()
}
