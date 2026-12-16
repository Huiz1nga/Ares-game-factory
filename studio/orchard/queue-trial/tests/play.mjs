import {launch} from './browser.mjs'
import {makeLunch} from '../market.mjs'
import {makePage} from '../package.mjs'
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root='http://127.0.0.1:47361/studio/orchard/queue-trial/'
const dir=process.argv[2]
if(dir&&!/^[a-z0-9-]+$/.test(dir))throw Error('Use a new name')
const dest=new URL('../evidence/'+dir+'/',import.meta.url)
if(dir)await mkdir(dest)
const css=await readFile(new URL('../style.css',import.meta.url),'utf8')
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
        width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,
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
  async function play(keys,delay,name){
    const ref=makeLunch(delay),steps=[]
    for(const k of keys){
      const result=ref.act(k)
      assert.ok(result.ok)
      if(touch)await click('[data-key="'+k+'"]')
      else await key(k)
      const s=await state(),expected=ref.snapshot()
      assert.deepEqual(s.metrics,[expected.fruit,expected.funds,expected.sold])
      steps.push(s)
      if(name==='stock-first'&&steps.length===1)await photo('truck')
    }
    assert.match(steps.at(-1).result,ref.snapshot().status==='won'?/交齐/:/再试/)
    report.games.push({name,keys,delay,steps})
    await photo(name)
  }
  async function download(q,delay){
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
    assert.ok(bytes.equals(Buffer.from(makePage(delay,css))),'Not equal to clean build')
    report.copies.push({name,sha256:sha(bytes),bytes:bytes.length})
    return pathToFileURL(path).href
  }
  await size(1366,850)
  await open(root)
  await photo('counter')
  await click('[data-key=s]')
  assert.match((await state()).notice,/还差 1 币/)
  await click('[data-key=a]');await click('#undo')
  assert.deepEqual((await state()).metrics,[2,4,0])
  await play('a2-s-2---',2,'stock-first')
  assert.match((await state()).swap,/没赶上.*4 单、15 币/)
  await click('[data-do=reset]')
  await play('2a-s-2---',2,'serve-first')
  await click('[data-do=reset]')
  const original=await download('#save',2)
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await size(390,844)
  await open(original)
  await photo('mobile')
  await play('a2-a-1---',2,'fast')
  await click('[data-do=edit]')
  await click('[name=speed][value="3"]+span')
  await photo('edit')
  const slow=await download('[data-do=copy]',3)
  await click('[data-do=close]')
  assert.deepEqual((await state()).metrics,[0,15,5])
  await size(320,710)
  await open(slow)
  await photo('mini')
  assert.match((await state()).notice,/第 4 步才到/)
  await play('a2-a-1---',3,'slow')
  await click('[data-do=edit]')
  await click('[name=speed][value="2"]+span')
  await click('[data-do=apply]')
  assert.deepEqual((await state()).metrics,[2,4,0])
  await click('[data-key=a]')
  await click('#restart')
  await click('[data-do=reset]')
  await play('1a--a1---',2,'cash-short')
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  if(dir)await writeFile(new URL('report.json',dest),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log('PASS',version,report.games.length,'games',report.copies.length,'exact downloads')
})
