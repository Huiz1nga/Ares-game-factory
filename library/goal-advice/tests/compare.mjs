// 复用真实场景和录制按键，离线打开。两侧可以在相同工序暂停，也可从头按正常时钟播放。
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {create,keys,dt,engines} from './routes.mjs'

const url=path=>new URL(path,import.meta.url)
const proof=JSON.parse(await readFile(url('proof.json'),'utf8'))
for(const [path,digest] of Object.entries(proof.source)){
  assert.equal(createHash('sha256').update(await readFile(url(path))).digest('hex'),digest,path)
}
const sources=[]
for(const name of engines){
  const {createScene}=await import('../../../production/forge/'+name+'/index.mjs')
  sources.push(name+':'+createScene.toString())
}
const goals=(await readFile(url('../../../production/goals/index.mjs'),'utf8')).replace(/^export /gm,'')
const buttons=Array.from({length:32},(_,m)=>Object.fromEntries(keys.map((k,i)=>[k,!!(m&(1<<i))])))
const moments={
  'workshop.sweep':['首笔发货',s=>s.score===1],
  'workshop.switch':['第二位顾客成交',s=>s.score===2],
  'workshop.pulse':['第二单交付',s=>s.score===2],
  'deck.sweep':['第一盏灯亮起',s=>s.score===1],
  'deck.switch':['第一次选新牌后',s=>s.additions+s.swaps===1],
  'deck.pulse':['第一盏灯亮起',s=>s.score===1],
  'idle.sweep':['第二层建成',s=>s.score===2],
  'idle.switch':['第二颗成交',s=>s.sold===2],
  'idle.pulse':['第二次爆发',s=>s.bursts===2],
  'quest.switch':['第二站抵达',s=>s.score===2],
  'story.sweep':['看完最后一封回信',s=>s.score===s.target]
}
const examples=[]
for(const [id,row] of Object.entries(proof.example)){
  const [label,condition]=moments[id]
  for(const route of [row.base,row.extra]){
    const game=create(row.c,true)
    let t=0
    for(const [k,n] of route.tape)for(let i=0;i<n;i++){
      game.step(dt,buttons[k]);t++
      if(!route.stop&&condition(game.snapshot()))route.stop=t
    }
    assert.ok(route.stop>0)
    assert.equal(t,route.tick)
    assert.equal(createHash('sha256').update(JSON.stringify(game.snapshot())).digest('hex'),route.digest)
  }
  examples.push({...row,label})
}
function mount(rows,scenes,wrap){
  const el=id=>document.getElementById(id)
  const type={workshop:'工坊',deck:'组牌',idle:'放置',quest:'小队',story:'送信'}
  const keys=['left','right','up','down','action']
  const names=['←','→','↑','↓','确认']
  const input=Array.from({length:32},(_,m)=>Object.fromEntries(keys.map((k,i)=>[k,!!(m&(1<<i))])))
  const choose=el('choice')
  rows.forEach(({c,title},i)=>choose.add(new Option(type[c.engine]+' · '+title,i)))
  let current,tracks,mode='choice',playing=false,last=0,dt=0,frame=0,duration=0
  function lane(side){
    const meta=current[side],factory=scenes[current.c.engine]
    const base=side==='base'?factory(current.c):null
    const judge=wrap(factory)({...current.c,challenge:'decision'})
    const keys=meta.tape.flatMap(([k,n])=>Array(n).fill(k))
    return {side,keys,meta,judge,base,n:0,ctx:el(side+'pic').getContext('2d')}
  }
  function advance(track,until){
    const stop=Math.min(until,track.keys.length)
    while(track.n<stop){
      const key=input[track.keys[track.n++]]
      track.judge.step(1/60,key)
      track.base?.step(1/60,key)
    }
  }
  function render(track){
    const {side,base,judge,n,keys,ctx}=track
    const game=base||judge
    game.draw(ctx)
    const shown=game.snapshot(),read=judge.snapshot(),goal=read.goal
    const score=el(side+'score')
    score.textContent=shown.score+'/'+shown.target+(shown.status==='won'?(base?' · 普通完成':' · 进阶完成'):'')
    score.dataset.status=shown.status
    el(side+'progress').textContent=(base?'若选进阶　':'进阶进度　')+goal.progress
    el(side+'progress').dataset.done=String(goal.complete)
    const lastKey=keys.slice(Math.max(0,n-25),n).reverse().find(Boolean)
    const display=shown.status==='playing'?lastKey?names.filter((_,i)=>lastKey&(1<<i)).join(' '):'等待':'结束'
    el(side+'time').textContent=(n/60).toFixed(1)+' 秒 · '+display
  }
  function paint(){
    tracks.forEach(render)
    el('caption').textContent=mode==='choice'?'对齐到「'+current.label+'」，两边用时可以不同。':
      frame>=duration?'两边都完成了原目标。普通走法没有满足进阶条件。':'两边从同一开局出发，按各自的操作记录播放。'
    el('play').textContent=playing?'暂停':mode==='choice'||frame>=duration?'从头播放':'继续播放'
    el('range').value=mode==='choice'?0:frame
    el('range').disabled=mode==='choice'
  }
  function seek(kind,value=0){
    playing=false;mode=kind
    tracks=[lane('base'),lane('extra')]
    duration=Math.max(...tracks.map(t=>t.keys.length))
    el('range').max=duration
    frame=kind==='end'?duration:value
    for(const t of tracks)advance(t,kind==='choice'?t.meta.stop:frame)
    paint()
  }
  function select(index){
    choose.value=index;current=rows[index]
    for(const id of ['base','extra','tip','example'])el(id).textContent=current.advice[id]
    seek('choice')
  }
  function loop(now){
    if(playing){
      dt+=Math.min(100,Math.max(0,now-last))*.06
      if(dt>=1){
        frame=Math.min(duration,frame+Math.floor(dt));dt-=Math.floor(dt)
        tracks.forEach(q=>advance(q,frame))
        if(frame>=duration)playing=false
        paint()
      }
    }
    last=now;requestAnimationFrame(loop)
  }
  choose.onchange=()=>select(Number(choose.value))
  el('prev').onclick=()=>select((+choose.value+rows.length-1)%rows.length)
  el('next').onclick=()=>select((+choose.value+1)%rows.length)
  el('play').onclick=()=>{
    if(mode==='choice'||frame>=duration)seek('time')
    playing=!playing;dt=0;last=performance.now();paint()
  }
  el('stop').onclick=()=>seek('choice')
  el('end').onclick=()=>seek('end')
  el('range').oninput=e=>seek('time',Number(e.target.value))
  document.addEventListener('visibilitychange',()=>{if(document.hidden){playing=false;paint()}})
  select(0);requestAnimationFrame(loop)
}
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline'">
<title>普通与进阶 · 同局对照</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101d26;color:#edf7f7;font:15px/1.6 system-ui,"Microsoft YaHei",sans-serif}
main{max-width:1440px;width:95%;margin:auto;padding:20px 0}header,nav,.bar,.row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
header,.bar{justify-content:space-between}h1{font-size:24px;margin:0}small{font-size:14px;font-weight:500;color:#a7bec8}
button,select{font:inherit;color:#f2f5fa;background:#1d3342;padding:8px 14px;border-radius:9px;border:1px solid #436072;cursor:pointer}
button:hover,button:focus-visible{background:#345464}#play{background:#9ef7ce;color:#083125;font-weight:700}
section{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0 12px}article{min-width:0}
.bar{font-size:17px;font-weight:700;color:#e9f0f6}article+article .bar{color:#81efb9}
p{margin:4px 0 10px}canvas{display:block;width:100%;height:auto;border-radius:11px;background:#213338}
.row{margin:7px 0;justify-content:space-between;gap:3px}.progress{font-size:15px;color:#ffcb8c;font-weight:600}
.progress[data-done=true]{color:#82f8bf}
#range{flex:1;min-width:100px;accent-color:#98eabc}
#caption{font-size:14px;color:#b1c7cf;margin:6px 0 15px}
aside{border-left:3px solid #87e4c4;padding-left:14px}aside b{color:#87e4c4;margin-right:14px}aside p{margin:4px 0}
footer{font-size:13px;color:#a1b6bf;margin-top:16px}
@media(max-width:800px){section{grid-template-columns:1fr;gap:6px;margin:9px 0}main{padding:10px 0}body,.progress,small{font-size:13px}.bar{font-size:15px}h1{font-size:20px}button,select{padding:6px 9px}p{margin:3px 0}.row{margin:4px 0}nav{gap:5px}}
</style></head><body><main>
<header><h1>同一局，多一个目标 <small>普通与进阶</small></h1>
<nav><button id="prev" aria-label="上一组">←</button><select id="choice" aria-label="选择目标"></select><button id="next" aria-label="下一组">→</button></nav></header>
<section>
<article><div class="bar">普通玩法<span id="basescore"></span></div>
<p id="base"></p><canvas width="960" height="540" id="basepic"></canvas>
<div class="row"><span class="progress" id="baseprogress"></span><small id="basetime"></small></div></article>
<article><div class="bar">进阶目标<span id="extrascore"></span></div>
<p id="extra"></p><canvas width="960" height="540" id="extrapic"></canvas>
<div class="row"><span class="progress" id="extraprogress"></span><small id="extratime"></small></div></article>
</section>
<nav><button id="play">从头播放</button><button id="stop">看关键一步</button><button id="end">看结算</button><input type="range" id="range" min="0" aria-label="两局共同时间轴"></nav>
<p id="caption"></p>
<aside><p><b>第一步</b><span id="tip"></span></p><p><b>取舍</b><span id="example"></span></p></aside>
<footer>本地合成演练 · 11 组真实按键记录 · 普通难度、平顺手感、目标 5。普通栏的进阶进度仅供比较，不影响普通通关。每秒 60 个逻辑步。</footer>
</main>
<script>
${goals}
const games={${sources.join(',\n')}}
;${'('+mount.toString()+')'}(${JSON.stringify(examples)},games,wrapGoal)
</script></body></html>`
const path=url('../compare.html')
if(process.argv.includes('--record'))await writeFile(path,html,{flag:'wx'})
else assert.equal(await readFile(path,'utf8'),html)
console.log(examples.length,'组离线对照',Buffer.byteLength(html),'字节')
