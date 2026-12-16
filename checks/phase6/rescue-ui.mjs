// Verify the public endpoint and the unpacked offline kit using their visible controls only.
import {strict as assert} from 'node:assert'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {moments,momentTime} from '../../studio/highlights/moments.mjs'
import {starts} from '../../studio/highlights/portable/choice/start.mjs'
import {goalUnit} from '../../studio/highlights/portable/notice.mjs'
import {lookup} from '../../studio/highlights/model.mjs'
import {takeOver} from '../../studio/highlights/takeover.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const endpoint=process.argv[2]?pathToFileURL(resolve(process.argv[2],'index.html')).href:
  (process.env.ZC_BASE||'http://127.0.0.1:47361')+'/studio/highlights/'
// Keep the normal GPU path in full feed tests. This exact retry comparison
// uses software rasterization. On some GPU tiles, drawing the same saved
// frame changes one anti-aliased edge by 7/255 on different runs.
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-accelerated-2d-canvas']})
const file=(season,name)=>JSON.parse(readFileSync('studio/highlights/'+season+'/'+name+'.json'))
const series=[...new Set([...moments.keys()].map(id=>lookup.get(id).base.slice(2,-1)))]
assert(series.every(x=>/^season[0-9]+$/.test(x)))
const timeline=Object.assign({},...series.map(s=>file(s,'timeline')))
const cuts=series.flatMap(s=>file(s,'acceptance').results)
const sizes=[[390,844],[1320,890],[320,716]],errors=[]
try{
  assert.equal(moments.size,45)
  assert.deepEqual([...moments.keys()].sort(),cuts.map(x=>x.id).sort())
  for(const [id,m] of moments){
    const p=lookup.get(id),expected=cuts.find(row=>row.id===id)
    const {createScene}=await import('../../production/forge/'+p.config.engine+'/index.mjs')
    const {tick,frame,scene}=takeOver(createScene,p,timeline,momentTime(m))
    assert.deepEqual([frame,tick,scene.snapshot().score],[m.frame,expected.handoff.tick,expected.before])
  }
  for(const [width,height] of sizes){
    const phone=width<600
    const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone})
    if(endpoint.startsWith('file:'))await page.route(/^https?:/,route=>{errors.push('external request');return route.abort()})
    page.on('pageerror',err=>errors.push(err.message))
    page.setDefaultTimeout(10500)
    const press=async s=>phone?page.tap(s):page.click(s)
    for(const [id,m] of moments){
      await page.goto(endpoint+'?clip='+id,{waitUntil:'domcontentloaded'})
      await press('#clutch')
      const start=page.locator('#stage [data-start]')
      await start.waitFor()
      const ready=async()=>{
        await page.waitForSelector('#stage [data-state="ready"]')
        assert.equal(await page.getAttribute('#stage','data-tick'),String(m.tick))
        assert.equal(await start.innerText(),m.begin||'接手游戏')
        assert.equal(await page.locator('#playbox').evaluate(s=>s.scrollWidth<=s.clientWidth+1),true)
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)
        if(phone)assert(await page.locator('#stage .zcpad').isVisible())
      }
      await ready()
      const raw=()=>page.locator('#stage canvas').evaluate(el=>el.toDataURL('image/png'))
      const first=await raw()
      await page.waitForTimeout(65)
      assert.equal(first===await raw(),true,'ready state must be still')
      if(phone)await page.tap(m.begin?'#stage [data-start]':'#stage .zcpad button:visible')
      else await page.keyboard.press('Space')
      await page.waitForFunction(()=>document.querySelector('#stage .zcplay')?.dataset.state!=='ready')
      await page.waitForTimeout(195)
      assert.equal(first===await raw(),false,'initial input started scene')
      const config=lookup.get(id).config,[task,unit]=goalUnit(config)
      assert.equal(await page.innerText('#goal'),'本局目标 '+(unit==='分'?'':task+' ')+config.target+' '+unit+' · 带进度时只用最近可接手的一步','never keep the recorded move after takeover')
      const film=Object.hasOwn(starts,id)
      assert.equal(await page.isVisible('#from-cut'),film)
      const href=await page.getAttribute('#from-cut','href')
      if(film)assert.equal(new URL(href,page.url()).search,'?stage='+id)
      else assert.equal(href,null)
      assert.equal(await page.innerText('#after'),'从头改版 ↗')
      await press('#retry-cut')
      await ready()
      assert.match(await page.innerText('#goal'),/^已接到 /,'retry restores the recorded first prompt')
      const same=await page.locator('#stage canvas').evaluate(async(c,png)=>{
        const img=new Image()
        img.src=png;await img.decode()
        const ctx=document.createElement('canvas').getContext('2d')
        ctx.canvas.width=c.width;ctx.canvas.height=c.height;ctx.drawImage(img,0,0)
        const a=ctx.getImageData(0,0,c.width,c.height).data
        const b=c.getContext('2d').getImageData(0,0,c.width,c.height).data
        let count=0,dist=0,max=0
        for(let i=0;i<a.length;i+=4){
          const diff=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
          max=Math.max(diff,max);dist+=diff;count+=+(diff>0)
        }
        return [c.width,c.height,count,max,dist/(a.length/4)]
      },first)
      console.log('pixel compare',width,id,same)
      // The player compares its entire serialized opening state on retry.
      // Keep the original readback tolerances in addition to exact game state.
      assert.ok(same[3]<=4&&same[4]<.003&&same[2]<same[0]*same[1]*.003,'raster drift '+id)
      if(id==='clip-67'){
        for(const key of ['Space','ArrowUp','ArrowLeft','ArrowUp','ArrowRight']){
          await page.keyboard.press(key)
          await page.waitForTimeout(165)
        }
        await page.waitForSelector('#stage [data-state="won"]')
        assert.match(await page.innerText('#stage'),/5\s*\/\s*5/)
      }
      await press('#playbox .close')
      await press('#play')
      await page.waitForSelector('#stage .zcplay')
      assert.equal(await page.getAttribute('#stage','data-tick'),'0')
      assert.equal(await page.locator('#retry-cut').isVisible(),false)
    }
    await page.goto(endpoint+'?clip=clip-01')
    await page.waitForSelector('#play')
    assert.equal(await page.isVisible('#clutch'),false)
    await page.close()
    console.log('OK',width,phone?'touch':'keyboard',moments.size,'first moves, exact returns, ordinary starts, frozen screen, ice win')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
