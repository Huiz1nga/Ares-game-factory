import {begin,hash,source} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [name,sizes='320x568,390x844,667x375,480x320,1440x900',paths='guide,idea,library']=process.argv.slice(2)
const {dir,browser,data,save,open}=await begin(name)
const entry={guide:'.cta a.solid',idea:'a.say',library:'.cta a.line'}
const titles=[['星露谷物语','E2'],['空洞骑士','A3'],['光遇','SKY']]
function target(el){
  const {x,y,width:w,height:h}=el.getBoundingClientRect()
  const pct=Math.round(Math.max(0,Math.min(innerWidth,x+w)-Math.max(0,x))*Math.max(0,Math.min(innerHeight,y+h)-Math.max(0,y))*100/(w*h))||0
  const cx=Math.round(x+w/2),cy=Math.round(y+h/2)
  const at=(a,b)=>document.elementFromPoint(a,b)
  const under=at(cx,cy)
  const scan=[]
  for(const j of [.5,.25,.75,.1,.9])for(const i of [.5,.2,.8]){
    const a=Math.floor(x+i*w),b=Math.floor(y+j*h)
    if(el.contains(at(a,b)))scan.push([a,b])
  }
  return {text:(el.innerText||el.ariaLabel||el.placeholder||'').trim().slice(0,64),
    pos:[x,y,w,h].map(Math.round),scroll:[scrollY,el.closest('.sheet-body,#list,dialog')?.scrollTop||0],
    center:el.contains(under),over:el.contains(under)?null:under?under.tagName+'#'+under.id+'.'+under.className:'outside',
    pct,hit:scan.length,point:el.contains(under)?[cx,cy]:scan[0]||null,disabled:el.disabled||false}
}
async function run(io,r){
  const {p,context,touch,wait}=io
  const state=await context.storageState()
  assert.equal(state.cookies.length+state.origins.length,0)
  r.clean=true
  const see=async key=>{
    const frame=r.route+'-'+r.width+'-'+key+'.png'
    const bytes=await p.screenshot({type:'png'})
    await writeFile(new URL(frame,dir),bytes)
    r.images.push({frame,sha256:hash(bytes),time:new Date().toISOString()})
  }
  const pause=async()=>{await wait();await p.waitForTimeout(230)}
  const mark=async(sel,key,photo=false,click=true)=>{
    r.stage=key
    const el=p.locator(sel).first()
    await el.waitFor({state:'visible'})
    const item={key,sel,before:await el.evaluate(target)}
    r.taps.push(item)
    if(item.before.pct<100||!item.before.center){
      await el.scrollIntoViewIfNeeded()
      await pause()
    }
    item.natural=await el.evaluate(target)
    if(!item.natural.center){
      await see(key+'-edge')
      await el.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}))
      await pause()
    }
    item.after=await el.evaluate(target)
    if(photo||!item.after.center)await see(key)
    assert.ok(item.after.point&&!item.after.disabled,key+' blocked')
    if(click){
      const [x,y]=item.after.point
      if(touch)await p.touchscreen.tap(x,y)
      else await p.mouse.click(x,y)
      item.tapped=true
      if(key==='entry'||key==='build'){
        const path=key==='entry'&&r.route==='library'?'/studio/':'/studio/forge/'
        await p.waitForURL(url=>url.pathname===path,{waitUntil:'domcontentloaded',timeout:15000})
      }
      await p.waitForTimeout(100)
      await p.waitForLoadState('domcontentloaded')
      await wait()
    }
  }
  const visible=async sel=>{await p.waitForSelector(sel);await pause()}
  const hide=async sel=>{await p.locator(sel).waitFor({state:'hidden'});await pause()}
  try{
    await p.goto(source+'/',{waitUntil:'domcontentloaded',timeout:20000})
    await visible('.cta')
    r.links=Object.fromEntries(await Promise.all(Object.entries(entry).map(async([k,v])=>[k,await p.locator(v).first().evaluate(target)])))
    if(r.route==='guide')await see('home')
    await mark(entry[r.route],'entry')
    if(r.route==='guide'){
      r.chosen=[];r.groups=[]
      for(let i=0;i<3;i++){
        await visible('#choose[open] #list [data-choice]')
        const title=await p.locator('#choose-title').innerText()
        assert.ok(title.includes(i+1+' / 3'),title)
        const sel='#list [data-choice]:enabled'
        r.chosen.push(await p.locator(sel).first().evaluate(b=>b.querySelector('b').firstChild.textContent))
        const bar=await p.locator('#filters').evaluate(e=>({height:e.clientHeight,scroll:e.scrollHeight,display:getComputedStyle(e).display}))
        const active=await p.locator('#filters button').first().evaluate(target)
        const list=await p.locator('#list').evaluate(target)
        r.groups.push({title,bar,active,list})
        if(!i)await see('arrival')
        await mark(sel,'slot'+i,true)
      }
      await hide('#choose')
    }else if(r.route==='idea'){
      await visible('#brief[open] #words')
      await see('arrival')
      await mark('#words','text')
      r.idea='想做雪山里自由滑翔穿过圆环的小游戏，手感平顺，难度轻松。'
      await p.locator('#words').fill(r.idea)
      await mark('#local','match')
      await visible('#apply')
      r.suggestion=await p.locator('#suggestion').innerText()
      await mark('#apply','apply',true)
      await hide('#brief')
    }else{
      await visible('#results [data-do=detail]')
      await see('arrival')
      r.chosen=[]
      r.info=[]
      for(const [i,[title,id]] of titles.entries()){
        await mark('#query','query'+i)
        await p.locator('#query').fill(title)
        const row='#results [data-do=detail][data-id="'+id+'"]'
        await visible(row)
        await mark(row,'result'+i,i===0)
        await visible('#sheet[open] #sheet-title')
        const heading=await p.locator('#sheet-title').innerText()
        assert.ok(heading.includes(title),heading)
        r.chosen.push(title)
        const pick='#sheet [data-do=use-forge][data-i="'+i+'"]'
        const info={heading,close:await p.locator('#sheet [data-do=close]').first().evaluate(target),picks:await p.locator('#sheet [data-do=use-forge]').evaluateAll(es=>es.map(el=>el.innerText))}
        r.info.push(info)
        if(!i)await see('detail')
        await mark(pick,'use'+i,true)
        await hide('#sheet')
        info.tray=await p.locator('#weave-dock').innerText()
        assert.ok(info.tray.includes(title),info.tray)
      }
      await mark('#weave-dock .tray-actions a.primary','build',true)
    }
    r.stage='ready'
    await visible('.zcplay[data-state=ready]')
    r.roles=await p.locator('[data-slot] b').allInnerTexts()
    r.page=p.url().slice(source.length)
    assert.equal(r.roles.length,3)
    if(r.chosen)assert.deepEqual(r.roles,r.chosen)
    else assert.ok(r.roles.every(s=>r.suggestion.includes(s)))
    await see('after')
    await mark('.zcplay [data-start]','start',true)
    await visible('.zcplay[data-state=playing]')
    r.started=true
    if(touch)await mark('.zcplay [data-key=action]','action')
    else await p.keyboard.press('Space')
    await mark('.zcplay [data-pause]','pause')
    await visible('.zcplay[data-state=paused]')
    r.paused=true
    r.stage='done'
  }catch(e){
    r.failure=e.message.slice(0,360)
    await see('fail').catch(()=>{})
  }
}
try{
  for(const size of sizes.split(','))for(const route of paths.split(',')){
    assert.ok(Object.hasOwn(entry,route))
    assert.match(size,/^\d+x\d+$/)
    const [width,height]=size.split('x').map(Number)
    const io=await open(width,height)
    const r={width,height,route,stage:'home',time:new Date().toISOString(),images:[],taps:[]}
    data.cases.push(r)
    try{await run(io,r)}finally{await io.finish();await save()}
    console.log(name,size,route,r.stage,r.failure||r.roles,r.taps.filter(x=>!x.after?.center).map(x=>x.key),data.errors.slice(-2))
  }
}finally{await browser.close();await save()}
if(data.errors.length||data.cases.some(c=>c.failure))process.exitCode=1
