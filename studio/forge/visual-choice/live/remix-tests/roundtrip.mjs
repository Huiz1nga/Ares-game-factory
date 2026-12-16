import {launch,output} from './browser.mjs'
import {makePortable} from '../../../../highlights/portable/index.mjs'
import {revisionTag} from '../../../../highlights/portable/editor.mjs'
import {sample,sha} from './recipes.mjs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const save=await output('production')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const configIn=s=>JSON.parse(s.match(/id="zc-config">([^<]*)</)[1])
const page=(world,key)=>makePortable(sample('quest',world,key))
await launch(async({work,js,call,invoke,version,errors,outside})=>{
  const wait=async expr=>{
    for(let n=0;n<100;n++){
      if(await js(expr))return
      await sleep(35)
    }
    throw Error('Not ready: '+expr+' '+errors.map(s=>s.slice(0,200)))
  }
  const settle=()=>js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
  const viewport=async(width,height,mobile)=>{
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1})
  }
  const load=async file=>{
    await call('Page.navigate',{url:pathToFileURL(file).href})
    await wait('document.readyState==="complete"&&!!document.querySelector("#game canvas")&&!!document.querySelector("[data-composition]")')
    await js('window.el=q=>document.querySelector(q);true')
    await settle()
  }
  const snap=()=>invoke(async()=>{
    const canvas=el('#game canvas')
    const frame=canvas.getContext('2d').getImageData(0,0,960,540)
    const digest=await crypto.subtle.digest('SHA-256',frame.data)
    const control=el('[data-composition]')
    return {world:el('[data-change=world]').value,composition:control.value,pattern:el('#pattern').value,
      hidden:!control.getBoundingClientRect().width,disabled:control.disabled,
      canUndo:!el('#undo').disabled,look:el('[data-keep=look]').checked,tempo:el('[data-keep=tempo]').checked,
      challenge:el('[data-challenge]').checked,feel:el('[data-change=feel]').value,difficulty:el('[data-change=difficulty]').value,
      hash:Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join(''),
      canvases:document.querySelectorAll('#game canvas').length,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
      summary:el('#state').textContent,note:el('#quest-art-note').textContent,state:el('.zcplay').dataset.state}
  })
  const change=async(q,v)=>{
    await invoke((q,v)=>{
      const n=el(q)
      if(!n.getBoundingClientRect().width||n.disabled)throw Error('field unavailable: '+q)
      if(n.type==='checkbox')n.checked=v
      else n.value=v
      n.dispatchEvent(new Event('change',{bubbles:true}))
    },q,v)
    await settle()
  }
  const point=async(q,mobile=false)=>{
    const pos=await invoke(q=>{
      const t=el(q)
      t.scrollIntoView({block:'center'})
      const r=t.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(!r.width||!t.contains(document.elementFromPoint(x,y))||t.disabled)throw Error('Not clickable '+q)
      return {x,y}
    },q)
    if(mobile){
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pos,id:1}]})
      await sleep(50)
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...pos,button:'left',clickCount:1})
    await settle()
  }
  const photograph=async name=>{
    await js('scrollTo(0,0)');await settle()
    const {cssContentSize:r}=await call('Page.getLayoutMetrics')
    const {data}=await call('Page.captureScreenshot',{format:'webp',quality:94,captureBeyondViewport:true,clip:{x:0,y:0,width:r.width,height:r.height,scale:1}})
    await save(name+'.webp',data)
  }
  async function play(mobile,before){
    await point('[data-start]',mobile)
    if(mobile)await point('[data-key=action]',true)
    else{
      for(const type of ['rawKeyDown','keyUp']){
        await call('Input.dispatchKeyEvent',{type,key:' ',code:'Space',windowsVirtualKeyCode:32})
        await sleep(70)
      }
    }
    await sleep(150)
    const played=await snap()
    assert.ok(played.state==='playing'&&played.hash!==before.hash)
    return played
  }
  async function exportCopy(name,mobile){
    const folder=join(work,name)
    await mkdir(folder)
    await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder})
    await point('#download',mobile)
    const {readdir}=await import('node:fs/promises')
    let file
    for(let n=0;n<60;n++){
      const allowed=(await readdir(folder)).filter(x=>/^zaochang-remix-quest-[0-9a-f]{8}\.html$/.test(x))
      if(allowed.length){file=allowed[0];break}
      await sleep(50)
    }
    assert.ok(file)
    const path=join(folder,file),html=await readFile(path,'utf8'),config=configIn(html)
    assert.equal(file,'zaochang-remix-quest-'+revisionTag(config)+'.html')
    assert.ok(!html.includes('data-quest-controls=')&&!html.includes('<canvas')&&!html.includes('id="undo"'))
    return {path,record:{file,bytes:Buffer.byteLength(html),sha256:sha(html),config}}
  }
  const select='[data-composition]',world='[data-change=world]',feel='[data-change=feel]',difficulty='[data-change=difficulty]'
  const history=[]
  for(const [original,key,other,alt,mobile] of [['ink','waterwheel','neon','station',false],['neon','station','ink','waterwheel',true]]){
    await viewport(mobile?320:1366,mobile?710:850,mobile)
    const doc=await page(original,key),file=join(work,original+'.html')
    const config=configIn(doc.html)
    assert.equal(config.composition,key,'The workbench must first preserve options.composition in readRecipe')
    assert.equal(doc.filename,'zaochang-remix-quest-'+revisionTag(config)+'.html')
    await writeFile(file,doc.html)
    await load(file)
    const entry=await snap()
    assert.equal(entry.composition,key)
    assert.ok(entry.summary.includes(key==='waterwheel'?'水车':'高架站'))
    assert.ok(!entry.canUndo&&!entry.overflow&&entry.canvases===1)
    await photograph('received-'+original)
    await change(select,'')
    const base=await snap()
    assert.notEqual(base.hash,entry.hash)
    assert.ok(base.canUndo)
    await point('#undo',mobile)
    assert.deepEqual(await snap(),entry)
    for(const field of ['[data-keep=look]','[data-keep=tempo]','[data-challenge]']){
      await change(field,false)
      await change(field,true)
    }
    const round=await exportCopy(original+'-roundtrip',mobile)
    assert.deepEqual(round.record.config,config)
    assert.equal(round.record.file,doc.filename)
    await change(feel,'weight')
    await change(difficulty,'easy')
    await change('[data-keep=look]',false)
    await change('[data-keep=tempo]',false)
    await change('[data-challenge]',false)
    await change('#pattern','pulse')
    const tuned=await snap()
    assert.ok(tuned.composition===key&&!tuned.look&&!tuned.tempo&&!tuned.challenge&&tuned.pattern==='pulse')
    await change('#pattern','sweep')
    assert.equal((await snap()).composition,key)
    await change('#pattern','pulse')
    await change(world,'alpine')
    const snow=await snap()
    assert.ok(snow.hidden&&snow.disabled&&!snow.composition)
    await point('#undo',mobile)
    assert.deepEqual(await snap(),tuned)
    await change(world,other)
    const swapped=await snap()
    assert.ok(!swapped.hidden&&!swapped.composition&&!/水车|高架站/.test(swapped.summary))
    await change(select,alt)
    const chosen=await snap()
    assert.ok(chosen.composition===alt&&chosen.hash!==swapped.hash)
    await point('#restore',mobile)
    const restored=await snap()
    assert.deepEqual({...restored,canUndo:false},entry)
    await point('#undo',mobile)
    assert.deepEqual(await snap(),chosen)
    const inProgress=await play(mobile,chosen)
    const download=await exportCopy(original+'-copy',mobile)
    const expected={engine:'quest',world:other,feel:'weight',pattern:'pulse',difficulty:'easy',seed:config.seed,target:config.target,composition:alt}
    assert.deepEqual(download.record.config,expected)
    await load(download.path)
    const reopened=await snap()
    assert.equal(reopened.hash,chosen.hash)
    assert.equal(reopened.state,chosen.state)
    assert.ok(!reopened.canUndo&&reopened.composition===alt&&!reopened.overflow&&reopened.canvases===1)
    await photograph('reopened-'+other)
    await change(select,'')
    await point('#restore',mobile)
    assert.equal((await snap()).hash,reopened.hash)
    await change(select,'')
    const removed=await exportCopy(original+'-removed',mobile)
    assert.ok(!('composition' in removed.record.config))
    await load(removed.path)
    const third=await snap()
    assert.ok(!third.canUndo&&!third.composition&&third.hash===swapped.hash)
    const played=await play(mobile,third)
    history.push({original,mobile,config,docHash:sha(doc.html),entry,base,round:round.record,tuned,snow,swapped,chosen,restored,inProgress,copy:download.record,reopened,removed:removed.record,third,played})
    console.log(original,entry.composition,'=>',reopened.composition,'=>',third.composition||'default')
  }
  for(const [world,key] of [['ink','station'],['neon','waterwheel'],['ink','invalid'],['alpine','waterwheel'],['dusk','station']]){
    const bad=await page(world,key)
    assert.ok(!('composition' in configIn(bad.html)))
  }
  const pack=await page('ink'),file=join(work,'default.html')
  await writeFile(file,pack.html)
  await viewport(390,844,true)
  await load(file)
  const fresh=await snap()
  assert.ok(!fresh.hidden&&!fresh.composition&&!fresh.canUndo)
  await photograph('default')
  await change(select,'waterwheel')
  assert.equal((await snap()).composition,'waterwheel')
  await photograph('fresh')
  await change(world,'dusk')
  assert.ok((await snap()).hidden)
  await change(world,'ink')
  assert.ok(!(await snap()).composition)
  await point('#undo',true)
  await point('#undo',true)
  assert.equal((await snap()).composition,'waterwheel')
  const bad=await call('Page.addScriptToEvaluateOnNewDocument',{source:'Object.defineProperty(window,"OffscreenCanvas",{value:undefined})'})
  await load(join(work,'neon.html'))
  const fallback=await snap()
  assert.ok(fallback.hidden&&fallback.disabled&&!fallback.composition)
  await photograph('fallback')
  const fixed=await exportCopy('fallback',true)
  assert.ok(!('composition' in fixed.record.config))
  await call('Page.removeScriptToEvaluateOnNewDocument',{identifier:bad.identifier})
  await save('results.json',{version,source:'production makePortable',history,fresh,fallback,exportFallback:fixed.record,errors,outside})
})
