// A real, unmodified page, using the existing localhost service. No synthetic JS clicks,
// clock changes, injected inputs, patched scripts or access to private scene state.
import assert from 'node:assert/strict'
import {readFile,mkdtemp,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import {browser,dir,isolated,origin,sha} from './browser.mjs'

const url=origin+'/studio/highlights/?clip=clip-91'
const output=process.argv.includes('--capture')?await mkdtemp(join(dir,'evidence-')):null
const records={url,started:new Date().toISOString(),viewport:'360x740',runs:{},issues:[]}
const original={engine:'survive',world:'neon',feel:'flow',pattern:'sweep',difficulty:'hard',seed:103,target:5}
const first={...original,target:7}, second={...first,difficulty:'easy'}
const files=['studio/forge/runtime.mjs','studio/forge/coach.mjs','studio/forge/player.css',
  'studio/highlights/feed.mjs','studio/highlights/moments.mjs','studio/highlights/portable/editor.mjs',
  'studio/forge/survival-guide/index.mjs','production/forge/survive/index.mjs']
async function hashes(){
  const out={}
  for(const file of files)out[file]=sha(await readFile(join(dir,'../../..',file)))
  return out
}
function verify(ok,label){
  if(!ok){records.issues.push(label);console.warn(label)}
}
// Read the visible red hearts below the avatar; x/y are pixel centroids, not player
// coordinates. Sparkles can hide part of a heart, so only compare settled frames.
function view(){
  const root=document.querySelector('.zcplay'), q=k=>root.querySelector(k)
  const c=q('canvas'), d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
  let n=0,x=0,y=0
  for(let i=0;i<d.length;i+=4){
    if(d[i]===255&&d[i+1]===74&&d[i+2]===101){
      n++;x+=i/4%c.width;y+=Math.floor(i/4/c.width)
    }
  }
  const hint=q('[data-hint]')
  return {ms:Math.round(performance.now()),mode:root.dataset.state,score:q('[data-score]').textContent,
    hint:hint.offsetWidth?hint.textContent:null,advice:hint.offsetWidth?hint.dataset.advice||null:null,
    held:[...root.querySelectorAll('[data-held]')].map(b=>b.dataset.key),
    stick:!!q('.zc-steer')&&!q('.zc-steer').hidden,
    heart:n?[Math.round(x/n),Math.round(y/n),n]:null,
    overflow:document.documentElement.scrollWidth>innerWidth}
}
const playing="document.querySelector('.zcplay')?.dataset.state==='playing'"
const ready="document.querySelector('.zcplay')?.dataset.state==='ready'"
const lost="document.querySelector('.zcplay')?.dataset.state==='lost'"
const paused="document.querySelector('.zcplay')?.dataset.state==='paused'"
const score2="document.querySelector('.zcplay [data-score]')?.textContent.startsWith('2 /')"
const viewExpr='('+view.toString()+')()'
function observer(b,name){
  const r=records.runs[name]={version:b.version,errors:b.errors,blocked:b.blocked,frames:{}}
  const now=()=>b.read(viewExpr)
  async function mark(k,save=false){
    const s=r.frames[k]=await now()
    if(save)await b.shot(k)
    console.log(k,s.mode,s.score,s.hint,s.heart)
    verify(!s.overflow,k+' 页面横向溢出')
    return s
  }
  return {r,now,mark}
}
async function fromClip(b,file){
  const {go,read,until,point,touch,tap,key,press,shot,download}=b
  const {r,mark,now}=observer(b,'online')
  await go(url)
  await until('document.querySelector("#clutch")?.offsetWidth')
  await wait(260)
  await tap('#clutch',true)
  await until(ready);await wait(120)
  r.goal=await read('document.querySelector("#goal").textContent')
  r.tick=await read('document.querySelector("#stage").dataset.tick')
  assert.equal(r.tick,'144')
  const cut=await mark('01-cut',true)
  assert.equal(cut.score,'1 / 5')
  // Observe the literal start button first, without holding any direction.
  await tap('[data-start]');await until(playing)
  r.idle=[]
  for(let i=0;i<90;i++){
    const s=await now()
    if(r.idle.at(-1)?.hint!==s.hint||r.idle.at(-1)?.mode!==s.mode)
      r.idle.push({ms:s.ms,mode:s.mode,hint:s.hint,advice:s.advice})
    if(s.mode==='lost')break
    if(i===6)await mark('02-danger',true)
    await wait(16)
  }
  await until(lost)
  await mark('03-loss',true)
  r.firstToLossMs=r.idle.at(-1).ms-r.idle[0].ms
  async function retry(label){
    await tap('#retry-cut')
    await until(ready);await wait(100)
    const s=await mark(label)
    assert.equal(await read('document.querySelector("#stage").dataset.tick'),r.tick)
    assert.deepEqual([s.heart,s.score,s.held],[cut.heart,cut.score,[]])
  }
  // Touch up starts play directly. A second finger presses dodge. Both lift,
  // then we turn left as the avatar reaches the upper edge.
  await retry('04-retry')
  const up=await point('[data-key=up]')
  await touch('Start',up)
  const act=await point('[data-key=action]')
  await wait(30);await touch('Start',up,act);await wait(170)
  const two=await mark('05-up-dodge',true)
  verify(two.held.includes('up')&&two.held.includes('action'),'双指未同时按住方向与闪避')
  await until(viewExpr+'.heart?.[1] <= 139 || '+lost,1500)
  await touch('End')
  const lift=await mark('06-lift')
  verify(!lift.held.length,'双指松开后按键残留')
  await touch('Start',await point('[data-key=left]'))
  await until(score2+' || '+lost,2000)
  await press('KeyP')
  const frozen=await mark('07-touch-stop',true)
  await touch('End');await wait(220)
  const again=await mark('08-frozen')
  verify(frozen.mode==='paused'&&frozen.score==='2 / 5','触摸未能在第二枚后暂停')
  verify(!frozen.held.length&&!frozen.stick&&JSON.stringify(frozen.heart)===JSON.stringify(again.heart),'暂停时控制或画面仍在移动')
  if(frozen.mode==='paused'){
    await tap('[data-start]');await wait(350)
    const resume=await mark('09-continue',true)
    verify(!resume.held.length&&!resume.stick,'恢复后仍有按住状态')
  }
  // Keyboard route from the identical checkpoint, keep going past pickup.
  await retry('10-retry-keys')
  await key('ArrowUp',true);await wait(45);await key('Space',true);await wait(65);await key('Space',false)
  await until(viewExpr+'.heart?.[1] <= 139 || '+lost,1500)
  await key('ArrowUp',false);await key('ArrowLeft',true)
  await until(score2+' || '+lost,2000)
  await wait(260)
  const k=await mark('11-keys-left',true)
  await key('ArrowLeft',false)
  verify(k.score==='2 / 5'&&k.mode==='playing','方向键接手未能到第二枚后继续')
  await tap('#after')
  await until('document.querySelector("#portable")?.offsetWidth && document.querySelector("#target [aria-pressed=true]")?.dataset.value==="5"')
  await wait(240)
  const settings=()=>read('["target","difficulty"].map(id=>document.querySelector("#"+id+" [aria-pressed=true]").dataset.value)')
  r.before=await settings()
  assert.deepEqual(r.before,['5','hard'])
  await tap('#target [data-value="7"]',true)
  await until('document.querySelector("#target [aria-pressed=true]")?.dataset.value==="7" && !document.querySelector("#portable").disabled')
  await wait(170);r.after=await settings()
  assert.deepEqual(r.after,['7','hard'])
  await point('#portable',.5,.5,true);await shot('12-target7')
  r.exported=await download('#portable',file)
}
async function offline(b,file,next){
  const {go,read,until,point,touch,tap,press,key,shot,download}=b
  const {r,mark}=observer(b,next?'first':'second')
  await go(pathToFileURL(file).href)
  await until(ready);await wait(160)
  r.online=await read('navigator.onLine')
  assert.equal(r.online,false)
  r.config=await read('JSON.parse(document.querySelector("#zc-config").textContent)')
  assert.deepEqual(r.config,next?first:second)
  const start=await mark(next?'13-file':'21-friend',true)
  assert.equal(start.score,'0 / 7')
  await tap('[data-start]');await until(playing)
  if(next){
    // Drag-and-release before pause; then a press held across pause, then resume.
    const pad=await point('.zcplay canvas',.6,.55)
    await touch('Start',pad);await touch('Move',{x:pad.x-49,y:pad.y});await wait(240)
    const move=await mark('14-stick',true)
    await touch('End');await wait(300)
    const stopped=await mark('15-released')
    await wait(190);const stable=await mark('16-stable')
    verify(move.stick&&!stopped.stick&&start.heart[0]-move.heart[0]>10&&Math.abs(stable.heart[0]-stopped.heart[0])<=2,'虚拟摇杆松开后未能停住')
    await touch('Start',await point('[data-key=right]'));await wait(170)
    const held=await mark('17-held')
    await press('KeyP');await until(paused);await touch('End')
    const pausedFrame=await mark('18-paused',true)
    verify(held.held.includes('right')&&!pausedFrame.held.length,'跨暂停按住的右键未被清理')
    await tap('[data-start]');await until(playing)
    await wait(300);const after=await mark('19-resumed')
    await wait(215);const settle=await mark('20-settled',true)
    verify(after.mode==='playing'&&settle.mode==='playing'&&!settle.held.length&&!settle.stick&&
      Math.abs(after.heart[0]-settle.heart[0])<=2,'恢复后未重新操作但仍在持续移动')
    await tap('[data-pause]');await until(paused)
    // Use actual Tab navigation from the pause button into the native select.
    const selector='[data-change=difficulty]'
    for(let i=0;i<18&&!await read('document.activeElement.matches("[data-change=difficulty]")');i++)await press('Tab')
    assert(await read('document.activeElement.matches("[data-change=difficulty]")'),'Tab 未到难度')
    await press('Home')
    await until('document.querySelector("[data-change=difficulty]").value==="easy" && '+ready)
    await point(selector,.5,.5,true);await shot('20b-friend-edit')
    r.change=await read('document.querySelector("#state").textContent')
    r.exported=await download('#download',next)
  }else{
    await key('ArrowRight',true)
    await until('document.querySelector("[data-score]").textContent==="1 / 7"',3000)
    await key('ArrowRight',false)
    const earned=await mark('22-second-point',true)
    verify(earned.mode==='playing'&&earned.score==='1 / 7','二代未拿到首分')
    await tap('[data-pause]');await until(paused)
    await tap('[data-start]');await until(playing);await wait(140)
    await mark('23-touch-resume')
  }
}
try{
  if(output)console.log(output)
  records.sources=await hashes()
  await isolated(async temp=>{
    const file=join(temp,'first.html'), friend=join(temp,'friend.html')
    await browser(temp,false,output,b=>fromClip(b,file))
    await browser(temp,true,output,b=>offline(b,file,friend))
    await browser(temp,true,output,b=>offline(b,friend))
  })
  records.complete=true
}finally{
  records.finished=new Date().toISOString()
  records.changedDuringRun=Object.entries(await hashes()).filter(([k,h])=>records.sources?.[k]!==h).map(([k])=>k)
  if(output)await writeFile(join(output,'result.json'),JSON.stringify(records,null,2)+'\n',{flag:'wx'})
  console.log('complete',!!records.complete,'issues',records.issues,'sources changed',records.changedDuringRun)
  if(records.issues.length)process.exitCode=1
}
