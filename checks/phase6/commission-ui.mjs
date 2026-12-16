// Simulate bad and stale model proposals (never submit an author's text or use credentials).
// A separate browser opens the real download entirely offline and uses native events.
import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {digest,inspectIdea} from '../../production/authoring/plan.mjs'
import {deliver} from '../../production/authoring/deliver.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const kit=process.argv[2],base=process.env.ZC_BASE||'http://127.0.0.1:47361'
const source=kit?pathToFileURL(resolve(kit,'editor.html')).href:base+'/studio/forge/'
const root=resolve('.local/weave/authoring/'+(kit?'kit':'web'))
const body=JSON.parse(await readFile(new URL('../../production/authoring/examples/snow.json',import.meta.url),'utf8'))
const {report}=inspectIdea(body)
const order=await deliver(body,{review:report.review})
const browser=await chromium.launch({channel:'msedge',headless:true})
const audit={source:kit?'archive':'web',model:kit?'off':'mock',human:false,results:[]},problems=[]
await mkdir(root,{recursive:true})
async function run(width){
  let delay=false,posts=0
  const touch=width<600,viewport={width,height:touch?844:946},options={viewport,isMobile:touch,hasTouch:touch,acceptDownloads:true}
  const context=await browser.newContext({...options,offline:!!kit})
  const mock=s=>({ids:['F2','west-cyberpunk-2077','F1'],reason:'UNTRUSTED-CONTENT-DO-NOT-USE',gaps:['不做自动核销']})
  await context.route(/^https?:/,async r=>{
    if(!kit&&r.request().url()===base+'/api/forge/ideas'){
      if(r.request().method()==='GET')return r.fulfill({json:{available:true}})
      posts++
      const data=r.request().postDataJSON()
      assert.equal(data.authorInitiated,true)
      if(delay)await new Promise(ok=>setTimeout(ok,450))
      return r.fulfill({json:mock(data.text)})
    }
    if(!kit&&r.request().url().startsWith(base+'/'))return r.continue()
    problems.push('unexpected network');return r.abort()
  })
  const p=await context.newPage()
  const monitor=p=>{p.setDefaultTimeout(10500);p.on('pageerror',e=>problems.push(e.message.slice(0,130)))}
  monitor(p)
  const tap=(p,s)=>p.locator(s).first()[touch?'tap':'click']()
  const snap=(page,slug,selector)=>page.locator(selector).first().screenshot({path:join(root,width+'-'+slug+'.jpg'),quality:89,type:'jpeg'})
  await p.goto(source)
  await tap(p,'#idea')
  const words=p.locator('#words'),apply=p.locator('#apply'),answer=p.locator('#suggestion')
  if(!kit){
    await words.fill('我要开车')
    await tap(p,'#ai:enabled')
    await p.locator('#suggestion .wish-role').first().waitFor()
    assert.match(await answer.innerText(),/模型与本地给出了相同的三款/)
    assert.ok(!(await answer.innerText()).includes('UNTRUSTED'))
    delay=true
    await words.fill('给我一款赛车')
    await tap(p,'#ai:enabled')
    await words.fill('现在改成手动躲避')
    await p.waitForTimeout(690)
    assert.ok(!(await apply.isVisible()))
    assert.equal(await answer.innerText(),'')
    delay=false
  }
  await words.fill(body.idea)
  await tap(p,kit?'#local':'#ai:enabled')
  const op='[data-operation="survive.sweep"]'
  await p.locator(op).first().waitFor()
  assert.ok(!(await apply.isVisible()))
  await tap(p,op)
  const detail=await answer.innerText()
  assert.match(detail,/替我走/)
  assert.match(detail,/雪岭晨光/)
  assert.match(detail,/灵敏/)
  assert.match(detail,/绕开追兵/)
  if(!kit){
    assert.match(detail,/保留本地建议/)
    assert.ok(!detail.includes('UNTRUSTED'))
    assert.equal(posts,3)
  }
  await snap(p,'proposal','#brief')
  await tap(p,'#apply')
  await p.waitForSelector('canvas[data-steer]')
  const get=async(selector,name)=>{
    const wait=p.waitForEvent('download')
    await tap(p,selector)
    const path=join(root,width+'-'+name)
    await (await wait).saveAs(path)
    const data=await readFile(path,'utf8')
    assert.equal(digest(data),order.receipt.sha256[name],name+' differs from local production output')
    return path
  }
  const share=await get('#portable:enabled','remix.html')
  const single=await get('#html:enabled','play.html')
  await context.close()
  const fresh=await browser.newContext({...options,offline:true})
  const q=await fresh.newPage()
  monitor(q)
  q.on('request',r=>{if(/^https?:/i.test(r.url()))problems.push('offline request')})
  await q.goto(pathToFileURL(share).href)
  const s=q.locator('.zcplay'),joy=s.locator('.zc-steer'),score=s.locator('[data-score]')
  const idle=async()=>assert.match(await score.innerText(),/^0\s*\/\s*5/)
  await tap(q,'[data-start]')
  await q.waitForTimeout(230)
  await idle()
  if(touch){
    const d=await fresh.newCDPSession(q),el=s.locator('canvas[data-steer]'),b=await el.boundingBox(),a=await s.locator('[data-key=action]').boundingBox()
    const at={x:Math.trunc(b.x+b.width*.40),y:Math.trunc(b.y+b.height*.63),id:1}
    const other={x:Math.trunc(a.x+a.width*.45),y:Math.trunc(a.y+a.height*.5),id:2}
    const steer={...at,x:at.x-54}
    const ev=async(type,...touchPoints)=>d.send('Input.dispatchTouchEvent',{type,touchPoints})
    await ev('touchStart',at)
    await ev('touchMove',{...at,x:at.x-2})
    await q.waitForTimeout(110)
    await idle();assert.ok(await joy.isVisible())
    await ev('touchMove',steer);await q.waitForTimeout(80)
    await ev('touchStart',steer,other);await q.waitForTimeout(105)
    assert.ok(await joy.isVisible())
    await snap(q,'two-fingers','.zcplay')
    assert.ok(await s.locator('[data-key=action][data-held]').count())
    await ev('touchEnd',other)
    await q.waitForTimeout(65)
    assert.equal(await s.locator('[data-key=action][data-held]').count(),0)
    assert.ok(await joy.isVisible())
    await ev('touchCancel')
    await joy.waitFor({state:'hidden'})
    await tap(q,'[data-reset]');await tap(q,'[data-start]')
    await ev('touchStart',at);await ev('touchMove',steer)
    await q.waitForTimeout(85)
    await q.keyboard.press('p')
    await joy.waitFor({state:'hidden'})
    await ev('touchEnd')
    await tap(q,'[data-start]')
    await q.waitForTimeout(1140)
    await idle()
    await ev('touchStart',at);await ev('touchMove',steer)
    await q.waitForFunction(()=>document.querySelector('[data-score]').innerText.trim().startsWith('1'))
    await ev('touchEnd')
    await joy.waitFor({state:'hidden'})
    await d.detach()
  }else{
    await q.keyboard.down('ArrowLeft')
    await q.waitForFunction(()=>document.querySelector('[data-score]').innerText.trim().startsWith('1'))
    await q.keyboard.up('ArrowLeft')
  }
  await snap(q,'score','.zcplay')
  assert.match(await score.innerText(),/^1\s*\/\s*5/)
  await tap(q,'[data-reset]');await idle()
  await q.goto(pathToFileURL(single).href)
  await tap(q,'[data-start]')
  await q.waitForTimeout(120);await idle()
  await fresh.close()
  audit.results.push({width,posts,hash:order.receipt.sha256['remix.html'],sameFixed:true,sameShare:true,points:1,reset:true,multitouch:touch})
  console.log('PASS',width,'model='+audit.model,'identical games, score and reset')
}
try{
  for(const size of [390,1320,320])await run(size)
  assert.deepEqual(problems,[])
  await writeFile(join(root,'result.json'),JSON.stringify(audit,null,2)+'\n')
}finally{await browser.close()}
