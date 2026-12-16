// One standalone, network-free inspection fixture, using the actual exporter
// contract (strip the export, close over each module, connect the controls).
import {readFile,writeFile} from 'node:fs/promises'
import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const plain=s=>s.replaceAll('export function ','function ')
const scene=plain(await read('../index.mjs'))
const controls=plain(await read('../adapter.mjs'))
const runtime=plain(await read('../../../../studio/forge/runtime.mjs')).replace('  const column=pattern',
  "  if(engine==='construct')return features.controlScheme({engine,pattern})\n  const column=pattern")
const css=await read('../../../../studio/forge/player.css')
const html=`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';script-src 'unsafe-inline'">
<title>掌心礼岛 · 离线试玩</title>
<style>
:root{color-scheme:dark;--green:#b8efa7;--muted:#b1cfd1;font:15px/1.5 system-ui,"Microsoft YaHei",sans-serif;background:#101b24;color:#fff6df}
*{box-sizing:border-box}body{margin:0 auto;width:min(850px,calc(100% - 24px));padding:18px 0 32px}
header,nav,form{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
header{justify-content:space-between}header span{font-size:13px;color:#95c9c6}
h1{font-size:24px;letter-spacing:.04em;margin:0}
nav{margin:11px 0 8px}
button,select,input{font:inherit;color:inherit;background:#203344;padding:7px 12px;cursor:pointer;border:1px solid #385466;border-radius:8px}
button:hover{border-color:var(--green)}
nav button{flex:1;white-space:nowrap}
nav button[aria-pressed=true],form button{background:#b7edbc;color:#16372b;font-weight:750}
#tips{margin:0 0 11px;color:#d0ebe3;font-size:15px}form{margin-top:14px;border-top:1px solid #395464;padding-top:12px}
label{font-size:13px;color:#b6cdde;display:grid;gap:3px;flex:1}
select,input{font-size:15px;padding:8px 6px;color:white;min-width:70px}
input{max-width:95px}form button{align-self:flex-end}
footer{color:#b1cfd1;font-size:13px;margin-top:14px}
@media(max-width:480px){header span{font-size:12px}h1{font-size:20px}nav button{padding:8px 3px;font-size:14px}#tips{font-size:13px}body{padding-top:10px}}
${css}
@media(min-width:940px) and (max-height:700px){
body{display:grid;grid-template-columns:minmax(0,1fr) 234px;grid-template-rows:auto auto auto auto 1fr;gap:12px 16px;width:min(1050px,calc(100% - 32px));padding-top:12px}
main{grid-column:1;grid-row:1/6;min-width:0}header,nav,form,#tips,footer{grid-column:2;margin:0}
nav button{padding:7px 3px;font-size:14px}form label{flex:1 0 92px}#tips{font-size:14px}
footer{font-size:12px}
}
</style></head>
<body><header><h1>掌心礼岛</h1><span>造场　/　离线试玩</span></header>
<nav aria-label="切换搭建方式并重开"><button value="sweep">连桥送礼</button><button value="switch">花岛拼形</button><button value="pulse">筑堤围池</button></nav>
<p id="tips"></p><main></main>
<form>
<label>世界<select name="world"><option value="ink">水墨</option><option value="alpine">雪岭</option><option value="dusk">沙海</option><option value="neon">霓虹</option></select></label>
<label>手感<select name="feel"><option value="flow">平顺</option><option value="snap">灵敏</option><option value="weight">惯性</option></select></label>
<label>难度<select name="difficulty"><option value="normal">普通</option><option value="easy">简单</option><option value="hard">困难</option></select></label>
<label>礼物<select name="target"><option>5</option><option>3</option><option>7</option></select></label>
<label>种子<input type="number" name="seed" min="1" max="9999" required value="2398"></label>
<button>应用并重开</button>
</form>
<footer>切换玩法会重开。搭错点原格可拆回，试送未达标时移开光标可取消，再次确认才会扣心。单人本地演练，不保存进度。</footer>
<script>
'use strict'
const createScene=(()=>{${scene}
return createScene})()
const features=(()=>{${controls}
return {createGestures,controlScheme,firstStep}})()
const mount=(()=>{${runtime}
return mountPlayer})()
const form=document.querySelector('form')
let mode='sweep',player
function show(){
  const values=Object.fromEntries(new FormData(form))
  const cfg={...values,seed:Number(values.seed),target:Number(values.target),engine:'construct',pattern:mode}
  player?.destroy()
  player=mount(document.querySelector('main'),createScene,cfg,features.createGestures)
  document.querySelector('#tips').textContent=features.firstStep(cfg)
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.value===mode))
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{if(mode!==b.value&&form.reportValidity()){mode=b.value;show()}}
form.onsubmit=e=>{e.preventDefault();show()}
show()
</script></body></html>`
assert.doesNotMatch(html,/\b(eval|fetch|import|export)\b|https?:\/\//)
const url=new URL('../evidence/play.html',import.meta.url)
if(process.argv.includes('--build'))await writeFile(url,html,{flag:'wx'})
assert.equal((await readFile(url,'utf8')).replaceAll('\r',''),html.replaceAll('\r',''))
const save=await output('standalone-'+Date.now())
await launch(async({call,js,version,errors,outside})=>{
  const nav=await call('Page.navigate',{url:url.href})
  assert.ok(!nav.errorText)
  for(let n=0;n<60;n++){
    await new Promise(r=>setTimeout(r,50))
    if(await js('!!document.querySelector("canvas")'))break
  }
  const samples=[]
  for(const [width,height] of [[320,640],[1024,600]]){
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:width===320,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:width===320,maxTouchPoints:1})
    for(const pattern of ['sweep','switch','pulse']){
      await js('document.querySelector("nav button[value='+pattern+']").click();document.querySelector("[data-start]").click()')
      await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
      const state=await js('({mode:player.snapshot().mode,p:player.snapshot().pattern,w:document.body.scrollWidth,canvas:document.querySelector("canvas").getBoundingClientRect().width})')
      assert.ok(state.mode==='playing'&&state.w<=width&&state.p===pattern&&state.canvas>280)
      const name=pattern+'-'+width+'.png'
      samples.push({name,state,sha256:await save(name,(await call('Page.captureScreenshot',{format:'png'})).data)})
    }
  }
  await save('standalone.json',{version,samples,errors,outside})
  console.log('Offline links',samples.length,'views passed')
})
