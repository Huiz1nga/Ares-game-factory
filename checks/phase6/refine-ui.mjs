import {createRequire} from 'node:module'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readRecipe} from '../../studio/forge/all.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const file=process.argv[2],offline=Boolean(file)
const base=offline?pathToFileURL(resolve(file)).href:new URL('/studio/forge/',process.env.ZC_BASE||'http://127.0.0.1:47361').href
const root=resolve('.local/weave/fit/'+(offline?'offline':'web'))
await mkdir(root,{recursive:true})
const problems=[],rows=[]
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 for(const [width,height] of [[390,844],[1320,910],[320,640],[844,390]]){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},offline,hasTouch:touch,isMobile:touch,acceptDownloads:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>problems.push(e.message))
  p.on('request',req=>{if(/^https?:/.test(req.url())&&(offline||new URL(req.url()).origin!==new URL(base).origin))problems.push('external '+req.url().slice(0,52))})
  const hit=async s=>p.locator(s).first()[touch?'tap':'click']()
  const shot=name=>p.screenshot({path:root+'/'+width+'-'+name+'.jpg',quality:91,type:'jpeg'})
  const payload=async(file)=>{
    const dest=root+'/'+width+'-'+file+'.json'
    const capture=p.waitForEvent('download')
    await hit('#json');await(await capture).saveAs(dest)
    const parsed=JSON.parse(await readFile(dest,'utf8'))
    assert.deepEqual(parsed.applied,readRecipe(parsed).config)
    return parsed
  }
  const fits=async(tag)=>{
    const failures=await p.evaluate(()=>{
      const bad=Array.from(document.querySelectorAll('#pairing,#fit-actions,#mix-fit,.fit-grid,.fit-screen,.fit-options,.fit-takes,.mix-grid,#mix-roles,.mix-accept')).filter(e=>e.clientWidth&&e.scrollWidth-e.clientWidth>2).map(e=>[e.id,e.className,e.scrollWidth,e.clientWidth])
      for(const e of document.querySelectorAll('#fit-actions button,.mix-accept button')){
        if(!e.clientWidth)continue
        const b=e.getBoundingClientRect()
        if(b.y<0||b.bottom>innerHeight+1||b.x<0||b.right>innerWidth+1||!e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))bad.push([e.id,e.textContent,b.x,b.y])
      }
      return bad
    })
    if(failures.length)await shot('fail-'+tag)
    assert.deepEqual(failures,[],width+' overflow/target '+tag+' '+JSON.stringify(failures))
  }
  const revise=async(i,key,mode)=>{
    await hit('[data-refine="'+i+'"]')
    await p.waitForSelector('#mix-fit:visible')
    await fits('start'+i)
    await hit('[data-feature-key="'+key+'"]')
    await p.waitForSelector('.fit-choice[aria-pressed=true][data-feature-key="'+key+'"]')
    await p.waitForSelector('.fit-takes canvas:not([hidden])')
    if(mode){
      await hit('.fit-play')
      await p.waitForFunction(()=>document.querySelector('.fit-play')?.textContent==='再看一次')
      assert.equal(await p.locator('.fit-takes canvas:visible').count(),2)
      const [a,b]=await p.locator('.fit-takes figcaption').allTextContents()
      assert.equal(a.slice(4)===b.slice(4),mode==='art')
      if(mode==='art')assert.match(await p.innerText('.fit-status'),/读数始终相同/)
      const inView=await p.locator('.fit-takes canvas:visible').evaluateAll(cs=>cs.every(c=>{
        const b=c.getBoundingClientRect(),parent=c.closest('#mix-fit').getBoundingClientRect()
        return b.top>=parent.top-1&&b.bottom<=parent.bottom+1
      }))
      await shot(mode)
      assert.equal(inView,true,'replay frames must be visible '+width)
    }
    await fits('selected'+i)
    await hit('#fit-actions .primary')
    await p.waitForSelector('#mix-scene canvas:visible')
    await fits('return'+i)
  }
  await p.goto(base)
  await p.waitForSelector('.zcplay')
  const first=await payload('first')
  async function pick(){
    await hit('#free-pick')
    for(const [query,title] of [['冰点之下','B7'],['光遇','SKY'],['赛博朋克 2077','west-cyberpunk-2077']]){
      await p.fill('#mix-q',query)
      await hit('[data-pick-title="'+title+'"]')
    }
    await p.waitForSelector('#mix-scene canvas:visible')
    await fits('draw')
    if(await p.getAttribute('#mix-preview','data-order')!=='012')await hit('#mix-first')
    assert.equal(await p.getAttribute('#mix-preview','data-order'),'012')
  }
  await pick()
  await revise(0,'expedition.sweep')
  await hit('[data-refine="0"]')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#mix-preview:visible')
  await hit('#pairing [data-close]')
  const afterClose=await payload('canceled')
  assert.deepEqual(first,afterClose)
  await pick()
  await revise(0,'expedition.sweep')
  await revise(1,'~dusk.base','art')
  await revise(2,'~snap.standard','response')
  await shot('approved')
  await hit('#mix-next')
  await hit('#mix-prev')
  assert.equal(await p.locator('.mix-role.chosen').count(),3)
  await hit('#mix-adopt')
  await p.waitForSelector('.zcplay [data-start]')
  const next=await payload('new')
  assert.deepEqual(next.ids,['B7','SKY','west-cyberpunk-2077'])
  assert.deepEqual(next.options.picks,['expedition.sweep','~dusk.base','~snap.standard'])
  assert.equal(next.applied.engine,'expedition');assert.equal(next.applied.feel,'snap');assert.equal(next.applied.world,'dusk')
  assert.match(await p.innerText('#consult'),/采珠/)
  await hit('#consult summary')
  await hit('#consult [data-key="~expedition.switch"]')
  const edited=await payload('remix')
  assert.deepEqual(edited.applied,{...next.applied,pattern:'switch'})
  await hit('#undo')
  assert.deepEqual(await payload('restored'),next)
  await hit('#undo')
  assert.deepEqual(await payload('returned'),first)
  await hit('#redo');await p.reload();await p.waitForSelector('.zcplay')
  assert.deepEqual(await payload('reloaded'),next)
  await p.close();rows.push({width,height,touch,ids:next.ids,config:next.applied,edited:edited.applied,restored:true,cancelled:true,reloaded:true})
  console.log(width,'OK',next.options.picks.join('/'))
 }
 assert.deepEqual(problems,[])
 await writeFile(root+'/report.json',JSON.stringify({offline,rows,problems},null,2)+'\n')
}finally{await browser.close()}
