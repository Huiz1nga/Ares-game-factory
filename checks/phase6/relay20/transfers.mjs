// Capture only original canvas pixels from the downloaded games, at a real
// point on a successful route. Metadata and recipes stay outside the image.
import {createRequire} from 'node:module'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {virtualClock,trace,displaySchedule,runKeyboard} from '../../phase5c/playback.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
const plus=resolve(process.argv[2]||'.local/p20/plus')
const picks=resolve(process.argv[3]||'.local/p20/pick-final')
const target=resolve(process.argv[4]||'.local/p20/takes')
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true})
const sha=x=>createHash('sha256').update(x).digest('hex')
mkdirSync(target,{recursive:true})
const book={realPeople:0,synthetic:true,offline:true,browser:browser.version(),rows:[],errors:[],blocked:0}
const reads=f=>JSON.parse(read(f,'utf8'))
const t=reads(join(plus,'receipt.json')),p=reads(join(picks,'report.json'))
assert.equal(t.editor,p.editor)
for(const x of [t,p])assert.deepEqual(x.errors,[])
function snap({at,schedule}){
  const el=document.querySelector('#game')
  el.querySelector('[data-start]').click()
  const key=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  let was=0,tick=0
  for(const [mask,n,ms] of schedule){
    for(let i=0;i<5;i++)if((mask^was)&(1<<i))window.dispatchEvent(new KeyboardEvent(mask&(1<<i)?'keydown':'keyup',{code:key[i],bubbles:true}))
    was=mask
    window.advanceDisplay(ms)
    tick+=n
    if(tick>=at)break
  }
  const c=el.querySelector('.zcplay canvas')
  return {image:c.toDataURL('image/jpeg',.94).split(',')[1],width:c.width,height:c.height,
    score:el.querySelector('[data-score]').innerText,state:el.querySelector('.zcplay').dataset.state,tick}
}
try{
  for(const [name,file] of [['pulse','pulse'],['sweep','sweep'],['switch','switch'],['quest','kit-390'],['deck','kit-1366']]){
    const author=name===file
    const f=join(author?plus:picks,file+'.html'),content=read(f,'utf8'),b=decodeReturn(content),c=b.config
    const hash=sha(content)
    if(author)assert.equal(hash,t.downloads.find(x=>x.name===file+'.html').sha256)
    else assert.equal(hash,p.attempts.find(x=>x.mode+'-'+x.width===file).digest)
    const replay=await trace(c)
    assert(replay.reset&&replay.status==='won')
    const schedule=displaySchedule(c,replay,1)
    const page=await browser.newPage({offline:true,viewport:{width:1366,height:900},deviceScaleFactor:1,serviceWorkers:'block'})
    page.setDefaultTimeout(9500)
    page.on('pageerror',e=>book.errors.push(String(e).slice(0,100)))
    page.on('request',r=>{if(/^https?:/.test(r.url()))book.blocked++})
    await page.addInitScript(virtualClock)
    const start=async()=>{
      await page.goto(pathToFileURL(f).href)
      await page.locator('#game [data-start]').waitFor()
    }
    await start()
    const at=Math.max(1,Math.floor(replay.events[1][0]*({pulse:.83,sweep:.69,switch:.71,quest:.61,deck:.3})[name]))
    const {image,...frame}=await page.evaluate(snap,{at,schedule})
    const jpeg=Buffer.from(image,'base64')
    assert(frame.width>=900&&frame.height>=480&&frame.tick===at&&frame.state==='playing'&&jpeg.length>7000)
    write(join(target,name+'.jpg'),jpeg)
    await start()
    const complete=await page.evaluate(runKeyboard,schedule)
    await start()
    const idle=await page.evaluate(runKeyboard,schedule.map(([,n,ms])=>[0,n,ms]))
    assert.equal(complete.outcome,'won',JSON.stringify({name,complete}))
    assert.notEqual(idle.outcome,'won')
    assert.match(complete.restart.score,/^0\s*\//)
    assert.equal(complete.elapsed,replay.frame)
    await page.close()
    const row={name,hash,config:c,file:file+'.html',frame,frameDigest:sha(jpeg),complete,idle}
    book.rows.push(row)
    console.log(name,at,frame.score,complete.outcome,complete.scores.at(-1),idle.outcome)
  }
  assert.equal(book.blocked,0);assert.deepEqual(book.errors,[])
}catch(e){book.errors.push(String(e).slice(0,220));throw e}
finally{write(join(target,'receipt.json'),JSON.stringify(book,null,2)+'\n');await browser.close()}
