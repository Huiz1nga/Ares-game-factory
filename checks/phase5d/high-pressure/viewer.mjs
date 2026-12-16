// 把已验证的公开按键与当前组件打在一起。离线页面不需要服务器或任何库。
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createScene} from '../../../production/forge/survive/index.mjs'
import {file,hashes} from './shared.mjs'

const result=JSON.parse(await readFile(file('survival.json'),'utf8'))
assert.deepEqual(result.source,await hashes(Object.keys(result.source)))
const cases=result.publicGrid.rows.filter(r=>!r.results.old.playable).map(({c,results})=>({
  c,tracks:Object.fromEntries(['old','guide','oldMove','oldDash','stall','wrong','slip','block','hit','stranded','noDash']
    .map(k=>[k,{tape:results[k].tape,trigger:results[k].trigger?.tick??null,
      block:results[k].events.find(e=>e.type==='block')?.t,hit:results[k].events.find(e=>e.type==='hit')?.t}]))
}))

function watch(collection){
  const $=name=>document.getElementById(name)
  const names={flow:'平顺',weight:'厚重',snap:'灵敏',ink:'水墨',alpine:'雪岭',dusk:'沙海',neon:'夜城',
    switch:'折返',pulse:'脉冲',sweep:'长弧'}
  const choices={
    guide:['新走法','每 6 帧看一次。优先拿金光，有盾且青光近得多时才转向。掉盾或掉心后先走约一秒，再看追兵是否贴近。'],
    oldMove:['只换闪避判断','继续用原走法决定移动方向。足下蓄能弧亮起后，看追兵距离和上一次受伤时机决定是否闪避。'],
    oldDash:['只换移动判断','保留原本的闪避判断，更换方向选择。可对照只改闪避时的差别。'],
    block:['首次挡伤后换走法','第一次护盾挡伤前沿用完整原输入，之后改用新走法。'],
    hit:['首次掉心后换走法','第一次掉心前保留原输入。试试比第一次挡伤再晚一点接手，会不会来不及。'],
    stall:['松手半秒','拿到第一枚光后，放开全部按键 30 帧。追兵继续移动。'],
    wrong:['短暂走反','拿到第二枚光后，反向移动 18 帧，期间不闪避。'],
    slip:['错过首次闪避','第一次准备闪避起的 24 帧内只移动，之后照常判断。'],
    stranded:['松手直到掉心','拿到第一枚光后停住，直到真实掉心才恢复操作。'],
    noDash:['全程不用闪避','方向仍根据当前画面变化，只去除闪避。']
  }
  for(const [i,{c}] of collection.entries())
    $('case').add(new Option([names[c.feel],names[c.world],names[c.pattern]].join(' · '),i))
  for(const [id,[label]] of Object.entries(choices))$('route').add(new Option(label,id))
  const keys=['left','right','up','down','action']
  const masks=Array.from({length:32},(_,n)=>Object.fromEntries(keys.map((k,i)=>[k,!!(n&(1<<i))])))
  const arrows=['←','→','↑','↓','闪避']
  const held=new Set(),touch=new Map()
  const controls={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,Space:16}
  let a,b,cursor=0,max=0,entry,playing=false,manual=false,last=0,debt=0,edge=0
  function lane(id,which){
    const g=createScene(entry.c),tape=entry.tracks[which].tape.flatMap(([k,n])=>Array(n).fill(k))
    return {id,g,tape,ctx:$(id).getContext('2d'),key:0}
  }
  function paintOne(q){
    q.g.draw(q.ctx)
    const s=q.g.snapshot()
    $(q.id+'state').textContent=s.score+'/'+s.target+'　'+(s.status==='won'?'集齐':s.status==='lost'?'失手':'余 '+s.hp+' 心')
    $(q.id+'state').dataset.state=s.status
    $(q.id+'key').textContent=s.status==='playing'?(arrows.filter((_,i)=>q.key&(1<<i)).join(' ')||'松手'):'已结束'
    $(q.id+'stats').textContent='挡伤 '+s.blocks+'　掉心 '+s.hits+'　闪避 '+s.dashes
  }
  function paint(){
    paintOne(a);paintOne(b)
    $('frame').textContent=cursor+' 帧 · '+(cursor/60).toFixed(2)+' 秒'
    $('position').value=cursor
    $('play').textContent=playing?'暂停':cursor>=max?'重看':'播放'
    $('override').textContent=manual?'恢复记录':'接手右局'
    $('override').disabled=!manual&&b.g.snapshot().status!=='playing'
    $('righttitle').textContent=manual?'你在操作':choices[$('route').value][0]
    $('hint').textContent=manual?'方向键移动，空格闪避。也可按住下方按钮。拖动时间轴会恢复记录。':choices[$('route').value][1]
    $('pad').hidden=!manual
  }
  function clear(){touch.clear();held.clear();edge=0}
  function advance(){
    if(cursor>=max)return
    a.key=a.tape[cursor]||0
    b.key=manual?[...held,...touch.values()].reduce((m,n)=>m|n,edge):b.tape[cursor]||0
    edge=0
    a.g.step(1/60,masks[a.key]);b.g.step(1/60,masks[b.key]);cursor++
    if(manual&&b.g.snapshot().status!=='playing')max=Math.max(cursor,a.tape.length)
    if(cursor>=max){playing=false;clear()}
  }
  function jump(t=0){
    manual=false;playing=false;cursor=0;debt=0;clear()
    entry=collection[+$('case').value]
    a=lane('left','old');b=lane('right',$('route').value)
    max=Math.max(a.tape.length,b.tape.length)
    $('position').max=max
    const until=Math.min(Math.max(t,0),max)
    while(cursor<until)advance()
    const trigger=entry.tracks[$('route').value].trigger
    $('moment').disabled=trigger==null
    paint()
  }
  function start(){
    if(cursor>=max)jump()
    playing=!playing;debt=0;last=performance.now();clear();paint()
  }
  function once(now){
    if(playing){
      debt+=Math.min(100,Math.max(0,now-last))*.06*Number($('rate').value)
      while(debt>=1&&playing){advance();debt--}
      paint()
    }
    last=now;requestAnimationFrame(once)
  }
  for(const id of ['case','route'])$(id).onchange=()=>jump()
  $('play').onclick=start
  $('position').oninput=e=>jump(Number(e.target.value))
  $('reset').onclick=()=>jump()
  $('step').onclick=()=>{playing=false;advance();paint()}
  $('hurt').onclick=()=>jump((entry.tracks.old.hit||0)-30)
  $('death').onclick=()=>jump(a.tape.length-45)
  $('moment').onclick=()=>jump(entry.tracks[$('route').value].trigger)
  $('override').onclick=()=>{
    if(manual)return jump(cursor)
    manual=true;max=7200;$('position').max=max;playing=false;start()
  }
  window.onblur=()=>{clear();playing=false;paint()}
  window.addEventListener('keydown',event=>{
    const bit=controls[event.code]
    if(!manual||!bit)return
    event.preventDefault()
    held.add(bit);if(!event.repeat)edge|=bit
  })
  window.addEventListener('keyup',e=>held.delete(controls[e.code]))
  for(const button of $('pad').querySelectorAll('button')){
    button.onpointerdown=e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId)
      const k=Number(button.dataset.key)
      touch.set(e.pointerId,k);edge|=k
    }
    for(const k of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(k,e=>touch.delete(e.pointerId))
  }
  jump();requestAnimationFrame(once)
}
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>逐光 · 同局回放</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0d1b22;color:#f3f7ef;font-family:system-ui,"Microsoft YaHei",sans-serif;font-size:15px}
main{width:min(1450px,96%);margin:0 auto;padding:24px 0}header,.tools,nav,.foot,.bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header,.bar,.foot{justify-content:space-between}
h1{font-size:26px;letter-spacing:.05em;margin:0}h1 em{font-size:13px;font-weight:500;color:#9eb5b9;font-style:normal;letter-spacing:0;margin-left:12px}
section{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}
article{min-width:0}.bar{font-size:17px;font-weight:600;margin-bottom:8px}.bar span{font-weight:500;font-size:15px}
canvas{display:block;border-radius:12px;width:100%;aspect-ratio:16/9}
button,select{background:#1b333f;color:inherit;border:1px solid #36525d;padding:9px 14px;font:inherit;border-radius:8px;cursor:pointer;min-height:42px}
button:hover,button:focus-visible{background:#2c4753}button:disabled{opacity:.45;cursor:default}
#play{background:#89f2c5;color:#0d342d;min-width:92px;font-weight:700}#override{border-color:#8ccfb5;color:#9bf4c9}
label{color:#b7c7cc}select{color:#f1f9f6}
.foot{color:#afd0d2;margin-top:6px;font-size:14px}.foot b{color:#ffe295}
input{accent-color:#91f0c5;width:100%;margin:12px 0;cursor:pointer}
#frame{margin-left:auto;font-variant-numeric:tabular-nums;color:#bacfd4}
#hint{color:#d5e9e9;border-left:3px solid #75dca9;padding-left:12px;line-height:1.8;margin:18px 0}
#pad{margin-top:14px;touch-action:none;user-select:none}#pad button{font-size:18px;min-width:54px}
[data-state=won]{color:#98f3bb}[data-state=lost]{color:#ffa896}footer{color:#a4b8c0;font-size:13px;line-height:1.6}
@media(max-width:790px){main{padding-top:10px}section{grid-template-columns:1fr;gap:10px;margin:10px 0}h1{font-size:19px}.tools,nav,.bar{gap:5px}.bar,.bar span,.foot,body{font-size:13px}button,select{min-height:36px;padding:6px 8px}#hint{margin:10px 0}#frame{margin-left:0}}
</style>
<main><header><h1>逐光 · 同局回放<em>困难折返　目标 7</em></h1><div class="tools"><label>场景 <select id="case"></select></label><label>对照 <select id="route"></select></label></div></header>
<section>
<article><div class="bar">原走法<span id="leftstate"></span></div><canvas id="left" width="960" height="540"></canvas><div class="foot"><b id="leftkey"></b><span id="leftstats"></span></div></article>
<article><div class="bar"><b id="righttitle"></b><span id="rightstate"></span></div><canvas id="right" width="960" height="540"></canvas><div class="foot"><b id="rightkey"></b><span id="rightstats"></span></div></article>
</section>
<nav><button id="play">播放</button><button id="step">下一帧</button><button id="reset">回开头</button>
<select id="rate" aria-label="播放速度"><option value="1">原速</option><option value=".5">半速</option><option value=".25">四分之一速</option></select><button id="override">接手右局</button><span id="frame"></span></nav>
<input aria-label="播放位置" type="range" min="0" id="position">
<nav><button id="hurt">原局首次掉心前</button><button id="death">原局失利前</button><button id="moment">对照干预点</button></nav>
<div id="pad" hidden><button data-key="1">←</button> <button data-key="2">→</button> <button data-key="4">↑</button> <button data-key="8">↓</button> <button data-key="16">闪避</button></div>
<p id="hint"></p>
<footer>离线合成演练 · 每秒 60 个逻辑步。8 个失利配置对应 2 条不同原轨迹，换景不会改变追逐规则。两局共用开局，按键不同会改变后续场面。接手后不保存操作。</footer></main>
<script>${createScene.toString()}
(${watch.toString()})(${JSON.stringify(cases)})
</script></html>`
const path=file('replay.html')
if(process.argv.includes('--record'))await writeFile(path,html,{flag:'wx'})
else assert.equal(await readFile(path,'utf8'),html)
console.log('离线对照',cases.length,'组',Buffer.byteLength(html),'字节')
