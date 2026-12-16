// Internal fixed draw. All author input goes through the visible atlas, without stored session data.
import {createRequire} from 'node:module'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {shortestPath} from '../production/rules.mjs'
import {games} from '../library/database.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const draw=JSON.parse(await readFile('docs/pm/evidence/phase4c/draw.json','utf8'))
assert.equal(draw.id,'b96c0e15fc0c')
const host=process.env.ZAOCHANG_ORIGIN||'http://127.0.0.1:47361'
const dir=resolve('.local/accept8')
await mkdir(dir,{recursive:true})
const result={synthetic:true,draw:draw.id,entries:games.length,devices:[]}
const browser=await chromium.launch({channel:'msedge',headless:true})
const sha=b=>createHash('sha256').update(b).digest('hex')
async function run(mobile){
 const id=mobile?'phone':'desktop'
 const config={viewport:mobile?{width:390,height:844}:{width:1440,height:960},isMobile:mobile,hasTouch:mobile,acceptDownloads:true}
 const c=await browser.newContext(config),p=await c.newPage()
 const data={id,details:[],downloads:[],errors:[]}
 result.devices.push(data)
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>data.errors.push(e.message))
 const tap=el=>mobile?el.tap():el.click()
 const click=q=>tap(p.locator(q+':visible').first())
 const ui=a=>click('[data-do="'+a+'"]')
 const shot=async key=>{await p.waitForTimeout(310);await p.screenshot({path:dir+'/'+id+'-'+key+'.jpg',quality:90})}
 const clear=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 const playToWin=async(page,target)=>{
  for(const k of shortestPath(target)) await tap(page.locator('[data-zc-action="'+k+'"]:visible').first())
  const score=await page.locator('.zcp-score').innerText()
  assert.ok(score.replace(/\s/g,'').includes(target+'/'+target),score)
  return score
 }
 try{
  await p.goto(host+'/')
  await p.getByText(games.length.toLocaleString('en-US'),{exact:true}).first().waitFor()
  await tap(p.getByText('翻翻游戏百科',{exact:false}).first())
  await p.locator('#query').waitFor()
  for(const [i,x] of draw.all.entries()){
   const g=games.find(g=>g.id===x.id),opt=g.moments.find(m=>m.basis&&m.kind===x.kind),raw=g.moments.find(m=>m.label===opt.basis&&m.sourceTag)
   await p.locator('#query').fill(g.title)
   await click('#results [data-id="'+x.id+'"]')
   const sheet=p.locator('#sheet[open]')
   const key=mobile&&i===2?'prefer':'must'
   const btn=sheet.locator('[data-do=pick][data-mid="'+opt.id+'"][data-key="'+key+'"]')
   await btn.waitFor()
   await shot('detail-'+i)
   const visible=await btn.evaluate(el=>{const b=el.getBoundingClientRect(),box=el.closest('.sheet-body').getBoundingClientRect()
    return b.top>=box.top && b.bottom<=box.bottom && b.bottom<=innerHeight && el.closest('.sheet-body').scrollTop===0})
   data.details.push({game:g.title,raw:raw.label,simplified:opt.label,key,visible})
   assert.ok(visible,JSON.stringify(data.details.at(-1)))
   await clear()
   if(!mobile&&i===0){
    await click('.kit-tag[data-mid="'+raw.id+'"]')
    await click('#sheet [data-do=chosen]')
    await click('#sheet [data-mid="'+raw.id+'"][data-key=must]')
    const alt='#sheet [data-do=alternative][data-mid="'+raw.id+'"]'
    await click(alt)
    await ui('cancel-unlock')
    assert.equal(await sheet.locator('[data-mid="'+raw.id+'"][data-key=must]').getAttribute('aria-pressed'),'true')
    await click(alt)
    await ui('confirm-alternative')
    assert.equal(await btn.getAttribute('aria-pressed'),'true')
    data.confirmedReplacement=true
   }else await tap(btn)
   await click('#sheet [data-do=close]')
  }
  await click('.dock [data-do=preview]')
  await p.locator('#actual-frame canvas').waitFor()
  data.preview=await p.locator('.proof .lead').innerText()
  data.unchanged=(await p.locator('.explain:has(.quote)').innerText()).split('\n').find(v=>v.includes('移除仍为舒缓'))
  assert.ok(data.unchanged)
  await shot('preview')
  await ui('play')
  await p.locator('.zcp-score').waitFor()
  const locked=await p.locator('[data-do=tune][data-field=pace]').filter({hasText:'明快'}).isDisabled()
  assert.equal(locked,!mobile)
  data.locked=locked
  for(const target of [5,3]){
   if(target===3){
    await tap(p.locator('[data-do=tune][data-field=target]').filter({hasText:/^3$/}))
    await ui('apply')
   }
   const score=await playToWin(p,target)
   await shot('won-'+target)
   const files={}
   for(const [action,ext] of [['brief','json'],['download','html']]){
    const [dl]=await Promise.all([p.waitForEvent('download'),ui(action)])
    files[ext]={path:dir+'/'+id+'-'+target+'.'+ext,name:dl.suggestedFilename()}
    await dl.saveAs(files[ext].path)
   }
   assert.equal(files.html.name.slice(0,-5),files.json.name.slice(0,-5))
   const brief=JSON.parse(await readFile(files.json.path,'utf8'))
   assert.deepEqual(brief.picks.map(x=>x.priority),data.details.map(x=>x.key))
   assert.equal(brief.prototype.engine,'grid')
   assert.equal(brief.prototype.params.palette,'mint')
   assert.equal(brief.prototype.params.pace,'calm')
   assert.equal(brief.prototype.params.target,target)
   const isolated=await browser.newContext({...config,offline:true}),offline=await isolated.newPage()
   offline.setDefaultTimeout(5200)
   await offline.goto(pathToFileURL(files.html.path).href)
   const exported=await offline.locator('h1').first().innerText()
   assert.ok((await p.locator('.export-caption').innerText()).includes(exported))
   const offlineScore=await playToWin(offline,target)
   await tap(offline.locator('[data-zc-action=reset]:visible').first())
   for(let k=0;k<2;k++)await tap(offline.locator('[data-zc-action=up]:visible').first())
   const replay=await offline.locator('.zcp-score').innerText()
   assert.ok(replay.replace(/\s/g,'').includes('1/'+target))
   data.downloads.push({target,score,offlineScore,replay,name:files.html.name,sha:sha(await readFile(files.html.path))})
   await isolated.close()
  }
  assert.deepEqual(data.errors,[])
  console.log(id,data.downloads.map(x=>[x.name,x.score,x.replay]))
 }catch(err){await shot('issue');throw err}
 finally{await c.close()}
}
try{for(const mobile of [false,true])await run(mobile)}
finally{
 await writeFile(dir+'/trio-through-atlas.json',JSON.stringify(result,null,2)+'\n')
 await browser.close()
}
