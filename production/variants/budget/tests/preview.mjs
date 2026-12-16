import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {raw,kinds} from './run.mjs'
import {createGestures as normalTap} from '../../../../studio/forge/gestures/index.mjs'
import {createGestures as dispatchTap} from '../../../../studio/forge/extra-controls/index.mjs'
const src=p=>readFile(new URL(p,import.meta.url),'utf8')
const runtime=(await src('../../../../studio/forge/runtime.mjs')).replace(/^export /gm,'')
const css=await src('../../../../studio/forge/player.css')
const budget=(await src('../index.mjs')).replace(/^export /gm,'')
const records=JSON.parse(await src('../evidence/tapes.json'))
const games=kinds.map(k=>k+':'+raw[k].toString()).join(',\n')
function start(){
  const $=id=>document.getElementById(id)
  const all=Array.from({length:32},(_,m)=>Object.fromEntries(['left','right','up','down','action'].map((k,i)=>[k,!!(m&1<<i)])))
  let engine='workshop',view='play',player,pair,frame=0,end=0,raf=0,last=0,fraction=0
  const scene=()=>wrapBudget(games[engine])
  function settings(){
    const c={...records[engine].c}
    for(const key of ['feel','difficulty','world','target','seed'])c[key]=$('options').elements[key].value
    c.seed=Number(c.seed);c.target=Number(c.target)
    if($('challenge').checked)c.challenge='budget'
    return c
  }
  function pause(){if(raf)cancelAnimationFrame(raf);raf=0;$('go').textContent=frame>=end?'重新播放':'播放'}
  function track(row){
    const g=scene()({...records[engine].c,challenge:'budget'})
    const keys=row.tape.flatMap(([m,n])=>Array(n).fill(m))
    return {g,keys,n:0}
  }
  function paint(at){
    frame=Math.max(0,Math.min(end,at))
    for(const [i,r] of pair.entries()){
      if(r.n>frame){r.g.reset();r.n=0}
      while(r.n<Math.min(frame,r.keys.length))r.g.step(1/60,all[r.keys[r.n++]])
      const s=r.g.snapshot(),b=s.budget
      r.g.draw($('screen'+i).getContext('2d'))
      const action=all[r.keys.slice(Math.max(0,r.n-12),r.n).reverse().find(Boolean)||0]
      const glyph=['←','→','↑','↓','确认'].filter((_,j)=>Object.values(action)[j]).join(' ')
      const label=s.status==='playing'?glyph||'等待':b.baseStatus==='won'?'原局完成':'原局失败'
      $('stats'+i).textContent=label+' · '+s.score+'/'+s.target+' 分'
      $('ledger'+i).textContent='已花 '+b.spent+'/'+b.limit+' 格 · '+(b.over?'超 '+b.over+' 格':s.status==='won'?'达标':'余 '+b.left+' 格')
      $('ledger'+i).dataset.state=b.over?'over':'ok'
      $('cost'+i).textContent=b.last?'上笔 '+b.last.label+' −'+b.last.cost:'尚未支出'
    }
    $('time').textContent=(frame/60).toFixed(1)+' / '+(end/60).toFixed(1)+' 秒'
    $('range').value=frame
    if(frame===end)pause()
  }
  function animate(now){
    fraction+=Math.min(150,Math.max(0,now-last))*.06
    last=now
    const advance=Math.floor(fraction);fraction-=advance
    if(advance)paint(frame+advance)
    if(frame<end)raf=requestAnimationFrame(animate)
  }
  function mount(){
    pause()
    player?.destroy();player=null
    const replay=view==='replay',c=replay?records[engine].c:settings()
    const rule=budgetFor(c)
    $('mode').textContent=replay?'双路回放':c.challenge?'预算挑战':'普通模式'
    $('limit').textContent=rule.limit+' 格'
    $('name').textContent=rule.title
    $('price').textContent=rule.description
    $('tip').textContent=rule.tip
    $('gamePanel').hidden=replay;$('pairPanel').hidden=!replay
    for(const b of document.querySelectorAll('[data-engine]'))b.setAttribute('aria-pressed',b.dataset.engine===engine)
    for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view)
    if(replay){
      const {original,save}=records[engine]
      pair=[track(original),track(save)]
      end=Math.max(original.tick,save.tick);$('range').max=end
      paint(original.firstOver?.tick??end)
      pause()
    }else{
      player=mountPlayer($('player'),scene(),c,engine==='dispatch'?dispatchTap:normalTap)
      $('ordinary').hidden=!!c.challenge
    }
  }
  function resetOptions(){
    if(!$('options').reportValidity())return false
    return true
  }
  for(const b of document.querySelectorAll('[data-engine]'))b.onclick=()=>{
    if(view==='play'&&!resetOptions())return
    engine=b.dataset.engine;mount()
  }
  for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{
    if(b.dataset.view===view||b.dataset.view==='play'&&!resetOptions())return
    view=b.dataset.view;mount()
  }
  $('options').onsubmit=e=>{e.preventDefault();mount()}
  $('go').onclick=()=>{
    if(raf){pause();return}
    if(frame>=end)paint(0)
    $('go').textContent='暂停';last=performance.now();fraction=0
    raf=requestAnimationFrame(animate)
  }
  $('zero').onclick=()=>{pause();paint(0);$('go').textContent='播放'}
  $('costly').onclick=()=>{pause();paint(records[engine].original.firstOver?.tick??end);pause()}
  $('end').onclick=()=>{pause();paint(end)}
  $('range').oninput=e=>{pause();paint(+e.target.value);pause()}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  mount()
}
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>行动预算 · 试玩与回放</title><style>${css}
*{box-sizing:border-box}body{margin:0;background:#071b26;color:#eef8f6;font:15px/1.55 system-ui,"Microsoft YaHei",sans-serif}
main{max-width:1190px;margin:auto;padding:18px}header,nav,.line,#options{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
header,.line{justify-content:space-between}h1{font-size:25px;margin:0}h2{font-size:19px;margin:0;display:flex;align-items:center;gap:12px}
#mode{font-size:14px;color:#afcbc8}#limit{color:#faca87}#options :is(button,select,input),nav button,.controls button{font:inherit;background:#132f3c;color:inherit;border:1px solid #365665;padding:6px 13px;border-radius:9px;cursor:pointer}
nav button[aria-pressed=true],#options button,#go{background:#91efd0;color:#0c302e;font-weight:700}
#rules{border-left:3px solid #faca87;padding-left:14px;margin:15px 0}p{margin:2px 0}
#tip{color:#99ebcb}#gamePanel{max-width:960px;margin:auto}#ordinary{color:#ffdc96}
#player .zc-goal{color:#ffda90;font-weight:700;background:#163849;padding:7px 12px;border-radius:9px;margin-top:7px}
#player .zc-goal[data-met]{color:#95efc7}#options{margin-top:12px;align-items:end}
#options label{display:grid;font-size:13px;color:#c4dce9;gap:3px}#options label:first-child{display:flex;align-items:center;align-self:center}
#options input[type=number]{width:84px}#options input[type=checkbox]{width:18px;height:18px;accent-color:#91efd0}
#panes{display:grid;grid-template-columns:1fr 1fr;gap:15px}article{min-width:0}
#panes canvas{width:100%;height:auto;display:block;border-radius:10px;margin:5px 0}
#panes b{font-size:17px}#panes span,small{color:#b5cbd3}#panes [data-state=ok]{color:#9bfcd3}
#panes [data-state=over]{color:#ffaba6}#range{min-width:140px;flex:1;accent-color:#96efd4}.controls{margin:14px 0 7px}
small{display:block;margin-top:9px}
@media(max-width:730px){main{padding:9px}body{font-size:13px}h1{font-size:21px}h2{font-size:17px}header,nav,#options{gap:5px}header nav{width:100%}nav button,.controls button,#options :is(select,input,button){padding:6px 9px}#rules{margin:11px 0;padding-left:9px}#panes{grid-template-columns:1fr;gap:12px}#panes b{font-size:15px}.zcpad{gap:5px}.zcpad button{min-width:38px}.zcpad button[data-key=action]{margin-left:0}}
</style></head><body><main>
<header><h1>行动预算</h1><nav><button data-engine="workshop">果汁工坊</button><button data-engine="settle">城镇营造</button><button data-engine="dispatch">双料装箱</button></nav>
<nav><button data-view="play">自己玩</button><button data-view="replay">双路回放</button></nav></header>
<section id="rules"><h2><span id="name"></span><span id="limit"></span><span id="mode"></span></h2><p id="price"></p><p id="tip"></p></section>
<section id="gamePanel">
<p id="ordinary" hidden>普通模式不计预算，上方规则仅供预览。</p><div id="player"></div>
<form id="options">
<label><input id="challenge" type="checkbox" checked>预算挑战</label>
<label>原目标<select name="target"><option>3</option><option selected>5</option><option>7</option></select></label>
<label>难度<select name="difficulty"><option value="normal">普通</option><option value="easy">简单</option><option value="hard">困难</option></select></label>
<label>手感<select name="feel"><option value="flow">平顺</option><option value="snap">灵敏</option><option value="weight">厚重</option></select></label>
<label>地域<select name="world"><option value="ink">水墨</option><option value="dusk">沙海</option><option value="alpine">雪岭</option><option value="neon">夜城</option></select></label>
<label>种子<input type="number" name="seed" min="1" max="9999" value="42" required></label><button type="submit">按设置开局</button></form>
<small>挑战需在预算内完成原目标。只计实际执行的动作，超支后仍能完成原局，重开会清账。切换玩法、回放或按设置开局会重置当前进度。</small></section>
<section id="pairPanel" hidden><div id="panes">
${[0,1].map(i=>'<article><div class="line"><b>'+(i?'省预算走法':'普通走法')+'</b><span id="stats'+i+'"></span></div><canvas width="960" height="540" id="screen'+i+'"></canvas><div class="line"><b id="ledger'+i+'"></b><span id="cost'+i+'"></span></div></article>').join('')}
</div><nav class="controls"><button id="zero">回到开头</button><button id="go">播放</button><button id="costly">首次超支</button><button id="end">看结算</button><input type="range" id="range" aria-label="同步时间轴" min="0"><span id="time"></span></nav>
<small>同一开局，两种实际按键记录。两边均展示挑战账本供比较。先完成的一边会停在终局。样例固定为水墨、普通、平顺、目标 5、种子 42。每秒 60 个逻辑步。</small>
</section></main><script>
${runtime}
${budget}
const normalTap=${normalTap.toString()}
const dispatchTap=${dispatchTap.toString()}
const games={${games}}
const records=${JSON.stringify(records)}
;${'('+start.toString()+')'}()
</script></body></html>`
const path=new URL('../evidence/play.html',import.meta.url)
if(process.argv.includes('--record'))await writeFile(path,html,{flag:'wx'})
else assert.equal(await src('../evidence/play.html'),html)
console.log('试玩与双路回放',Buffer.byteLength(html),'bytes')
