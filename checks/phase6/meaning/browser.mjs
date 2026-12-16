// Standalone browser QA, no listening socket or external requests. Only synthetic data in a fresh context.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as api from '../../../studio/forge/all.mjs'
import {games} from '../../../fusion/weave/components.mjs'
import {assemble} from '../../../studio/forge/export.mjs'
import {here,root,source,sha,save,engines,patterns,cfg,design} from './helpers.mjs'
process.env.TEMP=process.env.TMPDIR=process.env.TMP=here
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const images=[]
const desktop=process.argv.includes('--desktop')
const press=desktop?'click':'tap'
const revisit=process.argv.includes('--revisit')
const justIdeas=process.argv.includes('--ideas')
const saveNow=process.argv.includes('--save'),quick=process.argv.includes('--quick')
assert.ok(!saveNow||!quick)
const result={start:new Date().toISOString(),node:process.version,resources:{},errors:[],ideas:[],rows:[],captures:[]}
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--disable-background-networking','--disable-sync','--mute-audio','--no-first-run']})
const mock='https://studio.invalid'
const files=new Map()
function publicFile(url){
  const name=decodeURIComponent(url.pathname.slice(1))
  if(!/^(?:studio|library|production|fusion)\/[-/a-zA-Z0-9_.]+\.(mjs|css|html|js|json)$/.test(name)||
    /\.\.|(?:^|\/)tests\/|vault|private|scratch|blind|benchmark|audit|\/checks\//i.test(name))throw Error('Out of public scope')
  if(!files.has(name)){
    const b=readFileSync(source(name))
    result.resources[name]=sha(b)
    files.set(name,b)
  }
  return files.get(name)
}
function rememberShot(key,bytes){
  if(!saveNow||desktop||revisit)return
  images.push([key,bytes])
  result.captures.push(key+'.png')
}
async function mobile(){
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block',viewport:desktop?{width:1280,height:900}:{width:360,height:795},deviceScaleFactor:1,isMobile:!desktop,hasTouch:!desktop,acceptDownloads:true})
  await ctx.route('**/*',async route=>{
    const u=new URL(route.request().url())
    if(u.origin!==mock)return route.abort()
    if(u.pathname==='/api/forge/ideas')return route.fulfill({json:{available:false}})
    if(u.pathname==='/studio/forge/')u.pathname+='index.html'
    try{
      const body=publicFile(u), type=({css:'text/css',html:'text/html',json:'application/json'})[u.pathname.split('.').pop()]||'text/javascript'
      await route.fulfill({body,contentType:type+'; charset=UTF-8'})
    }catch{return route.abort()}
  })
  const app=await ctx.newPage()
  app.setDefaultTimeout(10000)
  app.on('pageerror',err=>{result.errors.push(err.message);console.warn(err.message.slice(0,128))})
  app.on('requestfailed',r=>{if(/\.mjs($|\?)/.test(r.url()))console.warn('Script unavailable',r.url().slice(-68))})
  await app.goto(mock+'/studio/forge/',{waitUntil:'domcontentloaded',timeout:30000})
  await app.locator('#player canvas').waitFor({timeout:30000})
  for(const text of (quick?ideas.slice(0,1):ideas)){
    await app.locator('#idea')[press]()
    await app.locator('#words').fill(text)
    await app.locator('#local')[press]()
    const fields=await app.locator('#suggestion .wish-role small').allTextContents()
    const suggestion=fields.length?[...fields,...await app.locator('#suggestion .wish-muted').allTextContents()].join(' / '):await app.locator('#suggestion').innerText()
    const row={text,suggestion:suggestion.replace(/(?:玩法|画面|手感|操作|操控)\s*·[^\n→]*→/g,'→')}
    if(await app.locator('#apply').isVisible()){
      await app.locator('#apply')[press]()
      await app.waitForTimeout(55)
      row.badge=await app.locator('#badge').innerText()
      row.operation=await app.locator('#player [data-instructions]').textContent({timeout:1800}).catch(()=>null)
    }else await app.locator('#brief [data-close]').first()[press]()
    result.ideas.push(row)
  }
  if(justIdeas){
    result.end=new Date().toISOString()
    result.offlineHTTP=0
    save('ideas.json',result)
    console.log('新版对话框',result.ideas.length,result.ideas[0])
    await ctx.close()
    return
  }
  const offline=await ctx.newPage()
  offline.setDefaultTimeout(4500)
  offline.on('pageerror',e=>result.errors.push(e.message))
  let outside=0
  offline.on('request',r=>{if(!/^(?:blob|data|about):/.test(r.url()))outside++})
  const capture=async(tab,sel)=>tab.locator(sel).evaluate(r=>({
    instructions:r.querySelector('[data-instructions]').textContent,
    hint:r.querySelector('[data-hint]').textContent,score:r.querySelector('[data-score]').textContent,
    keys:[...r.querySelectorAll('[data-key]')].map(x=>[x.dataset.key,x.textContent]),
    visible:r.querySelector('[data-instructions]').getBoundingClientRect().height>0,
    width:r.getBoundingClientRect().width,spill:r.scrollWidth-r.clientWidth,
    coarse:matchMedia('(pointer:coarse)').matches,direct:r.querySelector('canvas').dataset.direct==='true'
  }))
  const list=engines(games).flatMap(e=>patterns.map(p=>cfg(e,p)))
  const demo=['deck.pulse','aim.sweep','sport.switch','tactics.switch','traverse.sweep','quest.pulse','merge.pulse','pulse.switch','circuit.pulse','duel.switch']
  for(const c of list){
    const key=c.engine+'.'+c.pattern
    if(quick&&!['deck.pulse','aim.sweep','pulse.switch'].includes(key))continue
    const {p,recipe}=design(api,c)
    const client=app.locator('#player .zcplay')
    const old=await client.elementHandle()
    await app.locator('#file').setInputFiles({name:'recipe.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(recipe))})
    await old.waitForElementState('hidden')
    await client.waitFor()
    const desk=await capture(app,'#player .zcplay')
    const row={key,desk,desktopKeys:(await import('../../../studio/forge/runtime.mjs')).controlScheme(c).slice(0,2),badge:await app.locator('#badge').textContent(),scope:await app.locator('#scope').textContent(),
      decision:await app.locator('#explain .decision-tip').textContent({timeout:350}).catch(()=>null)}
    const pack=await assemble(recipe,async url=>publicFile(new URL(mock+'/'+decodeURIComponent(url.pathname.slice(new URL('../../../',import.meta.url).pathname.length)))).toString('utf8'))
    assert.deepEqual(pack.recipe.applied,p.config)
    row.hash=sha(pack.html)
    let html=pack.html
    if(demo.includes(key)){
      const next=app.waitForEvent('download',{timeout:6500})
      await app.locator('#html')[press]()
      const d=await next
      html=readFileSync(await d.path(),'utf8')
      row.uiDownloadMatches=sha(html)===row.hash
      await d.delete()
      assert.equal(row.uiDownloadMatches,true,key)
    }
    await offline.goto('about:blank')
    await offline.setContent(html)
    await offline.locator('#screen canvas').waitFor()
    row.file=await capture(offline,'#screen .zcplay')
    row.same=['instructions','keys','score','hint','direct'].every(k=>JSON.stringify(row.file[k])===JSON.stringify(row.desk[k]))
    if(demo.includes(key)&&saveNow)rememberShot(key+'-ready',await offline.locator('main').screenshot())
    await offline.locator('[data-start]')[press]()
    await offline.locator('.zcplay[data-state="playing"]').waitFor()
    row.running=await offline.locator('.zcplay').evaluate(r=>({
      directionsShown:r.querySelector('[data-instructions]').getBoundingClientRect().height>0,
      shown:[...r.querySelectorAll('[data-key]')].filter(x=>x.getBoundingClientRect().height>0).map(x=>x.textContent),
      hint:r.querySelector('[data-hint]').innerText
    }))
    if(demo.includes(key)){
      if(key==='deck.pulse'){
        if(desktop)await offline.keyboard.press('Space')
        else await offline.locator('[data-key="action"]').tap()
        await offline.waitForTimeout(250)
        row.afterAction=await offline.locator('[data-hint]').innerText()
      }
      if(saveNow)rememberShot(key+'-play',await offline.locator('main').screenshot())
    }
    result.rows.push(row)
    if(quick||result.rows.length%12===0)console.log(key,result.rows.length,row.same,desk.instructions)
  }
  result.offlineHTTP=outside
  await ctx.close()
}
const ideas=['我想做连锁卡牌，黑白画面，手感灵敏','我想打网球，画面黑白剪影','我想玩三消，黑白剪影，惯性手感','我想做滑行解谜，画面黑白，手感灵敏','想要自由滑翔，雪山，手感平顺','想做按住长音的音游，手感惯性，慢一点','想做卡牌回收能量，画面黑白剪影','我想在球场踢足球，灵敏手感','我想做采贝返航，画面水墨，灵敏手感','做一个三消，夜色都市，灵敏手感']
try{
  result.chrome=browser.version()
  await mobile()
  result.end=new Date().toISOString()
  if(!justIdeas)save(desktop?'desktop.json':revisit?'mobile-late.json':'browser.json',result)
  for(const [key,bytes] of images)writeFileSync(new URL(key+'.png',import.meta.url),bytes,{flag:'wx'})
  console.log('Offline rows',result.rows.length,'Identical',result.rows.filter(r=>r.same).length,
    'UI downloads',result.rows.filter(r=>r.uiDownloadMatches).length,'HTTP',result.offlineHTTP,'Errors',result.errors.length)
  if(quick)console.log(result.ideas,result.rows[0])
  assert.equal(result.offlineHTTP,0)
  assert.equal(result.errors.length,0)
}finally{await browser.close()}
