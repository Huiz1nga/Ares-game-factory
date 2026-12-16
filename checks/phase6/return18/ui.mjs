// Internal browser rehearsal only. A download is always opened in a new context.
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {readRecipe,compact,plan} from '../../../studio/forge/all.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const source=resolve(process.argv[2]||'.local/p18/screening-d/index.html')
const file=pathToFileURL(source).href
const base=process.env.ZC_BASE||'http://127.0.0.1:47361'
const out=resolve(process.argv[3]||'.local/p18/return-ui-d')
await mkdir(out,{recursive:true})
const digest=b=>createHash('sha256').update(b).digest('hex')
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME})
const errors=[],outside=[],steps=[],files=[],screens=[]
const input=resolve('checks/phase6/recipient-review18')
const fromFriend=join(input,'decide/zaochang-remix-roster-8bacbeae.html')
const names=join(input,'decide/zaochang-roster-f2a07b96a0.json')
const legacy=join(input,'player/zaochang-remix-roster-0d630e15.html')
const text=async path=>readFile(path,'utf8')
const recipe=async path=>JSON.parse(await text(path))
const five=await recipe(names)
const wait=(p,ms=180)=>p.waitForTimeout(ms)
const proof={edition:18,simulation:true,humanEvidence:false,physicalDevice:false,originalOffline:digest(await readFile(source)),errors,outside,steps,files,screens}
async function fresh(url,width){
  const touch=width<600,height=width===320?690:touch?844:876
  const p=await browser.newPage({viewport:{width,height},offline:url.startsWith('file:'),acceptDownloads:true,isMobile:touch,hasTouch:touch})
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>errors.push(e.message.slice(0,150)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))})
  await p.route(/^https?:/,r=>{
    const u=new URL(r.request().url())
    if(url.startsWith('http:')&&u.origin===new URL(base).origin)return r.continue()
    outside.push(u.origin);return r.abort()
  })
  await p.goto(url,{waitUntil:'domcontentloaded'})
  return p
}
async function snap(p,f){
  const path=join(out,f+'.jpg'),b=await p.screenshot({path,type:'jpeg',quality:86})
  screens.push([f,digest(b)])
}
async function size(p){
  for(const frame of p.frames()){
    const [w,viewport,inner]=await frame.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,
      Array.from(document.querySelectorAll('dialog[open]')).every(d=>d.scrollWidth<=d.clientWidth+2)])
    assert(w<=viewport+2&&inner,'horizontal overflow '+w+'/'+viewport+' '+frame.url().slice(0,44))
  }
}
const tap=async(p,loc)=>{await loc[p.viewportSize().width<600?'tap':'click']()}
async function upload(p,path,review=false){
  const [pick]=await Promise.all([p.waitForEvent('filechooser'),tap(p,p.locator(review?'#copy-file':'#receive'))])
  await pick.setFiles(path)
}
async function load(p,path){
  await upload(p,path)
  await p.waitForSelector('#return-copy:enabled')
  const child=await (await p.waitForSelector('#return-stage iframe')).contentFrame()
  await child.waitForSelector('#game [data-start]')
  await size(p)
  return child
}
async function download(p,btn,name){
  const [d]=await Promise.all([p.waitForEvent('download'),tap(p,btn)])
  const path=join(out,name)
  await d.saveAs(path)
  const b=await readFile(path)
  files.push({name,sha256:digest(b),bytes:b.length})
  return path
}
async function act(p,frame,root,sequence){
  for(const key of sequence){
    if(key==='s')await tap(p,frame.locator(root+' [data-start]'))
    else if(p.viewportSize().width<600){
      const k={r:'right',l:'left',a:'action'}[key]
      await tap(p,frame.locator(root+' [data-key="'+k+'"]'))
    }else await p.keyboard.press({r:'ArrowRight',l:'ArrowLeft',a:'Space'}[key],{delay:80})
    await wait(p,215)
  }
}
async function score(frame,root,n,d){
  await frame.locator(root).getByText(new RegExp('^'+n+'\\s*/\\s*'+d+'$')).first().waitFor({state:'attached',timeout:1800}).catch(()=>{})
  const a=await frame.locator(root).innerText()
  assert(a.replaceAll(/\s/g,'').includes(n+'/'+d),a.slice(0,140))
}
const uploadJSON=(name,obj)=>({name:name+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))})
async function cycle(width,site){
  const key=(site?'server-':'offline-')+width
  const p=await fresh(site?base+'/studio/forge/':file+'?workspace=1',width)
  await p.waitForSelector('#player [data-start]')
  const paper=width===320||site&&width===1366
  if(paper)await tap(p,p.getByText('纸白',{exact:true}).first())
  const initial=await p.locator('#roles').innerText()
  const first=await load(p,legacy)
  assert.equal(JSON.parse(await first.locator('#zc-config').textContent()).target,3)
  await tap(p,first.locator('[data-target="7"]'))
  await first.locator('select[data-change=world]').selectOption('dusk')
  const small=await download(p,first.locator('#save-settings'),key+'-7.json')
  const changed=await recipe(small)
  assert.equal(changed.target,7);assert.equal(changed.world,'dusk')
  const saved=await download(p,first.locator('#download'),key+'-7.html')
  assert.deepEqual(decodeReturn(await text(saved)).config,changed)
  await tap(p,p.locator('#return-close'))
  await p.waitForSelector('#return-desk:not([open])',{state:'attached'})
  assert.equal(await p.locator('#roles').innerText(),initial)
  const blank=await fresh(pathToFileURL(saved).href,width)
  await blank.waitForSelector('#game [data-start]')
  await act(blank,blank,'#game','sra')
  await score(blank,'#game',1,7)
  await blank.close()
  const setting=await load(p,small)
  assert.deepEqual(JSON.parse(await setting.locator('#zc-config').textContent()),changed)
  await tap(p,p.locator('#return-close'));await wait(p)
  const frame=await load(p,fromFriend)
  assert.match(await p.innerText('#return-hint'),/有接力进度/)
  await score(frame,'#game',1,5)
  await act(p,frame,'#game','sla')
  await score(frame,'#game',2,5)
  await tap(p,p.locator('#return-copy'))
  await p.waitForSelector('#return-review[open]')
  await size(p)
  assert.match(await p.locator('#copy-score').innerText(),/2 \/ 5/)
  assert(await p.isChecked('#copy-place'))
  assert.match(await p.locator('#copy-sources').innerText(),/EA SPORTS FC/)
  const contrast=await p.locator('#copy-related').evaluate(e=>{
    const style=getComputedStyle(e)
    const lum=s=>s.match(/\d+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4))
      .reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
    const a=lum(style.backgroundColor),b=lum(style.color)
    return +((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)
  })
  assert(contrast>=4.5)
  await snap(p,key+'-resume')
  await tap(p,p.locator('#copy-open'))
  assert.match(await p.locator('#copy-sources').innerText(),/地平线/)
  const stable=await p.locator('#copy-sources').innerText()
  await upload(p,uploadJSON('not-a-recipe',changed),true)
  await p.waitForSelector('#copy-status:visible')
  assert.equal(await p.locator('#copy-sources').innerText(),stable)
  await upload(p,names,true)
  await p.waitForSelector('#copy-file[aria-pressed=true]')
  assert.match(await p.locator('#copy-sources').innerText(),/怒火橄榄球/)
  await wait(p);await size(p);await snap(p,key+'-names')
  await tap(p,p.locator('#confirm-return'))
  await p.waitForSelector('#player [data-baton=again]:visible')
  await score(p,'#player',2,5)
  assert.equal(await p.locator('#roles .ref small').filter({hasText:'未取自这款参考'}).count(),3)
  await snap(p,key+'-local')
  const before=await recipe(await download(p,p.locator('#json'),key+'-local.json'))
  const prior=readRecipe(before)
  assert.deepEqual(prior.ids,five.ids)
  assert(prior.selections.every(s=>s.mode==='custom'))
  const safe=decodeReturn(await text(await download(p,p.locator('#portable'),key+'-private.html')))
  assert.equal(safe.point,null,'private resume escaped into file')
  assert.deepEqual(safe.config,prior.config)
  await tap(p,p.locator('#roles .ref[data-slot="1"]'))
  await tap(p,p.locator('#list [data-choice="SKY"]'))
  await p.waitForSelector('#player [data-start]')
  await wait(p,350)
  assert.equal(await p.isVisible('#player [data-baton=again]'),false)
  const after=readRecipe(await recipe(await download(p,p.locator('#json'),key+'-after.json')))
  assert.deepEqual(after.ids,[prior.ids[0],'SKY',prior.ids[2]])
  for(const k of ['engine','pattern','target','difficulty','seed','tempo','feel'])assert.equal(after.config[k],prior.config[k])
  assert.equal(after.config.world,'alpine')
  await act(p,p,'#player','sra')
  await score(p,'#player',1,5)
  await tap(p,p.locator('#player [data-baton=pin]'))
  const incoming=await download(p,p.locator('#player [data-baton=send]'),key+'-new.html')
  const message=decodeReturn(await text(incoming))
  assert.deepEqual(message.config,after.config)
  assert(message.point&&message.point.code!==decodeReturn(await text(fromFriend)).point.code)
  await p.close()
  const friend=await fresh(pathToFileURL(incoming).href,width)
  await friend.waitForSelector('#game [data-start]')
  await score(friend,'#game',1,5)
  await act(friend,friend,'#game','sla');await score(friend,'#game',2,5)
  await snap(friend,key+'-friend')
  await tap(friend,friend.locator('[data-target="3"]'))
  const again=await download(friend,friend.locator('#download'),key+'-last.html')
  const final=decodeReturn(await text(again))
  assert.equal(final.config.target,3);assert.equal(final.point,null)
  await friend.close()
  const last=await fresh(pathToFileURL(again).href,390)
  await last.waitForSelector('#game [data-start]')
  await act(last,last,'#game','sralarra')
  await score(last,'#game',3,3)
  assert.match(await last.innerText('#game'),/挑战完成/)
  await snap(last,key+'-final')
  await last.close()
  steps.push({key,paper,contrast,oldTarget:3,edited:7,opened:1,localResume:2,forwarded:false,ids:after.ids,action:after.config.engine,art:after.config.world,feel:after.config.feel,newPoint:1,friend:2,finish:'3/3'})
  console.log('OK',key,'3 → 7 + settings; 1/5 → 2/5 private resume, B only, new pin → friend → 3/3')
}

async function privacy(site){
  const prefix=site?'server':'offline'
  const p=await fresh(site?base+'/studio/forge/':file+'?workspace=1',390)
  await p.waitForSelector('#player [data-start]')
  const initial=await p.locator('#roles').innerText()
  await upload(p,uploadJSON('bad-config',{engine:'drive',source:'foreign'}))
  await p.waitForSelector('#notice:visible')
  assert.match(await p.locator('#notice').innerText(),/无法打开|导入失败/)
  assert.equal(await p.locator('#roles').innerText(),initial)
  const bad=(await text(legacy)).replace('</head>','<script>window.zcInjected=true</script><img src="https://untrusted.invalid/not-to-load"></head>')
  const child=await load(p,{name:'wrapped.html',mimeType:'text/html',buffer:Buffer.from(bad)})
  assert.equal(await child.evaluate(()=>!!window.zcInjected),false)
  const result=await text(await download(p,child.locator('#download'),prefix+'-sanitized.html'))
  assert(!result.includes('zcInjected')&&!result.includes('untrusted.invalid'))
  await tap(p,p.locator('#return-close'));await wait(p)
  const q={engine:'quest',world:'ink',feel:'snap',pattern:'switch',seed:42,target:3,difficulty:'normal',composition:'waterwheel'}
  const quest=await load(p,uploadJSON('waterwheel',q))
  assert.equal(JSON.parse(await quest.locator('#zc-config').textContent()).composition,q.composition)
  assert.match(await quest.locator('.changes').innerText(),/水车/)
  await quest.locator('select[data-change=world]').selectOption('neon')
  const saved=decodeReturn(await text(await download(p,quest.locator('#download'),prefix+'-quest.html')))
  assert.equal(saved.config.world,'neon');assert.notEqual(saved.config.composition,'waterwheel')
  await tap(p,p.locator('#return-close'));await wait(p)
  const r=await load(p,fromFriend)
  await score(r,'#game',1,5)
  await tap(p,p.locator('#return-copy'));await p.waitForSelector('#return-review[open]')
  await p.uncheck('#copy-place');await tap(p,p.locator('#confirm-return'))
  await p.waitForSelector('#player [data-start]');await wait(p,300)
  assert.equal(await p.isVisible('#player [data-baton=again]'),false)
  assert.equal((await p.locator('#player [data-start]').innerText()).trim(),'开始试玩')
  await p.close()
  steps.push({prefix,rejected:true,stripped:true,worldChanged:true,declinedResume:true})
  console.log('OK',prefix,'invalid file, re-generated markup, quest background, decline resume')
}
async function feel(site){
  const p=await fresh(site?base+'/studio/forge/':file+'?workspace=1',390)
  await p.waitForSelector('#player [data-start]')
  const start=plan(['F7','A3','west-rayman-legends'])
  await upload(p,uploadJSON('pulse',compact(start)))
  await p.waitForSelector('#roles .ref[data-slot="2"] b:text-is("雷曼：传奇")')
  await tap(p,p.locator('[data-edit-trait="2"]'))
  await tap(p,p.locator('.source-feel summary'))
  const comparison=p.locator('.source-feel [data-try-feel=flow]')
  await comparison.waitFor()
  assert.match(await comparison.innerText(),/第一拍命中/)
  assert.match(await p.locator('.source-feel [data-try-feel=snap]').innerText(),/第一拍未中/)
  await snap(p,(site?'server':'offline')+'-timing')
  await tap(p,comparison)
  const changed=readRecipe(await recipe(await download(p,p.locator('#json'),(site?'server':'offline')+'-pulse.json')))
  assert.deepEqual(changed.ids,start.ids)
  assert.deepEqual(changed.config,{...start.config,feel:'flow'})
  assert.equal(changed.selections[2].mode,'custom')
  await p.close()
  steps.push({timing:site?'server':'offline',first:'miss',alternate:'hit',only:'feel',evidence:'custom'})
  console.log('OK',site?'server':'offline','timing comparison changes only C, explicit manual choice')
}
try{
  for(const [w,site] of [[390,false],[1366,true],[320,false],[390,true]])await cycle(w,site)
  for(const web of [true,false]){await privacy(web);await feel(web)}
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[])
  proof.complete=true
}finally{
  await browser.close()
  await writeFile(join(out,'result.json'),JSON.stringify(proof,null,2)+'\n')
}
