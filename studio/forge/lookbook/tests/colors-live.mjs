// Test the packaged, double-clickable colour book. No HTTP server or browser profile reuse.
import {readFile} from 'node:fs/promises'
import {launch,output,hash} from './browser.mjs'
import assert from 'node:assert/strict'
const save=await output('colors')
const file=new URL('../prototype.html',import.meta.url)
const digest=hash(await readFile(file))
const cpu=process.argv.includes('--cpu')
await launch(async({version,call,js,invoke,errors,outside})=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const paint=()=>js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
  let mobile=false
  async function device(width,height,touch=false){
    mobile=touch
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1})
    await paint()
  }
  await device(1080,945)
  await call('Page.navigate',{url:file.href})
  for(let n=0;n<100;n++){
    if(await js('document.readyState==="complete" && !!document.querySelector("#mount>div")'))break
    await wait(50)
  }
  assert.ok(await js('book.ready'))
  const sources=await js('data.sha256')
  assert.equal(sources.lookbook,hash(await readFile(new URL('../index.mjs',import.meta.url))))
  await js('window.el=q=>document.querySelector("#mount>div").shadowRoot.querySelector(q);true')
  const screen=async(name,full=true)=>{
    await paint()
    const {cssContentSize:s}=await call('Page.getLayoutMetrics')
    const {data}=await call('Page.captureScreenshot',{format:'webp',quality:94,
      ...full?{captureBeyondViewport:true,clip:{x:0,y:0,width:s.width,height:s.height,scale:1}}:{}})
    await save(name+'.webp',data)
  }
  const choose=async(engine,key)=>{
    const row=await invoke(async(engine,key)=>{
      const t=performance.now()
      game.value=engine;select.value=key
      select.dispatchEvent(new Event('change'))
      if(!await book.ready)throw Error(el('#err').textContent)
      const {frame:f,pair:p}=book.result
      const {source:a,reference:b}=p
      return {engine,key,kind:a.kind,verified:a.verified,title:a.title,other:b?.title,
        before:p.before,after:p.after,same:p.sameArt,sameSwatches:p.sameSwatches,worldShift:p.worldShift,
        different:f.different,maxChannel:f.maxChannel,mean:f.mean,read:book.reading,peak:f.peak,quiet:f.quiet,
        headline:el('#signal').textContent,renderMs:Math.round((performance.now()-t)*10)/10,
        overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}
    },engine,key)
    assert.equal(row.overflow,0)
    assert.equal(row.after.seed,row.before.seed)
    assert.equal(row.after.engine,row.before.engine)
    return row
  }
  const all=[]
  for(const engine of await js('Object.keys(data.games)')){
    for(const key of await js('data.cases.map(c=>c.key)')){
      const row=await choose(engine,key)
      all.push(row)
      if(key==='same'){
        assert.ok(row.same)
        assert.notEqual(row.title,row.other)
        assert.match(row.headline,/同配置/)
      }
      if(key==='stale'||key==='custom'){
        assert.equal(row.kind,key==='stale'?'unknown':'custom')
        assert.equal(row.title,'')
        assert.equal(row.verified,false)
      }
      if(key==='near'){
        assert.notEqual(row.title,row.other)
        assert.ok(row.sameSwatches&&!row.same)
        assert.ok(row.mean<1)
      }
      if(key==='local'){
        assert.ok(row.worldShift&&row.different>0)
        assert.equal(row.read.different,0)
      }
      if(['mixed','single','duo'].includes(key))assert.ok(row.verified)
      if(key==='mixed')assert.ok(row.before.look===row.after.look&&!row.before.grade)
      if(engine==='jump'&&['duo','near','same','mixed','stale'].includes(key))await screen(key)
      if(engine==='collect'&&key==='local')await screen('local')
    }
  }
  await choose('jump','duo')
  const point=async(selector,fx=.5,fy=.5)=>{
    const {x,y}=await invoke((q,fx,fy)=>{
      const e=el(q)
      e.scrollIntoView({block:'nearest'})
      const a=e.getBoundingClientRect(),x=a.x+a.width*fx,y=a.y+a.height*fy
      if(!a.width||!e.contains(e.getRootNode().elementFromPoint(x,y)))throw Error('Not available '+q)
      return {x,y}
    },selector,fx,fy)
    if(mobile){
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
      await wait(45)
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else{
      for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1})
    }
    await paint()
  }
  await point('#a canvas',.25,.5)
  const mouse=await js('book.reading')
  assert.ok(Math.abs(mouse.x-240)<4&&Math.abs(mouse.y-270)<4)
  for(const type of ['rawKeyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39})
  const keyboard=await js('book.reading')
  assert.equal(keyboard.x,mouse.x+13)
  await point('#heat')
  assert.deepEqual(await js('book.reading'),keyboard)
  assert.ok(await js('!el("#legend").hidden'))
  await screen('heat')
  await point('#heat')
  await point('#hot')
  assert.deepEqual(await js('book.reading'),await js('book.result.frame.peak'))
  await point('#cold')
  assert.deepEqual(await js('book.reading'),await js('book.result.frame.quiet'))
  await point('#pin')
  assert.ok(await js('el("#a i").hidden && el("#b i").hidden'))
  const modes=await invoke(async()=>{
    const out=[]
    const keys=book.result.pair.choices.map(c=>c.key)
    for(const mode of keys){
      el('#mode').value=mode;el('#mode').dispatchEvent(new Event('change'))
      if(!await book.ready||book.result.pair.mode!==mode)throw Error(mode)
      out.push({mode,mean:book.result.frame.mean})
    }
    return out
  })
  const touch=[]
  for(const [w,h] of [[390,844],[320,710]]){
    await device(w,h,true)
    await choose('jump','duo')
    await screen('phone-'+w)
    await screen('fold-'+w,false)
    await point('#b canvas',.72,.36)
    const current=await js('book.reading')
    assert.ok(Math.abs(current.x-691)<5&&Math.abs(current.y-194)<5)
    await point('#showA')
    assert.equal(await js('el(".views").dataset.side'),'a')
    assert.deepEqual(current,await js('book.reading'))
    await point('#a canvas',.72,.36)
    assert.deepEqual(current,await js('book.reading'))
    await point('#tracks button:first-child')
    const dark=await js('book.reading')
    assert.equal(dark.y,481)
    await point('#showB')
    assert.deepEqual(dark,await js('book.reading'))
    await point('#heat')
    assert.equal(await js('el("#legend").hidden'),false)
    await point('#heat')
    assert.equal(await js('el("#legend").hidden'),true)
    const near=await choose('story','near')
    await screen('near-'+w)
    touch.push({w,h,current,dark,nearMean:near.mean})
  }
  const safety=await invoke(async()=>{
    const target=document.createElement('div')
    const options={...data.games.jump.single,paint,resolve:id=>data.proof[id]}
    let release
    const q=mountLookbook(target,{...options,paint:async(canvas,c,valid)=>{
      await new Promise(r=>release=r)
      if(valid())paint(canvas,c,valid)
    }})
    const delayed=q.ready
    const changed=await q.update({...options,...data.games.jump.custom})
    release()
    const race=changed&&!await delayed&&q.result.pair.source.kind==='custom'
    const blank=!await q.update({...options,paint:()=>{}})&&!q.result&&!q.reading
    const failed=!await q.update({...options,paint:()=>{throw Error('denied')}})&&!q.result
    const expired=!await q.update({...options,valid:()=>false})&&!q.result
    const recovered=await q.update(options)
    q.destroy()
    return {race,blank,failed,expired,recovered,removed:!target.childNodes.length&&!await q.update(options)}
  })
  assert.ok(Object.values(safety).every(Boolean))
  const summary={version,cpu,digest,sources,cases:all.length,all,modes,mouse,keyboard,touch,safety,errors,outside}
  await save('colors.json',summary)
  console.log(version,{cpu,digest,count:all.length,safety,errors,outside})
  console.table(all.filter(o=>['duo','near','same','local'].includes(o.key)).map(({engine,key,mean,different,maxChannel,read})=>({engine,key,mean,different,maxChannel,patch:read.different})))
})
