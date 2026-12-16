import {launch,output,hash} from './browser.mjs'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const save=await output('live')
const page=new URL(process.argv.includes('--recheck')?'../evidence/recheck.html':'../index.html',import.meta.url)
const pause=t=>new Promise(r=>setTimeout(r,t))
await launch(async({call,js,invoke,errors,outside,version})=>{
  const wait=async predict=>{
    for(let i=0;i<80;i++){if(await js(predict))return;await pause(50)}
    throw Error('Missing '+predict+' '+errors.map(e=>e.slice(0,200)))
  }
  const settle=()=>js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
  const open=async(url,predict)=>{
    await call('Page.navigate',{url})
    await wait(predict)
    await js(`window.el=q=>q.startsWith('!')?document.querySelector('#choose>div').shadowRoot.querySelector(q.slice(1)):document.querySelector(q);true`)
    await settle()
  }
  const home=()=>open(page.href,'document.querySelector("#choose>div")?.shadowRoot?.querySelector("canvas")!=null')
  const pixels=q=>invoke(async q=>{
    const b=el(q).getContext('2d').getImageData(0,0,960,540).data
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('')
  },q)
  const shot=async name=>{
    await settle()
    const {data}=await call('Page.captureScreenshot',{format:'webp',quality:95})
    await save(name+'.webp',data)
  }
  let touch=false
  async function point(q,ms=50){
    const v=await invoke(q=>{
      const t=el(q);t.scrollIntoView({block:'nearest'})
      const box=t.getBoundingClientRect()
      const x=box.x+box.width*.5,y=box.y+box.height*.5
      if(box.width<1||!t.contains(t.getRootNode().elementFromPoint(x,y)))throw Error('Not hittable '+q)
      return {x,y}
    },q)
    if(touch){
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...v,id:1}]})
      await pause(ms)
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...v,clickCount:1,button:'left'})
    await settle()
  }
  async function device(width,height,mobile){
    touch=mobile
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1})
  }
  await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:save.dir})
  const evidence=[]
  for(const [world,name,mobile,alt] of [['ink','茶阁',false,false],['ink','水车',false,true],['neon','飞鲸',true,false],['neon','高架站',true,true]]){
    const width=mobile?320:1250,height=mobile?710:770
    await device(width,height,mobile)
    await home()
    if(world==='neon')await point('[data-id=neon]')
    await wait('!el("!#ready").hidden')
    const first='!main button:first-child',second='!main button:last-child',chosen=alt?second:first
    const a=first+' canvas',b=second+' canvas'
    const moveA=await pixels(a),moveB=await pixels(b)
    assert.notEqual(moveA,moveB)
    await point(chosen)
    assert.ok(await js('!el("#screen canvas") && !el("!#go").disabled'))
    if(alt)await shot(world+'-choose')
    await point('!nav button:last-child')
    const jumpA=await pixels(a),jumpB=await pixels(b)
    assert.notEqual(jumpA,jumpB);assert.notEqual(jumpA,moveA)
    if(alt)await shot(world+'-jump')
    await point('!nav button:nth-child(2)')
    assert.equal(await pixels(a),moveA)
    assert.equal(await pixels(b),moveB)
    await point('!nav button:first-child')
    const campA=await pixels(a),campB=await pixels(b)
    assert.notEqual(campA,campB)
    const selected=alt?campB:campA
    const ui=await invoke(q=>({
      selected:el(q).getAttribute('aria-pressed'),label:el('!#go').textContent,
      overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
      bottom:el('!#go').getBoundingClientRect().bottom
    }),chosen)
    assert.equal(ui.overflow,0);assert.ok(ui.bottom<=height);assert.equal(ui.selected,'true');assert.ok(ui.label.includes(name))
    await point('!#go')
    await wait('!!el("#screen canvas")')
    assert.equal(await pixels('#screen canvas'),selected)
    await point('#back')
    assert.equal(await invoke(q=>el(q).getAttribute('aria-pressed'),chosen),'true')
    await point('!#go')
    assert.equal(await pixels('#screen canvas'),selected)
    await point('#download')
    const file=join(save.dir,'浮岛寻星-'+name+'.html')
    let bytes
    for(let i=0;i<50&&!bytes;i++){
      try{bytes=await readFile(file)}catch{await pause(50)}
    }
    assert.ok(bytes,'Download not created '+name)
    const source=bytes.toString()
    assert.equal(source.includes('compositionLayer'),alt)
    assert.ok(!source.includes('mountVisualChoice'))
    await open(pathToFileURL(file).href,'!!document.querySelector("#screen canvas")')
    const standalone=await pixels('#screen canvas')
    assert.equal(standalone,selected)
    await point('[data-start]')
    if(touch)await point('[data-key=action]')
    else{
      const d={key:' ',code:'Space',windowsVirtualKeyCode:32}
      await call('Input.dispatchKeyEvent',{type:'rawKeyDown',...d});await pause(65)
      await call('Input.dispatchKeyEvent',{type:'keyUp',...d})
    }
    await pause(300)
    assert.equal(await js('el(".zcplay").dataset.state'),'playing')
    assert.notEqual(await pixels('#screen canvas'),selected)
    const hint=await js('el("[data-hint]").textContent')
    assert.match(hint,/跳|摘星|果/)
    if(alt)await shot(world+'-loaded')
    const record={name,world,mobile,width,height,ui,moveA,moveB,jumpA,jumpB,campA,campB,standalone,selected,bytes:bytes.length,sha256:hash(bytes),hint}
    console.log(record.name,record.bytes,record.ui,record.hint)
    evidence.push(record)
  }
  await device(320,710,true)
  await home()
  await point('!main button:last-child')
  await point('[data-id=neon]')
  assert.equal(await js('el("!main button:first-child").getAttribute("aria-pressed")'),'true')
  await point('!main button:last-child')
  await point('!main button:first-child')
  assert.ok(await js('el("!#go").textContent.includes("飞鲸")'))
  const trap=await call('Page.addScriptToEvaluateOnNewDocument',{source:'Object.defineProperty(window,"OffscreenCanvas",{value:undefined})'})
  await call('Page.navigate',{url:page.href})
  await wait('!!document.querySelector("#note button")')
  await shot('unsupported')
  await js('document.querySelector("#note button").click()')
  await wait('!!document.querySelector("#screen canvas")')
  assert.ok(await js('document.querySelector("#runbar h2").textContent.includes("默认背景")'))
  await shot('fallback')
  await call('Page.removeScriptToEvaluateOnNewDocument',{identifier:trap.identifier})
  await save('result.json',{version,page:hash(await readFile(page)),errors,outside,evidence})
})
