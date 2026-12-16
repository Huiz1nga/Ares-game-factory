// Render actual downloads, then drive their visible buttons and keys. No restoration by
// state injection, no reading the player's internals, no connection on the receiving end.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {starts} from '../../../studio/highlights/portable/choice/start.mjs'
import {inspect} from './goals.mjs'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {actions,play} from '../relay20/browser-play.mjs'
import {virtualClock} from '../../phase5c/playback.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const root=resolve(process.argv[2]||'.local/p22/invitations')
const base=process.env.ZC_BASE||'http://127.0.0.1:47361'
assert.equal(new URL(base).hostname,'127.0.0.1')
const kitFolder=process.env.ZC_CHALLENGE_KIT
const endpoint=kitFolder?pathToFileURL(resolve(kitFolder,'editor.html')).href:base+'/studio/forge/'
const frozen=JSON.parse(readFileSync(new URL('../../../docs/pm/evidence/round22/goals.json',import.meta.url)))
const sha=b=>createHash('sha256').update(b).digest('hex')
mkdirSync(root,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true})
const report={internal:true,realPeople:0,physicalDevice:false,mode:kitFolder?'unpacked':'web',engine:browser.version(),friendOffline:true,clock:'60Hz scripted keyboard presses at game pace. Touch & ordinary buttons also checked without clock control.',downloads:[],plays:[],fit:[],errors:[],blocked:0}
const save=()=>writeFileSync(join(root,'invitations.json'),JSON.stringify(report,null,2))
async function open(url,width,clock=false){
  const offline=url.startsWith('file:')
  const page=await browser.newPage({offline,serviceWorkers:'block',acceptDownloads:true,viewport:{width,height:width===320?712:850},
    isMobile:width<740,hasTouch:width<740,deviceScaleFactor:1,reducedMotion:'reduce'})
  page.setDefaultTimeout(12500)
  page.on('pageerror',e=>report.errors.push(String(e).slice(0,178)))
  page.on('request',request=>{if(/^https?:/.test(request.url())&&(offline||new URL(request.url()).origin!==base))report.blocked++})
  if(!offline)await page.route(/^https?:/,r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
  if(clock)await page.addInitScript(virtualClock)
  await page.goto(url)
  return page
}
const shot=(p,name)=>p.screenshot({path:join(root,name+'.jpg'),type:'jpeg',quality:89,animations:'disabled'})
async function fit(p,name,query){
  const data=await p.evaluate(q=>{
    const d=document.documentElement,w=d.clientWidth,els=Array.from(document.querySelectorAll(q)).filter(e=>e.offsetWidth>0)
    const off=els.filter(e=>{const b=e.getBoundingClientRect();return b.left< -1||b.right>w+1||b.width<40||b.height<40||e.scrollWidth-e.offsetWidth>3})
    return {width:w,overflow:d.scrollWidth-w,count:els.length,off:off.map(e=>e.textContent.slice(0,26))}
  },query)
  report.fit.push({name,...data});assert(data.count&&data.overflow<2&&!data.off.length,name+JSON.stringify(data))
}
async function download(p,name,el){
  const path=join(root,name+'.html')
  const [dl]=await Promise.all([p.waitForEvent('download'),el.click()])
  await dl.saveAs(path)
  const body=readFileSync(path,'utf8'),load=decodeReturn(body)
  const file={name,sha:sha(body),bytes:Buffer.byteLength(body),from:load.point?.end||null,goal:load.ticket?.key||null}
  report.downloads.push(file);return {...load,...file,url:pathToFileURL(path).href}
}
const item=(p,k)=>p.locator('dialog[open] [data-invite=item][data-goal="'+k+'"]')
const ctl=(p,key)=>p.locator('[data-invite="'+key+'"]')
async function exercise(out,name,exam,goal,proof,width){
  const p=await open(out.url,width,true)
  try{
    await p.locator('#game [data-start]').waitFor()
    await p.locator('#game .zc-invite[data-goal="'+goal.key+'"]').waitFor()
    await fit(p,name+'-receive','#game .zc-invite button,#game [data-start]')
    assert.equal(await p.locator('#game .zc-invite strong').innerText(),goal.title)
    const {c,fork,turn,data}=exam
    const runs=[turn.tape[1],turn.tape[2],data.extra?.[goal.key]]
    for(const outcome of ['miss','won']){
      const index=proof.findIndex(t=>t.r===outcome)
      if(index<0&&outcome==='miss')continue
      assert(index>=0)
      const hand=actions(c,turn,fork,runs[index],proof[index].at+2)
      const response=await p.evaluate(play,hand)
      report.plays.push({name,outcome,...response})
      assert.equal(response.first.result,'ready')
      assert.equal(response.last.result,outcome,name+' '+JSON.stringify(response))
      if(outcome==='won'){
        assert.equal(response.last.badge,'小挑战完成')
        await p.locator('#game .zc-invite').evaluate(e=>e.scrollIntoView({block:'start'}))
        await shot(p,name+'-won')
        await fit(p,name+'-won','#game .zc-invite button')
      }
      await p.evaluate(()=>document.querySelector('#game [data-invite=again]').click())
      assert.equal(await p.locator('#game .zc-invite').getAttribute('data-result'),'ready')
    }
  }catch(e){await shot(p,'failed-'+name);throw e}finally{await p.close()}
}
async function passOn(out,name,c,width){
  const p=await open(out.url,width)
  try{
    await p.locator('#game [data-start]').waitFor()
    await ctl(p,'detail').click()
    assert.equal(await ctl(p,'save').count(),0)
    await ctl(p,'close').click()
    const ordinary=await download(p,name+'-ordinary',p.locator('#download'))
    assert(!ordinary.point&&!ordinary.ticket);assert.deepEqual(ordinary.config,c)
    const next=c.target===3?5:3
    await p.locator('[data-target="'+next+'"]').click()
    await p.locator('[data-target="'+next+'"][aria-pressed=true]').waitFor()
    assert.equal(await p.locator('#game .zc-invite').count(),0)
    const recut=await download(p,name+'-my-edit',p.locator('#download'))
    assert(!recut.point&&!recut.ticket);assert.deepEqual(recut.config,{...c,target:next})
    if(name==='clip-109'){
      await ctl(p,'open').click()
      await fit(p,'reticket','dialog[open] button')
      await shot(p,'author-new-question')
      const chosen=await p.locator('[data-invite=item][aria-pressed=true]').getAttribute('data-goal')
      const challenge=await download(p,name+'-my-question',ctl(p,'save'))
      assert(!challenge.point&&challenge.ticket?.from==='start'&&challenge.ticket.key===chosen)
      await ctl(p,'close').click()
      const nextP=await open(challenge.url,390)
      try{
        await nextP.locator('#game [data-start]').waitFor()
        assert.equal(await nextP.locator('#game .zc-invite').getAttribute('data-goal'),chosen)
        await nextP.locator('#game [data-start]').tap()
        await nextP.locator('#game [data-key=action]').tap()
        await nextP.locator('#game .zcplay[data-state=playing]').waitFor()
        await nextP.locator('[data-change="difficulty"]').selectOption('hard')
        const third=await download(nextP,name+'-third',nextP.locator('#download'))
        assert(!third.point&&!third.ticket)
        assert.deepEqual(third.config,{...c,target:next,difficulty:'hard'})
        const last=await open(third.url,320)
        try{
          await last.locator('#game [data-start]').waitFor()
          assert.equal(await last.locator('[data-change=difficulty]').inputValue(),'hard')
          await last.locator('#game [data-start]').tap()
          await last.locator('#game [data-key=right]').tap()
          await last.locator('#game .zcplay[data-state=playing]').waitFor()
          await shot(last,'third-revision')
          report.chain={author:out.sha,recipient:challenge.sha,third:third.sha,target:next,difficulty:'hard',touchTaps:true}
        }finally{await last.close()}
      }finally{await nextP.close()}
    }
  }catch(e){await shot(p,'pass-failed-'+name);throw e}finally{await p.close()}
}
try{
  let n=0
  for(const [id,stage] of Object.entries(starts)){
    if(process.env.ZC_ONLY&& !process.env.ZC_ONLY.split(',').includes(id))continue
    const width=[320,390,1366][n++%3],author=await open(endpoint+'?stage='+id,width)
    try{
      const exam=await inspect(stage)
      await author.locator('#player .zc-invite').waitFor()
      assert.equal(await author.locator('#player .zc-invite').getAttribute('data-result'),'ready')
      await ctl(author,'detail').click()
      await fit(author,id+'-choose','dialog[open] button')
      await shot(author,'choose-'+id)
      for(const [i,g]of exam.list.entries()){
        const name=id+'-'+g.key
        await item(author,g.key).click()
        const file=await download(author,name,ctl(author,'save'))
        const expected=await makePortable(stage.recipe,undefined,{point:stage.point,ticket:g.ticket})
        assert.equal(file.sha,sha(expected.html))
        assert.deepEqual(file.point,stage.point);assert.deepEqual(file.ticket,g.ticket)
        const proof=frozen.episodes.find(x=>x.id===id).goals.find(x=>x.key===g.key).proof
        await exercise(file,name,exam,g,proof,[390,1366,320][(n+i)%3])
        if(i===0)await passOn(file,id,exam.c,width)
        console.log('verified',name,width)
        save()
      }
    }catch(e){await shot(author,'failed-'+id);throw e}finally{await author.close()}
  }
  if(!process.env.ZC_ONLY){assert.equal(report.plays.filter(a=>a.outcome==='won').length,frozen.episodes.reduce((n,x)=>n+x.goals.length,0));assert(report.chain)}
  assert.equal(report.blocked,0);assert.deepEqual(report.errors,[])
}finally{save();await browser.close()}
