// Build only the local specimen. Use the actual portable runtime, controls,
// engine and CSS rather than a second movement implementation.
import {readFile,writeFile} from 'node:fs/promises'
import {gameSource,playerSource} from '../../../studio/forge/embed.mjs'
import {lookup} from '../../../studio/highlights/model.mjs'
import {createScene} from '../../../production/forge/traverse/index.mjs'
import {resume} from './replay.mjs'

const read=path=>readFile(new URL(path,import.meta.url),'utf8')
const encode=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64')
const data=x=>JSON.stringify(x).replaceAll('<','\\u003c')
const config=lookup.get('clip-90').config
const packet=JSON.parse(await read('./sample.json'))
await resume(createScene,config,packet)
const source=await gameSource(await read('../../../production/forge/traverse/index.mjs'),config,read,encode)
const runtime=await playerSource(await read('../../../studio/forge/runtime.mjs'),config,read)
const html=`<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' data:; img-src data:; base-uri 'none'; form-action 'none'">
<title>雪峰巡灯 · 右边那盏交给你</title>
<style>
${await read('../../../studio/forge/player.css')}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 50% -30%,#253f53,#09131e 72%);color:#f4f7fc;font:16px/1.5 'Microsoft YaHei UI',system-ui,sans-serif;min-height:100vh}
main{width:min(920px,96vw);margin:auto;padding:clamp(12px,2vh,24px) 4px}
header,.meta,footer{display:flex;justify-content:space-between;align-items:center;gap:8px}
.meta,footer{color:#acc3d0;font-size:13px;letter-spacing:.04em}
.meta b{color:#bcf693}
h1{font-size:clamp(22px,4vw,32px);margin:5px 0;font-weight:740}
p{margin:4px 0 12px;min-height:24px;line-height:1.55;color:#e2eef2}
#again{background:#142c3e;color:#ebf9ff;border:1px solid #48647c;min-height:44px;border-radius:14px;padding:0 14px;font:600 14px system-ui;cursor:pointer}
#again:hover{background:#244258}
footer{border-top:1px solid #314252;margin-top:14px;padding-top:12px;flex-wrap:wrap}
@media(max-width:540px){.meta,footer{font-size:12px}p{font-size:14px;min-height:43px}#again{padding:0 9px}main{width:96vw}}
</style>
<main>
<div class="meta"><b>雪峰巡灯　/　接力试玩</b><span>雪岭 · 平顺 · 五盏灯</span></div>
<header><h1>右边那盏交给你</h1><button type="button" id="again">回到接手点</button></header>
<p id="lead" role="status">正在回放脚步…</p>
<div id="game"></div>
<footer><span>同一台设备轮流玩，也可离线打开。</span><span>「重来」从第一盏开始。</span></footer>
</main>
<script type="module">
import {createScene} from "${encode(source)}"
import {mountPlayer,createGestures} from "${encode(runtime)}"
import {resume} from "${encode(await read('./replay.mjs'))}"
const packet=${data(packet)}, config=${data(config)}
const game=document.querySelector('#game'),again=document.querySelector('#again'),lead=document.querySelector('#lead')
let player
async function restart(){
  again.disabled=true
  player?.destroy()
  try{
    const scene=await resume(createScene,config,packet)
    const text='已点亮一盏。按住 → 横移到金圈，松手等灯亮。'
    lead.textContent=text
    const join={onStart(){lead.textContent='进圈后松手，等灯亮了再出发。'}}
    const track=(s,state)=>{
      if(state!=='playing'&&state!=='won'&&state!=='lost')return
      const next=s.status==='lost'?'灯油耗尽，可以回到接手点再试。':
        s.score===5?'五盏灯都亮了。':s.score>=2?'已点亮 '+s.score+' 盏。沿小径找蓝泉，继续巡灯。':
        !s.score?'从头出发。经过蓝泉补油，进金圈后停稳。':
        Math.abs(s.z-s.next.goal.z)<.65&&s.x>s.next.goal.x+s.capture?'滑过头了。按 ← 回到灯圈，再松手。':
        '进圈后松手，等灯亮了再出发。'
      if(lead.textContent!==next)lead.textContent=next
    }
    player=mountPlayer(game,()=>scene,config,createGestures,join,null,track)
    const start=game.querySelector('[data-start]')
    start.textContent='从这里接手'
    start.focus({preventScroll:true})
  }catch(error){lead.textContent='无法复现这次接手。'+error.message}
  finally{again.disabled=false}
}
again.onclick=restart
restart()
</script>
</html>`
await writeFile(new URL('./demo.html',import.meta.url),html.replaceAll('\r\n','\n'))
console.log('demo.html',Buffer.byteLength(html),'bytes')
