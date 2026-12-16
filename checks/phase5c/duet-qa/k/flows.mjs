// Interaction checks. Use only the visible controls, the supported import action and anonymous synthetic recipes.
// Browser profiles are fresh. No application code, timer, storage or input handler is replaced.
import {launch} from './browser.mjs'
import {defaults,draw,prepare,args,provenance} from './samples.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const {folder,save}=await prepare('flow')
const {seed,cases}=draw()
const sample=cases.find(x=>x.engine==='workshop'&&x.pattern==='pulse')
const digest=data=>createHash('sha256').update(data).digest('hex')
const report={seed,sample,sources:await provenance(),trials:[]}

function readPage(){
  const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
  const hash=canvas=>{
    let k=2166136261
    const data=canvas.getContext('2d').getImageData(0,0,960,540).data
    for(const value of new Uint32Array(data.buffer))k=Math.imul(k^value,16777619)
    return (k>>>0).toString(16)
  }
  const state={names:all('#roles .ref b').map(b=>b.textContent),roles:all('#roles .ref-top span').map(b=>b.textContent),
    details:all('#roles button.ref small').map(b=>b.textContent),game:q('.zcplay').dataset.state,
    saved:q('#save-state').textContent,score:q('[data-score]').textContent,hint:q('[data-hint]').textContent,
    pixels:hash(q('#player canvas')),notice:q('#notice').textContent}
  const modal=q('#compare-dialog')
  if(modal.open){
    const visible=e=>{
      const {x,y,width,height}=e.getBoundingClientRect(),r=modal.getBoundingClientRect()
      return {x,y,width,height,inside:y>=r.top&&y+height<=r.bottom,ellipsis:e.clientWidth<e.scrollWidth}
    }
    state.dialog={labels:all('[data-duet] figcaption').map(b=>b.innerText),names:all('[data-duet] span').map(b=>b.textContent),
      current:q('[data-compare-slot][aria-pressed=true]').textContent,options:all('#compare-dialog option').map(b=>b.textContent),
      index:q('#compare-dialog select').selectedIndex,metrics:all('[data-duet] output').map(b=>b.textContent),
      descriptions:all('[data-note]').map(b=>b.textContent),notice:q('#compare-note').textContent,limits:q('[data-limits]').textContent,
      observation:q('[data-observation]').textContent,toggle:q('[data-toggle]').textContent,
      tick:q('#compare-dialog progress').value,max:q('#compare-dialog progress').max,vertical:modal.scrollHeight-modal.clientHeight,
      horizontal:modal.scrollWidth-modal.clientWidth,
      rect:all('[data-duet] span,[data-duet] canvas,[data-adopt],[data-toggle],#compare-dialog select').map(visible)}
  }
  return state
}
async function check(mobile){
 await launch(async({open,call,invoke,wait,js,delay,version,errors,outside})=>{
  const name=mobile?'mobile':'desktop'
  const log={name,version,errors,outside,states:{},shots:{}}
  const read=async id=>{
    const s=await invoke(readPage)
    if(s.dialog){
      assert.equal(s.dialog.vertical,0,id)
      assert.equal(s.dialog.horizontal,0,id)
      assert.ok(s.dialog.rect.every(b=>b.inside),id)
      assert.match(s.dialog.notice,/关闭保留原局.*采用会重新开局.*撤销只恢复配方/)
    }
    log.states[id]=s
    console.log(name,id,s.game,s.score,s.dialog?.current||'',s.dialog?.toggle||'',s.dialog?.tick??'',s.dialog?.observation||s.notice)
    return s
  }
  const shot=async id=>{
    const data=Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64')
    log.shots[name+'-'+id+'.png']=digest(data);await save(name+'-'+id+'.png',data)
  }
  const get=s=>'document.querySelector('+JSON.stringify(s)+')'
  const click=async (selector,ms=24)=>{
    await wait(get(selector)+'?.getClientRects().length')
    const point=await invoke(async sel=>{
      const b=document.querySelector(sel)
      if(b.disabled)throw Error('Disabled '+sel)
      const pos=b.getBoundingClientRect(),dlg=b.closest('dialog')
      if(dlg?.id!=='compare-dialog'&& (pos.y<0||pos.bottom>innerHeight))
        b.scrollIntoView({behavior:'instant',block:'center'})
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      const {x,y,width,height}=b.getBoundingClientRect()
      const p={x:x+width/2,y:y+height/2}
      if(!b.contains(document.elementFromPoint(p.x,p.y)))throw Error('Obstructed '+sel+'/'+JSON.stringify(p))
      return p
    },selector)
    if(mobile){
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
      await delay(ms)
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else{
      await call('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',buttons:1,clickCount:1})
      await delay(ms)
      await call('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',buttons:0,clickCount:1})
    }
    await delay(75)
  }
  const key=async (code,ms=44)=>{
    const w={Space:32,ArrowRight:39,ArrowLeft:37,End:35,Escape:27,Enter:13}[code],p={key:code==='Space'?' ':code,code,windowsVirtualKeyCode:w,nativeVirtualKeyCode:w}
    await call('Input.dispatchKeyEvent',{type:'rawKeyDown',...p})
    await delay(ms)
    await call('Input.dispatchKeyEvent',{type:'keyUp',...p})
  }
  const control=k=>mobile?click('[data-key="'+k+'"]',37):key(k==='action'?'Space':'ArrowRight')
  const opened=()=>wait('document.querySelectorAll("[data-duet] canvas").length===2')
  const ready=()=>wait('!document.getElementById("more").hidden&&document.querySelector(".zcplay").dataset.state==="ready"')
  const replay=()=>wait('document.querySelector("[data-toggle]").textContent==="重播"',12000)
  const play=async()=>{
    if(await js('document.querySelector("[data-toggle]").textContent==="播放"'))await click('[data-toggle]')
  }
  const openDialog=async()=>{await click('#compare');await opened()}
  const choose=async row=>{
    await click('[data-slot="2"]')
    await click('#query')
    await call('Input.insertText',{text:row.title})
    await click('[data-choice="'+row.id+'"]')
    await ready()
  }
  const close=async()=>{
    if(mobile)await click('#compare-dialog [data-close]')
    else await key('Escape')
    await wait('!document.querySelector("#compare-dialog").open&&!document.querySelector("[data-duet] canvas")')
  }
  const compareRoles=(a,b)=>{assert.deepEqual(a.names,b.names);assert.deepEqual(a.roles,b.roles)}
  const assertOneChange=(a,b,j)=>assert.deepEqual(a.names.map((v,i)=>i===j?v!==b.names[i]:v===b.names[i]),[true,true,true])
  const assertFrozen=(a,b)=>{
    compareRoles(a,b)
    for(const k of ['saved','score','hint','pixels','game'])assert.equal(a[k],b[k],k)
  }
  await call('Emulation.setDeviceMetricsOverride',{width:mobile?390:1440,height:mobile?844:1000,deviceScaleFactor:1,mobile})
  await call('Emulation.setTouchEmulationEnabled',{enabled:mobile})
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:mobile?'reduce':'no-preference'}]})
  await open('?ids='+encodeURIComponent(sample.recipe.ids.join(',')))
  const original=await read('original')
  assert.deepEqual(original.names,sample.titles)
  await click('[data-start]');await delay(320)
  await control('action')
  for(let i=0;i<2;i++){
    await delay(210);await control('right')
    await delay(660);await control('action')
  }
  await delay(250)
  const playing=await read('playing')
  assert.ok(playing.score.startsWith('1 /'),playing.hint)
  await openDialog()
  const paused=await read('paused')
  assert.equal(paused.game,'paused');assert.equal(paused.score,playing.score)
  if(mobile){
    await shot('paused')
    await delay(400)
    assert.equal((await read('reduced')).dialog.tick,0)
    await play()
  }
  await delay(350)
  await click('[data-toggle]')
  const half=await read('half')
  assert.ok(half.dialog.tick>0&&half.dialog.tick<half.dialog.max)
  await key('ArrowRight')
  await delay(270)
  assert.equal((await read('held')).dialog.tick,half.dialog.tick)
  await click('[data-toggle]');await replay()
  const done=await read('done');await shot('done')
  await click('[data-toggle]');await replay()
  const again=await read('again')
  for(const field of ['metrics','tick','observation','labels','limits'])assert.deepEqual(done.dialog[field],again.dialog[field])
  assertFrozen(paused,again)
  await click('[data-compare-slot="1"]')
  await play();await delay(230)
  await click('[data-compare-slot="2"]')
  await js('document.querySelector("#compare-dialog select").focus()')
  await key('End')
  const alternate=await read('alternate')
  assert.equal(alternate.dialog.index,alternate.dialog.options.length-1)
  assert.notEqual(alternate.dialog.names[1],done.dialog.names[1])
  await play();await replay();await close()
  const back=await read('back')
  assertFrozen(paused,back)
  await click('[data-start]');await delay(400)
  const resumed=await read('resumed')
  assert.equal(resumed.score,playing.score);assert.equal(resumed.game,'playing')
  await openDialog()
  const beforeAdopt=await read('beforeAdopt')
  await click('[data-adopt]');await ready()
  const adopted=await read('adopted')
  assertOneChange(beforeAdopt,adopted,2)
  for(const state of [beforeAdopt,paused])assert.ok(state.score.startsWith('1 /'))
  assert.ok(adopted.score.startsWith('0 /'))
  assert.equal(adopted.game,'ready')
  assert.equal(adopted.names[2],beforeAdopt.dialog.names[1])
  await click('#undo');await ready()
  const undone=await read('undone');compareRoles(original,undone)
  assert.ok(undone.score.startsWith('0 /'))
  assert.equal(undone.game,'ready')
  await shot('undo')
  await click('#redo');await ready()
  const redone=await read('redone');compareRoles(adopted,redone)
  await openDialog();await click('[data-compare-slot="1"]')
  await play();await replay()
  const art=await read('art');await shot('art')
  assert.deepEqual(art.dialog.metrics[0],art.dialog.metrics[1])
  await click('[data-adopt]');await ready()
  const changed=await read('newArt')
  assertOneChange(redone,changed,1)
  assert.equal(changed.names[1],art.dialog.names[1])
  await openDialog()
  const previous=await read('artHistory')
  assert.equal(previous.dialog.names[1],redone.names[1])
  await close();await click('#undo');await ready()
  compareRoles(redone,await read('artUndo'))
  // Use the real full role picker. Keep native feel the same; only change the tempo.
  const selectTempo=type=>defaults.filter(r=>r.available[2][0].feel==='snap'&&r.available[2][0].tempo===type&&
      !sample.recipe.ids.includes(r.id)&&!redone.names.includes(r.title))
  for(const type of ['steady','strike']){
    const group=selectTempo(type)
    const row=group[seed%group.length]
    await choose(row)
    const s=await read(type)
    assert.equal(s.names[2],row.title)
  }
  await openDialog()
  await play();await replay()
  const clock=await read('clock')
  assert.equal(clock.dialog.names[1],log.states.steady.names[2])
  assert.match(clock.dialog.observation,/读数始终相同/)
  await shot('clock')
  await close()
  report.trials.push(log)
  await save(name+'.json',log)
 })
}
for(const mobile of [false,true]){
  if(args('only')&&!args('only').includes(mobile?'mobile':'desktop'))continue
  await check(mobile)
}
await save('flows.json',report)
console.log(folder)
