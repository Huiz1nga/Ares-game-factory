// Real browser controls only. Recipient and recipient-of-recipient use distinct offline contexts.
import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {available,presets,plan,compact} from '../../studio/forge/all.mjs'
import {goalsFor} from '../../production/goals/index.mjs'
import {openingPrompt} from '../../studio/forge/first-prompt/index.mjs'
import {makePortable} from '../../studio/highlights/portable/index.mjs'
import {lookup} from '../../studio/highlights/model.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const kit=process.argv.slice(2).find(x=>!x.startsWith('--'))
const base=process.env.ZC_BASE||'http://127.0.0.1:47361'
const home=kit?pathToFileURL(resolve(kit,'index.html')).href:base+'/studio/highlights/'
const mode=kit?'archive':'web'
const root=resolve('.local/weave/friends/'+mode)
await mkdir(root,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-accelerated-2d-canvas']})
const errors=[],external=[],proof={source:mode,humanEvidence:false,journeys:[],variants:[]}
async function page(width,offline=true){
  const phone=width<600
  const context=await browser.newContext({acceptDownloads:true,offline,viewport:{width,height:phone?800:956},isMobile:phone,hasTouch:phone})
  await context.route(/^https?:/,r=>{
    if(!offline&&r.request().url().startsWith(base+'/'))return r.continue()
    external.push('nonlocal');return r.abort()
  })
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  const p=await context.newPage()
  p.setDefaultTimeout(12000)
  return p
}
async function hit(p,q){await p.locator(q).first()[p.viewportSize().width<600?'tap':'click']()}
const snap=(p,name)=>p.screenshot({path:join(root,name+'.jpg'),type:'jpeg',quality:91,fullPage:true})
async function dl(p,selector,filename){
  const waiting=p.waitForEvent('download')
  await hit(p,selector)
  const d=await waiting
  await d.saveAs(join(root,filename))
  return d.suggestedFilename()
}
const ready=async p=>{
  await p.waitForSelector('[data-state="ready"]')
  assert.equal(await p.locator('.zcplay').count(),1)
  assert.equal(parseFloat(await p.innerText('[data-score]')),0)
  assert(await p.locator('.zc-opening').isVisible())
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
}
async function receive(filename,width){
  const p=await page(width)
  await p.goto(pathToFileURL(join(root,filename)).href)
  await ready(p)
  assert.equal(await p.locator('#zc-config').count(),1)
  assert.equal(await p.locator('#zc-variations').count(),1)
  assert.equal(await p.locator('#pattern option').count(),3)
  assert.equal(await p.locator('canvas').count(),1)
  return p
}
const config=async p=>JSON.parse(await p.textContent('#zc-config'))
const key=async(p,v)=>{await p.keyboard.press(v,{delay:50});await p.waitForTimeout(135)}
const moves=async (p,...keys)=>{for(const k of keys)await key(p,k)}
async function journey(width){
  const z=String(width)
  const post=lookup.get('clip-74')
  const p=await page(width,!!kit)
  await p.goto(home+'?clip='+post.id)
  await p.waitForFunction(()=>document.querySelector('#media')?.readyState>=2)
  await hit(p,'#clutch')
  await p.waitForSelector('#stage .zcplay[data-state=ready]')
  assert.equal(await p.getAttribute('#stage','data-tick'),'248')
  assert.equal(await p.locator('#stage .zc-opening:visible').count(),0)
  await hit(p,'#stage [data-start]')
  await moves(p,'ArrowDown','Space')
  await p.waitForFunction(()=>Number.parseInt(document.querySelector('#stage [data-score]')?.textContent)===1)
  await hit(p,'#stage [data-pause]')
  await snap(p,z+'-handoff')
  await hit(p,'#after')
  await p.waitForSelector('#remix-panel:visible')
  await ready(p)
  await hit(p,'[data-quick="world"]')
  await p.waitForSelector('#portable:enabled')
  await dl(p,'#json',z+'-first.json')
  const first=JSON.parse(await readFile(join(root,z+'-first.json'),'utf8')).applied
  assert.notEqual(first.world,post.config.world)
  assert.equal(first.pattern,'pulse')
  const nameA=await dl(p,'#portable',z+'-first.html')
  await p.context().close()
  const friend=await receive(z+'-first.html',width<600?1280:360)
  assert.deepEqual(await config(friend),first)
  await friend.selectOption('#pattern','switch')
  await friend.selectOption('[data-change=feel]',first.feel==='snap'?'weight':'snap')
  await friend.selectOption('[data-change=difficulty]','easy')
  await friend.check('[data-challenge]')
  await friend.waitForSelector('.zc-goal')
  assert.match(await friend.innerText('#state'),/烤|蛋糕/)
  assert.match(await friend.innerText('#task'),/高价|7 币/)
  await hit(friend,'[data-start]')
  await moves(friend,'Space','ArrowRight','Space','ArrowRight','ArrowDown','Space')
  await friend.waitForFunction(()=>Number.parseInt(document.querySelector('[data-score]').textContent)>0)
  await hit(friend,'[data-pause]')
  const nameB=await dl(friend,'#download',z+'-friend.html')
  const feel=await friend.inputValue('[data-change=feel]')
  assert.notEqual(nameA,nameB)
  await hit(friend,'#restore')
  assert.equal(await friend.inputValue('#pattern'),'pulse')
  assert(!(await friend.isChecked('[data-challenge]')))
  await friend.context().close()
  const again=await receive(z+'-friend.html',width)
  const second=await config(again)
  assert.deepEqual(second,{...first,pattern:'switch',feel,difficulty:'easy',challenge:'decision'})
  assert.equal(await again.inputValue('#pattern'),'switch')
  assert(await again.isChecked('[data-challenge]'))
  await snap(again,z+'-friend')
  await again.selectOption('#pattern','sweep')
  await hit(again,'#restore')
  assert.equal(await again.inputValue('#pattern'),'switch')
  await again.uncheck('[data-challenge]')
  await again.selectOption('#pattern','sweep')
  const nameC=await dl(again,'#download',z+'-third.html')
  assert.notEqual(nameC,nameB)
  await again.context().close()
  const last=await receive(z+'-third.html',320)
  const third=await config(last)
  const {challenge,...normal}=second
  assert.deepEqual(third,{...normal,pattern:'sweep'})
  await hit(last,'[data-start]')
  for(const k of ['action','right','action','right','action']){
    await hit(last,'[data-key='+k+']')
    await last.waitForTimeout(170)
  }
  await last.waitForFunction(()=>Number.parseInt(document.querySelector('[data-score]').textContent)>0)
  await snap(last,z+'-last')
  await last.context().close()
  proof.journeys.push({startWidth:width,source:post.id,handoff:248,original:post.config,first,second,third,scored:['pulse','switch','sweep'],verifiedFreshContexts:3})
  console.log('OK',width,'video → cut → small order → remix → three isolated offline recipients')
}
async function everyLocalRule(){
  const p=await page(320)
  const patterns=['sweep','switch','pulse']
  for(const engine of available){
    const primary=plan(presets[engine],{seed:42,target:5,difficulty:'normal',picks:['~'+engine+'.sweep','~neon.base','~flow.standard']})
    const {html}=await makePortable(compact(primary))
    assert(!/https?:\/\//.test(html),engine)
    const path=join(root,'unit-'+engine+'.html')
    await writeFile(path,html)
    await p.goto(pathToFileURL(path).href)
    await ready(p)
    const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
    for (const pattern of patterns){
      await p.selectOption('#pattern',pattern)
      await ready(p)
      const cfg={...primary.config,pattern}
      assert.equal(await p.innerText('#decision'),describeMechanism(cfg).choice)
      assert.equal(await p.locator('.zc-opening b').innerText(),openingPrompt(cfg,createScene(cfg).snapshot()).question)
      assert.equal(await p.isVisible('#advanced'),!!goalsFor(cfg))
      if(goalsFor(cfg)){
        await p.check('[data-challenge]')
        for(const other of patterns)assert.equal(await p.isDisabled('#pattern option[value='+other+']'),!goalsFor({...cfg,pattern:other}))
        assert.equal(await p.locator('.zc-goal').count(),1)
        await p.uncheck('[data-challenge]')
      }
      await hit(p,'[data-start]')
      await key(p,'ArrowRight')
      await p.waitForSelector('.zc-opening',{state:'hidden'})
      assert.equal(await p.locator('#game canvas').count(),1)
      await hit(p,'#restore')
      assert.equal(await p.inputValue('#pattern'),'sweep')
      proof.variants.push({engine,pattern,goal:!!goalsFor(cfg)})
    }
  }
  await p.context().close()
  assert.equal(proof.variants.length,75)
  assert.equal(proof.variants.filter(x=>x.goal).length,11)
}
try{
  for(const width of [390,1320])await journey(width)
  if(!kit&&!process.argv.includes('--quick'))await everyLocalRule()
  assert.deepEqual(errors,[]);assert.deepEqual(external,[])
  await writeFile(join(root,'result.json'),JSON.stringify({...proof,errors,external},null,2)+'\n')
  console.log('OK',mode,proof.variants.length,'variant remounts, no external requests or errors')
}finally{await browser.close()}
