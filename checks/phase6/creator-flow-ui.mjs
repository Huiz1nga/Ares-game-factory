// Drive public controls only. The initial creator, the offline recipient and
// the second recipient never share a browser profile or an active game.
import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {choices} from '../../studio/highlights/season10-guide/catalog.mjs'
import {lookup,fromParams,changed} from '../../studio/highlights/model.mjs'
import {readRecipe} from '../../studio/forge/all.mjs'
import {digest} from '../../production/authoring/plan.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const kit=process.argv[2],site=process.env.ZC_BASE||'http://127.0.0.1:47361'
const file=f=>pathToFileURL(resolve(f)).href
const studio=kit?file(join(kit,'editor.html')):site+'/studio/forge/'
const discover=kit?file(join(kit,'index.html')):site+'/studio/highlights/'
const dir=resolve('.local/weave/creator-flow',kit?'kit':'web')
const result={source:kit?'archive':'local',externalHuman:false,records:[]},errors=[]
// Comparing the first frame across different tabs needs the same rasterizer.
// Normal GPU compositing dithered four pixels by one channel unit on this PC.
// The feed and full creator interaction suites retain the ordinary GPU.
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-accelerated-2d-canvas']})
await mkdir(dir,{recursive:true})
async function run(width){
  const mobile=width<600
  const contexts=[]
  const fresh=async(offline=false)=>{
    const ctx=await browser.newContext({viewport:{width,height:mobile?844:956},isMobile:mobile,hasTouch:mobile,
      offline:!!kit||offline,acceptDownloads:true,deviceScaleFactor:1})
    contexts.push(ctx)
    const p=await ctx.newPage()
    p.setDefaultTimeout(13000)
    p.on('pageerror',e=>errors.push(e.message))
    await ctx.route(/^https?:/,r=>{
      if(!offline&&!kit&&r.request().url().startsWith(site+'/'))return r.continue()
      errors.push('external request '+r.request().url().slice(0,65))
      return r.abort()
    })
    return p
  }
  const p=await fresh(),click=async(q,page=p)=>page.locator(q).first()[mobile?'tap':'click']()
  const shot=async(name,page=p)=>page.screenshot({type:'jpeg',quality:85,path:join(dir,width+'-'+name+'.jpg')})
  const download=async(page,sel,name)=>{
    const wait=page.waitForEvent('download')
    await click(sel,page)
    const path=join(dir,width+'-'+name)
    await (await wait).saveAs(path)
    return path
  }
  const get=async n=>{
    const path=await download(p,'#json',n+'.json')
    const r=JSON.parse(await readFile(path,'utf8'))
    assert.deepEqual(readRecipe(r).config,r.applied)
    return {ids:r.ids,options:r.options,config:r.applied}
  }
  const offline=async path=>{
    const n=await fresh(true)
    await n.goto(file(path))
    await n.waitForSelector('.zcplay')
    return n
  }
  const fits=async(s,page=p)=>assert(await page.locator(s).evaluate(el=>el.scrollWidth<=el.clientWidth+1),s+' overflow '+width)
  const note={width,variants:0}
  async function tapCanvas(page,x,y,ms){
    const b=await page.locator('.zcplay canvas').boundingBox()
    const at=[b.x+b.width*x/960,b.y+b.height*y/540]
    if(mobile)await page.touchscreen.tap(...at)
    else await page.mouse.click(...at)
    await page.waitForTimeout(ms)
  }
  await p.goto(studio+'?mode=quest')
  const origin=await get('quest')
  await click('#composition')
  await p.waitForSelector('#art-choices[open]')
  await fits('#art-choices')
  await p.locator('#art-slot .pair button').nth(1)[mobile?'tap':'click']()
  await p.locator('#art-slot footer button').filter({hasText:'水车'}).waitFor()
  await shot('art')
  await click('#art-slot footer button')
  const art=await get('water')
  assert.deepEqual(art.config,{...origin.config,composition:'waterwheel'})
  await click('#undo');assert.deepEqual(await get('undo'),origin)
  await click('#redo');assert.deepEqual(await get('redo'),art)
  await p.reload()
  assert.deepEqual(await get('restored'),art)
  const originalPixels=await p.locator('#player canvas').first().evaluate(c=>c.toDataURL())
  const still=await offline(await download(p,'#html','fixed.html'))
  const check=await still.locator('.zcplay canvas').evaluate(c=>c.toDataURL())
  if(digest(originalPixels)!==digest(check)){
    const decoded=async value=>Buffer.from(value.split(',')[1],'base64')
    await writeFile(join(dir,width+'-studio.png'),await decoded(originalPixels))
    await writeFile(join(dir,width+'-file.png'),await decoded(check))
    const counts=await p.locator('#player canvas').first().evaluate(async(c,source)=>{
      const other=new Image()
      other.src=source
      await other.decode()
      const cc=document.createElement('canvas')
      cc.width=c.width;cc.height=c.height
      const ctx=cc.getContext('2d')
      ctx.drawImage(other,0,0)
      const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      const b=ctx.getImageData(0,0,c.width,c.height).data
      let pixels=0,diff=0,peak=0
      const rect=[960,540,0,0]
      for(let i=0;i<a.length;i+=4){
        const d=Math.max(...[0,1,2,3].map(j=>Math.abs(a[i+j]-b[i+j])))
        if(!d)continue
        const x=i/4%c.width,y=Math.floor(i/4/c.width)
        rect[0]=Math.min(x,rect[0]);rect[1]=Math.min(y,rect[1])
        rect[2]=Math.max(x,rect[2]);rect[3]=Math.max(y,rect[3])
        pixels++;diff+=d;peak=Math.max(peak,d)
      }
      return {pixels,diff,peak,rect}
    },check)
    console.log('first frame',width,counts)
    assert.equal(counts.pixels,0,'first frame after export')
  }
  await still.context().close()
  const sharedFile=await download(p,'#portable','shared.html')
  const recipient=await offline(sharedFile)
  const initial=await recipient.locator('select').evaluateAll(els=>els.map(e=>e.value))
  assert.equal(initial[2],'waterwheel')
  const repeat=await download(recipient,'#download','unchanged.html')
  assert.equal(digest((await readFile(repeat,'utf8'))),digest((await readFile(sharedFile,'utf8'))),'unchanged download')
  await recipient.locator('select').nth(1).selectOption('neon')
  await recipient.locator('select').nth(2).selectOption('station')
  await fits('html',recipient)
  const next=await offline(await download(recipient,'#download','station.html'))
  const state=await next.locator('select').evaluateAll(els=>els.map(e=>e.value))
  assert.deepEqual(state,[initial[0],'neon','station',...initial.slice(3)])
  assert.notEqual(digest(await next.locator('.zcplay canvas').evaluate(c=>c.toDataURL())),digest(check))
  await shot('station',next)
  await next.context().close();await recipient.context().close()
  note.art={first:digest(check),unchangedDownload:true,firstWorld:initial[1],newWorld:state[1],composition:state[2]}
  console.log('ART',width)
  await click('#free-pick')
  for(const [term,id] of [['英雄联盟','H5'],['王者荣耀','east-honor-of-kings'],['战神二','console-god-of-war-2']]){
    await p.fill('#mix-q',term)
    await click('[data-pick-title="'+id+'"]')
  }
  await click('#mix-choose')
  await click('.move-shelf summary')
  await p.fill('.move-shelf input','接力')
  assert.equal(await p.locator('.move-shelf [data-design]').count(),3)
  await click('[data-design="relay.switch"]')
  await p.waitForSelector('.action-manual .try-move')
  await fits('#pairing')
  await click('.action-manual .try-move')
  await p.waitForSelector('#trial [data-start]')
  assert.match(await p.innerText('#trial'),/接力|同列交灯/)
  await click('#trial .trial-actions .primary')
  await p.waitForSelector('#mix-preview #mix-roles')
  assert.match(await p.innerText('#mix-preview'),/同屏接力/)
  await click('#mix-adopt')
  const relay=await get('relay')
  assert.equal(relay.config.engine,'relay')
  assert.equal(relay.options.picks[0],'~relay.switch')
  assert.equal(relay.config.composition,undefined)
  await p.waitForSelector('#player .zcplay[data-state="ready"]')
  const handoff=await offline(await download(p,'#portable','relay.html'))
  assert.match(await handoff.innerText('[data-instructions]'),/同列交灯/)
  await click('[data-start]',handoff)
  await tapCanvas(handoff,480,209,520)
  await tapCanvas(handoff,480,408,510)
  await tapCanvas(handoff,845,495,330)
  await tapCanvas(handoff,860,400,420)
  assert.match(await handoff.innerText('[data-score]'),/^1\s*\//)
  await shot('handoff',handoff)
  await handoff.selectOption('#pattern','pulse')
  const again=await offline(await download(handoff,'#download','oars.html'))
  assert.equal(await again.inputValue('#pattern'),'pulse')
  assert.match(await again.innerText('[data-instructions]'),/绿区/)
  note.relay={action:relay.options.picks[0],score:1,second:'pulse'}
  await handoff.context().close();await again.context().close()
  console.log('RELAY',width)
  await click('#idea')
  if(await p.isVisible('#edit-current'))await p.uncheck('#edit-current')
  await p.fill('#words','想和朋友一起开一家烘焙铺，轮到谁就接单做面包。')
  await click('#local')
  await p.waitForSelector('[data-operation="workshop.switch"]')
  assert.equal(await p.isVisible('#apply'),false)
  assert.doesNotMatch(await p.innerText('#suggestion'),/派两艘飞艇/)
  await click('[data-operation="relay.pulse"]')
  await p.waitForSelector('#apply:visible')
  assert.match(await p.innerText('.wish-caps'),/没有烘焙/)
  assert.doesNotMatch(await p.innerText('#apply'),/单人版/)
  await fits('#brief');await shot('cooking')
  await click('#brief [data-close]')
  assert.deepEqual(await get('declined'),relay)
  note.noSubstitution=true
  for(const entry of choices){
    await p.goto(discover+'?clip='+entry.id)
    await p.waitForSelector('#edit-examples a')
    await fits('html')
    const links=await p.locator('#edit-examples a').evaluateAll(list=>list.map(a=>[a.dataset.variant,a.href]))
    assert.equal(links.length,2)
    for(const [i,[name,url]]of links.entries()){
      const item=entry.variants[i]
      assert.equal(name,item.key)
      const x=fromParams(new URL(url).searchParams)
      assert.equal(x.postId,entry.id)
      assert.equal(changed(lookup.get(x.postId).recipe,x.recipe).length,1)
      assert.deepEqual(readRecipe(x.recipe).config,readRecipe(item.recipe).config)
      note.variants++
    }
    if(entry.id==='clip-79'){
      await click('[data-variant="clip-79-b"]')
      await p.waitForSelector('#player .zcplay')
      const fromClip=await get('clip79b')
      assert.deepEqual(fromClip.config,readRecipe(entry.variants[1].recipe).config)
      assert.equal(fromClip.config.feel,'snap')
    }
  }
  await p.goto(discover+'?clip=clip-84')
  await p.waitForSelector('#remix[href*="mix="]')
  assert.equal(await p.isVisible('#fast-edits'),true)
  const nextEdits=await p.locator('#edit-examples a').evaluateAll(list=>list.map(a=>[a.dataset.variant,a.href]))
  assert.deepEqual(nextEdits.map(([key])=>key),['clip-84-a','clip-84-b'])
  for(const [,url] of nextEdits){
    const x=fromParams(new URL(url).searchParams)
    assert.equal(x.postId,'clip-84')
    assert.equal(changed(lookup.get(x.postId).recipe,x.recipe).length,1)
  }
  await click('#clutch');await p.waitForSelector('#stage [data-start]')
  assert.match(await p.innerText('#stage [data-instructions]'),/按住这个绿色按钮/)
  await fits('#playbox')
  await shot('putt')
  note.hold=true
  await Promise.all(contexts.map(c=>c.close()))
  console.log('PASS',JSON.stringify(note))
  result.records.push(note)
}
try{
  for(const size of [390,1320,320])await run(size)
  assert.deepEqual(errors,[])
  await writeFile(join(dir,'result.json'),JSON.stringify(result,null,2)+'\n')
}finally{await browser.close()}
