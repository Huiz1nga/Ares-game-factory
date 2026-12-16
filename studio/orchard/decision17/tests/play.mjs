import {launch} from './browser.mjs'
import {marketEngine} from '../../market16/market.mjs'
import {makeDecisionHTML} from '../page.mjs'
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root='http://127.0.0.1:47361/studio/orchard/decision17/'
const dir=process.argv[2]
if(dir&&!/^[a-z0-9-]+$/.test(dir))throw Error('Use a new name')
const dest=new URL('../evidence/'+dir+'/',import.meta.url)
if(dir)await mkdir(dest)
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const sha=b=>createHash('sha256').update(b).digest('hex')
const report={shots:{},games:[],copies:[]}
await launch(async({work,js,call,invoke,version,errors,outside,http})=>{
  Object.assign(report,{version,errors,outside})
  const settle=()=>js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
  let touch=false
  const size=async(width,height)=>{
    touch=width<600
    await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:width===320?'reduce':'no-preference'}]})
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:touch,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1})
    await settle()
  }
  async function open(url){
    await call('Page.navigate',{url})
    for(let i=0;i<100;i++){
      if(await invoke(url=>location.href===url&&document.readyState==='complete'&&!!document.querySelector('#stats b'),url))return
      await sleep(50)
    }
    throw Error('No game '+JSON.stringify(errors).slice(0,350))
  }
  const target=k=>'[data-cmd="'+k+'"]'
  const state=()=>invoke(()=>{
    const q=s=>document.querySelector(s)
    return {metrics:[...document.querySelectorAll('#stats b')].map(n=>Number(n.textContent)),
      step:q('#stage').textContent,heading:q('#play h2')?.textContent,
      goal:q('#play .badge')?.textContent,compare:q('.compare')?.textContent,
      ending:q('.counter p')?.textContent,warning:q('#note').textContent,
      popup:q('dialog[open]')?.textContent,
      width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,
      clipping:[...document.querySelectorAll('button,.line,.case,header,nav,dialog,main')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.textContent.slice(0,15)),
      tall:Math.round((q('.supplies')||q('.goals')||q('.offers')||q('.again')).getBoundingClientRect().bottom+scrollY)}
  })
  async function photo(label){
    await js('scrollTo(0,0)');await sleep(400)
    const s=await state()
    report.shots[label]=s
    console.log(label,s.metrics,s.heading,s.tall,s.width,s.overflow,s.clipping)
    const modal=await js('!!document.querySelector("dialog[open]")')
    if(dir){
      const {cssContentSize:r}=await call('Page.getLayoutMetrics')
      const {data}=await call('Page.captureScreenshot',{format:'webp',quality:94,...modal?{}:{captureBeyondViewport:true,clip:{x:0,y:0,width:r.width,height:r.height,scale:1}}})
      await writeFile(new URL(label+'.webp',dest),Buffer.from(data,'base64'),{flag:'wx'})
    }
    assert.ok(s.overflow<=1&&!s.clipping.length,'overflow or clipping')
    assert.ok(s.tall<=s.height,'actions cut off at '+s.tall)
  }
  async function click(q){
    const pos=await invoke(q=>{
      const n=document.querySelector(q)
      if(!n||n.disabled)throw Error('not enabled '+q)
      n.scrollIntoView({block:'nearest',behavior:'instant'})
      const r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(!r.width||!n.contains(document.elementFromPoint(x,y)))throw Error('not clickable '+q)
      return {x,y}
    },q)
    if(touch){
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pos,id:1}]})
      await sleep(50)
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...pos,button:'left',clickCount:1})
    await settle()
  }
  const key=async raw=>{
    const k=raw==='-'?'w':raw
    for(const type of ['rawKeyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:k,code:/[12]/.test(k)?'Digit'+k:'Key'+k.toUpperCase(),windowsVirtualKeyCode:k.toUpperCase().charCodeAt(0)})
    await settle()
  }
  async function download(q,config){
    const folder=join(work,'download-'+report.copies.length)
    await mkdir(folder)
    await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder})
    await click(q)
    let name
    for(let i=0;i<90;i++){
      name=(await readdir(folder)).find(n=>n.endsWith('.html'))
      if(name)break
      await sleep(45)
    }
    const path=join(folder,name),bytes=await readFile(path)
    assert.ok(bytes.equals(Buffer.from(makeDecisionHTML(config))),'Not equal to clean build')
    report.copies.push({name,config,sha256:sha(bytes),bytes:bytes.length})
    return pathToFileURL(path).href
  }

  const hit=k=>click(target(k))
  async function input(k){
    if(touch)await hit(k)
    else await key(k)
  }
  async function play(goal,keys,prices,label){
    const game=marketEngine().createMarket({crowd:'fair',delay:2,goal})
    const steps=[]
    for(const [i,k] of [...keys].entries()){
      const price=prices[Math.floor(i/3)]
      if(i%3===0)await input(price?'e':'q')
      if(i>0)await input(k)
      assert.ok(game.act(k,price).ok)
      const ref=game.snapshot(),s=await state()
      assert.deepEqual(s.metrics,[ref.fruit,ref.funds,ref.sold])
      assert.ok(s.tall<=s.height,label+' step '+(i+1)+' controls '+s.tall+' > '+s.height)
      assert.ok(s.overflow===0&&!s.clipping.length,label+' '+s.clipping)
      steps.push(s)
      if(i===0){
        assert.match(s.compare,price?/你报 5 币.*大筐差 1 币.*若报 3 币.*还差 1 果/s:/你报 3 币.*还差 1 果.*若报 5 币.*大筐差 1 币/s)
        await photo(label+'-quote')
        if(label==='orders'||label==='cash'){
          await input(price?'s':'2')
          const prev=await state()
          assert.match(prev.warning,price?/还差 1 币/:/还差 1 果/)
          assert.deepEqual(prev.metrics,s.metrics)
        }
      }
      if(i===1)await photo(label+'-next')
    }
    assert.match(steps.at(-1).heading,game.snapshot().status==='won'?/达成/:/打烊/)
    report.games.push({goal,keys,prices,label,steps})
    await photo(label)
  }
  const url=new URL('../index.html',import.meta.url)
  const bytes=await readFile(url)
  assert.ok(bytes.equals(Buffer.from(makeDecisionHTML())))
  report.index={bytes:bytes.length,sha256:sha(bytes)}
  await size(1366,850)
  await open(root+'play.html')
  await photo('start')
  await hit('volume')
  await photo('offer')
  await play('volume','1s-1s1-2-',[0,0,0],'orders')
  assert.match((await state()).ending,/第 2 步.*还差 1 币/)
  await hit('other')
  await hit('q')
  await hit('rescue')
  await photo('backtrack')
  assert.match((await state()).popup,/退回 1 步/)
  await hit('rewind')
  assert.deepEqual((await state()).metrics,[2,4,0])
  await play('capital','12s-2s-2-',[2,2,2],'cash')
  assert.match((await state()).ending,/第 2 步.*还差 1 果/)
  const a=await download(target('save'),'capital')
  report.host=[...http]
  assert.ok(report.host.some(url=>url.endsWith('/market16/market.mjs')))
  assert.ok(report.host.some(url=>url.endsWith('/market16/scene.mjs')))
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await size(390,844)
  await open(url.href)
  await photo('mobile-open')
  await open(a)
  assert.equal((await state()).goal,'多赚每单')
  await photo('mobile-offer')
  await play('capital','12s-2s-2-',[2,0,0],'loss')
  assert.deepEqual((await state()).metrics,[1,20,5])
  await hit('other')
  await hit('e');await hit('switch');await hit('close')
  assert.deepEqual((await state()).metrics,[2,4,0])
  const b=await download(target('save'),'volume')
  await size(320,710)
  await open(b)
  assert.equal((await state()).goal,'尽量不漏单')
  assert.deepEqual((await state()).metrics,[2,4,0])
  await photo('mini-offer')
  await hit('e')
  await hit('rescue')
  await photo('keep')
  assert.match((await state()).popup,/保留刚才的操作/)
  await hit('close');await hit('undo')
  await play('volume','1a-1s-12-',[2,0,0],'repair')
  assert.match((await state()).ending,/6 单、留 18 币/)
  await hit('reset')
  await hit('q');await hit('restart');await hit('confirmReset')
  assert.deepEqual((await state()).metrics,[2,4,0])
  await hit('switch')
  const original=await download(target('save'),null)
  await open(original)
  await photo('restored')
  assert.equal(report.index.sha256,report.copies.at(-1).sha256)
  report.offlineRequests=http.slice(report.host.length)
  assert.deepEqual(report.offlineRequests,[])
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  if(dir)await writeFile(new URL('report.json',dest),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log('PASS',version,report.games.length,'games',report.copies.length,'exact downloads')
})
