// Start at an unresolved row, explicitly accept both choices in the editor,
// then use the downloaded game's own selector for two further variations.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {choicesFor} from '../../../studio/highlights/portable/choice/index.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {virtualClock,factory} from '../../phase5c/playback.mjs'
import {actions,play} from './browser-play.mjs'

const dir=resolve(process.argv[2]||'.local/p20/extra')
mkdirSync(dir,{recursive:true})
const data=f=>JSON.parse(readFileSync(f,'utf8'))
const path=name=>join(dir,name)
const url=f=>pathToFileURL(f).href
const hash=s=>createHash('sha256').update(s).digest('hex')
const editor=process.argv[3]||path('造场-离线工作台.html')
const row=data('docs/pm/evidence/round20/matrices.json').matrices.fixed.rows[56]
assert.equal(row.n,57);assert(!row.ready)
const kit=batonKit(),{chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const program=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true})
const report={actualPeople:0,syntheticAnswers:true,offline:true,browser:program.version(),editor:hash(readFileSync(editor)),
  errors:[],requests:0,choices:[],downloads:[],cases:[]}
const shot=(p,f)=>p.screenshot({path:path(f+'.jpg'),type:'jpeg',quality:91,animations:'disabled'})
let lastPage
async function open(href,w,clock=false){
  const p=await program.newPage({viewport:{width:w,height:w<400?796:860},offline:true,
    hasTouch:w<500,isMobile:w<500,deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block',reducedMotion:'reduce'})
  p.on('pageerror',e=>report.errors.push(String(e).slice(0,200)))
  p.on('request',q=>{if(/^https?:/.test(q.url()))report.requests++})
  p.setDefaultTimeout(7800)
  if(clock)await p.addInitScript(virtualClock)
  await p.goto(href)
  lastPage=p
  return p
}
async function take(p,selector,name){
  const [d]=await Promise.all([p.waitForEvent('download'),p.locator(selector).click()])
  await d.saveAs(path(name))
  const src=readFileSync(path(name),'utf8')
  const desc={name,sha256:hash(src),bytes:Buffer.byteLength(src)}
  report.downloads.push(desc)
  if(name.endsWith('.json'))return JSON.parse(src)
  const parsed=decodeReturn(src)
  desc.challenge=parsed.ticket?.key||null
  desc.from=parsed.ticket?.from||null
  return {...parsed,href:url(path(name))}
}
async function fit(p,selectors){
  const x=await p.evaluate(arg=>{
    const w=document.documentElement.clientWidth
    const arr=Array.from(document.querySelectorAll(arg)).filter(x=>x.offsetWidth)
    const bad=arr.filter(x=>{const b=x.getBoundingClientRect()
      return b.left< -1||b.right>w+1||b.width<40||b.height<40||x.scrollWidth>x.offsetWidth+3})
    return {w,total:arr.length,delta:document.documentElement.scrollWidth-w,bad:bad.map(x=>x.innerText)}
  },selectors)
  assert(x.total>0&&x.delta<2&&!x.bad.length,JSON.stringify(x))
  return x
}
async function issue(p,file){
  await p.locator('[data-invite=open]').click()
  await p.locator('dialog[open] [data-invite=item][data-goal=next]').waitFor()
  const q=await take(p,'dialog[open] [data-invite=save]',file)
  await p.locator('dialog[open] [data-invite=close]').click()
  assert(!q.point&&q.ticket?.from==='start'&&q.ticket.key==='next')
  return q
}
async function tryGame(source,width){
  const c=source.config,pattern=c.pattern
  const make=await factory(c),{fork,goals,data}=choicesFor(c)
  const turn=fork.pick(make,c,kit,data)
  const [g]=goals.list({create:make,c,kit,fork,turn,point:null})
  const win=turn.pair.findIndex(s=>s.score===1)
  const name=pattern+'-'+width
  const item={pattern,width,feel:c.feel,name,title:g.title,positive:win}
  report.cases.push(item)
  assert.deepEqual(g.ticket,source.ticket)
  const p=await open(source.href,width)
  await p.locator('#game .zc-invite[data-goal=next]').waitFor()
  assert.equal(await p.locator('.zc-invite strong').innerText(),g.title)
  item.fit=await fit(p,'#game .zc-invite button,#game [data-start],#game [data-split=open]')
  await p.locator('#game [data-split=open]').click()
  for(const i of [0,1]){
    await p.locator('.zc-split [data-pick="'+i+'"]').click()
    await p.locator('.zc-split [data-pick="'+i+'"][data-seen=true]').waitFor()
  }
  const both=p.locator('.zc-finish:not([hidden]) section span')
  await both.last().waitFor()
  assert.deepEqual(await both.allInnerTexts(),turn.impact.summary)
  item.comparison=await both.allInnerTexts()
  item.split=await fit(p,'.zc-split [data-pick],.zc-split [data-enter]')
  await shot(p,'split-'+name)
  await p.locator('.zc-split [data-close]').click()
  assert.equal(await p.locator('.zc-invite').getAttribute('data-result'),'ready')
  await p.close()
  const q=await open(source.href,width,true)
  await q.locator('#game [data-start]').waitFor()
  for(const expected of ['playing','won']){
    const k=expected==='won'?win:1-win
    const tape=turn.tape[k+1]
    const result=await q.evaluate(play,actions(c,turn,fork,tape,fork.count(tape)))
    item[expected]=result
    assert.equal(result.first.result,'ready')
    assert.equal(result.last.result,expected,name+' '+JSON.stringify(result))
    if(expected==='won'){
      await q.locator('.zc-invite').evaluate(el=>el.scrollIntoView({block:'start'}))
      await shot(q,'won-'+name)
    }
    await q.evaluate(()=>document.querySelector('[data-invite=again]').click())
    assert.equal(await q.locator('.zc-invite').getAttribute('data-result'),'ready')
  }
  await q.close()
  console.log('verified',name,g.title)
}
try{
  const p=await open(url(editor)+'?ids='+row.ids.join(',')+'&try=1',1366)
  for(const pick of ['~relay.pulse','~ink.anime']){
    const btn=p.locator('.rehearse [data-pick="'+pick+'"]')
    await btn.waitFor()
    assert.equal(await p.locator('.rehearse [data-pick]').first().getAttribute('data-pick'),pick)
    await btn.click()
    await p.locator('.rehearse-game [data-start]').waitFor()
    await shot(p,'select-'+report.choices.length)
    report.choices.push(pick)
    await p.locator('.rehearse-confirm .primary').click()
  }
  await p.locator('#player [data-start]').waitFor()
  const recipe=await take(p,'#json','new.json')
  const chosen=readRecipe(recipe)
  assert.deepEqual(chosen.ids,row.ids)
  assert.deepEqual(chosen.options.picks.slice(0,2),report.choices)
  assert.equal(chosen.config.engine,'relay')
  assert.equal(chosen.coverage,'custom')
  const first=await issue(p,'pulse.html')
  assert.deepEqual(first.config,chosen.config)
  await p.close()
  await tryGame(first,390)
  let src=first
  for(const [pattern,width,feel] of [['sweep',320,'flow'],['switch',1366,'weight']]){
    const edit=await open(src.href,width)
    await edit.locator('#game [data-start]').waitFor()
    await edit.locator('#pattern').selectOption(pattern)
    await edit.locator('[data-change=feel]').selectOption(feel)
    await edit.locator('[data-target="3"]').click()
    await edit.locator('[data-target="3"][aria-pressed=true]').waitFor()
    const own=await take(edit,'#download',pattern+'-plain.html')
    assert(!own.ticket&&!own.point)
    assert.deepEqual(own.config,{...src.config,pattern,feel,target:3})
    src=await issue(edit,pattern+'.html')
    assert.deepEqual(src.config,own.config)
    await edit.close()
    await tryGame(src,width)
  }
  const t=await open(url(editor),390)
  await t.locator('#receive').waitFor()
  const [file]=await Promise.all([t.waitForEvent('filechooser'),t.locator('#receive').click()])
  await file.setFiles(path('switch.html'))
  const frame=t.frameLocator('#return-stage iframe')
  await frame.locator('[data-start]').waitFor()
  await frame.locator('.zc-invite[data-goal=next]').waitFor()
  assert.equal(await frame.locator('.zc-invite strong').innerText(),report.cases.at(-1).title)
  await shot(t,'reopened')
  report.reopened=true
  await t.close()
  assert.equal(report.requests,0);assert.deepEqual(report.errors,[])
  console.log('verified',report.downloads.length,'files, reopened in workbench offline')
}catch(e){
  report.errors.push(String(e).slice(0,300))
  if(lastPage&&!lastPage.isClosed())await shot(lastPage,'failed')
  throw e
}finally{
  writeFileSync(path('receipt.json'),JSON.stringify(report,null,2)+'\n')
  await program.close()
}
