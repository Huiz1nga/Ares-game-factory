import {createRequire} from 'node:module'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readRecipe,plan,compact,presets,byId} from '../../studio/forge/all.mjs'
import {arrangements} from '../../studio/forge/arrange.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const file=process.argv[2],offline=Boolean(file)
const base=offline?pathToFileURL(resolve(file)).href:new URL('/studio/forge/',process.env.ZC_BASE||'http://127.0.0.1:47361').href
const root=resolve('.local/weave/allocation/'+(offline?'offline':'web'))
await mkdir(root,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const problems=[],rows=[]
const chosen=['H5','A3','SKY']
try{
  for(const [width,height] of [[390,844],[1344,952],[320,658]]){
    const touch=width<650
    const p=await browser.newPage({viewport:{width,height},offline,hasTouch:touch,isMobile:touch})
    const hit=async sel=>p.locator(sel).first()[touch?'tap':'click']()
    const shot=async tag=>p.screenshot({path:root+'/'+width+'-'+tag+'.jpg',type:'jpeg',quality:91})
    const fits=async()=>{
      const dims=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('#pairing,.mix-body,.mix-accept,.mix-grid')].filter(x=>x.clientWidth).map(e=>[e.className,e.scrollWidth,e.clientWidth]))
      assert.ok(dims.every(r=>r[1]<=r[2]+1),JSON.stringify(dims))
    }
    const get=async(name,expected)=>{
      const save=p.waitForEvent('download')
      await hit('#json')
      const path=root+'/'+width+'-'+name+'.json'
      await(await save).saveAs(path)
      const payload=JSON.parse(await readFile(path,'utf8')),r=readRecipe(payload)
      assert.deepEqual(compact(r),compact(expected));assert.deepEqual(payload.applied,expected.config)
      return r
    }
    const draft=async()=>p.getAttribute('#mix-preview','data-order')
    const add=async(i,term)=>{
      await p.fill('#mix-q',term)
      const pick=p.locator('[data-pick-title]').first()
      assert.equal(await pick.getAttribute('data-pick-title'),chosen[i])
      await hit('[data-pick-title]')
    }
    p.setDefaultTimeout(16000)
    p.on('pageerror',e=>problems.push(e.message))
    p.on('request',q=>{if(/^https?:/.test(q.url())&&(offline||!q.url().startsWith(new URL(base).origin+'/')))problems.push('external')})
    await p.goto(base+'?mode=drive')
    await p.waitForSelector('.zcplay')
    await hit('#free-pick')
    await p.fill('#mix-q','无此游戏9434818753')
    assert.equal(await p.locator('[data-pick-title]').count(),0)
    await add(0,'LoL')
    await p.fill('#mix-q','英雄联盟')
    assert.equal(await p.locator('[data-pick-title=H5]').count(),0)
    await add(1,'Hollow Knight')
    await fits()
    await p.fill('#mix-q','光遇')
    await shot('pick')
    await add(2,'光遇')
    await p.waitForSelector('#mix-scene canvas:visible')
    await fits()
    const candidates=arrangements(chosen),proposed=candidates[0].plan
    assert.equal(await draft(),candidates[0].order.join(''))
    await shot('ready')
    const variants=[]
    for(let i=0;i<6;i++){
      variants.push(await draft())
      if(candidates[i].direct)await p.waitForSelector('#mix-scene canvas:visible')
      else assert.equal(await p.locator('#mix-scene canvas').count(),0)
      await hit('#mix-next')
    }
    assert.deepEqual(variants,candidates.map(c=>c.order.join('')))
    await hit('#mix-first');assert.equal(await draft(),'012')
    assert.match(await p.innerText('#mix-adopt'),/补选/u)
    await hit('#mix-first');assert.equal(await draft(),variants[0])
    await hit('[data-pin="0"]')
    assert.equal((await draft())[0],'0')
    assert.ok(await p.locator('#mix-draw').isDisabled())
    assert.ok(await p.locator('[data-slot-index="0"]').isDisabled())
    await hit('[data-pin="1"]');assert.equal(await draft(),'012')
    await hit('[data-pin="0"]');await hit('[data-pin="1"]')
    await hit('[data-slot-index="1"]')
    await p.fill('#mix-q','无此游戏9434818753')
    await hit('#mix-cancel')
    assert.equal(await draft(),variants[0])
    await hit('#pairing [data-close]')
    await get('cancel',plan(presets.drive))
    await p.goto(base+'?ids='+chosen.join(','))
    await p.waitForSelector('.missing')
    await hit('#arrange');await p.waitForSelector('#mix-scene canvas:visible')
    await hit('#mix-adopt')
    await p.waitForSelector('.zcplay')
    await get('confirmed',proposed)
    await hit('[data-start]')
    assert.equal(await p.getAttribute('.zcplay','data-state'),'playing')
    await hit('#undo');await p.waitForSelector('.missing')
    await p.reload();await hit('#redo');await p.waitForSelector('.zcplay')
    await get('redone',proposed)
    await hit('#arrange')
    await hit('#mix-draw')
    const bag=await p.locator('.mix-slot strong').allInnerTexts()
    await hit('#mix-next')
    assert.deepEqual(await p.locator('.mix-slot strong').allInnerTexts(),bag)
    await hit('#pairing [data-close]')
    await get('after-blind-cancel',proposed)
    await p.goto(base+'?mode=workshop')
    await p.waitForSelector('#challenge:visible')
    await hit('#challenge')
    await p.waitForSelector('#challenge[aria-pressed=true]')
    await hit('#arrange')
    assert.equal(await p.getAttribute('[data-pin="0"]','aria-pressed'),'true')
    await hit('[data-pin="0"]')
    if((await draft())[0]==='0')for(let i=0;i<5&&(await draft())[0]==='0';i++)await hit('#mix-next')
    assert.match(await p.innerText('#mix-warn'),/取消进阶/u)
    await fits()
    await hit('#pairing [data-close]')
    await get('preserved',plan(presets.workshop,{challenge:'decision'}))
    await fits()
    rows.push({width,variants,applied:proposed.config,restore:true,locked:true,visits:6})
    console.log('OK',width,variants.join(','))
    await p.close()
  }
  assert.deepEqual(problems,[])
  await writeFile(root+'/report.json',JSON.stringify({offline,rows,problems},null,2)+'\n')
}finally{await browser.close()}
