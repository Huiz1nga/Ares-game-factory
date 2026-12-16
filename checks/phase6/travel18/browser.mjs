import {portable,editions} from './source.mjs'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||'playwright')
const url=f=>new URL(f,import.meta.url),path=f=>fileURLToPath(url(f))
const tmp='tmp/', out=process.argv.includes('--evidence')?'images/':tmp+'latest/'
for(const dir of [tmp,out])await mkdir(path(dir),{recursive:true})
process.env.TMP=process.env.TEMP=path(tmp)
const browser=await chromium.launch({channel:'msedge',headless:true})
const log={browser:browser.version(),errors:[],network:[],screens:[],files:[]}
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const builds={flow:await portable('flow'),weight:await portable('weight')}
async function sample(width,height){
  const mobile=width<700
  const c=await browser.newContext({viewport:{width,height},offline:true,acceptDownloads:true,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
  c.setDefaultTimeout(7000)
  c.on('page',p=>p.on('pageerror',e=>log.errors.push(e.message)))
  c.on('request',r=>{if(/^https?:/.test(r.url()))log.network.push(new URL(r.url()).origin)})
  const p=await c.newPage()
  await p.clock.install({time:new Date('2026-12-15T00:00:00Z')})
  await p.clock.pauseAt(new Date('2026-12-15T00:01:00Z'))
  await p.goto(url('index.html').href)
  await p.locator('#hold:enabled').waitFor()
  const cdp=mobile?await c.newCDPSession(p):null
  const click=sel=>mobile?p.locator(sel).tap():p.locator(sel).click()
  const wait=t=>p.clock.runFor(t)
  const read=()=>p.evaluate(()=>{
    const text=s=>document.querySelector(s).textContent
    const bands=[...document.querySelectorAll('.record')].map(el=>el.innerText)
    const ok=[...document.querySelectorAll('button')].filter(b=>b.offsetWidth)
      .every(b=>b.offsetHeight>=44&&b.clientWidth+1>=b.scrollWidth)
    return {cue:text('#cue'),first:text('#first'),detail:text('#detail'),bands,
      compareEnabled:!document.querySelector('#compare').disabled,time:text('#seconds'),feel:document.querySelector('[aria-pressed=true]').dataset.feel,
      fit:document.documentElement.scrollWidth<=innerWidth&&ok}
  })
  async function shot(id){
    const info=await read()
    console.log(width,id,info.cue,info.first)
    log.screens.push({width,id,...info})
    await p.screenshot({path:path(out+width+'-'+id+'.jpg'),type:'jpeg',quality:88,fullPage:true})
    assert.ok(info.fit,'horizontal overflow or touch target below 44 px')
    return info
  }
  async function hold(selector,ms,key){
    if(mobile){
      const button=p.locator(selector)
      await button.scrollIntoViewIfNeeded()
      const box=await button.boundingBox()
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:box.x+box.width/2,y:box.y+box.height/2}]})
    }else await p.keyboard.down(key)
    if(ms===900){
      await wait(555)
      await shot('press')
      await wait(345)
    }else await wait(ms)
    if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    else await p.keyboard.up(key)
    await wait(960)
  }
  async function get(sel,owner,part){
    const [file]=await Promise.all([owner.waitForEvent('download'),mobile?owner.locator(sel).tap():owner.locator(sel).click()])
    const local=tmp+width+'-'+part+'.html'
    await file.saveAs(path(local))
    return {file:url(local).href,bytes:await readFile(url(local)),name:file.suggestedFilename()}
  }
  async function download(feel){
    const data=await get('#download',p,feel)
    const pkg=builds[feel]
    assert.equal(data.name,pkg.filename)
    assert.ok(data.bytes.equals(Buffer.from(pkg.html)),'mismatch with production portable')
    const q=await c.newPage()
    await q.goto(data.file)
    await q.locator('[data-join] [data-start]').waitFor()
    assert.equal(await q.locator('[data-change=feel]').inputValue(),feel)
    assert.deepEqual(JSON.parse(await q.locator('#zc-baton').textContent()),editions[feel].point)
    if(width===390)await q.screenshot({path:path(out+width+'-file-'+feel+'.jpg'),type:'jpeg',quality:86})
    if(mobile)await q.locator('#targets [data-target="3"]').tap()
    else await q.locator('#targets [data-target="3"]').click()
    assert.equal(await q.locator('[data-score]').textContent(),'0 / 3')
    const second=await get('#download',q,feel+'-3')
    const r=await c.newPage()
    await r.goto(second.file)
    await r.locator('[data-start]').waitFor()
    assert.equal(await r.locator('[data-score]').textContent(),'0 / 3')
    assert.equal(await r.locator('[data-change=feel]').inputValue(),feel)
    assert.equal(JSON.parse(await r.locator('#zc-baton').textContent()),null)
    await r.locator('[data-start]').click()
    await r.locator('.zcplay[data-state=playing]').waitFor()
    log.files.push({width,feel,name:data.name,sha:sha(data.bytes),bytes:data.bytes.length,second:sha(second.bytes),freshTarget:3})
    await r.close();await q.close()
  }
  // Each case starts cold. A rescue or refresh between release and replay
  // would mask a one-render delay in enabling the comparison button.
  for(const [ms,hit] of [[830,true],[383,false]]){
    assert.ok(await p.locator('#compare').isDisabled())
    if(width===390&&hit){
      await p.keyboard.down('ArrowUp')
      await wait(ms)
      await p.keyboard.up('ArrowUp')
      await wait(960)
    }else await hold('#hold',ms,'ArrowUp')
    const id=hit?'direct-lit':'direct-miss'
    const result=await read()
    assert.match(result.cue,hit?/点亮了/:/往前/)
    assert.equal(result.compareEnabled,true,id+' must enable replay without another move')
    await shot(id)
    await click('#compare')
    assert.ok(await p.locator('#compare').isDisabled(),'must lock during replay')
    await wait(1950)
    const replayed=await shot(id+'-replay')
    assert.equal(replayed.feel,'weight')
    assert.equal(replayed.first,result.first)
    assert.equal(replayed.time,result.time)
    assert.equal(replayed.compareEnabled,true)
    assert.deepEqual(replayed.bands.map(s=>s.includes('已点亮')),[hit,!hit])
    await p.reload()
    await p.locator('#hold:enabled').waitFor()
  }
  await wait(1100)
  await shot('ready')
  await hold('#hold',383,'ArrowUp')
  const early=await shot('early')
  assert.match(early.cue,/往前/)
  assert.match(early.detail,/0.13 米/)
  await hold('#ahead',433,'ArrowUp')
  const rescued=await shot('saved')
  assert.match(rescued.cue,/补回/)
  assert.equal(rescued.first,early.first)
  await click('#compare')
  await wait(1450)
  const w=await shot('weight-early')
  assert.equal(w.first,early.first)
  assert.deepEqual(w.bands.map(s=>s.includes('已点亮')),[false,true])
  await download('weight')
  await click('#retry')
  await hold('#hold',900,'ArrowUp')
  const late=await shot('late')
  assert.match(late.detail,/0.19 米/)
  assert.match(late.cue,/往回/)
  await hold('#back',983,'ArrowDown')
  assert.match((await read()).cue,/补回/)
  await click('#compare')
  await wait(2000)
  const flow=await shot('flow-late')
  assert.equal(flow.first,late.first)
  assert.deepEqual(flow.bands.map(s=>s.includes('已点亮')),[true,false])
  await download('flow')
  await c.close()
}
try{
  for(const size of [[390,844],[320,700],[1366,900]])await sample(...size)
  assert.deepEqual(log.errors,[]);assert.deepEqual(log.network,[])
  log.passed=true
}finally{
  await browser.close()
  await writeFile(url(out+'browser.json'),JSON.stringify(log,null,2)+'\n')
}
