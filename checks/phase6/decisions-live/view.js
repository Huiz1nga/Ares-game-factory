const $=id=>document.getElementById(id)
const icons={
 deck:'M5 5h12v16H5z M9 2h11v15 M11 9l3 4-3 4-3-4z',
 tactics:'M3 3h18v18H3z M9 3v18 M15 3v18 M3 9h18 M3 15h18 M12 12h.05',
 story:'M2 4q5-2 10 1 5-3 10-1v16q-5-2-10 1-5-3-10-1z M12 5v16',
 drive:'M3 16v-5l3-6h12l3 6v5H3z M6 17v2 M18 17v2 M4 10h16 M7 13h1 M16 13h1',
 pulse:'M4 9v6 M8 4v16 M12 8v8 M16 2v20 M20 7v10',
 workshop:'M4 11v9h16v-9 M2 10l3-6h14l3 6q-3 4-7 0-3 4-6 0-4 4-7 0z M9 20v-5h5v5',
 jump:'M2 20h7 M15 13h7 M5 16Q5 4 17 4 M12 1l6 3-4 5',
 traverse:'M2 20l8-16 5 10 3-5 5 11z M7 10l3 2 3-2',
 dice:'M3 3h18v18H3z M8 8h.1M8 16h.1M16 16h.1M12 12h.1M16 8h.1',
 settings:'M3 7h5m4 0h9M3 17h9m4 0h5 M8 5h4v4H8zM12 15h4v4h-4z',
 play:'M7 4l12 8-12 8Z',pause:'M8 5v14M16 5v14',restart:'M4 4v6h6 M4 10a8 8 0 1 1 1 7',
 next:'M5 5l10 7-10 7z M19 5v14',end:'M4 6l7 6-7 6M11 6l7 6-7 6M21 5v14',
 fork:'M12 21v-7L5 6 M12 14l7-8M5 11V5h6M13 5h6v6',
 code:'M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18'
}
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'
for(const el of document.querySelectorAll('[data-i]'))el.outerHTML=icon(el.dataset.i)
const panels=['A','B'].map((letter,i)=>{
 const el=$('panel').content.firstElementChild.cloneNode(true)
 const find=s=>el.querySelector(s)
 find('.letter').textContent=letter
 const selector=find('select')
 selector.setAttribute('aria-label',letter+' 局的操作')
 selector.onchange=()=>{order[i]=Number(selector.value);begin(true)}
 const canvas=find('canvas')
 canvas.setAttribute('aria-label',letter+' 局实机画面')
 $('arena').append(el)
 return {selector,ctx:canvas.getContext('2d',{alpha:false}),cost:find('.sub'),label:find('strong'),detail:find('small'),mark:find('.view b'),keys:find('.keys')}
})
const initial={engine:'deck',pattern:'pulse',world:'ink',seed:262,feel:'flow',difficulty:'normal',target:5}
let cfg={...initial},plan,order=[0,1],games=[],tracks=[],seq=[],frame=0,active=false,prev=0,debt=0,objectURL=''
const labels=['左','右','上','下','动作']
const hint=m=>m?labels.filter((_,i)=>m&(1<<i)).join(' + '):'松开'
function stop(){
 active=false
 $('play').innerHTML=icon('play')+(frame===plan?.frames?'重播':'播放')
}
function freeze(message){
 stop()
 $('fault').hidden=false
 $('fault').textContent=message
 $('live').hidden=true
 $('state').textContent='本局暂不可验证'
}
function setup(){
 stop()
 $('seedValue').textContent=cfg.seed
 const data=describe(cfg)
 $('title').textContent=data.title
 $('limit').textContent=data.limit
 $('expect').textContent=data.expect
 order=[0,1]
 for(const item of document.querySelectorAll('nav button'))item.setAttribute('aria-pressed',String(item.dataset.branch===cfg.engine+'.'+cfg.pattern))
 try{
  plan=decisionScript(cfg,engines[cfg.engine])
  if(!plan)return freeze('当前开局没有产生可核对的差异。请换局或调整设置。')
  for(const panel of panels)panel.selector.replaceChildren(...data.actions.map((s,k)=>new Option(s,k)))
  $('live').hidden=false
  $('fault').hidden=true
  begin(!matchMedia('(prefers-reduced-motion: reduce)').matches)
 }catch(err){console.error(err);freeze('当前局面读取失败，未加载其他局面。')}
}
function begin(auto){
 stop()
 const d=describe(cfg)
 tracks=order.map((k,i)=>{
  panels[i].selector.value=k
  panels[i].cost.textContent=d.costs[k]
  return plan.tracks[k]
 })
 const same=order[0]===order[1]
 $('expect').textContent=same?'两边重复同一操作，检查相同输入能否得到相同结果。':d.expect
 seq=tracks.map(track=>track.inputs.flatMap(([n,m])=>Array(n).fill(m)))
 games=tracks.map(()=>engines[cfg.engine]({...plan.config}))
 if(JSON.stringify(games[0].snapshot())!==JSON.stringify(games[1].snapshot()))return freeze('两局开局状态不一致，已停止对照。')
 $('seek').max=plan.frames
 $('pin').style.left=(100*plan.split/plan.frames)+'%'
 $('pin').hidden=same
 $('branch').disabled=same
 frame=0
 render()
 if(auto)play()
}
function moveTo(t){
 const n=Math.min(plan.frames,Math.max(0,Math.round(t)))
 if(n<frame){
  for(const game of games)game.reset()
  frame=0
 }
 while(frame<n){
  for(let i=0;i<2;i++)games[i].step(1/plan.hz,buttons(seq[i][frame]))
  frame++
 }
 render()
}
function render(){
 const observed=games.map((game,i)=>{
  const {ctx,label,detail,mark,keys}=panels[i]
  ctx.save()
  try{game.draw(ctx)}finally{ctx.restore()}
  const view=reading(cfg,game.snapshot())
  label.textContent=view.label
  detail.textContent=view.detail
  mark.textContent=tracks[i].marks.filter(([when])=>when<=frame).at(-1)?.[1]||'准备'
  keys.textContent=frame===plan.frames?'结束':hint(seq[i][frame])
  return view.values
 })
 $('timer').textContent=(frame/60).toFixed(2)+' / '+(plan.frames/60).toFixed(2)+'s'
 $('seek').value=frame
 $('tick').disabled=frame>=plan.frames
 const same=order[0]===order[1],done=frame===plan.frames
 let status=same?'同动作校验':frame<=plan.split?'相同开局':'两种操作'
 let note=same?'两局使用完全相同的按键。':'进度条上的橙线标出第一次按键不同的时刻。'
 if(!active&&!done)stop()
 if(done){
  stop()
  const match=observed.every((s,i)=>JSON.stringify(s)===JSON.stringify(tracks[i].end))
  const outcome=compare(cfg,observed[order.indexOf(0)],observed[order.indexOf(1)])
  if(!match||(same&&JSON.stringify(games[0].snapshot())!==JSON.stringify(games[1].snapshot()))||(!same&&!outcome))return freeze('回放结果没有通过核对，未显示预计结论。')
  status=same?'两局一致':'差异已核对'
  note=same?'两边输入和完整结束状态一致。换一边的操作，再看结果。':order[0]===0?outcome:outcome.replace(/[AB]/g,x=>x==='A'?'B':'A')
 }
 $('state').textContent=status+' · '+frame+' 帧'
 if($('result').textContent!==note)$('result').textContent=note
}
function play(){
 if(active||!plan)return
 if(frame===plan.frames)moveTo(0)
 active=true
 debt=0
 prev=performance.now()
 $('play').innerHTML=icon('pause')+'暂停'
}
function advance(now){
 if(active){
  debt+=Math.min(100,Math.max(0,now-prev))*.06*Number($('rate').value)
  prev=now
  const n=Math.floor(debt)
  if(n){debt-=n;moveTo(frame+n)}
 }
 requestAnimationFrame(advance)
}
for(const id of branches){
 const [engine,pattern]=id.split('.')
 const item=document.createElement('button')
 item.dataset.branch=id
 item.innerHTML=icon(engine)+describe({...initial,engine,pattern}).name
 item.onclick=()=>{cfg={...cfg,engine,pattern};setup()}
 document.querySelector('nav').append(item)
}
$('play').onclick=()=>active?stop():play()
$('restart').onclick=()=>{stop();moveTo(0);play()}
$('seek').oninput=e=>{stop();moveTo(Number(e.target.value))}
$('tick').onclick=()=>{stop();moveTo(frame+1)}
$('branch').onclick=()=>{stop();moveTo(plan.split)}
$('end').onclick=()=>{stop();moveTo(plan.frames)}
$('shuffle').onclick=()=>{cfg.seed=1+(cfg.seed+Math.floor(Math.random()*9997))%9999;setup()}
$('settings').onclick=()=>{
 stop()
 for(const el of $('form').elements)if(el.name)el.value=cfg[el.name]
 $('options').showModal()
}
$('cancel').onclick=()=>$('options').close()
$('form').onsubmit=e=>{
 e.preventDefault()
 const values=Object.fromEntries(new FormData(e.currentTarget))
 cfg={...cfg,...values,seed:Number(values.seed),target:Number(values.target)}
 $('options').close();setup()
}
$('inspect').onclick=()=>{
 stop()
 const payload={...plan,split:order[0]===order[1]?null:plan.split,order:order.slice(),tracks}
 $('data').textContent=JSON.stringify({config:cfg,frame,split:payload.split,total:plan.frames,now:games.map(g=>reading(cfg,g.snapshot()).values),inputs:tracks.map(t=>t.inputs)},null,2)
 if(objectURL)URL.revokeObjectURL(objectURL)
 objectURL=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}))
 $('save').href=objectURL
 $('evidence').showModal()
}
$('close').onclick=()=>$('evidence').close()
document.addEventListener('keydown',e=>{
 if(e.target!==document.body||$('live').hidden||e.repeat)return
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(e.code==='ArrowRight')$('tick').click()
 if(e.code==='ArrowLeft'){stop();moveTo(frame-1)}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
setup()
requestAnimationFrame(advance)
