// Local player integration. Exercise both configurations from their actual .gz
// bytes, then import a freshly exported jump in a second offline browser context.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
const stage=resolve('.local/p22',process.argv[2]),dest=resolve(stage,process.argv[3]||'verify')
assert(stage.startsWith(resolve('.local/p22')+sep+'bridge-')&&dest.startsWith(stage+sep))
const src=resolve(stage,process.argv[4]||'dist')
assert(src.startsWith(stage+sep))
await mkdir(dest,{recursive:true})
const {serve,pins}=await import(pathToFileURL(join(src,'compare.mjs')).href)
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const h=await serve(src,0),file=pathToFileURL(join(dest,'challenge.html')).href
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking','--disable-component-update','--no-first-run','--mute-audio']})
const result={human:false,hardwarePhones:0,public:false,browser:browser.version(),versions:[],errors:[],outbound:[],warnings:[],sourceAccess:[],get:[],file:[]}
const hash=b=>createHash('sha256').update(b).digest('hex')
async function fresh(offline=false){
 const ctx=await browser.newContext({viewport:{width:1440,height:872},serviceWorkers:'block',acceptDownloads:true,offline})
 await ctx.route('**/*',r=>{
    const u=r.request().url()
    if(offline?u===file:u.startsWith(h.url))return r.continue()
    result.outbound.push(new URL(u).protocol);return r.abort()
 })
 ctx.on('page',p=>{
  p.setDefaultTimeout(16000)
  p.on('pageerror',err=>result.errors.push(err.message.slice(0,200)))
  p.on('console',msg=>{if(['warning','error'].includes(msg.type()))result.warnings.push(msg.text().slice(0,110))})
 })
 return ctx.newPage()
}
const snap=(q,id)=>q.screenshot({path:join(dest,id+'.jpg'),quality:87,type:'jpeg'})
let error,p
try{
  p=await fresh()
  const state=p.locator('#event')
  const within=p.frameLocator('iframe')
  await p.goto(h.url)
  for(const [i,which] of ['ski','bike','ski'].entries()){
    if(i)await p.locator(i===1?'#remix':'#original').click()
    const story=which==='ski'?'双板›摩托›单板›翼装›双板':'摩托›单板›双板›翼装›摩托'
    await p.locator('#read').filter({hasText:'alpine-line@'+Object.keys(pins)[i%2]}).waitFor()
    await within.locator('#start:enabled').waitFor()
    assert.equal(await state.innerText(),'待出发')
    assert.equal(await p.locator('iframe').count(),1)
    assert.equal(await p.locator('iframe').getAttribute('sandbox'),'allow-scripts allow-downloads')
    assert.equal(await within.locator('#story').textContent(),story)
    assert.equal(await within.locator('#courseName').innerText(),'全山接力')
    const loads=h.log.filter(x=>x[1].endsWith('.gz')).length
    assert.equal(loads,Math.min(i+1,2))
    assert((await p.locator('#total').innerText()).includes('释放 '+i+' 次'))
    if(i===1){
       await p.locator('#view').click()
       await p.locator('#stage.portrait').waitFor()
       await snap(p,'moto')
       await p.locator('#view').click()
       await within.locator('#watch').click()
       await within.locator('#sendcut:enabled').waitFor()
       await p.waitForTimeout(850)
       const [d]=await Promise.all([p.waitForEvent('download'),within.locator('#sendcut').click()])
       await d.saveAs(join(dest,'challenge.html'))
       const buf=await readFile(join(dest,'challenge.html'))
       assert(!buf.includes('window.ALPINE_EMBED=true;'))
       const gift=JSON.parse(buf.toString().match(/id="trail-run" type="application\/json">([^<]+)<\/script>/)[1])
       assert.equal(gift.cfg.sport,'bike')
       assert.equal(gift.from,'team')
       result.file.push({sha256:hash(buf),n:buf.length,at:gift.at,sport:gift.cfg.sport})
    }
    if(i!==1){
      if(i===0)await snap(p,'ski')
      await within.locator('#start').click()
      await p.locator('#event').filter({hasText:'比赛中'}).waitFor()
      const count=(await within.locator('#count').innerText()).replaceAll(' ','')
      assert.match(count,/^[01]\/36$/)
      await within.locator('#pause').click()
      await p.locator('#event').filter({hasText:'比赛暂停'}).waitFor()
    }
    result.versions.push({which,caption:await p.locator('#read').innerText(),story,loads})
  }
  await p.locator('#quit').click()
  await p.locator('#event').filter({hasText:'已退出'}).waitFor()
  assert.equal(await p.locator('iframe').count(),0)
  result.summary=await p.locator('#total').innerText()
  assert.match(result.summary,/释放 3 次/)
  result.get=h.log.filter(x=>x[1].endsWith('.gz'))
  assert.deepEqual(result.get,Object.keys(pins).map(v=>['GET','/versions/alpine-line/'+v+'/play.json.gz',200]))
  for(const tag of Object.keys(pins))for(const name of ['full.json.gz','workspace.tar.gz']){
    const resp=await fetch(h.url+'versions/alpine-line/'+tag+'/'+name)
    assert.equal(resp.status,404)
    result.sourceAccess.push([tag,name,resp.status])
  }
  await p.context().close();p=null
  const q=await fresh(true)
  await q.goto(file)
  await q.locator('#panel[data-kind=ready]').waitFor()
  result.challenge=await q.locator('#details').innerText()
  assert.match(result.challenge,/AI|示范/)
  await snap(q,'received')
  await q.locator('#actions .primary').click()
  await q.locator('#pause').waitFor()
  await q.keyboard.down('ArrowRight')
  await q.waitForTimeout(235)
  await q.keyboard.up('ArrowRight')
  await q.locator('#panel[data-kind=practice]').waitFor()
  result.outcome=await q.locator('#details').innerText()
  assert((await q.locator('#actions').innerText()).includes('导出我的挑战'))
  await q.context().close()
  assert.deepEqual(result.errors,[])
  assert.deepEqual(result.outbound,[])
  result.warnings=[...new Set(result.warnings)]
  console.log(result.browser,result.summary,'challenge',result.file[0].at,result.versions.length,'sessions')
}catch(e){error=e;if(p){await snap(p,'error').catch(()=>{});console.log(await p.locator('#event').innerText().catch(()=>''))}}
finally{
  await browser.close()
  await h.close()
  result.ok=!error
  await writeFile(join(dest,'report.json'),JSON.stringify(result,null,2)+'\n')
}
if(error)throw error
