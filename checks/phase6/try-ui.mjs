// Rehearse a first visit on the real web editor or the extracted archive.
// Check the downloaded recipe before/after rather than assuming a button changed the game.
import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const kit=process.argv[2]
const base=process.env.ZC_BASE||'http://127.0.0.1:47361'
const editor=kit?pathToFileURL(resolve(kit,'editor.html')).href:base+'/studio/forge/'
const feed=kit?pathToFileURL(resolve(kit,'index.html')).href:base+'/studio/highlights/'
const root=resolve('.local/weave/first-use/'+(kit?'kit':'web'))
await mkdir(root,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const problems=[],proof={source:kit?'archive':'web',humanEvidence:false,results:[]}
const titles=[['英雄联盟','H5'],['王者荣耀','east-honor-of-kings'],['戰神二','console-god-of-war-2']]
const empty=[['使命召唤手游','cod-mobile-cn'],['怪物弹珠','east-monster-strike'],['艺术家模拟器','G6']]
async function run(width){
  const mobile=width<600
  const context=await browser.newContext({offline:!!kit,acceptDownloads:true,viewport:{width,height:mobile?844:962},hasTouch:mobile,isMobile:mobile})
  await context.route(/^https?:/,r=>{
    if(!kit&&r.request().url().startsWith(base+'/'))return r.continue()
    problems.push('external request');return r.abort()
  })
  const p=await context.newPage()
  p.setDefaultTimeout(13000)
  p.on('pageerror',e=>problems.push(e.message))
  const ready=async s=>p.waitForSelector(s,{state:'visible'})
  const tap=async s=>p.locator(s).first()[mobile?'tap':'click']()
  const text=async s=>(await p.innerText(s)).trim()
  const fits=async s=>assert(await p.locator(s).evaluate(el=>el.scrollWidth<=el.clientWidth+1),s+' horizontal overflow')
  const shot=async n=>p.screenshot({path:join(root,width+'-'+n+'.jpg'),quality:89,type:'jpeg'})
  const get=async n=>{
    await ready('#json:enabled')
    const wait=p.waitForEvent('download');await tap('#json')
    const dest=join(root,width+'-'+n+'.json')
    await (await wait).saveAs(dest)
    const {ids,options,applied}=JSON.parse(await readFile(dest,'utf8'))
    return {ids,options,applied}
  }
  async function pick(rows){
    await tap('#free-pick')
    for(const [term,id] of rows){
      await p.fill('#mix-q',term);await tap('[data-pick-title="'+id+'"]')
    }
    await tap('#mix-choose')
  }
  if(!kit){
    await p.goto(base+'/studio/?view=library')
    await p.fill('#query','死亡细胞')
    await ready('#results .row[data-id="steam-588650"]')
    await fits('html')
    await shot('alias')
  }
  await p.goto(editor+'?mode=construct')
  const original=await get('base')
  await tap('#guide');await p.fill('#query','重生細胞')
  await ready('[data-choice="steam-588650"]')
  await tap('#choose [data-close]')
  await tap('#idea')
  if(await p.isVisible('#edit-current'))await p.uncheck('#edit-current')
  await p.fill('#words','玩法参考《死亡细胞》，画面参考《英雄联盟》，手感参考《战神二》')
  await tap('#local')
  for(const title of ['Dead Cells','英雄联盟','战神 2'])assert.ok((await text('#suggestion')).includes(title))
  await p.fill('#words','玩法参考死亡细胞3，画面参考英雄联盟，手感参考战神二')
  await tap('#local')
  assert.match(await text('#suggestion'),/未能唯一定位|具体版本/)
  assert.equal(await p.isVisible('#apply'),false)
  await tap('#brief [data-close]')
  await pick(titles)
  await ready('#mix-fit .action-sample')
  await fits('#pairing')
  const tactic='.action-sample[data-source="1"] .try-move'
  assert.equal(await p.getAttribute(tactic,'data-try-move'),'tactics.pulse')
  await tap(tactic)
  await ready('#trial [data-start]');await fits('#trial')
  await tap('#trial [data-start]')
  if(mobile)await tap('#trial [data-key="action"]')
  else await p.keyboard.press('Space')
  await ready('#trial .trial-effect')
  const outcome=await text('#trial .trial-effect')
  assert.match(outcome,/得1分|新灯已亮/)
  await shot('earned')
  await p.keyboard.press('Escape')
  await ready('#trial [data-state="paused"]')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#trial',{state:'detached'})
  await ready(tactic)
  await tap('#pairing [data-close]')
  assert.deepEqual(await get('discard'),original)
  // A nested view that was closed with × must not leave a blank dialog.
  await pick(titles)
  await tap(tactic)
  await tap('#trial .trial-actions .primary')
  await ready('#mix-preview #mix-roles')
  assert.match(await text('#mix-preview'),/守芽|布灯/)
  await tap('#mix-adopt')
  const saved=await get('adopt')
  assert.deepEqual(saved.ids,['east-honor-of-kings','H5','console-god-of-war-2'])
  assert.deepEqual([saved.applied.engine,saved.applied.pattern,saved.applied.world,saved.applied.feel],['tactics','pulse','ink','snap'])
  await tap('#undo')
  assert.deepEqual(await get('undo'),original)
  await tap('#redo')
  assert.deepEqual(await get('redo'),saved)
  await pick(empty)
  await ready('#mix-fit input[type="search"]')
  await tap('#pairing [data-close]');await tap('#free-pick')
  await ready('#mix-q');await fits('#pairing');await tap('#pairing [data-close]')
  await pick(empty)
  await p.fill('#mix-fit input[type="search"]','换乘')
  await tap('#mix-fit [data-design="deduce.pulse"]')
  await tap('#mix-fit [data-fill="flow.standard"]')
  await tap('#mix-fit .pick-action:enabled')
  await tap('#mix-adopt')
  const fill=await get('fill')
  assert.equal(fill.applied.engine,'deduce');assert.equal(fill.applied.pattern,'pulse')
  assert.deepEqual(new Set(fill.ids),new Set(empty.map(t=>t[1])))
  await tap('#idea')
  if(await p.isVisible('#edit-current'))await p.check('#edit-current')
  await p.fill('#words','画面改成雪山，手感灵敏些')
  await tap('#local');await tap('#apply')
  const after=await get('edit')
  assert.deepEqual(after.ids,fill.ids)
  assert.equal(after.applied.world,'alpine')
  assert.equal(after.applied.feel,'snap')
  await tap('#undo');assert.deepEqual(await get('rollback'),fill)
  await p.goto(feed+'?clip=clip-76');await tap('#remix[href*="mix="]')
  await ready('#remix-panel')
  const start=await get('from-clip')
  await tap('[data-quick="world"]')
  await tap('[data-quick="feel"]')
  const draft=await get('unsaved')
  assert.notEqual(start.applied.world,draft.applied.world)
  assert.notEqual(start.applied.feel,draft.applied.feel)
  await tap('#source-back[href*="clip-76"]');await tap('#remix[href*="mix="]')
  await ready('#remix-panel')
  if(!await p.isVisible('#copy-original')){
    await shot('unexpected-return')
    console.log('unexpected return',p.url(),await text('#change'),await text('#notice'),problems)
  }
  await ready('#copy-original')
  assert.match(await text('#notice'),/接回.*本机草稿/)
  const bound=await p.locator('#copy-original').boundingBox()
  assert.ok(bound.y>0&&bound.y+bound.height<=p.viewportSize().height,'first viewport offers original')
  await shot('resume')
  assert.deepEqual(await get('returning'),draft)
  await tap('#copy-original')
  assert.deepEqual(await get('copy'),start)
  await tap('#sample-panel a:last-child');await p.waitForURL(url=>!url.search&&url.pathname.endsWith(kit?'editor.html':'/forge/'));await p.waitForSelector('#sample-panel',{state:'hidden'})
  assert.deepEqual(await get('main'),draft)
  await fits('html')
  await context.close()
  console.log('PASS',width,'aliases, unknown sequel, discard, effect, adopt, nested close, missing fields, edit, undo, clip return and copy')
  proof.results.push({width,original:original.applied,firstEffect:outcome,adopt:saved,filled:fill,edited:after,returned:draft.applied})
}
try{
 for(const w of [390,1320,320])await run(w)
 assert.deepEqual(problems,[])
 await writeFile(join(root,'result.json'),JSON.stringify(proof,null,2)+'\n')
}finally{await browser.close()}
