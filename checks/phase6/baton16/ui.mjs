// Local site and the exact same entry in the unpacked, network-disabled collection.
// Real clocks and physical input interfaces. No state edits or direct engine calls on a page.
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {lookup} from '../../../studio/highlights/model.mjs'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {factory} from '../../phase5c/playback.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const folder=process.argv[2], mode=folder?'kit':'web',base=process.env.ZC_BASE||'http://127.0.0.1:47361'
const home=folder?pathToFileURL(resolve(folder,'index.html')).href:base+'/studio/highlights/'
const out=resolve(process.env.ZC_BATON_OUT||'.local/p16/ui-'+mode)
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const hash=a=>createHash('sha256').update(a).digest('hex')
const errors=[],external=[],receipts=[],screens=[]
const kit=batonKit()
const wait=(p,n)=>p.waitForTimeout(n)
async function page(width,src){
  const mobile=width<600,offline=src.startsWith('file:')
  const p=await browser.newPage({viewport:{width,height:mobile?820:932},isMobile:mobile,hasTouch:mobile,offline,acceptDownloads:true})
  p.on('pageerror',e=>errors.push(e.message.slice(0,140)))
  p.setDefaultTimeout(8000)
  await p.route(/^https?:/,r=>{
    if(!offline&&r.request().url().startsWith(base+'/'))return r.continue()
    external.push('nonlocal');return r.abort()
  })
  await p.goto(src,{waitUntil:'domcontentloaded'})
  return p
}
const hit=(p,s)=>p.locator(s).first()[p.viewportSize().width<600?'tap':'click']()
const bt=name=>'[data-baton="'+name+'"]'
const state=async p=>(await p.innerText('.zcplay [data-score]')).replace(/\s/g,'')
const pos=async(p,s)=>p.locator(s).first().evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-14,behavior:'instant'}))
async function snap(p,name){
  const fit=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],.zc-baton,.zc-baton-tools')].every(el=>el.scrollWidth<=el.clientWidth+1))
  assert(fit,'overflow '+name)
  const file=name+'.jpg'
  await p.screenshot({path:join(out,file),type:'jpeg',quality:91})
  screens.push(file)
}
async function move(p,base,keys){
  const map={l:'left',r:'right',u:'up',d:'down',x:'action'}
  for(const k of keys){
    if(p.viewportSize().width<600)await hit(p,base+' [data-key="'+map[k]+'"]')
    else await p.keyboard.press(({l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',d:'ArrowDown',x:'Space'})[k],{delay:45})
    await wait(p,198)
  }
}
async function save(p,s,name){
  const [download]=await Promise.all([p.waitForEvent('download'),hit(p,s)])
  const file=join(out,name+'.html')
  await download.saveAs(file)
  const html=await readFile(file,'utf8')
  assert(!html.includes('http://')&&!html.includes('https://'))
  const read=id=>JSON.parse(html.split('id="zc-'+id+'">')[1].split('</script>')[0])
  const point=read('baton'),c=read('config')
  const nameOut=download.suggestedFilename()
  receipts.push({name,file:nameOut,engine:c.engine,target:c.target,attached:!!point,
    ticks:point?kit.valid(point.runs):0,byteCount:Buffer.byteLength(html),sha256:hash(html)})
  return {point,c,html,url:pathToFileURL(file).href,nameOut}
}
async function receive(width,pkg){
  const p=await page(width,pkg.url)
  await p.waitForSelector('#game .zcplay[data-state=ready]')
  const score=await state(p)
  const test=pkg.point?kit.open(await factory(pkg.c),pkg.c,pkg.point):null
  assert.equal(score,(test?.s.score??0)+'/'+pkg.c.target)
  assert.equal((await p.innerText('[data-start]')).includes('接手'),!!test)
  const first=await p.locator('#game canvas').evaluate(e=>e.toDataURL())
  await wait(p,240)
  assert.equal(hash(first),hash(await p.locator('#game canvas').evaluate(e=>e.toDataURL())))
  return p
}
async function live(width){
  const code=width+'-89'
  const p=await page(width,home+'?clip=clip-89')
  await p.waitForFunction(()=>document.querySelector('#media')?.readyState>=2)
  const quote=await p.getAttribute('#quote-route','href')
  assert(quote.includes(folder?'./orchard/quote.html':'/decision17/play.html'))
  const price=await p.getAttribute('#price-route','href')
  assert(price.includes(folder?'./orchard/market.html':'/market16/play.html'))
  if(width===390){
    const market=await page(width,new URL(price,p.url()).href)
    await market.waitForSelector('[data-mark="2"]')
    await snap(market,'price-01-open')
    for(const x of 'ea2-qa-1---')await hit(market,x==='q'||x==='e'?'[data-mark="'+(x==='q'?0:2)+'"]':'[data-key="'+x+'"]')
    const ledger=await market.innerText('body')
    assert.match(ledger,/准时 5 单.*余额 17 币/)
    assert.match(ledger,/改后 5 单、15 币/)
    await snap(market,'price-02-result')
    await market.close()
  }
  await snap(p,code+'-01-discover')
  await hit(p,'#clutch')
  await p.waitForSelector('#stage .zcplay[data-state=ready]')
  assert.equal(await p.isVisible('#carry-play'),false)
  await move(p,'#stage','xllx')
  assert.equal(await state(p),'1/5')
  await snap(p,code+'-02-juice')
  await hit(p,'#carry-play')
  await p.waitForSelector('#player '+bt('send'))
  assert(!p.url().includes('#step')&&!p.url().includes('?mix='))
  assert(await p.isVisible('#sample-panel'))
  assert.equal(await state(p),'1/5')
  assert((await p.getAttribute('#try-market','href')).includes(folder?'market.html':'market16/play.html'))
  assert((await p.getAttribute('#try-decision','href')).includes(folder?'quote.html':'decision17/play.html'))
  await pos(p,'#player');await snap(p,code+'-03-ready')
  const pkg=await save(p,bt('send'),code+'-04-export')
  assert(pkg.point&&kit.valid(pkg.point.runs)>526)
  const restored=kit.open(await factory(pkg.c),pkg.c,pkg.point)
  assert.deepEqual([restored.s.raw,restored.s.goods,restored.s.coins],[2,2,3])
  const files=await p.evaluate(()=>[...Object.values(localStorage),...Object.values(sessionStorage)].join(' '))
  assert(!files.includes(pkg.point.end)&&!files.includes('"runs":'))
  await p.close()
  const friend=await receive(width,pkg)
  await snap(friend,code+'-05-friend')
  if(width>=600)await friend.focus('[data-start]')
  await move(friend,'#game','lx')
  assert.equal(await state(friend),'1/5')
  await snap(friend,code+'-06-left')
  await hit(friend,bt('again'))
  await move(friend,'#game','rx')
  assert.equal(await state(friend),'2/5')
  await snap(friend,code+'-07-right')
  const plain=await save(friend,'#download',code+'-08-plain')
  assert.equal(plain.point,null)
  const control=await makePortable(lookup.get('clip-89').recipe)
  assert.equal(hash(plain.html),hash(control.html))
  assert.equal(plain.nameOut,control.filename)
  const other=await receive(width,plain)
  assert.equal(await state(other),'0/5');await other.close()
  await hit(friend,'[data-target="3"]')
  assert.equal(await state(friend),'0/3')
  assert(!(await friend.isVisible(bt('again'))))
  await friend.locator('[data-change="world"]').selectOption('neon')
  await friend.check('#send-note')
  await friend.check('#carry')
  await pos(friend,'#game')
  await hit(friend,'#game [data-start]')
  await wait(friend,390)
  await move(friend,'#game','xxrx')
  await hit(friend,bt('pin'))
  const next=await save(friend,bt('send'),code+'-09-remix')
  assert.equal(next.c.world,'neon')
  assert.equal(next.c.target,3)
  assert(next.point&&pkg.point.code!==next.point.code)
  assert(!next.html.includes(pkg.point.end))
  await friend.close()
  const recipient=await receive(width,next)
  assert(await recipient.isVisible('#received-note'))
  assert(await recipient.isVisible('#compare-panel'))
  await snap(recipient,code+'-10-edited')
  await hit(recipient,'#compare-switch')
  assert.equal(await state(recipient),'0/5')
  assert(!(await recipient.isVisible(bt('again'))))
  const last=await save(recipient,'#download',code+'-11-again')
  assert.equal(last.point,null)
  assert.match(last.html,/id="zc-note">null</)
  assert.match(last.html,/id="zc-compare">null</)
  await recipient.close()
  console.log('OK',mode,width,'video → personal position → 2 decisions → edit → new recipient → clean file')
}
async function official(id,width){
  const p=await page(width,home+'?clip=clip-'+id)
  await hit(p,'#remix');await p.waitForSelector(bt('source'))
  await hit(p,bt('source'))
  if(id===91){
    await hit(p,bt('earlier'))
    assert.match(await p.innerText('.zc-baton'),/0.2 秒/)
  }
  await pos(p,'#player')
  await snap(p,id+'-source')
  const pkg=await save(p,bt('send'),id+'-sent')
  if(id===91)assert.equal(kit.valid(pkg.point.runs),132)
  await hit(p,bt('clear'))
  assert(!await p.isVisible(bt('send')))
  const plain=await save(p,'#portable',id+'-removed')
  assert.equal(plain.point,null)
  await p.close()
  const p2=await receive(width,pkg)
  await snap(p2,id+'-received')
  await hit(p2,bt('fresh'))
  assert.equal(await state(p2),'0/'+pkg.c.target)
  await p2.close()
  if(id===91){
    const altered=pkg.html.replace('"end":"'+pkg.point.end+'"','"end":"00000000"')
    const file=join(out,'invalid.html')
    await writeFile(file,altered)
    const fallback=await page(width,pathToFileURL(file).href)
    await fallback.waitForSelector('#game [data-start]')
    assert.match(await fallback.innerText('.zc-baton'),/不符/)
    assert.equal(await state(fallback),'0/5')
    await fallback.close()
  }
  console.log('OK',mode,id,'source → package → clear → offline restore')
}
try{
  for(const width of [390,320,1366])await live(width)
  for(const id of [88,90,91,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109])await official(id,id===96?1366:360)
  assert.deepEqual(external,[]);assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await writeFile(join(out,'receipt.json'),JSON.stringify({mode,synthetic:true,humanEvidence:false,errors,external,receipts,screens},null,2)+'\n')
}
