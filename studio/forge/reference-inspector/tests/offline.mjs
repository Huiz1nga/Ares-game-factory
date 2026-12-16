import {launch} from './browser.mjs'
import {join} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const folder=process.argv[2]
if(folder&&!/^[a-z0-9-]+$/.test(folder))throw Error('Use a new evidence name')
const output=new URL('../evidence/'+(folder||'repeat')+'/',import.meta.url)
if(folder)await mkdir(output)
const url=path=>new URL(path,import.meta.url).href
const sleep=ms=>new Promise(r=>setTimeout(r,ms))

// This small host lives only inside the disposable browser test. The real
// player, engine, goal, optional art and finish all come from production.
const fixture=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' file:; style-src 'unsafe-inline' file:; img-src data:; connect-src 'none'">
<link rel="stylesheet" href="${url('../../forge.css')}">
<link rel="stylesheet" href="${url('../../player.css')}">
<style>body{margin:0}#test{display:grid;gap:18px;grid-template-columns:1.18fr 1fr;align-items:start;max-width:1220px;margin:0 auto;padding:22px 16px}#test>div{min-width:0}@media(max-width:800px){#test{display:flex;flex-direction:column;padding:8px;gap:9px}#test>div{width:100%}}</style>
<div id="test"><div id="game"></div><div id="host"></div></div>
<script type="module">
import {matrix,pick,factory,varied} from '${url('./plans.mjs')}'
import {mountInspector} from '${url('../panel.mjs')}'
import {mountPlayer} from '${url('../../host-player.mjs')}'
import {createGestures} from '${url('../../controls.mjs')}'
import {openingPrompt} from '${url('../../first-prompt/index.mjs')}'
const game=document.querySelector('#game'),host=document.querySelector('#host')
const root=()=>host.firstElementChild.shadowRoot
const read=q=>root().querySelector(q)
let active,plan,panel,key,before,initial
const plans=[...matrix(),...varied()]
function load(name){
  if(typeof name==='number')return plans[name]
  if(name==='wheel')return pick('quest','switch',{art:v=>v.world==='ink'&&v.grade,composition:'waterwheel'})
  if(name==='station')return pick('quest','switch',{art:v=>v.world==='neon'&&v.grade,composition:'station'})
  if(name==='manual')return pick('relay','pulse',{art:'~ink.base',touch:'~snap.standard'})
  if(name==='same')return pick('circuit','sweep')
  if(name==='pulse')return pick('pulse','sweep',{touch:'~weight.quick'})
  return pick('jump','switch',{touch:'~flow.standard'})
}
async function mount(name){
  active?.destroy()
  const old=panel,oldButton=host.firstElementChild&&read('nav button')
  plan=load(name);key=JSON.stringify(plan)
  const c=plan.config,create=await factory(c)
  active=mountPlayer(game,create,c,createGestures,null,openingPrompt)
  let previous
  if(name==='same')previous=pick('circuit','sweep',{art:v=>v.look===c.look&&v.world===c.world&&v.grade&&v.grade[0]!==c.grade[0]})
  before=JSON.stringify(active.snapshot())
  panel=mountInspector(host,plan,{create,player:game,previous})
  old?.destroy()
  oldButton?.click()
  if(host.childElementCount!==1)throw Error('stale panel')
  initial=read('article').innerText
}
function state(){
  const r=read('article'),nodes=[...root().querySelectorAll('*')]
  return {mode:active.snapshot().mode,slot:read('[aria-pressed=true]').dataset.slot,initial,text:r.innerText,
    exact:before===JSON.stringify(active.snapshot())&&key===JSON.stringify(plan),canvases:r.querySelectorAll('canvas').length,
    overflow:document.documentElement.scrollWidth-innerWidth,clipped:nodes.filter(el=>el.getBoundingClientRect().width&&el.scrollWidth>el.clientWidth+2&&el.tagName!=='SELECT').map(el=>el.tagName)}
}
async function batch(start,end){
  const result=[]
  for(let i=start;i<end;i++){
    await mount(i)
    for(const slot of [1,2]){
      read('[data-slot="'+slot+'"]').click()
      read('[data-try]').click()
      const s=state()
      if(!s.exact||s.overflow>1||s.canvases!==(slot===1?2:0)||/未能取得|NaN|undefined/.test(s.text)||!read('[role=status]').textContent)throw Error(i+' '+slot+' '+s.text)
      if(slot===1){
        const {engine,pattern,world,look='base',feel,tempo='standard'}=plan.config
        result.push({engine,pattern,world,look,control:feel,tempo,source:read('[data-kind]').dataset.kind,art:read('[role=status] .fine').textContent})
      }
      else result.at(-1).feel=read('[role=status] .result').textContent
    }
  }
  return result
}
function dispose(){
  const blocked=mountInspector(host,{status:'blocked',config:null})
  active.destroy()
  return !blocked&&!host.childElementCount
}
Object.assign(window,{mount,state,read,batch,dispose,total:plans.length,freeze:()=>{active.pause();before=JSON.stringify(active.snapshot())}})
</script></html>`

await launch(async({work,js,call,invoke,version,errors,outside})=>{
  const path=join(work,'host.html')
  const result={version,cases:[],shots:{},errors,outside}
  await writeFile(path,fixture)
  await call('Page.navigate',{url:pathToFileURL(path).href})
  for(let i=0;i<160&&!await js('!!window.mount');i++)await sleep(40)
  assert.ok(await js('!!window.mount'),errors.join().slice(0,200))
  const settle=()=>js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
  let mobile=false
  const size=async(width,height=850,light=false)=>{
    mobile=width<600
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
    await call('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1})
    await js('document.documentElement.dataset.theme="'+(light?'paper':'dark')+'"')
    await settle()
  }
  const press=async query=>{
    const pos=await invoke(q=>{
      const node=q.startsWith('#game')?document.querySelector(q):window.read(q)
      node.scrollIntoView({block:'center',behavior:'instant'})
      const r=node.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(!r.width||!node.contains(node.getRootNode().elementFromPoint(x,y)))throw Error('Cannot click '+q)
      return {x,y}
    },query)
    if(mobile){
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pos,id:1}]})
      await sleep(38)
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...pos,button:'left',clickCount:1})
    await settle()
  }
  const shot=async(name,slot)=>{
    await js('scrollTo(0,0)');await settle()
    const s=await js('state()')
    assert.equal(s.slot,String(slot))
    assert.ok(s.exact&&s.overflow<=1&&!s.clipped.length&&!/未能取得|NaN|undefined/.test(s.text),JSON.stringify(s))
    result.shots[name]=s
    if(folder){
      const rect=await js('document.querySelector("#test").getBoundingClientRect().toJSON()')
      const {data}=await call('Page.captureScreenshot',{format:'webp',quality:94,captureBeyondViewport:true,clip:{x:rect.x,y:rect.y,width:rect.width,height:Math.ceil(rect.height),scale:1}})
      await writeFile(new URL(name+'.webp',output),Buffer.from(data,'base64'),{flag:'wx'})
    }
    console.log(name,s.slot,s.mode,s.exact)
  }
  const trial=async slot=>{
    await press('[data-slot="'+slot+'"]')
    await press('[data-try]')
  }
  await size(1180)
  await js('mount("wheel")')
  await shot('opening',0)
  await trial(1)
  await shot('wheel',1)
  await js('mount("same")')
  await trial(1)
  await shot('only-color',1)
  assert.match(result.shots['only-color'].text,/世界不变，只换了取色/)
  await trial(2)
  await shot('same-reading',2)
  await size(320,680)
  await js('mount("station")')
  await trial(1)
  await shot('station-320',1)
  await size(390,844,true)
  await js('mount("manual")')
  await press('summary')
  await shot('manual-390',0)
  await press('footer button')
  await press('#game [data-start]')
  await sleep(95)
  await js('freeze()')
  await trial(2)
  await shot('relay-paused',2)
  assert.equal(result.shots['relay-paused'].mode,'paused')
  await size(1180)
  await js('mount("pulse")')
  await trial(2)
  await shot('fixed-track',2)
  if(!process.argv.includes('--quick')){
    const count=await js('total')
    for(let i=0;i<count;i+=6)result.cases.push(...await js('batch('+i+','+Math.min(i+6,count)+')'))
    assert.equal(result.cases.length,count)
    const subtle=result.cases.findIndex(row=>row.art.includes('明暗接近'))
    if(subtle!==-1){
      await js('mount('+subtle+')')
      await trial(1)
      await shot('close-light',1)
    }
  }
  assert.ok(await js('dispose()'))
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  if(folder)await writeFile(new URL('report.json',output),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
  console.log(version,result.cases.length,'pairs',errors.length,'errors',outside.length,'http(s) requests')
})
