import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {readFile,mkdir} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {catalog} from './catalog.mjs'

// This is an Ares-only host test. No Parabox application or account is involved.
export async function probe(dir,evidence) {
  await mkdir(evidence,{recursive:true})
  const browser=await chromium.launch({
    executablePath:process.env.GAME_CHROME||undefined,
    args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']
  })
  const errors=[],requests=[],modes=[]
  let server,page
  async function open(url,offline) {
    page=await browser.newPage({offline,hasTouch:!offline,isMobile:!offline,
      viewport:offline?{width:1440,height:900}:{width:390,height:844}})
    page.setDefaultTimeout(48000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
    await page.goto(url)
  }
  const wait=(selector,hasText)=>page.locator(selector).filter({hasText}).waitFor()
  const click=id=>page.locator('#'+id).click()
  const frame=()=>page.frameLocator('iframe')
  async function boot(){
    await wait('#status',/已就绪|加载失败/)
    assert.match(await page.innerText('#status'),/已就绪/,await page.innerText('#message'))
    assert.equal(await page.locator('iframe').count(),1)
    assert.equal(await page.locator('#games button:visible').count(),3)
  }
  async function drive(){
    await page.locator('iframe').focus()
    await page.keyboard.down('w')
    try{await wait('#status','正在游玩')}finally{await page.keyboard.up('w')}
  }
  try{
    await open(pathToFileURL(join(dir,'index.html')).href,true)
    for(const g of catalog){
      for(const m of g.modes){
        if(m!==g.modes[0])await click(m.id)
        else if(g!==catalog[0])await click(g.id)
        await boot()
        const f=frame()
        if(g.id==='alpine-line'){
          assert.match(await f.locator('#courseName').innerText(),m.id==='free'?/自由滑行/:/全山接力/)
          const mute=f.locator('#mute')
          assert.equal(await mute.getAttribute('aria-label'),'关闭声音')
          if(m.id==='free')await mute.click()
          await f.locator('#start').click()
          await f.locator('body[data-state=play]').waitFor()
          await page.keyboard.press('a')
          await f.locator('#timer').filter({hasText:/00:0[1-9]/}).waitFor()
        }else if(g.id==='echo-crash'){
          assert.match(await f.locator('#site').innerText(),m.id==='race'?/弯道激斗/:/泄洪谷/)
          await drive()
        }else{
          assert.match(await f.locator('#route').innerText(),m.id==='road'?/谷风公路/:/北线伏击/)
          await f.locator('#start').click()
          await f.locator('#count').filter({hasText:'编队'}).waitFor()
          await page.keyboard.down('j')
          await page.waitForTimeout(480)
          await page.keyboard.up('j')
        }
        await wait('#status','正在游玩')
        await page.screenshot({path:join(evidence,g.id+'-'+m.id+'.jpg'),quality:86})
        await click('pause');await wait('#status','已暂停')
        await click('pause');await wait('#status','正在游玩')
        await click('restart')
        if(g.id==='echo-crash')await drive()
        await wait('#status','正在游玩')
        if(m.id==='north'){
          await wait('#events','END LOSS')
          assert.equal(await f.locator('#title').innerText(),'机体离线')
          await click('restart');await wait('#status','正在游玩')
          console.log('PASS real defeat event and recovery')
        }
        modes.push(g.id+'/'+m.id)
        console.log('PASS',modes.at(-1),'start pause resume restart')
      }
    }
    await click('alpine-line');await boot()
    assert.equal(await frame().locator('#mute').getAttribute('aria-label'),'打开声音')
    await click('quit')
    await wait('#status','已退出')
    await wait('#counter','已释放 7 个')
    assert.equal(await page.locator('iframe').count(),0)
    assert.deepEqual(requests,[])
    await page.close()
    // Simulate a corrupt but same-length download, then allow a real retry.
    const rows=JSON.parse(await readFile(join(dir,'catalog.json')))
    const allowed=new Set(['host.html',...rows.flatMap(r=>['manifests/'+r.manifest.gameId+'.json',r.manifest.artifact.path])])
    let damaged=true
    server=createServer(async (req,res)=>{
      const rel=req.url.slice(1)
      if(!allowed.has(rel)){res.writeHead(404).end();return}
      try{
        const raw=await readFile(join(dir,rel))
        if(damaged&&rel.endsWith('.gz')){raw[0]^=1;damaged=false}
        res.setHeader('Content-Type',rel.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream')
        res.end(raw)
      }catch{res.writeHead(500).end()}
    })
    server.listen(0,'127.0.0.1');await once(server,'listening')
    const base='http://127.0.0.1:'+server.address().port+'/'
    await open(base+'host.html',false)
    await wait('#status','加载失败');assert.match(await page.innerText('#message'),/校验失败/)
    assert.equal(await page.locator('iframe').count(),0)
    await click('retry');await boot()
    for(const g of catalog){
      if(g!==catalog[0]){await page.locator('#'+g.id).tap();await boot()}
      if(g.id==='echo-crash'){
        const pedal=frame().locator('[data-key="KeyW"]')
        await pedal.waitFor()
        const box=await pedal.boundingBox()
        const input=await page.context().newCDPSession(page)
        const point={x:box.x+box.width/2,y:box.y+box.height/2}
        await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
        try{await wait('#status','正在游玩')}
        finally{await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await input.detach()}
      }else await frame().locator('#start').tap()
      await wait('#status','正在游玩')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile layout overflow')
      await page.screenshot({path:join(evidence,g.id+'-touch.jpg'),quality:86})
      await page.locator('#pause').tap();await wait('#status','已暂停')
      await page.locator('#pause').tap();await wait('#status','正在游玩')
      console.log('PASS 390x844 touch',g.id)
    }
    await click('quit');await wait('#counter','已释放 3 个')
    assert.deepEqual(requests.filter(u=>u.endsWith('.gz')), [rows[0],...rows].map(r=>base+r.manifest.artifact.path))
    assert.ok(requests.every(u=>u.startsWith(base)))
    assert.deepEqual(errors,[])
    console.log('PASS offline, preference isolation, 7 + 3 disposals, selective HTTP, digest rejection and retry')
    return {modes,offlineNetworkRequests:0,disposals:10,corruptionRetry:true,touchEmulation:'390x844',browser:browser.version()}
  }catch(error){
    if(page&&!page.isClosed()){
      console.error(await page.locator('aside').innerText({timeout:1500}).catch(()=>''),errors.slice(0,4))
      await page.screenshot({path:join(evidence,'failure.jpg')}).catch(()=>{})
    }
    throw error
  }finally{await browser.close();server?.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  await probe(resolve(process.argv[2]),resolve(process.argv[3]))
}
