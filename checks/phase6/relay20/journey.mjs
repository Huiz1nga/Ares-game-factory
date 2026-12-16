// Real-browser rehearsal. No account and no network outside this one loopback server.
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {programs} from '../../../studio/highlights/decide/programs.mjs'
import {starts} from '../../../studio/highlights/portable/choice/start.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const mode=process.argv[2]||'web'
assert(['web','kit','show'].includes(mode))
const base=process.env.ZC_BASE||'http://127.0.0.1:47361'
assert.equal(new URL(base).hostname,'127.0.0.1')
const path=resolve(process.argv[3]||'.local/p20/dist-b')
const main=mode==='show'?join(path,'造场-这局你来破.html'):mode==='kit'?join(path,'choose.html'):null
const stage=main?pathToFileURL(main).href:base+'/studio/highlights/decide/'
const out=resolve(process.argv[4]||'.local/p20/it-'+mode)
mkdirSync(out,{recursive:true})
const hash=s=>createHash('sha256').update(s).digest('hex')
const report={mode,internal:true,humanEvidence:false,onPhone:false,headless:true,original:main?hash(readFileSync(main)):null,
  launch:[],returned:[],observed:[],errors:[],offsite:0}
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME})
report.engine=browser.version()
const allowed=new Set(programs.map(x=>x.id))
const write=()=>writeFileSync(join(out,'audit.json'),JSON.stringify(report,null,2)+'\n')
const first=process.argv.includes('--smoke')
async function open(href,w=390,reduced=true){
  const p=await browser.newPage({viewport:{width:w,height:w===320?700:w===390?844:820},isMobile:w<750,hasTouch:w<750,
    deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference',acceptDownloads:true})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>report.errors.push(String(e).slice(0,137)))
  p.on('console',e=>{if(e.type()==='error'&&!/Failed to load resource: net::ERR_FAILED/.test(e.text()))report.errors.push(e.text().slice(0,159))})
  await p.route(/^https?:\/\//,route=>{
    if(mode==='web'&&new URL(route.request().url()).origin===base)return route.continue()
    report.offsite++;return route.abort()
  })
  await p.goto(href,{waitUntil:'domcontentloaded'})
  return p
}
async function shot(p,stem){await p.screenshot({path:join(out,stem+'.jpg'),type:'jpeg',quality:88})}
async function fit(p,what,sel){
  const geometry=await p.locator('body').evaluate((el,q)=>{
    const doc=el.ownerDocument,w=doc.documentElement.clientWidth
    const visible=Array.from(doc.querySelectorAll(q)).filter(e=>e.offsetWidth)
    const sub=visible.filter(e=>{const b=e.getBoundingClientRect();return b.left< -2||b.right>w+2||b.width<40||b.height<40}).map(e=>[e.id||e.innerText.slice(0,15),e.offsetWidth,e.offsetHeight])
    return {width:w,overflow:doc.documentElement.scrollWidth-w,count:visible.length,sub}
  },sel)
  assert(geometry.count>0,what+' no target controls')
  assert(geometry.overflow<3,what+' horizontal overflow '+geometry.overflow)
  report.observed.push({what,...geometry})
  return geometry
}
async function file(p,button,name){
  const [download]=await Promise.all([p.waitForEvent('download'),button.click()])
  const local=join(out,name)
  await download.saveAs(local)
  const bytes=readFileSync(local)
  return {...decodeReturn(bytes.toString('utf8')),sha:hash(bytes),bytes:bytes.length,url:pathToFileURL(local).href}
}
async function pair(p,arm){
  const box=p.locator('dialog.zc-split[open]')
  await box.waitFor()
  if(arm===null){await box.locator('[data-pick="0"]').click();arm=0}
  await box.locator('[data-pick="'+arm+'"][data-seen=true]').waitFor()
  const one=(await box.locator('.zc-split-status').innerText()).trim()
  await box.locator('[data-pick="'+(1-arm)+'"]').click()
  await box.locator('.zc-finish:not([hidden]) canvas').last().waitFor()
  const proof=await box.evaluate(el=>{
    const canvases=Array.from(el.querySelectorAll('.zc-finish canvas'))
    return {names:Array.from(el.querySelectorAll('.zc-finish b'),x=>x.textContent),
      summary:Array.from(el.querySelectorAll('.zc-finish span'),x=>x.textContent),
      distinct:canvases.length===2&&canvases[0].toDataURL('image/jpeg',.75)!==canvases[1].toDataURL('image/jpeg',.75),
      overflow:el.scrollWidth-el.clientWidth}
  })
  assert.equal(proof.summary[arm],one)
  assert.notEqual(proof.summary[0],proof.summary[1])
  assert(proof.distinct)
  assert(proof.overflow<=2)
  return proof
}
function stageOf(p){return mode==='show'?p.frameLocator('#film-host iframe'):p}
async function menu(p,id){
  assert(allowed.has(id))
  const g=stageOf(p)
  await g.locator('main:not([inert]) #question').waitFor()
  const i=programs.findIndex(t=>t.id===id)
  if(i>2)await g.locator('[data-group="'+Math.floor(i/3)+'"]').click()
  await g.locator('[data-case="'+id+'"]').click()
  await g.locator('[data-case="'+id+'"][aria-pressed=true]').waitFor()
  assert.equal((await g.locator('#question').innerText()).trim(),programs[i].question)
  const video=g.locator('#film')
  await g.locator('#cut').evaluate(e=>e.decode())
  if(await video.evaluate(e=>e.hidden))await g.locator('#toggle').click()
  await video.evaluate(e=>new Promise((ok,no)=>{
    const until=performance.now()+6800
    function check(){
      if(e.currentTime>0&&e.videoWidth>0&&e.readyState>=2)return ok()
      if(e.error||performance.now()>until)return no(new Error('cannot play '+e.currentTime+' code '+e.error?.code))
      setTimeout(check,55)
    }
    check()
  }))
  if(!await video.evaluate(v=>v.hidden))await g.locator('#freeze').click()
  await g.locator('#cut:not([hidden])').waitFor()
  const info=await video.evaluate(e=>({width:e.videoWidth,height:e.videoHeight,duration:e.duration}))
  assert(Math.abs(info.duration-programs[i].frames/30)<.08)
  return {g,info}
}
async function one(item,i){
  const w=[390,1366,320][(i+['web','kit','show'].indexOf(mode))%3],id=item.id,arm=i%2
  const p=await open(stage,w)
  try{
    const {g,info}=await menu(p,id)
    const before=await fit(g,id+'-gallery','.pick,#enter,#save')
    assert(!before.sub.length,JSON.stringify(before))
    if(i<3||i===6||i===7)await shot(p,id+'-menu-'+w)
    const sample=starts[id],config=readRecipe(sample.recipe).config
    const cut=await file(p,g.locator('#save'),id+'-gallery.html')
    assert.deepEqual(cut.point,sample.point)
    assert.deepEqual(cut.config,config)
    assert.deepEqual(cut.ticket,item.ticket)
    assert.equal((await g.locator("#task").innerText()).trim(),item.task)
    await g.locator('[data-side='+(arm?'b':'a')+']').click()
    const show=await pair(p,arm)
    assert(show.names.every((v,n)=>v.includes(item.labels[n])),id)
    const pairFit=await fit(p,id+'-pair','dialog[open] [data-pick],dialog[open] [data-enter]')
    assert(!pairFit.sub.length,JSON.stringify(pairFit))
    await shot(p,id+'-pair-'+w)
    await p.locator('dialog[open] [data-enter]').click()
    await p.locator('#player [data-start]').waitFor()
    assert.equal(await p.locator('#player .zcplay').getAttribute('data-state'),'ready')
    assert.match(await p.locator('#share-start').innerText(),/从接力点/)
    assert.match(await p.locator('#player [data-start]').innerText(),/接手/)
    await p.locator('#player .zc-split').waitFor({state:'detached'})
    assert.equal(await p.locator('#player canvas').count(),1,'the two preview buffers must be gone')
    if(i===0){
      await p.locator('#player [data-split=open]').click()
      const reopened=p.locator('dialog.zc-split[open]')
      await reopened.locator('canvas[aria-label="选择前的实机画面"]').waitFor()
      assert.equal(await reopened.locator('[data-seen=true]').count(),0)
      await reopened.locator('[data-close]').click()
      await p.locator('#player .zc-split').waitFor({state:'detached'})
      assert.equal(await p.locator('#player canvas').count(),1)
    }
    const action=await fit(p,id+'-workbench','#player [data-baton=edit],#player [data-split=open],#player [data-baton=send]')
    assert(!action.sub.length,JSON.stringify(action))
    const saved=await file(p,p.locator('#player [data-baton=send]'),id+'-replay.html')
    assert.deepEqual(saved.point,sample.point,'preview must not change the attached point')
    assert.deepEqual(saved.config,config)
    assert(!saved.ticket)
    await p.locator('#player [data-baton=edit]').click()
    const box=p.locator('#quick-edit')
    const target=config.target===3?5:3
    await box.locator('[data-quick="'+target+'"]').click()
    assert.match(await box.locator('[data-hint-edit]').innerText(),/移除/)
    await box.locator('[data-back]').click()
    await p.locator('#quick-edit').waitFor({state:'detached'})
    assert.match(await p.locator('#share-start').innerText(),/从接力点/)
    if(id==='clip-101'){
      await challenge(p,item,config,w)
    }else{
      await p.locator('#player [data-baton=edit]').click()
      await box.locator('[data-quick="'+target+'"]').click()
      await box.locator('[data-apply]').click()
      await p.locator('#target [data-value="'+target+'"][aria-pressed=true]').waitFor()
      await p.locator('#portable:enabled').waitFor()
      assert.match(await p.locator('#share-start').innerText(),/从头/)
      const changed=await file(p,p.locator('#portable'),id+'-changed.html')
      assert.equal(changed.point,null)
      assert.deepEqual(changed.config,{...config,target})
      {
        const other=await open(changed.url,w)
        try{
          await other.locator('#game [data-start]').waitFor()
          assert.equal(await other.locator('#game [data-start]').innerText(),'开始试玩')
          assert.equal(await other.locator('[data-target][aria-pressed=true]').getAttribute('data-target'),String(target))
          const difficulty=changed.config.difficulty==='hard'?'easy':'hard'
          const menu=other.locator('[data-change=difficulty]')
          assert.equal(await menu.inputValue(),changed.config.difficulty)
          await menu.selectOption(difficulty)
          assert.equal(await menu.inputValue(),difficulty)
          const second=await file(other,other.locator('#download'),id+'-friend.html')
          assert.equal(second.point,null)
          assert.deepEqual(second.config,{...changed.config,difficulty})
          assert.notEqual(second.sha,changed.sha)
          assert(!second.ticket)
          const newFriend=await open(second.url,w)
          try{
            await newFriend.locator('#game [data-start]').waitFor()
            assert.equal(await newFriend.locator('[data-change=difficulty]').inputValue(),difficulty)
            await newFriend.locator('#game [data-start]').click()
            await newFriend.waitForTimeout(190)
            assert.equal(await newFriend.locator('#game .zcplay').getAttribute('data-state'),'playing')
            await shot(newFriend,id+'-again-'+w)
          }finally{await newFriend.close()}
          report.returned.push({id,first:changed.sha,next:second.sha,target,rule:config.pattern,prior:changed.config.difficulty,difficulty,opened:true})
        }finally{await other.close()}
      }
    }
    report.launch.push({id,w,arm,media:info,point:saved.point.end,cut:cut.sha,replay:saved.sha,show})
    console.log('checked',mode,id,w)
    write()
  }catch(e){await shot(p,'failure-'+id).catch(()=>{});throw e}
  finally{await p.close()}
}
async function challenge(p,item,config,w){
  const box=p.locator('#quick-edit')
  await p.locator('#player [data-baton=edit]').click()
  await box.locator('[data-add]').click()
  await box.locator('[data-apply]').click()
  await p.locator('#player [data-baton=retrace]').click()
  await p.locator('#player [data-baton=attach-retrace]').waitFor()
  assert.match(await p.locator('#player [data-caption]').innerText(),/首幕由小砚/)
  assert.match(await p.locator('#share-start').innerText(),/从头/)
  await p.locator('#player [data-split=open]').click()
  const proof=await pair(p,null)
  assert(proof.summary.some(x=>x.includes('首尾都是小砚')))
  await shot(p,'new-rule-'+w)
  await p.locator('dialog[open] [data-close]').click()
  await p.locator('#player [data-baton=attach-retrace]').click()
  const old=await file(p,p.locator('#player [data-baton=send]'),'story-add.html')
  assert.deepEqual(old.config,{...config,challenge:'decision'})
  assert.deepEqual(old.point.runs,starts[item.id].point.runs)
  await p.locator('#player [data-baton=clear]').click()
  assert.match(await p.locator('#share-start').innerText(),/从头/)
  assert.doesNotMatch(await p.locator('#notice').textContent(),/朋友能直接接手/)
  const fresh=await file(p,p.locator('#portable'),'story-clear.html')
  assert.equal(fresh.point,null)
  assert.deepEqual(fresh.config,old.config)
  const other=await open(old.url,w)
  try{
    await other.locator('#game [data-baton=again]').waitFor()
    await other.locator('[data-challenge]').uncheck()
    await other.locator('#game [data-baton=retrace]').click()
    const off=await file(other,other.locator('#download'),'story-friend-off.html')
    assert.equal(off.point,null)
    assert.deepEqual(off.config,config)
    assert.match(await other.locator('#game [data-caption]').innerText(),/首幕由小砚/)
    assert.equal(new Set([old.sha,fresh.sha,off.sha]).size,3)
    const last=await open(off.url,w)
    try{
      await last.locator('#game [data-start]').waitFor()
      assert.equal(await last.locator('[data-challenge]').isChecked(),false)
      await last.locator('#game [data-start]').click()
      await last.locator('#game .zcplay[data-state=playing]').waitFor()
      await shot(last,item.id+'-again-'+w)
    }finally{await last.close()}
    report.returned.push({id:item.id,attached:old.sha,fresh:fresh.sha,base:off.sha,replay:old.point.end,advanced:proof,opened:true})
  }finally{await other.close()}
}
async function nav(){
  if(mode!=='show'){
    const href=mode==='web'?base+'/studio/highlights/':pathToFileURL(join(path,'index.html')).href
    const home=await open(href,320)
    try{
      await home.locator('#decide').waitFor()
      await home.locator('#decide').click()
      await home.locator('main:not([inert]) #question').waitFor()
      assert.equal(await home.locator('#question').innerText(),programs[0].question)
      await home.locator('#inbox').click()
      await home.locator('#receive:enabled').waitFor()
      assert.match(await home.locator('#notice').innerText(),/打开朋友的版本/)
      await home.locator('#file').setInputFiles(join(out,'clip-105-gallery.html'))
      await home.locator('#return-stage iframe').waitFor()
      await shot(home,'receive-320')
      report.imported=true
    }finally{await home.close()}
  }
}
try{
 const chosen=first?programs.filter(x=>['clip-105','clip-101','workshop'].includes(x.id)):programs
 for(const item of chosen)await one(item,programs.indexOf(item))
 await nav()
 assert.equal(report.errors.length,0,JSON.stringify(report.errors.slice(0,3)))
 assert.equal(report.offsite,0)
 assert.equal(report.launch.length,chosen.length)
 assert.equal(report.returned.length,chosen.length)
 report.complete=!first
 console.log(mode,'endpoints',report.launch.length,'further changes',report.returned.length,'errors',report.errors.length)
}finally{write();await browser.close()}
