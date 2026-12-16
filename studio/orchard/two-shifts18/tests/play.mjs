import {launch} from './browser.mjs'
import {marketEngine} from '../../market16/market.mjs'
import {makeShiftsHTML} from '../page.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root='http://127.0.0.1:47361/studio/orchard/two-shifts18/'
const dir=process.argv[2]
if(dir&&!/^[a-z0-9-]+$/.test(dir))throw Error('Use a new name')
const dest=new URL('../evidence/'+dir+'/',import.meta.url)
if(dir)await mkdir(dest)
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const sha=b=>createHash('sha256').update(b).digest('hex')
const report={shots:{},games:[]}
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
      goal:q('#play .badge')?.textContent,lead:q('.diner[data-cmd="2"] span')?.textContent,
      ending:q('.counter p')?.textContent,info:q('#after').textContent,
      popup:q('dialog[open]')?.textContent,
      width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,
      clipping:[...document.querySelectorAll('button,.line,.case,header,nav,dialog,main')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.textContent.slice(0,15)),
      tall:Math.round((q('.supplies')||q('.offers')||q('.again')).getBoundingClientRect().bottom+scrollY)}
  })
  async function photo(label){
    await js('scrollTo(0,0)');await sleep(335)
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
  const hit=k=>click(target(k))
  const press=k=>touch?hit(k):key(({change:'c',advance:'n'})[k]||k)
  async function play(config,keys,label,shots=[]){
    const game=marketEngine().createMarket(config),steps=[]
    for(const [i,k] of [...keys].entries()){
      assert.equal(game.act(k,0).ok,true)
      await press(k)
      const s=await state(),expected=game.snapshot()
      assert.deepEqual(s.metrics,[expected.fruit,expected.funds,expected.sold])
      assert.ok(s.overflow<=1&&!s.clipping.length,label+' '+i+' '+s.clipping)
      assert.ok(s.tall<=s.height,label+' '+i+' '+s.tall+' > '+s.height)
      steps.push(s)
      if(shots.includes(i+1))await photo(label+'-'+(i+1))
    }
    report.games.push({label,config,keys,steps})
    return steps.at(-1)
  }
  async function openEvening(k,revise,pre){
    await press(k)
    if(revise){
      await photo(pre+'-provisional')
      await press('change')
      assert.equal(await js('document.querySelector("[data-cmd=change]")===null'),true)
      const held=await state()
      await key('c')
      assert.deepEqual(await state(),held)
    }
    const leader=(k==='q')!==revise?'小满':'松糕'
    assert.match((await state()).heading,new RegExp(leader))
    await photo(pre+'-review')
    await press('advance')
    const s=await state()
    assert.match(s.lead,new RegExp(leader))
    assert.deepEqual(s.metrics,[2,4,0])
    await photo(pre+'-dawn')
  }
  const bytes=await readFile(new URL('../index.html',import.meta.url))
  assert.ok(bytes.equals(Buffer.from(makeShiftsHTML())))
  const copy=join(work,'friend.html')
  await writeFile(copy,bytes,{flag:'wx'})
  const friend=pathToFileURL(copy).href
  report.index={bytes:bytes.length,sha256:sha(bytes)}
  const one={crowd:'fair',delay:2,goal:'lunch'},school={crowd:'school',delay:1,goal:'volume'},fair={...school,crowd:'fair'}
  await size(1366,850)
  await open(root+'play.html')
  await photo('start')
  await hit('s')
  assert.match((await state()).info,/差 1 币/)
  await hit('a');await hit('undo')
  await play(one,'a2-s-1-2-','desk-one',[9])
  assert.match((await state()).info,/松糕今天买过.*小满今天买过/)
  await openEvening('e',true,'desk')
  await key('e');assert.match((await state()).info,/锁价/)
  const cheap=await play(school,'2s1a2----','desk-small',[1,6,9])
  assert.match(cheap.heading,/目标达成/)
  assert.match(cheap.ending,/4 单.*17 币.*6、9/)
  assert.match(cheap.info,/豆沙用 1 果付 3 币.*栗栗用 3 果付 8 币/)
  await hit('contrast');await photo('desk-replay');await hit('close')
  await hit('retry')
  const over=await play(school,'2s1s2----','desk-big',[9])
  assert.match(over.heading,/差 1 币/)
  assert.match(over.ending,/6 单.*21 币.*达标/)
  report.host=[...http]
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await size(390,844)
  await open(friend)
  await photo('phone')
  await play(one,'a2-s-1-2-','phone-one',[9])
  await openEvening('e',false,'phone')
  const low=await play(fair,'2s1a2----','phone-small',[1,6,9])
  assert.match(low.heading,/差 2 单/)
  assert.match(low.ending,/6 单.*16 币.*达标/)
  await hit('retry')
  const high=await play(fair,'2s1s2----','phone-big',[9])
  assert.match(high.heading,/目标达成/)
  assert.match(high.ending,/6 单.*14 币.*差 1 币/)
  await hit('contrast');await photo('phone-replay');await hit('close')
  await size(320,710)
  await hit('reset')
  await photo('mini')
  await play(one,'2a-s-1-2-','mini-one',[9])
  await openEvening('q',true,'mini')
  await hit('restart');await hit('close')
  const normal=await play({...fair,delay:2},'2s-a21a-2','mini-big',[1,9])
  assert.match(normal.heading,/达成/)
  await hit('log')
  assert.match((await state()).popup,/第二天.*第一天/s)
  await hit('close')
  await hit('restart');await hit('confirm')
  assert.deepEqual((await state()).metrics,[2,4,0])
  report.offlineRequests=http.slice(report.host.length)
  assert.deepEqual(report.offlineRequests,[])
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  if(dir)await writeFile(new URL('report.json',dest),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log('PASS',version,report.games.length,'days, file requests',report.offlineRequests.length)
})
