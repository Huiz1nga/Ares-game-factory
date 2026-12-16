// Follow new team posts into both creation routes. Keep previously verified opt-in comparisons and late-game deck states.
// This is an internal scripted browser check. No account and no remote sites.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readRecipe,plan} from '../../../studio/forge/all.mjs'
import {guidedTouch} from '../../../studio/forge/reference-inspector/handling.mjs'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {starts} from '../../../studio/highlights/portable/choice/start.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {factory} from '../../phase5c/playback.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const ref=JSON.parse(readFileSync(new URL('../../../docs/pm/evidence/round20/references.json',import.meta.url)))
const base=process.env.ZC_BASE||'http://127.0.0.1:47361',kit=process.argv[2]
assert.equal(new URL(base).hostname,'127.0.0.1')
const link=f=>pathToFileURL(resolve(f)).href
const site=kit?link(join(kit,'index.html')):base+'/studio/highlights/'
const work=kit?link(join(kit,'editor.html')):base+'/studio/forge/'
const root=resolve(process.env.ZC_CHECK_OUT||'.local/p22/surface-'+(kit?'offline':'web'))
mkdirSync(root,{recursive:true})
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME})
const audit={mode:kit?'kit':'web',people:0,device:false,errors:[],blocked:[],links:[],handling:[],same:[]}
const sha=b=>createHash('sha256').update(b).digest('hex')
const save=()=>writeFileSync(join(root,'receipt.json'),JSON.stringify(audit,null,2))
const shot=(p,key)=>p.screenshot({path:join(root,key+'.jpg'),quality:89,type:'jpeg'})
async function checked(url,w,key,run){
  const page=await browser.newPage({viewport:{width:w,height:w===320?712:850},hasTouch:w<760,isMobile:w<760,deviceScaleFactor:1,reducedMotion:'reduce',acceptDownloads:true,offline:url.startsWith('file:'),serviceWorkers:'block'})
  page.setDefaultTimeout(12500)
  page.on('pageerror',e=>audit.errors.push(e.message.slice(0,122)))
  await page.route(/^https?:/,r=>{
    if(!kit&&!url.startsWith('file:')&&new URL(r.request().url()).origin===base)return r.continue()
    audit.blocked.push(key);return r.abort()
  })
  try{
    await page.goto(url)
    await run(page)
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' overflow')
    save()
  }catch(e){await shot(page,'fail-'+key);throw e}finally{await page.close()}
}
async function get(p,el,name){
  const f=join(root,name+'.html')
  const [file]=await Promise.all([p.waitForEvent('download'),p.locator(el).click()])
  await file.saveAs(f)
  const s=readFileSync(f,'utf8')
  return {...decodeReturn(s),sha:sha(s),url:link(f)}
}
async function compare(ids,w,label){
  const prior=plan(ids),guide=guidedTouch(prior,await factory(prior.config))
  assert(guide?.found)
  await checked(work+'?ids='+ids.join(','),w,label,async p=>{
    await p.locator('#player [data-start]').waitFor()
    const original=await get(p,'#portable','initial-'+label)
    assert.deepEqual(original.config,prior.config)
    await p.locator('#reference-tools > summary').click()
    await p.locator('#reference-inspector [data-slot="2"]').click()
    await p.locator('#reference-inspector [data-try="2"]').click()
    const use=p.locator('#reference-inspector [data-apply-touch]')
    await use.waitFor()
    assert.equal(await use.getAttribute('data-apply-touch'),guide.rule)
    const result=p.locator('#reference-inspector .result')
    await result.evaluate(e=>e.scrollIntoView({block:'center'}))
    if(w>=390)await shot(p,'compare-'+label)
    // Looking at the two outcomes alone does not change the original export.
    const notApplied=await get(p,'#portable','unchanged-'+label)
    assert.equal(notApplied.sha,original.sha)
    await use.click()
    await p.locator('#notice').filter({hasText:'按对照'}).waitFor()
    const copied=await get(p,'#portable','chosen-'+label)
    assert.deepEqual(copied.config,guide.config)
    assert.notEqual(copied.sha,original.sha)
    assert(!copied.ticket&&!copied.point)
    assert.equal(readRecipe(guide.recipe).selections[2].mode,'custom')
    await p.locator('#undo').click()
    await p.locator('#player [data-start]').waitFor()
    const back=await get(p,'#portable','undo-'+label)
    assert.equal(back.sha,original.sha)
    audit.handling.push({ids,w,rule:guide.rule,old:original.sha,chosen:copied.sha,undo:back.sha,credited:false})
  })
}
const receipts=new URL('../../phase6/fresh20/same/evidence/',import.meta.url)
async function stable(file,caption,w){
  const input=readFileSync(new URL(file+'.html',receipts),'utf8')
  const v=decodeReturn(input),stage=starts['clip-106']
  const bundle=await makePortable(stage.recipe,undefined,{point:v.point})
  const path=join(root,file+'.html')
  writeFileSync(path,bundle.html)
  await checked(link(path),w,file,async p=>{
    const start=p.locator('#game [data-start]')
    await start.waitFor()
    const text=await p.locator('#game [data-caption]').innerText()
    assert(text.includes(caption),text)
    assert(text.includes('2 / 5'))
    const open=p.locator('#game [data-split=open]')
    assert((await open.innerText()).includes('这一步'))
    await open.click()
    await p.locator('dialog[open] [data-pick="0"]').click()
    await p.locator('dialog[open] [data-pick="0"][data-seen=true]').waitFor()
    await p.locator('dialog[open] [data-pick="1"]').click()
    await p.locator('dialog[open] [data-pick="1"][data-seen=true]').waitFor()
    const q=await p.locator('.zc-split[open]').innerText()
    assert(q.includes(caption==='升级前'?'这次升级':'同一手牌'))
    await shot(p,'late-'+file)
    audit.same.push({caption,prefix:v.point.runs.reduce((s,x)=>s+x[1],0),file:sha(bundle.html),source:sha(input),score:2,opening:text})
  })
}
async function entry(id,w,pick){
  await checked(site+'?clip='+id,w,pick+'-'+id,async p=>{
    await p.waitForFunction(()=>document.querySelector('#media')?.readyState>=2)
    assert.equal(await p.locator('#media').evaluate(e=>e.videoWidth),1280)
    const dst=await p.locator('#decide').getAttribute('href')
    assert.equal(new URL(dst,p.url()).search,'?piece='+id)
    if(pick==='gallery'){
      await p.locator('#decide').click()
      await p.locator('[data-case="'+id+'"][aria-pressed=true]').waitFor()
      await p.locator('#enter').click()
      await p.locator('#player .zc-invite').waitFor()
    }else{
      await p.locator('#clutch').click()
      await p.locator('#stage [data-start]').waitFor()
      const original=await p.locator('#from-cut').getAttribute('href')
      assert.equal(new URL(original,p.url()).search,'?stage='+id)
      await shot(p,'before-'+pick+'-'+id)
      if(pick==='own'){
        // Hold the visible left arrow until the star is collected. A one-frame
        // tap only starts the move. Release at the live score, not a wall time.
        const left=p.locator('#stage [data-key=left]')
        await left.hover()
        await p.mouse.down()
        try{await p.locator('#stage [data-score]').filter({hasText:/1 *\/ *5/}).waitFor()}
        finally{await p.mouse.up()}
        await p.locator('#carry-play').click()
        await p.locator('#player [data-baton=send]').waitFor()
      }else await p.locator(pick==='reset'?'#after':'#from-cut').click()
    }
    await p.locator('#player [data-start]').waitFor()
    const file=await get(p,'#portable','from-'+pick+'-'+id)
    assert(!file.ticket&&!file.take)
    if(pick==='own'){
      assert(file.point&&file.point.end!==starts[id].point.end)
      assert.match(await p.locator('#player [data-score]').innerText(),/1 *\/ *5/)
    }else if(pick==='reset')assert(!file.point)
    else assert.deepEqual(file.point,starts[id].point)
    await p.locator('#player').evaluate(n=>n.scrollIntoView({block:'start'}))
    await shot(p,pick+'-'+id)
    audit.links.push({id,w,from:pick,point:file.point?.end||null,hash:file.sha})
  })
}
try{
  for(const [id,w,pick]of [['clip-113',390,'cut'],['clip-113',1366,'gallery'],['clip-114',320,'cut'],['clip-114',390,'gallery'],['clip-115',1366,'cut'],['clip-115',320,'gallery'],['clip-110',320,'cut'],['clip-110',1366,'gallery'],['clip-111',390,'cut'],['clip-111',320,'gallery'],['clip-112',1366,'cut'],['clip-112',390,'gallery'],['clip-109',390,'own'],['clip-109',320,'reset']])await entry(id,w,pick)
  for(const [id,w] of [['steam-714010',390],['steam-4082750',1366],['steam-4009490',320]]){
    await compare(ref.trials.find(t=>t.id===id).recipe.ids,w,id)
  }
  await compare(['A1','SKY','console-god-of-war-2'],390,'landing')
  await stable('send-current-pin','升级前',390)
  await stable('send-revised-pin','换入森冠后',1366)
  assert.equal(audit.links.length,14);assert.equal(audit.handling.length,4)
  assert.equal(audit.errors.length+audit.blocked.length,0)
  console.log(audit.mode,'OK',audit.links.length,'feed',audit.handling.length,'choices',audit.same.length,'late hands')
}finally{save();await browser.close()}
