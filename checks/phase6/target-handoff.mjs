// Use actual page controls. Each of the three recipients starts offline with a fresh profile.
import {createRequire} from 'node:module'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {lookup} from '../../studio/highlights/model.mjs'
import {makePortable} from '../../studio/highlights/portable/index.mjs'
import {available,presets,plan,compact,readRecipe} from '../../studio/forge/all.mjs'
import {goalsFor} from '../../production/goals/index.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const kit=process.argv[2], base=process.env.ZC_BASE||'http://127.0.0.1:47361'
const link=kit?pathToFileURL(resolve(kit,'index.html')).href:base+'/studio/highlights/'
const root=resolve('.local/weave/switch-goal',kit?'kit':'site')
await mkdir(root,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const proof={source:kit?'archive':'local',humanEvidence:false,journeys:[],goalChecks:[],errors:[],external:[]}
const hash=s=>createHash('sha256').update(s).digest('hex')
async function open(width,url,offline=true){
  const touch=width<600
  const page=await browser.newPage({viewport:{width,height:touch?832:920},isMobile:touch,hasTouch:touch,offline,acceptDownloads:true})
  page.setDefaultTimeout(9000)
  await page.route(/^https?:/,r=>{
    if(!offline&&r.request().url().startsWith(base+'/'))return r.continue()
    proof.external.push('nonlocal');return r.abort()
  })
  page.on('pageerror',e=>proof.errors.push(e.message.slice(0,180)))
  await page.goto(url,{waitUntil:'domcontentloaded'})
  return page
}
const hit=(p,q)=>p.locator(q).first()[p.viewportSize().width<600?'tap':'click']()
async function download(p,q,file){
  const [d]=await Promise.all([p.waitForEvent('download'),hit(p,q)])
  const path=join(root,file);await d.saveAs(path)
  const bytes=await readFile(path)
  return {name:d.suggestedFilename(),url:pathToFileURL(path).href,hash:hash(bytes)}
}
const json=async(p,q)=>JSON.parse(await p.textContent('#zc-'+q))
async function fresh(p,n){
  await p.waitForSelector('#game [data-state="ready"]')
  assert.equal(await p.locator('canvas').count(),1)
  assert.equal((await p.innerText('[data-score]')).replace(/\s/g,''),'0/'+n)
  assert.equal(Number(await p.locator('#targets [aria-pressed=true]').getAttribute('data-target')),n)
  assert(!(await p.isChecked('#carry')))
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  assert.equal(await p.innerText('#objective'),await p.innerText('#save-goal'))
}
const move=async (p,keys)=>{
  for(const k of keys){await p.keyboard.press(({x:'Space',r:'ArrowRight',l:'ArrowLeft',u:'ArrowUp',d:'ArrowDown'})[k],{delay:50});await p.waitForTimeout(180)}
}
async function pipeline(width,number){
  const prefix=width+'-'+number
  const post=lookup.get('clip-'+number),phone=width<600
  const author=await open(width,link+'?clip='+post.id,!!kit)
  await author.waitForFunction(()=>document.querySelector('#media')?.readyState>=2)
  if(number===41){
    if(!await author.locator('#media').evaluate(v=>v.paused))await hit(author,'#toggle')
    const box=await author.locator('#scrub').boundingBox()
    await author.mouse.click(box.x+box.width*.687,box.y+box.height/2)
    await author.waitForTimeout(230)
    await hit(author,'#take')
  }else await hit(author,'#clutch')
  await author.waitForSelector('#stage [data-state=ready]')
  const tick=Number(await author.getAttribute('#stage','data-tick'))
  assert(tick>0)
  if(number===89)assert.equal(tick,526)
  await hit(author,'#after')
  await author.waitForSelector('#remix-panel:visible')
  assert(!await author.isVisible('#target-share'))
  assert(!await author.isVisible('#note-share'))
  if(number===89)await hit(author,'#challenge')
  await hit(author,'#target [data-value="7"]')
  await author.waitForSelector('#portable:enabled')
  assert(await author.isVisible('#target-share'))
  assert.equal(await author.isChecked('#goal-ticket'),false)
  assert.equal(await author.isVisible('#note-share'),number===89)
  await hit(author,'#goal-ticket')
  if(number===89)await hit(author,'#note-ticket')
  const first=await download(author,'#portable',prefix+'-first.html')
  const recipe={...post.recipe,options:{...post.recipe.options,target:7,...(number===89?{challenge:'decision'}:{})}}
  const direct=await makePortable(recipe,undefined,{targetFrom:5,editsFrom:post.config})
  assert.equal(first.hash,hash(direct.html),'author vs clean rebuild')
  assert.equal(first.name,direct.filename)
  await hit(author,'#target [data-value="5"]')
  assert(!await author.isVisible('#target-share'))
  assert(!await author.isChecked('#goal-ticket'))
  assert(!await author.isChecked('#note-ticket'))
  await author.context().close()
  const p=await open(phone?1350:390,first.url)
  await fresh(p,7)
  const config=await json(p,'config')
  assert.equal(await json(p,'compare'),5)
  assert.deepEqual(await json(p,'note'),number===89?{challenge:0}:null)
  assert.equal(await p.isVisible('#received-note'),number===89)
  if(number===89)assert.match(await p.innerText('#received-note'),/关闭 → 丰收账本/)
  await hit(p,'#compare-switch');await fresh(p,5)
  await hit(p,'#compare-switch');await fresh(p,7)
  await hit(p,'[data-target="3"]');await fresh(p,3)
  await p.selectOption('[data-change=world]',number===41?'ink':'neon')
  assert(await p.isVisible('#note-row'))
  assert(!await p.isChecked('#send-note'))
  await hit(p,'#send-note')
  await p.selectOption('[data-change=feel]','snap')
  assert(!await p.isChecked('#send-note'))
  await p.selectOption('[data-change=feel]',config.feel)
  await hit(p,'#send-note')
  await hit(p,'#carry')
  const send=await download(p,'#download',prefix+'-second.html')
  await p.context().close()
  const second=await open(width,send.url)
  await fresh(second,3)
  assert.equal(await json(second,'compare'),7)
  assert.deepEqual(await json(second,'note'),{world:config.world})
  assert.deepEqual(await json(second,'config'),{...config,target:3,world:number===41?'ink':'neon'})
  assert.equal(await second.isVisible('#carry-row'),false)
  const receive=await second.innerText('#received-note')
  assert.match(receive,number===41?/落日沙海 → 水墨江山/:/水墨江山 → 夜色都市/)
  assert(!receive.includes('进阶'))
  if(number===89)assert.match(await second.innerText('.zc-goal'),/0\/21/)
  if(number===41){
    await hit(second,'[data-start]');await move(second,'xxlxdxruxxlxdx')
    await second.waitForSelector('#game [data-state=won]')
  }
  const clean=await download(second,'#download',prefix+'-third.html')
  await second.context().close()
  const last=await open(320,clean.url)
  await fresh(last,3)
  assert.equal(await json(last,'compare'),null)
  assert.equal(await json(last,'note'),null)
  assert(!await last.isVisible('#compare-panel'))
  assert(!await last.isVisible('#received-note'))
  assert.equal(new Set([first.name,send.name,clean.name]).size,3)
  await last.context().close()
  proof.journeys.push({width,number,tick,first:first.hash,second:send.hash,third:clean.hash})
  console.log('OK',number,width,'5 to 7, 7 to 3, no inherited note in default export')
}
async function challengeThresholds(){
  const p=await open(390,'about:blank')
  for(const engine of available)for(const pattern of ['sweep','switch','pulse']){
    if(!goalsFor({engine,pattern,target:5}))continue
    const plan5=plan(presets[engine],{seed:97,target:5,difficulty:'normal',picks:['~'+engine+'.'+pattern,'~neon.base','~flow.standard'],challenge:'decision'})
    const recipe=compact(plan5),config=readRecipe(recipe).config
    const {html}=await makePortable(recipe,undefined,{targetFrom:7})
    const path=join(root,'goal-'+engine+'-'+pattern+'.html')
    await writeFile(path,html)
    await p.goto(pathToFileURL(path).href)
    for(const target of [5,7,3]){
      if(target!==5)await hit(p,'[data-target="'+target+'"]')
      await fresh(p,target)
      const rule=goalsFor({...config,target})
      assert((await p.innerText('#task')).includes(rule.conditions[1]))
      assert((await p.innerText('.zc-goal')).includes(rule.conditions[1]),engine+pattern)
      proof.goalChecks.push({engine,pattern,target})
    }
  }
  await p.context().close()
  assert.equal(proof.goalChecks.length,33)
}
try{
  for(const invalid of [5,6,9,'3',{},false])await assert.rejects(makePortable(lookup.get('clip-41').recipe,undefined,{targetFrom:invalid}),/有效目标/)
  for(const [width,n] of [[320,41],[1366,89]])await pipeline(width,n)
  if(!kit)await challengeThresholds()
  assert.deepEqual(proof.external,[]);assert.deepEqual(proof.errors,[])
  await writeFile(join(root,'result.json'),JSON.stringify(proof,null,2)+'\n')
  console.log('OK',proof.source,proof.journeys.length,'routes,',proof.goalChecks.length,'thresholds')
}finally{await browser.close()}
