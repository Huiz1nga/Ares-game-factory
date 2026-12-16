// Node 离线复验打包后的脚本。只模拟按钮与 Canvas 命令，不声称浏览器像素验收。
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'

test('独立 HTML 可载入、绘制、同帧确认、原局对照、慢放、接管与重置',t=>{
 const source=readFileSync(new URL('aftermath.html',import.meta.url),'utf8')
 assert.doesNotMatch(source,/\bimport\s*(?:[({*]|[a-z])|\bfetch\(|<script\s+(?:[^>]*\s)?src=|\beval\s*\(/)
 const code=source.split('<script>')[1].split('</script>')[0]
 const ids=new Map([...source.matchAll(/id="(\w+)"/g)].map(m=>[m[1],{add(){}}]))
 const pad=[1,2,4,8,16].map(m=>({dataset:{m},setPointerCapture(){}}))
 let bars=0,draws=0,depth=0
 function canvas(){
   const c={save(){depth++},restore(){depth--},fillText(text){
     if(text==='储备')bars++
     draws++
   },createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}},
   measureText(str){return {width:str.length*16}}}
   return new Proxy(c,{get(o,k){return k in o?o[k]:(...a)=>{
      if(a.some(n=>typeof n==='number'&&!Number.isFinite(n)))throw Error('canvas '+k)
   }}})
 }
 for(const id of ['one','two'])ids.get(id).getContext=()=>canvas()
 let loop
 const handlers={}
 const ctx=createContext({
  document:{getElementById:id=>ids.get(id),querySelectorAll:()=>pad},
  OffscreenCanvas:class{getContext(){return canvas()}},
  Option:class{},requestAnimationFrame:fn=>{loop=fn},addEventListener:(name,fn)=>{handlers[name]=fn}
 })
 const run=js=>runInContext(js,ctx,{timeout:5000})
 run(code)
 const press=id=>ids.get(id).onclick()
 for(let i=0;i<6;i++){
  const menu=ids.get('branch')
  menu.value=String(i);menu.onchange()
  assert.equal(run('mode'),'ready')
  const initial=run('JSON.stringify(scenes.map(s=>s.snapshot()))')
  press('commit')
  assert.equal(run('mode'),'done')
  assert.deepEqual(JSON.parse(run('JSON.stringify(scenes.map(s=>s.snapshot().aftermath.blocked))')),[0,1])
  press('ordinary')
  assert.ok(run('scenes.every(s=>!s.snapshot().aftermath)'))
  press('commit')
  assert.ok(run('scenes.every((s,i)=>{const a=s.snapshot(),b=demo.paths[i].plain;return (a.plays??a.level??a.turn??a.load)===(b.plays??b.level??b.turn??b.load)})'))
  press('ordinary')
  press('rewind')
  let now=100
  while(run('mode')==='replay'&&now<30000){loop(now);now+=100}
  assert.equal(run('mode'),'ready')
  assert.equal(run('JSON.stringify(scenes.map(s=>s.snapshot()))'),initial)
  press('take')
  assert.equal(run('mode'),'play')
  const before=run('JSON.stringify(scenes[0].snapshot())')
  handlers.keydown({code:'ArrowRight',preventDefault(){}})
  loop(100);loop(135)
  handlers.keyup({code:'ArrowRight'})
  pad[4].onpointerdown({pointerId:1,preventDefault(){}})
  pad[4].onpointerup({pointerId:1})
  loop(155)
  assert.equal(run('JSON.stringify(scenes[0].snapshot())'),before)
  assert.equal(run('JSON.stringify(scenes[1].snapshot())===JSON.stringify(build().snapshot())'),false)
  press('fresh')
  assert.equal(run('JSON.stringify(scenes[1].snapshot())===JSON.stringify(build().snapshot())'),true)
  press('again')
  assert.equal(run('JSON.stringify(scenes.map(s=>s.snapshot()))'),initial)
 }
 assert.equal(depth,0)
 assert.ok(bars>=12)
 t.diagnostic(bars+' reserve bars, '+draws+' text calls, six independent branches')
})
