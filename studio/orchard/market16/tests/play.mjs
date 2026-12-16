import {launch} from './browser.mjs'
import {createMarket,marketConfig} from '../market.mjs'
import {makeMarketHTML} from '../page.mjs'
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root='http://127.0.0.1:47361/studio/orchard/market16/'
const dir=process.argv[2]
if(dir&&!/^[a-z0-9-]+$/.test(dir))throw Error('Use a new name')
const dest=new URL('../evidence/'+dir+'/',import.meta.url)
if(dir)await mkdir(dest)
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const sha=b=>createHash('sha256').update(b).digest('hex')
const report={shots:{},games:[],copies:[]}
await launch(async({work,js,call,invoke,version,errors,outside})=>{
  Object.assign(report,{version,errors,outside})
  const settle=()=>js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
  let touch=false
  const size=async(width,height)=>{
    touch=width<600
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:touch,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1})
    await settle()
  }
  async function open(url){
    await call('Page.navigate',{url})
    for(let i=0;i<100;i++){
      if(await invoke(url=>location.href===url&&document.readyState==='complete'&&!!document.querySelector('#metrics b'),url))return
      await sleep(50)
    }
    throw Error('No game '+JSON.stringify(errors).slice(0,350))
  }
  async function state(){
    return invoke(()=>{
      const q=s=>document.querySelector(s)
      return {metrics:[...document.querySelectorAll('#metrics b')].map(el=>Number(el.textContent)),
        stage:q('#stage').textContent,truck:q('#timing').textContent,notice:q('#notice').textContent,
        result:q('dialog[open] h2')?.textContent,swap:q('dialog[open] #compare')?.textContent,
        price:Number(q('[aria-pressed=true]').dataset.mark),canPrice:!q('[data-mark]').disabled,goal:q('.goals').textContent,
        width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,
        modalScroll:q('dialog[open]')?q('dialog').scrollHeight-q('dialog').clientHeight:0,
        tall:Math.round(q('#actions').getBoundingClientRect().bottom+scrollY),
        clipping:[...document.querySelectorAll('button,header,dialog,main')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.textContent.slice(0,13))}
    })
  }
  async function photo(label){
    await js('scrollTo(0,0)');await sleep(400)
    const s=await state()
    report.shots[label]=s
    console.log(label,s.metrics,s.result,s.swap,s.width,s.overflow,s.clipping)
    const modal=await js('!!document.querySelector("dialog[open]")')
    if(dir){
      const {cssContentSize:r}=await call('Page.getLayoutMetrics')
      const {data}=await call('Page.captureScreenshot',{format:'webp',quality:94,...modal?{}:{captureBeyondViewport:true,clip:{x:0,y:0,width:r.width,height:r.height,scale:1}}})
      await writeFile(new URL(label+'.webp',dest),Buffer.from(data,'base64'),{flag:'wx'})
    }
    assert.ok(s.overflow<=1&&!s.clipping.length,'overflow or clipping')
    assert.ok(s.modalScroll<=1,'settlement exceeds available height by '+s.modalScroll)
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
  async function play(config,keys,prices,name){
    const ref=createMarket(config),steps=[]
    for(const [i,k] of [...keys].entries()){
      const price=prices[Math.floor(i/3)]
      if(i%3===0){
        if(touch)await click('[data-mark="'+price+'"]')
        else await key(price?'e':'q')
        const before=await state()
        assert.equal(before.price,price)
        if(name==='pricing'&&i===0)await photo('preview')
        if(name==='refusal'&&i===3)await photo('second-round')
      }
      assert.ok(ref.act(k,price).ok)
      if(touch)await click('[data-key="'+k+'"]')
      else await key(k)
      const s=await state(),expected=ref.snapshot()
      assert.deepEqual(s.metrics,[expected.fruit,expected.funds,expected.sold])
      assert.equal(s.price,expected.markup)
      assert.equal(s.canPrice,expected.canPrice)
      assert.ok(s.overflow<=1&&!s.clipping.length,name+' step '+(i+1)+' '+s.clipping)
      assert.ok(s.tall<=s.height,name+' bottom of controls '+s.tall+' > '+s.height)
      steps.push(s)
      if(name==='pricing'&&i===0)await photo('truck')
      if(name==='refusal'&&i===5)await photo('missed')
    }
    assert.match(steps.at(-1).result,ref.snapshot().status==='won'?/达标/:/差/)
    report.games.push({name,config,keys,prices,steps})
    await photo(name)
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
    assert.ok(bytes.equals(Buffer.from(makeMarketHTML(config))),'Not equal to clean build')
    report.copies.push({name,config,sha256:sha(bytes),bytes:bytes.length})
    return pathToFileURL(path).href
  }
  const first=marketConfig(),second={crowd:'school',delay:1,goal:'volume'},third={crowd:'fair',delay:3,goal:'capital'}
  const reconfigure=async config=>{
    for(const [key,value] of Object.entries(config))await click('[name='+key+'][value="'+value+'"]+span')
  }
  const reset=()=>click('[data-do=reset]')
  await size(1366,850)
  const defaultBytes=await readFile(new URL('../index.html',import.meta.url))
  assert.ok(defaultBytes.equals(Buffer.from(makeMarketHTML())))
  report.index={bytes:defaultBytes.length,sha256:sha(defaultBytes)}
  await open(new URL('../index.html',import.meta.url).href)
  assert.equal(await js('document.querySelector("#launch")===null'),true)
  await photo('file')
  await open(root+'play.html?crowd=school&delay=1&goal=volume')
  assert.match((await state()).goal,/放学路.*多接单/)
  await open(root+'play.html')
  await photo('counter')
  await click('#list');await photo('schedule');await click('[data-do=close]')
  await click('[data-key=s]')
  assert.match((await state()).notice,/还差 1 币/)
  await click('[data-mark="2"]')
  assert.equal(await js('getComputedStyle(document.querySelector(".tag.no")).backgroundColor!==getComputedStyle(document.querySelector("#counters button:last-child .tag")).backgroundColor'),true)
  await click('[data-key="1"]')
  assert.match((await state()).notice,/团子嫌贵/)
  assert.deepEqual((await state()).metrics,[2,4,0])
  await key('q')
  assert.match((await state()).notice,/已锁价/)
  await click('#undo')
  await play(first,'a2-a-1---',[2,0,0],'pricing')
  assert.match((await state()).swap,/松糕少付 2 币.*5 单、15 币.*未达标/)
  await reset()
  await play(first,'a2-a-1---',[2,2,0],'refusal')
  await reset()
  await play(first,'a2-s-2---',[0,0,0],'early')
  // Real keyboard navigation in the settlement simulator.
  await js('document.querySelector("#choice").focus()')
  for(let i=0;i<3;i++)for(const type of ['rawKeyDown','keyUp'])
    await call('Input.dispatchKeyEvent',{type,key:'ArrowDown',code:'ArrowDown',windowsVirtualKeyCode:40})
  assert.match((await state()).swap,/漏单.*4 单、15 币/)
  await photo('swap')
  await reset()
  await play(first,'2a-s-2---',[0,0,0],'late')
  await click('[data-do=edit]')
  await reconfigure(second)
  await photo('design')
  const school=await download('[data-do=copy]',second)
  await click('[data-do=close]')
  assert.deepEqual((await state()).metrics,[1,15,4])
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await size(390,844)
  await open(school)
  assert.match((await state()).goal,/放学路.*多接单/)
  await photo('mobile')
  await click('#list');await photo('school-list');await click('[data-do=close]')
  await play(second,'1s--2a2-2',[0,2,2],'school')
  await click('[data-do=edit]')
  await reconfigure(third)
  await photo('mobile-edit')
  await click('[data-do=apply]')
  assert.deepEqual((await state()).metrics,[2,4,0])
  await click('[data-key=a]')
  const slow=await download('#save',third)
  assert.deepEqual((await state()).metrics,[2,1,0])
  await size(320,710)
  await open(slow)
  assert.match((await state()).goal,/游园会.*攒新车/)
  assert.deepEqual((await state()).metrics,[2,4,0])
  await photo('mini')
  await play(third,'2s--2s--2',[2,2,2],'rich')
  await reset()
  await play(third,'2s--2s--2',[0,2,2],'cheap')
  await click('[data-do=edit]')
  await reconfigure(first)
  await photo('mini-edit')
  const restored=await download('[data-do=copy]',first)
  await open(restored)
  assert.match((await state()).goal,/游园会.*试营业/)
  await click('[data-key=a]');await click('#restart');await reset()
  await play(first,'a2-a-1---',[2,0,0],'repeat')
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  if(dir)await writeFile(new URL('report.json',dest),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log('PASS',version,report.games.length,'games',report.copies.length,'exact downloads')
})
