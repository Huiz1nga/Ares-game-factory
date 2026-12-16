import {createRequire} from 'node:module'
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const local=pathToFileURL(resolve(process.argv[2]||'.local/weave/archives/18d/造场-离线创作套件/editor.html')).href
const root=process.env.ZC_BASE||'http://127.0.0.1:47361'
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true})
const errors=[],outside=[],results=[]
try{
  for(const offline of [false,true])for(const mode of ['traverse','survive','story','workshop']){
    const ctx=await browser.newContext({offline,viewport:{width:390,height:844},hasTouch:true,isMobile:true})
    await ctx.route(/^https?:/,r=>{
      if(!offline&&new URL(r.request().url()).origin===new URL(root).origin)return r.continue()
      outside.push(r.request().resourceType());return r.abort()
    })
    ctx.on('page',p=>{
      p.setDefaultTimeout(12000)
      p.on('pageerror',e=>errors.push(e.message.slice(0,110)))
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,125))})
    })
    const p=await ctx.newPage()
    await p.goto((offline?local:root+'/studio/forge/')+'?mode='+mode)
    const href=await p.locator('#try-practice').getAttribute('href')
    await p.waitForSelector('#try-practice:visible')
    const [q]=await Promise.all([ctx.waitForEvent('page'),p.locator('#try-practice').tap()])
    await q.waitForLoadState('load')
    await q.waitForTimeout(210)
    const btn=s=>q.getByRole('button',{name:s}).first()
    const body=()=>q.locator('body').innerText()
    let cue
    if(mode==='traverse'){
      await q.waitForSelector('#hold:enabled')
      await q.keyboard.press('ArrowUp',{delay:645})
      await q.waitForSelector('#compare:enabled')
      const start=await q.locator('#first').innerText()
      await q.locator('#compare').tap()
      await q.waitForSelector('#compare:enabled')
      const end=await q.locator('#first').innerText()
      assert.equal(start,end);assert.match(end,/平顺初试/)
      cue=(await q.locator('[data-log=weight]').innerText()).replaceAll('\n',' ')
      assert.match(cue,/再滑/)
    }else if(mode==='survive'){
      await btn('提前 7 步闪').tap()
      await q.getByText(/多1\s*心/).first().waitFor()
      assert.match(await body(),/150 ms 闪/)
      cue='267 → 150 ms | 1 → 2'
    }else if(mode==='story'){
      for(let i=0;i<4;i++)await btn(/^确认/).tap()
      assert.match(await body(),/顺利送达/)
      cue='顺利送达'
    }else{
      await btn(/团子/).tap()
      await q.getByText(/团子取餐/).first().waitFor()
      assert.match(await body(),/7 \/ 16/)
      cue='团子取餐'
    }
    assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    results.push({mode,offline,href:href||await p.locator('#try-practice').getAttribute('href'),cue})
    await ctx.close();console.log('OK',mode,offline,cue)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
}finally{
  await browser.close()
  await writeFile('.local/p18/practice-browser.json',JSON.stringify({humanEvidence:false,synthetic:true,errors,outside,results},null,2)+'\n')
}
