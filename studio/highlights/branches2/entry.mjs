// 将本仓库文件交给离线 Edge。保留原版页面和接手逻辑，不启动服务器，不向外访问。
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {extname,join,resolve,sep} from 'node:path'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {work as dir,root,hash,sha} from './source.mjs'
import {ledger} from './replay.mjs'
import {stories} from './manifest.mjs'
import {stories as earlier} from '../stories/manifest.mjs'
import {href,lookup} from '../model.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const home='http://127.0.0.1'
const base=fileURLToPath(new URL('../../../',import.meta.url))
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2'}
const cache=new Map(),errors=[]
async function handle(route){
  const request=route.request(),u=new URL(request.url()),p=decodeURIComponent(u.pathname)
  if(u.protocol==='edge:')return route.abort()
  if(u.origin!==home||request.method()!=='GET'||!/^\/(studio|production|library|fusion)\//.test(p)){
    errors.push(p);return route.abort()
  }
  const f=resolve(base,'.'+p+(p.endsWith('/')?'index.html':'')),contentType=mime[extname(f)]
  if(!f.startsWith(resolve(base)+sep)||!contentType||!existsSync(f)){
    errors.push('未找到 '+p);return route.abort()
  }
  if(!cache.has(f))cache.set(f,readFileSync(f))
  const body=cache.get(f),range=/^bytes=(\d+)-(\d*)$/.exec(request.headers().range||'')
  if(range){
    const a=+range[1],b=Math.min(body.length-1,range[2]?+range[2]:body.length-1)
    return route.fulfill({status:206,headers:{'accept-ranges':'bytes','content-range':'bytes '+a+'-'+b+'/'+body.length},
      contentType,body:body.subarray(a,b+1)})
  }
  return route.fulfill({body,contentType})
}
// 页面尚未接线时仅在该隔离上下文里合并两份数据。页面脚本、播放器、游戏源码均为仓库原样。
const integrated=process.argv.includes('--merged')
if(!integrated){
  const additional=structuredClone(stories)
  for(const s of additional)for(const side of [s.a,s.b])for(const k of ['poster','video']){
    side[k]='../branches2/'+side[k].slice(2)
  }
  const combined=[...earlier,...additional]
  const manifest=fileURLToPath(root('../stories/manifest.mjs')),records=fileURLToPath(root('../stories/replays.json'))
  const old=JSON.parse(readFileSync(records))
  old.pairs.push(...ledger.pairs)
  assert.equal(new Set(combined.map(s=>s.id)).size,21)
  assert.deepEqual(old.pairs.map(r=>r.id),combined.map(s=>s.id))
  cache.set(manifest,Buffer.from('export const stories='+JSON.stringify(combined)))
  cache.set(records,Buffer.from(JSON.stringify(old)))
}
mkdirSync(dir,{recursive:true})
const temp=mkdtempSync(join(dir,'return-'))
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  const size={width:360,height:800},context=await browser.newContext({viewport:size,hasTouch:true,isMobile:true,offline:true,serviceWorkers:'block'})
  context.setDefaultTimeout(12000)
  context.on('weberror',e=>errors.push(e.error().message))
  await context.route('**/*',handle)
  const page=await context.newPage(),results=[]
  for(const [i,story] of stories.entries()){
    const {id,prompt}=story,entry=lookup.get(id),pair=ledger.pairs[i]
    assert.equal(id,pair.id)
    await page.goto(home+href(id))
    await page.waitForSelector('#decision:visible')
    assert.equal(await page.textContent('#decision strong'),prompt)
    await page.waitForFunction(id=>document.querySelector('#media')?.currentSrc.endsWith('/'+id+'.mp4'),id)
    await page.tap('#decision')
    await page.waitForSelector('#crossroads[open] #try-path:enabled')
    assert.equal(await page.textContent('#branch-title'),prompt)
    const a=page.locator('[data-path="a"]'),b=page.locator('[data-path="b"]')
    for(const [index,key] of ['a','b'].entries()){
      const loc=index?b:a
      const url=new URL(story[key].video,home+'/studio/highlights/branches2/').href
      assert.equal(await loc.locator('video').getAttribute('src'),url)
      assert.ok((await loc.locator('b').textContent()).endsWith(story[key].title))
      await loc.tap()
      await page.waitForFunction(()=>[...document.querySelectorAll('.branches video')].every(v=>v.currentTime>.15))
      assert.equal(await loc.getAttribute('aria-pressed'),'true')
      assert.equal(await (index?a:b).getAttribute('aria-pressed'),'false')
    }
    await page.waitForSelector('#repeat-path:visible')
    const finished=await page.locator('.branches video').evaluateAll(vs=>vs.map(v=>[v.ended,v.videoWidth,v.videoHeight,v.duration]))
    assert.equal(finished.length,2)
    for(const [ended,w,h,d] of finished)assert.ok(ended&&w===960&&h===540&&Math.abs(d-pair.duration)<.002)
    assert.deepEqual(await page.locator('.branches button span').allTextContents(),[story.a.outcome,story.b.outcome])
    const box=await page.locator('#crossroads').evaluate(d=>({width:d.clientWidth,overflowX:d.scrollWidth-d.clientWidth,
      sizes:[...d.querySelectorAll('video')].map(v=>[v.clientWidth,v.clientHeight])}))
    assert.ok(box.overflowX<=1)
    await page.screenshot({path:join(dir,id+'-choice.jpg'),quality:93})
    await page.tap('#repeat-path')
    await page.waitForFunction(()=>[...document.querySelectorAll('.branches video')].every(v=>v.currentTime>.12&&!v.ended))
    assert.equal(await b.getAttribute('aria-pressed'),'true')
    await page.tap('#try-path')
    await page.waitForSelector('#stage [data-start]')
    const goal=await page.textContent('#goal'),tick=Number(await page.getAttribute('#stage','data-tick'))
    assert.equal(await page.textContent('#play-title'),entry.title)
    assert.equal(tick,pair.tick)
    assert.ok(goal.startsWith('已接到 '+pair.score+' / '+entry.config.target+' 分'))
    assert.equal(await page.textContent('#stage [data-score]'),pair.score+' / '+entry.config.target)
    await page.screenshot({path:join(dir,id+'-takeover.jpg'),quality:93})
    await page.tap('#stage [data-start]')
    await page.waitForSelector('#stage .zcplay[data-state="playing"]')
    await page.tap('#stage [data-reset]')
    await page.waitForFunction(()=>document.querySelector('#stage [data-score]').textContent.startsWith('0 / '))
    results.push({id,href:href(id),prompt,box,switched:true,played:true,repeated:true,tick,score:pair.score,started:true,reset:true})
    console.log(id,'T'+tick,'score',pair.score,'switch, repeat, start, reset')
  }
  assert.deepEqual(errors,[])
  const result={mode:integrated?'merged':'combined-in-memory',deviceTest:false,offline:true,screen:size,browser:browser.version(),
    externalRequests:0,manifestHash:hash(stories),replaysSha256:sha(readFileSync(root('./replays.json'))),results}
  if(process.argv.includes('--save'))writeFileSync(root(integrated?'./integrated.json':'./entry.json'),JSON.stringify(result,null,2)+'\n')
  console.log('PASS',result.mode,results.length,'choice panels')
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(dir,'return-')))
  rmSync(temp,{recursive:true,force:true,maxRetries:3})
}
