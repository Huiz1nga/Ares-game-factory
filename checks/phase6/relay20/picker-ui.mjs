import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {profiles,readRecipe,byId} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {filterChoices} from '../../../studio/forge/picker.mjs'
const bundle=resolve(process.argv[2]||'.local/p20/plus','造场-离线工作台.html')
const folder=resolve(process.argv[3]||'.local/p20/picker')
const site=process.env.ZC_BASE||'http://127.0.0.1:47361'
assert.equal(new URL(site).hostname,'127.0.0.1')
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME})
const evidence={people:0,device:false,synthetic:true,editor:sha(readFileSync(bundle)),universe:profiles.length,attempts:[],errors:[],external:0}
mkdirSync(folder,{recursive:true})
const shot=(p,k)=>p.screenshot({type:'jpeg',quality:89,path:join(folder,k+'.jpg'),animations:'disabled'})
const click=(p,q)=>p.locator(q)[p.viewportSize().width<800?'tap':'click']()
const filter=(p,key)=>click(p,'#filters [data-filter="'+key+'"]')
const active=(p,key)=>p.locator('#filters [data-filter="'+key+'"][aria-pressed=true]').waitFor()
const query=(p,s)=>p.locator('#query').fill(s)
const choice=id=>'#list [data-choice="'+id+'"]'
async function bounds(p){
  const z=await p.evaluate(()=>{
    const box=document.getElementById('choose'),list=document.getElementById('list')
    const w=document.documentElement.clientWidth,b=box.getBoundingClientRect()
    const nodes=Array.from(list.querySelectorAll('button')).slice(0,4)
    return {x:Math.round(b.x),end:Math.round(b.right),w,h:innerHeight,limit:Math.round(b.bottom),scroll:list.scrollWidth-list.clientWidth,
      top:list.clientHeight,outer:document.documentElement.scrollWidth-w,box:box.scrollWidth-box.clientWidth,
      tooSmall:nodes.some(e=>e.offsetWidth<44||e.offsetHeight<44)}
  })
  assert(z.x>=-1&&z.end<=z.w+1&&z.limit<=z.h+1&&z.scroll<2&&z.top>=58&&z.outer<2&&z.box<2&&!z.tooSmall,JSON.stringify(z))
  return z
}
async function get(p,key,f){
  const [d]=await Promise.all([p.waitForEvent('download'),click(p,key)])
  const name=join(folder,f)
  await d.saveAs(name)
  return readFileSync(name,'utf8')
}
async function caseStudy(mode,width,height,n){
  const {category,name,id,key}=n%2?{category:'mainPlay',name:'万手一体',id:'steam-1839810',key:'deck.pulse'}:
    {category:'partPlay',name:'无主之地3',id:'B3',key:'quest.switch'}
  const run={mode,width,height,category,id,key,fit:[]},base=mode+'-'+width
  evidence.attempts.push(run)
  const m=width<800||height<490,p=await browser.newPage({viewport:{width,height},offline:mode==='kit',
    isMobile:m,hasTouch:m,deviceScaleFactor:1,acceptDownloads:true,reducedMotion:'reduce',serviceWorkers:'block'})
  p.on('pageerror',e=>evidence.errors.push(e.message.slice(0,90)))
  await p.route(/^https?:/,req=>{
    if(mode==='web'&&new URL(req.request().url()).origin===site)return req.continue()
    evidence.external++;return req.abort()
  })
  p.setDefaultTimeout(7600)
  try{
    await p.goto((mode==='web'?site+'/studio/forge/':pathToFileURL(bundle).href)+(n%2?'':'?guide=1'))
    if(n%2){await click(p,'#theme');await click(p,'#guide')}
    await p.locator('#choose[open]').waitFor()
    await filter(p,'partPlay')
    let keys=await p.locator('#list [data-choice]').evaluateAll(xs=>xs.map(x=>x.dataset.choice))
    const primary=filterChoices(0,'partPlay','').matches
    assert.deepEqual(keys,primary.slice(0,48).map(x=>x.row.id))
    assert.equal(new Set(primary.slice(0,12).map(x=>x.value.engine)).size,12)
    run.exposed=await p.locator('#found').innerText()
    assert(run.exposed.includes('1019'))
    run.fit.push(await bounds(p))
    if(mode==='web'){
      const images=p.locator('#list .cover img')
      await images.first().waitFor({state:'attached'})
      run.artwork=await p.locator('#list .result').evaluateAll(async cards=>{
        const top=cards.slice(0,8)
        for(const card of top){const img=card.querySelector('img');if(img)img.loading='eager'}
        await Promise.all(top.map(e=>e.querySelector('img')?.decode().catch(()=>{})))
        return top.map(e=>({id:e.dataset.choice,decoded:e.querySelector('img')?.naturalWidth||0}))
      })
    }
    await shot(p,'roles-'+base)
    // A close title is still returned even when the exact one is hidden.
    await query(p,'GTA')
    assert(await p.locator('#list [data-choice]').count()>0)
    assert.equal(await p.locator(choice('GTA')).count(),0)
    await p.locator('#clear').waitFor()
    run.fit.push(await bounds(p))
    await shot(p,'hidden-'+base)
    await click(p,'#clear');await active(p,'')
    assert.equal(await p.inputValue('#query'),'GTA')
    assert.equal(await p.locator('#list [data-choice]').first().getAttribute('data-choice'),'GTA')
    await query(p,'')
    await filter(p,'mainPlay')
    run.strong=await p.locator('#found').innerText()
    assert(run.strong.includes('26'))
    run.fit.push(await bounds(p))
    await query(p,'赛博朋克2077')
    assert.equal(await p.locator('#list [data-choice]').count(),0)
    await click(p,'#clear')
    assert.equal(await p.inputValue('#query'),'赛博朋克2077')
    assert.equal(await p.locator('#list [data-choice]').first().getAttribute('data-choice'),'west-cyberpunk-2077')
    run.unfiltered=true
    await filter(p,category)
    await query(p,name)
    const target=choice(id)
    assert.equal(await p.locator(target).getAttribute('data-feature'),key)
    assert.notEqual(key,byId.get(id).available[0][0].key)
    run.fit.push(await bounds(p))
    if(mode==='web')await p.locator(target).evaluate(el=>el.querySelector('img')?.decode().catch(()=>{}))
    await shot(p,'picked-'+base)
    await click(p,target)
    assert.equal(await p.locator('#filters [data-filter=mainPlay]').count(),0)
    await click(p,'#prior')
    await active(p,category)
    assert.equal(await p.inputValue('#query'),name)
    assert.equal(await p.locator(target).getAttribute('data-feature'),key)
    run.back=true
    await click(p,target)
    for(const [title,item] of [['光遇','SKY'],['地平线5','F2']]){
      await query(p,title)
      await click(p,choice(item))
    }
    await p.locator('#player [data-start]').waitFor()
    const recipe=readRecipe(JSON.parse(await get(p,'#json',base+'.json')))
    assert.deepEqual(recipe.ids,[id,'SKY','F2'])
    assert.equal(recipe.selections[0].key,key)
    assert.equal(recipe.config.engine+'.'+recipe.config.pattern,key)
    run.scope=decisionScope(byId.get(id),recipe.selections[0]).kind
    assert.equal(run.scope,category==='mainPlay'?'core':'part')
    const game=await get(p,'#portable',base+'.html')
    const hand=decodeReturn(game)
    assert.deepEqual(hand.config,recipe.config)
    assert(!hand.point&&!hand.ticket)
    run.digest=sha(game)
    await p.goto(pathToFileURL(join(folder,base+'.html')).href)
    await p.locator('#game [data-start]').waitFor()
    await click(p,'#game [data-start]')
    if(m){await click(p,'#game [data-key=right]');run.control='touch'}
    else{await p.keyboard.press('ArrowRight',{delay:130});run.control='keyboard'}
    await p.locator('#game .zcplay[data-state=playing]').waitFor()
    run.played=true
    console.log(base,key,run.scope,run.exposed)
  }catch(e){await shot(p,'failed-'+base);throw e}finally{await p.close()}
}
try{
  for(const [i,[mode,w,h]] of [['kit',390,840],['kit',1366,900],['kit',320,712],['kit',740,365],['web',390,840],['web',1366,900]].entries()){
    await caseStudy(mode,w,h,i)
  }
  for(const key of ['deck.pulse','quest.switch'])assert.equal(new Set(evidence.attempts.filter(r=>r.key===key).map(r=>r.digest)).size,1)
  assert(!evidence.external&&!evidence.errors.length)
}catch(e){evidence.errors.push(e.message.slice(0,220));throw e}
finally{writeFileSync(join(folder,'report.json'),JSON.stringify(evidence,null,2)+'\n');await browser.close()}
