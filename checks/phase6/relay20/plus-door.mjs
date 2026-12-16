import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
const dir=resolve(process.argv[2]||'.local/p20/preview-plus-c'),out=resolve(process.argv[3]||'.local/p20/preview-plus-check')
const record=JSON.parse(read('docs/pm/evidence/round20/plus.json'))
const sha=x=>createHash('sha256').update(x).digest('hex')
const url=f=>pathToFileURL(join(dir,f)).href
const hashes=Object.fromEntries(record.rows.map(q=>[q.name,q.sha256]))
const proof={internal:true,offline:true,people:0,mobileHardware:false,screens:[],games:[],restored:[],errors:[],outbound:0,hashes}
for(const row of record.rows)assert.equal(sha(read(join(dir,row.name))),row.sha256)
mkdirSync(out,{recursive:true})
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true})
let last
const open=async(width,height)=>{
  const mobile=width<790
  last=await browser.newPage({offline:true,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce',acceptDownloads:true,deviceScaleFactor:1,viewport:{width,height},serviceWorkers:'block'})
  last.setDefaultTimeout(8800)
  last.on('request',r=>{if(/^https?:/.test(r.url()))proof.outbound++})
  last.on('pageerror',e=>proof.errors.push(e.message.slice(0,150)))
  await last.goto(url('index.html'))
  return last
}
const visit=(p,l)=>l[p.viewportSize().width<790?'tap':'click']()
const shot=(p,k,fullPage=false)=>p.screenshot({type:'jpeg',quality:89,fullPage,path:join(out,k+'.jpg')})
const save=async(p,el,k)=>{
  const [d]=await Promise.all([p.waitForEvent('download'),visit(p,el)])
  const f=join(out,k);await d.saveAs(f);return read(f)
}
try{
  for(const [w,h] of [[390,830],[1366,870],[320,712],[768,970],[840,1050],[960,640],[1024,768]]){
    const p=await open(w,h)
    const z=await p.evaluate(async()=>{
      const pics=[...document.images];await Promise.all(pics.map(x=>x.decode()))
      const clips=Array.from(document.querySelectorAll('a')).filter(x=>x.offsetWidth)
      const bad=clips.filter(x=>{const b=x.getBoundingClientRect();return b.left< -1||b.right>innerWidth+1||b.height<40})
      return {w:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,bad:bad.map(x=>x.innerText.slice(0,25)),
        cards:document.querySelectorAll('a.card').length,pics:pics.map(x=>x.naturalWidth),links:Array.from(document.links,x=>x.download||x.getAttribute('href'))}
    })
    proof.screens.push(z)
    assert.equal(z.w,w);assert.equal(z.overflow,0);assert.deepEqual(z.bad,[]);assert.equal(z.cards,5)
    assert(z.pics.length===6&&z.pics.every(w=>w>=900))
    for(const v of z.links)if(v[0]!=='#')assert(Object.hasOwn(hashes,v.split('?')[0]),v)
    await shot(p,'plus-'+w,w>700)
    if(w===390){
      await visit(p,p.locator('nav a[href*="guide=1"]'))
      await p.locator('#choose[open] [data-filter=mainPlay]').waitFor()
      proof.guide=true
    }
    if(w===1366){
      await visit(p,p.locator('a[href*="ids="]'))
      await p.locator('#decision-preview [data-pick="~relay.pulse"][aria-pressed=true]').waitFor()
      proof.answers=true
    }
    await p.close()
  }
  for(const [i,[name,file]] of Object.entries(record.links).entries()){
    const p=await open(i%2?1366:390,850)
    await visit(p,p.locator('a.card[href="'+file+'"]'))
    await p.locator('#game [data-start]').waitFor()
    assert.equal(p.url(),url(file))
    const q=await p.locator('.zc-invite').count()
    assert.equal(q,i<3?1:0)
    await visit(p,p.locator('#game [data-start]'))
    await p.locator('#game .zcplay[data-state=playing]').waitFor()
    proof.games.push({file,challenge:q>0})
    await p.close()
    if(!record.data[name])continue
    const item=record.data[name],t=await open(i%2?390:1366,850)
    const text=await save(t,t.locator('[download="'+item+'"]'),name+'.json')
    assert.equal(sha(text),hashes[item])
    const original=readRecipe(JSON.parse(text))
    await visit(t,t.locator('footer a[href="'+record.room+'"]'))
    const [chooser]=await Promise.all([t.waitForEvent('filechooser'),visit(t,t.locator('#read'))])
    await chooser.setFiles(join(out,name+'.json'))
    await t.locator('#notice').filter({hasText:'已按配方还原'}).waitFor()
    await t.locator('#player [data-start]').waitFor()
    const restored=await save(t,t.locator('#portable'),name+'-restored.html')
    const pack=decodeReturn(restored.toString())
    assert.deepEqual(pack.config,original.config)
    assert(!pack.ticket&&!pack.point)
    if(i>2)assert.equal(sha(restored),hashes[file])
    proof.restored.push({item,digest:sha(restored),clean:true})
    await t.close()
  }
  assert(!proof.errors.length&&!proof.outbound&&proof.guide&&proof.answers&&proof.restored.length===3)
  console.log('offline',proof.screens.length,'sizes',proof.games.length,'played',proof.restored.length,'recipes re-exported')
}catch(e){
  proof.errors.push(String(e).slice(0,200))
  if(last&&!last.isClosed())await shot(last,'failed')
  throw e
}finally{write(join(out,'proof.json'),JSON.stringify(proof,null,2)+'\n');await browser.close()}
