import {launch} from './browser.mjs'
import {buildPassAlong} from '../index.mjs'
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const levels={easy:'轻松',normal:'普通',hard:'挑战'}
const sleep=ms=>new Promise(done=>setTimeout(done,ms))
const sha=b=>createHash('sha256').update(b).digest('hex')
const name=process.argv[2]
if(name&&!/^[a-z0-9-]+$/.test(name))throw Error('Use a fresh evidence name')
const evidence=new URL('../evidence/'+name+'/',import.meta.url)
if(name)await mkdir(evidence)
const base=await buildPassAlong()
const original=fileURLToPath(new URL('../'+base.filename,import.meta.url))
const report={original:sha(await readFile(original)),starts:[],copies:[],shots:{},orders:[]}

await launch(async({work,js,call,invoke,version,outside,errors})=>{
  Object.assign(report,{version,errors,outside})
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  const settle=()=>js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
  const wait=async(expression,ms=3200)=>{
    const ok=await js('new Promise(done=>{const end=performance.now()+'+ms+';function frame(){if('+expression+')return done(true); if(end<performance.now())return done(false);requestAnimationFrame(frame)}frame()})')
    if(!ok)throw Error('Timed out waiting for '+expression+' '+JSON.stringify(await state()))
  }
  let touch=false
  const size=async(width,height)=>{
    touch=width<600
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:touch,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1})
    await settle()
  }
  const state=()=>invoke(()=>{
    const text=id=>document.getElementById(id).textContent.trim()
    return {score:text('score'),fruit:text('fruit'),level:text('level'),coins:text('coins'),round:text('round'),message:text('message'),
      plots:[0,1,2].map(i=>text('bed'+i)),title:document.querySelector('dialog[open] h2')?.textContent||'',
      overflow:document.documentElement.scrollWidth-innerWidth,online:navigator.onLine}
  })
  async function open(path,target,difficulty){
    const url=pathToFileURL(path).href
    await call('Page.navigate',{url})
    for(let i=0;i<140;i++){
      if(await invoke(url=>location.href===url&&document.readyState==='complete'&&!!document.getElementById('bed2'),url))break
      await sleep(25)
    }
    assert.deepEqual(errors,[])
    assert.ok(await js('!!document.querySelector("#bed2")&&document.scripts.length===1&&location.protocol==="file:"'))
    await settle()
    const s=await state()
    assert.deepEqual([s.online,s.score,s.level,s.coins,s.fruit,s.round,s.overflow],[false,'0 / '+target,levels[difficulty],'0','0 / 4','第 0 轮',0])
    assert.match(s.message,new RegExp('过载 '+({easy:4,normal:3,hard:2})[difficulty]+' 次'))
    report.starts.push(s)
    console.log('Fresh',s.level,s.score)
  }
  const photo=async label=>{
    await js('scrollTo(0,0)');await settle()
    const s=await state()
    assert.equal(s.overflow,0)
    const modal=await js('!!document.querySelector("dialog[open]")')
    const {cssContentSize:r}=await call('Page.getLayoutMetrics')
    const {data}=await call('Page.captureScreenshot',{format:'webp',quality:93,...(modal?{}:{captureBeyondViewport:true,clip:{x:0,y:0,width:r.width,height:r.height,scale:1}})})
    const raw=Buffer.from(data,'base64')
    if(name)await writeFile(new URL(label+'.webp',evidence),raw,{flag:'wx'})
    report.shots[label]={...s,sha256:sha(raw)}
  }
  async function position(q){
    return invoke(q=>{
      const n=document.querySelector(q)
      if(!n||n.disabled)throw Error('not enabled '+q)
      n.scrollIntoView({block:'center',behavior:'instant'})
      const r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(!r.width||!n.contains(document.elementFromPoint(x,y)))throw Error('not clickable '+q)
      return {x,y}
    },q)
  }
  const pointer=(down,pos)=>touch?
    call('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?[{...pos,id:1}]:[]}):
    call('Input.dispatchMouseEvent',{type:down?'mousePressed':'mouseReleased',button:'left',clickCount:1,...pos})
  const click=async q=>{
    const pos=await position(q)
    await pointer(true,pos)
    if(touch)await sleep(42)
    await pointer(false,pos)
    await settle()
  }
  const key=down=>call('Input.dispatchKeyEvent',{type:down?'rawKeyDown':'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32})
  // Normal wall clock and native input. Read only the public force gauge and inventory.
  const pull=async()=>{
    const start=Number.parseInt((await state()).fruit)
    const pos=touch?await position('#pull'):null
    const hold=down=>touch?pointer(down,pos):key(down)
    const count='parseInt(document.getElementById("fruit").textContent)>'+start
    const power='Number(document.getElementById("meter").getAttribute("aria-valuenow"))'
    for(let i=0;i<8;i++){
      await hold(true)
      try{await wait(count+'||'+power+'>=63')}finally{await hold(false)}
      await wait(count+'||'+power+'<=48')
      if(await js(count))break
    }
    assert.equal((await state()).fruit,(start+1)+' / 4')
  }
  const press=async score=>{
    await click('#process')
    assert.equal((await state()).fruit,'0 / 4')
    assert.ok(await js('!document.getElementById("deliver").disabled'))
    await click('#deliver')
    const s=await state()
    assert.equal(parseInt(s.score),score)
    assert.equal(+s.coins,score*8)
    report.orders.push(s)
    console.log('Delivered',s.score)
  }
  const choose=async(target,difficulty)=>{
    await click('[name=target][value="'+target+'"] + span')
    await click('[name=difficulty][value="'+difficulty+'"] + span')
    assert.equal(await js('document.querySelectorAll("#copy-choice").length'),1)
  }
  const save=async(q,target,difficulty)=>{
    const path=join(work,'copy-'+report.copies.length)
    await mkdir(path)
    await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:path})
    const expected=await buildPassAlong({target,difficulty})
    await click(q)
    for(let i=0;i<100;i++){
      if((await readdir(path)).includes(expected.filename))break
      await sleep(45)
    }
    const file=join(path,expected.filename),bytes=await readFile(file)
    assert.ok(bytes.equals(Buffer.from(expected.html)),'download must equal clean build byte for byte')
    assert.ok(!bytes.includes('TRANSIENT-MARKER'))
    report.copies.push({button:q,target,difficulty,file:expected.filename,size:bytes.length,sha256:sha(bytes),exact:true})
    return file
  }
  await size(1366,880)
  await open(original,3,'easy')
  await photo('start')
  await pull();await pull();await press(1)
  const live=await state()
  await js('document.body.append(document.createComment("TRANSIENT-MARKER"))')
  await click('#settings');await choose(5,'normal')
  await photo('choice')
  const second=await save('#copy-choice',5,'normal')
  await click('[data-cmd=cancel]')
  assert.deepEqual(await state(),live)
  report.preserved=live

  await size(390,844)
  await open(second,5,'normal')
  await photo('second')
  await pull()
  await size(320,710)
  await click('#settings');await choose(7,'hard')
  assert.match(await js('document.querySelector("#rule").textContent'),/苗圃/)
  await photo('touch-edit')
  await click('[data-cmd=apply]')
  const applied=await state()
  assert.deepEqual([applied.score,applied.level,applied.fruit],['0 / 7','挑战','0 / 4'])
  const third=await save('#download',7,'hard')
  await size(1366,880)
  await open(third,7,'hard')
  for(let n=1;n<=2;n++){
    await key(true)
    try{await wait(n===1?'document.querySelector("#message").classList.contains("warning")':'document.querySelector("#popup").open')}finally{await key(false)}
    await settle()
  }
  report.loss=await state()
  assert.match(report.loss.title,/歇一下/)
  await click('[data-cmd=restart]')
  assert.equal((await state()).score,'0 / 7')
  for(let n=1;n<=6;n++){await pull();await pull();await press(n)}
  assert.ok(await js('document.getElementById("pull").disabled'))
  for(let n=1;n<=2;n++){
    await click('#bed0');await click('#bed1');await click('#advance')
    assert.equal((await state()).round,'第 '+n+' 轮')
  }
  await photo('garden')
  assert.match((await state()).plots[0],/采摘/)
  await click('#bed0');await click('#bed1')
  assert.equal((await state()).fruit,'2 / 4')
  await press(7)
  await photo('win')
  assert.match((await state()).title,/送完/)
  await click('[data-cmd=edit]');await choose(3,'easy')
  const fourth=await save('#copy-choice',3,'easy')
  await click('[data-cmd=cancel]')
  assert.match((await state()).title,/送完/)
  assert.equal(report.copies.at(-1).sha256,report.original)
  await open(fourth,3,'easy')
  assert.deepEqual(errors,[])
  assert.deepEqual(outside,[])
  if(name)await writeFile(new URL('report.json',evidence),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log('Three exact downloads; original matched last copy.',version)
})
