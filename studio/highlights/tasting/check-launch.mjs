// 浏览器隔离路由从同一项目读取现有文件。无端口，无网络回退，不模拟工作台接收逻辑。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,existsSync} from 'node:fs'
import {join,extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {samples} from './launch.mjs'
import {tastings} from './manifest.mjs'
import {inspect,shortCode} from './check-config.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {work,root,paths,sha} from './replay.mjs'
import './gallery.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const smoke=process.argv.includes('--smoke')
const save=!smoke&&process.argv.includes('--save'),linksOnly=process.argv.includes('--links-only')
const project=fileURLToPath(root('../../../'))
const host='http://127.0.0.1',url=host+'/studio/highlights/tasting/'
const errors=[],cache=new Map(),results=[],historyRisks=[],returnRisks=[]
const key='zaochang.studio.v1.forge',edits='zaochang.highlights.v1.edits'
const old={
  [key]:JSON.stringify({entries:Array.from({length:25},(_,i)=>({
    version:1,ids:['F1','A3','SKY'],options:{difficulty:'normal',seed:100+i,target:3}
  })),cursor:12}),
  [edits]:JSON.stringify([{path:'local-edition-kept'}])
}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript',
  '.json':'application/json','.jpg':'image/jpeg','.mp4':'video/mp4','.svg':'image/svg+xml','.woff2':'font/woff2'}
async function handle(route){
  const r=route.request(),u=new URL(r.url()),p=decodeURIComponent(u.pathname)
  if(u.protocol==='edge:')return route.abort()
  if(r.method()!=='GET'||u.origin!==host||!/^\/(studio|production|fusion|library|covers)\//.test(p)){
    errors.push(r.method()+' '+p.slice(0,80))
    return route.abort()
  }
  if(p==='/covers/index.json')return route.fulfill({json:{}})
  const file=resolve(project,'.'+p+(p.endsWith('/')?'index.html':''))
  const type=mime[extname(file)]
  if(!file.startsWith(resolve(project)+sep)||!type||!existsSync(file)){
    errors.push('未找到 '+p)
    return route.abort()
  }
  if(!cache.has(file))cache.set(file,readFileSync(file))
  const body=cache.get(file)
  const m=/^bytes=(\d+)-(\d*)$/.exec(r.headers().range||'')
  if(m){
    const a=+m[1],b=m[2]?Math.min(+m[2],body.length-1):body.length-1
    return route.fulfill({status:206,headers:{'accept-ranges':'bytes','content-range':'bytes '+a+'-'+b+'/'+body.length},
      contentType:type,body:body.subarray(a,b+1)})
  }
  return route.fulfill({contentType:type,body})
}
function guardStorage({key,edits}){
  window.replaced=[]
  for(const name of ['setItem','removeItem','clear']){
    const fn=Storage.prototype[name]
    Storage.prototype[name]=function(...args){
      if(this===localStorage&&(name==='clear'||[key,edits].includes(args[0]))){
        const before=localStorage.getItem(args[0])
        if(name!=='setItem'||args[1]!==before)window.replaced.push(name+':'+args[0])
      }
      return fn.apply(this,args)
    }
  }
}
async function preserved(tab,code,stage){
  const actual=await tab.evaluate(({key,edits})=>({
    drafts:localStorage.getItem(key),edits:localStorage.getItem(edits),writes:window.replaced
  }),{key,edits})
  if(actual.drafts===old[key]&&actual.edits===old[edits]&&!actual.writes.length)return true
  const now=JSON.parse(actual.drafts||'null')
  historyRisks.push({code,stage,writes:actual.writes,versions:now?.entries?.length,cursor:now?.cursor,
    originalVersionsRetained:now?.entries?.filter(x=>x.options.seed>=100&&x.options.seed<=124&&x.ids[0]==='F1').length,
    editsKept:actual.edits===old[edits]})
  return false
}
async function exported(tab,editor){
  const [file]=await Promise.all([tab.waitForEvent('download'),editor.click('#json')])
  const recipe=JSON.parse(readFileSync(await file.path()))
  await file.delete()
  return recipe
}
async function session(tab){
  await tab.waitForSelector('#sample-panel:not([hidden])')
  const seen=await tab.evaluate(()=>{
    const nonce=history.state?.zaochangSample
    return {nonce,draft:JSON.parse(sessionStorage.getItem('zaochang.studio.v1.'+nonce)),query:location.search}
  })
  assert.match(seen.nonce,/^sample-[0-9a-f]{32}$/)
  assert.equal(seen.query,'')
  return seen
}
async function exercise(page,keyCode,item,k,existing=true){
  const sample=samples.get(keyCode),expected=readRecipe(sample)
  const [tab]=await Promise.all([page.waitForEvent('popup'),page.locator('.create').nth(paths.indexOf(k)).click()])
  try{
    const editor=tab
    await editor.waitForSelector('#player .zcplay[data-state=ready]')
    const initial=await session(tab)
    assert.equal(initial.draft.entries.length,1)
    assert.equal(initial.draft.cursor,0)
    assert.deepEqual(readRecipe(initial.draft.entries[0]).config,expected.config)
    assert.deepEqual(initial.draft.entries[0].ids,sample.ids)
    assert.equal(await editor.locator('#sample-panel a').first().getAttribute('href'),'/studio/highlights/tasting/')
    const mainLink=new URL(await editor.locator('#sample-panel a').last().getAttribute('href'),host)
    assert.equal(mainLink.origin+mainLink.pathname,host+'/studio/forge/')
    const actual=await editor.locator('#roles [data-slot] b').allTextContents()
    assert.deepEqual(actual,expected.rows.map(r=>r.title),keyCode+' 工作台三款参考或顺序错误')
    const data=await exported(tab,editor)
    assert.deepEqual(data.ids,sample.ids)
    assert.deepEqual(data.applied,expected.config)
    assert.deepEqual(readRecipe(data).selections.map(s=>s.key),sample.options.picks)
    assert.deepEqual(data.applied,JSON.parse(readFileSync(root(item[k].recipe))).applied)
    const previousHistory=existing?await preserved(tab,keyCode,'open'):null
    const result={code:keyCode,ids:data.ids,config:data.applied,previousHistory}
    if(existing){
      await editor.click('#route')
      await editor.waitForSelector('#json:enabled')
      const beforeReload=await session(tab)
      assert.equal(beforeReload.draft.cursor,1)
      assert.equal(beforeReload.draft.entries.length,2)
      assert.equal(beforeReload.nonce,initial.nonce)
      await preserved(tab,keyCode,'edit')
      await tab.reload()
      await tab.waitForSelector('#json:enabled')
      assert.deepEqual(await session(tab),beforeReload)
      const edit=await exported(tab,editor)
      assert.deepEqual(edit.ids,sample.ids)
      assert.deepEqual(edit.applied,{...data.applied,seed:data.applied.seed+1})
      await editor.click('#undo')
      await editor.waitForSelector('#json:enabled')
      const undone=await session(tab)
      assert.equal(undone.draft.cursor,0)
      assert.deepEqual(undone.draft.entries,beforeReload.draft.entries)
      assert.deepEqual(readRecipe(undone.draft.entries[0]).config,data.applied)
      assert.equal(await tab.isEnabled('#redo'),true)
      result.editRefreshUndo=true
      result.editedHistory=await preserved(tab,keyCode,'after undo')
      if(keyCode==='t01a'||keyCode==='t08b'){
        const back=tab.locator('#sample-panel a').last()
        const popup=(await back.getAttribute('target'))==='_blank'
        const [newPage]=await Promise.all([tab.waitForEvent(popup?'popup':'load'),back.click()])
        const home=popup?newPage:tab
        await home.waitForSelector('#json:enabled')
        const sampleActive=await home.locator('#sample-panel').isVisible()
        const main=await exported(home,home)
        await preserved(home,keyCode,'back to original')
        result.returnToMain=!sampleActive&&main.applied.seed===112&&main.ids.join()==='F1,A3,SKY'&&await home.isEnabled('#redo')
        if(popup)await home.close()
        if(!result.returnToMain)returnRisks.push({code:keyCode,sampleActive,seed:main.applied.seed,ids:main.ids})
      }
    }
    return result
  }finally{await tab.close()}
}

const config=inspect()
assert.deepEqual(config.drift,[])
mkdirSync(work,{recursive:true})
const temp=mkdtempSync(join(work,'launch-'))
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  async function preparedPage(existing=true){
    const context=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:1280,height:930},
      storageState:existing?{cookies:[],origins:[{origin:host,localStorage:Object.entries(old).map(([name,value])=>({name,value}))}]}:undefined})
    context.setDefaultTimeout(15000)
    await context.addInitScript(guardStorage,{key,edits})
    context.on('weberror',e=>errors.push(e.error().message))
    await context.route('**/*',handle)
    const page=await context.newPage()
    await page.goto(url)
    await page.waitForSelector('.create')
    return {page,context}
  }
  const {page,context}=await preparedPage(false)
  assert.equal(await page.locator('.return-link').getAttribute('href'),'/studio/highlights/')
  assert.equal(await page.locator('header b').textContent(),'造场出品')
  if(!linksOnly){
    await page.locator('.return-link').click()
    await page.waitForSelector('#theatre')
    await page.locator('#theatre').click()
    await page.waitForSelector('.create')
    assert.equal(page.url(),url)
  }
  const rejected=[]
  if(!linksOnly){
    // 非白名单和夹带第二个参数的请求不能改变已有版本。
    const invalid=await preparedPage()
    try{
      for(const query of ['sample=unknown','sample=t01a&sample=t08b','sample=t01a&mode=jump']){
        const t=invalid.page
        await t.goto(host+'/studio/forge/?'+query)
        await t.waitForSelector('#json:enabled')
        assert.equal(await t.isVisible('#sample-panel'),false)
        assert.equal(await t.isEnabled('#redo'),true)
        await preserved(t,query,'unknown sample')
        rejected.push(query)
      }
    }finally{await invalid.context.close()}
  }
  for(const [i,item] of tastings.entries()){
    await page.locator('nav button').nth(i).click()
    const links=await page.locator('.create').evaluateAll(els=>els.map(el=>el.getAttribute('href')))
    assert.deepEqual(links,paths.map(k=>'/studio/forge/?sample='+shortCode(item,k)))
    await page.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.readyState>=2))
    if(i===0&&save)await page.screenshot({path:join(temp,'create-desktop.jpg'),fullPage:true,quality:94})
    for(const k of paths){
      const code=shortCode(item,k)
      if(linksOnly){results.push({code});continue}
      if(smoke&&!['t01a','t08b'].includes(code))continue
      // 独立浏览器上下文，单条失败不影响其余样片。均预置相同的满额历史与恢复分支。
      const isolated=await preparedPage()
      try{
        await isolated.page.locator('nav button').nth(i).click()
        const result=await exercise(isolated.page,code,item,k)
        const clean=(code==='t01a'||code==='t08b')?await preparedPage(false):null
        if(clean)try{
          await clean.page.locator('nav button').nth(i).click()
          const direct=await exercise(clean.page,code,item,k,false)
          assert.deepEqual(direct.config,result.config)
          result.emptyStoreChecked=true
          assert.equal(await clean.page.evaluate(()=>localStorage.getItem('zaochang.studio.v1.forge')),null)
        }finally{await clean.context.close()}
        results.push(result)
      }finally{await isolated.context.close()}
    }
    if(!smoke)console.log(item.id,linksOnly?'links':'workspace',links.join(' '))
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('zaochang.studio.v1.forge')),null)
  for(const width of [320,390,768,1024]){
    await page.setViewportSize({width,height:844})
    for(const [i] of tastings.entries()){
      await page.locator('nav button').nth(i).click()
      const fits=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
        [...document.querySelectorAll('.head')].every(h=>h.scrollWidth<=h.clientWidth&&
          h.querySelector('.create').getBoundingClientRect().right<=h.getBoundingClientRect().right+1))
      assert.ok(fits,'创作入口溢出 '+width+' / '+i)
      if(width===390&&i===7&&save){
        await page.mouse.move(1,1)
        await page.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)})
        await page.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.readyState>=2))
        await page.screenshot({path:join(temp,'create-mobile.jpg'),quality:94})
      }
    }
  }
  await context.close()
  assert.deepEqual(errors,[])
  const report={mode:linksOnly?'links':smoke?'smoke':'workspace',offlineRoutes:true,discoveryRoundTrip:!linksOnly,rejected,browser:browser.version(),
    preexistingVersions:linksOnly?0:25,cursor:linksOnly?null:12,results,historyRisks,returnRisks,
    workbench:linksOnly?null:sha(cache.get(resolve(project,'studio/forge/app.mjs'))),
    forgePage:linksOnly?null:sha(cache.get(resolve(project,'studio/forge/index.html'))),widths:[320,390,768,1024,1280],
    sha256:Object.fromEntries(['launch.mjs','index.html','player.js','tasting.css'].map(f=>[f,sha(readFileSync(root(f)))]))}
  if(save){
    for(const f of ['create-desktop.jpg','create-mobile.jpg'])writeFileSync(root(f),readFileSync(join(temp,f)))
    writeFileSync(root(linksOnly?'links-checks.json':'launch-checks.json'),JSON.stringify(report,null,2)+'\n')
  }
  if(historyRisks.length)throw Error('工作台保存影响历史 · '+historyRisks.length+' 项 · 首项 '+JSON.stringify(historyRisks[0]))
  if(returnRisks.length)throw Error('回到我的工作台仍为示例 '+JSON.stringify(returnRisks))
  console.log('PASS',report.mode,results.length,'A/B',report.widths.join('/'))
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(work,'launch-')))
  rmSync(temp,{recursive:true,force:true,maxRetries:3})
}
