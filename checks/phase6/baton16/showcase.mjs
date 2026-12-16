// The builder embeds only the three verified game files and the same input codec.
const $=s=>document.querySelector(s)
const games=JSON.parse($('#cases').textContent)
const ctx=$('#screen').getContext('2d',{alpha:false})
const kit=batonKit()
const panel=$('#panel')
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const branches=[...document.querySelectorAll('[data-pick]')]
const names=['left','right','up','down','action']
const inputs=Array.from({length:32},(_,mask)=>Object.fromEntries(names.map((k,i)=>[k,!!(mask&(1<<i))])))
const flat=tape=>tape.flatMap(([m,n])=>Array(n).fill(m))
let selected=0,movie,handle,elapsed=0,last=0,frameUrl=null
function stamp(t){
  $('#progress').style.transform='scaleX('+Math.min(1,t)+')'
}
function pause(){
  cancelAnimationFrame(handle)
  handle=null
  $('#toggle').textContent='▶'
  $('#toggle').setAttribute('aria-label','继续回放')
}
function help(t,done=false){
  $('#outcome').textContent=t
  $('#outcome').toggleAttribute('data-has-result',done)
}
function fail(){
  pause()
  $('#problem').hidden=false
  $('#label').textContent='回放未完成'
  $('#take').disabled=true
  help('载入失败，请重新选择游戏。')
}
function advance(motion,limit){
  while(motion.step<limit){
    motion.scene.step(1/60,inputs[motion.keys[motion.step]])
    motion.step++
  }
}
function draw(){
  movie.scene.draw(ctx)
  stamp(movie.step/movie.keys.length)
}
function result(){
  const g=games[selected],s=movie.scene.snapshot()
  if(movie.choice==null){
    if(JSON.stringify(s)!==JSON.stringify(g.start))return fail()
    $('#label').textContent='接力点'
    return
  }
  const [name,,line,expect]=g.choices[movie.choice]
  if(!Object.keys(expect).every(key=>s[key]===expect[key]))return fail()
  $('#label').textContent=name
  help(line,true)
}
function tick(time){
  if(!movie||panel.open||document.hidden){pause();return}
  elapsed+=Math.max(0,Math.min(120,time-last));last=time
  const limit=Math.min(movie.keys.length,Math.floor(elapsed*60/1000))
  if(limit>movie.step){advance(movie,limit);draw()}
  if(movie.step===movie.keys.length){
    result()
    if(!$('#problem').hidden)return
    if(movie.choice!=null){pause();$('#toggle').setAttribute('aria-label','再看一次');return}
    if(elapsed-movie.keys.length*1000/60>=1320){start(null);return}
  }
  handle=requestAnimationFrame(tick)
}
function resume(){
  if(!movie||!$('#problem').hidden)return
  cancelAnimationFrame(handle)
  last=performance.now()
  $('#toggle').textContent='Ⅱ'
  $('#toggle').setAttribute('aria-label','暂停回放')
  handle=requestAnimationFrame(tick)
}
function start(choice,still=false){
  pause();elapsed=0
  const g=games[selected]
  if(!g.loaded)return
  const opening=choice==null
  let scene,keys
  if(opening){
    scene=g.create({...g.config})
    keys=flat(g.point.runs)
    const first=Math.max(0,keys.length-232)
    if(first)advance({scene,keys,step:0},first)
    keys=keys.slice(first)
    help(g.note)
    $('#label').textContent='实机回放'
  }else{
    scene=kit.open(g.create,g.config,g.point).scene
    keys=flat(g.choices[choice][1])
    help('从同一个接力点演示，结果按本局实际操作计算。')
    $('#label').textContent=g.choices[choice][0]
  }
  branches.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===choice)))
  movie={scene,keys,step:0,choice}
  if(still){
    advance(movie,keys.length)
    elapsed=keys.length*1000/60
    result()
  }
  draw()
  if(!still)resume()
}
function select(i){
  const g=games[i]
  if(!g.loaded)return
  selected=i
  $('#problem').hidden=true
  $('#take').disabled=false
  for(const game of games)game.btn.setAttribute('aria-pressed',String(game===g))
  $('#context').textContent=g.group+'　/　'+g.title
  const title=g.titleLine.match(/^(.+?[，。])(.+)$/)
  const first=document.createElement('span')
  first.textContent=title[1]
  $('#question').replaceChildren(first,title[2])
  $('#detail').textContent=g.detail
  $('#screen').setAttribute('aria-label',g.title+'实机回放')
  branches.forEach((b,k)=>b.querySelector('span').textContent=g.choices[k][0])
  start(null,reduce)
}
async function install(g,i){
  const data=id=>JSON.parse(g.html.split('id="zc-'+id+'">')[1].split('<'+'/script>')[0])
  const src=g.html.match(/import \{createScene\} from "(data:text\/javascript;base64,[a-zA-Z0-9+/=]+)"/)[1]
  g.config=data('config');g.point=data('baton')
  g.create=(await import(src)).createScene
  const r=kit.open(g.create,g.config,g.point)
  if(!r)throw Error('Invalid scene')
  g.start=structuredClone(r.s)
  const image=g.btn.querySelector('canvas'),face=image.getContext('2d')
  face.scale(image.width/960,image.height/540)
  r.scene.draw(face)
  g.btn.onclick=()=>select(i)
  g.btn.disabled=false
  g.loaded=true
}
for(const [i,g]of games.entries()){
  const b=g.btn=document.createElement('button')
  b.innerHTML='<canvas width="384" height="216" aria-hidden="true"></canvas><span><b></b><small></small></span><em></em>'
  b.querySelector('b').textContent=g.title
  b.querySelector('small').textContent=g.group
  b.querySelector('em').textContent='0'+(i+1)
  b.disabled=true
  $('#list').append(b)
}
for(const [i,b]of branches.entries())b.onclick=()=>start(i,reduce)
$('#toggle').onclick=()=>{
  if(!movie)return
  if(handle)pause()
  else if(movie.keys.length===movie.step)start(movie.choice)
  else resume()
}
$('#rewind').onclick=()=>start(null,true)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function url(g){return URL.createObjectURL(new Blob([g.html],{type:'text/html;charset=utf-8'}))}
$('#save').onclick=()=>{
  const g=games[selected],a=document.createElement('a')
  a.href=url(g);a.download=g.file;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#take').onclick=()=>{
  const g=games[selected]
  if(!g.loaded)return
  start(null,true)
  $('#panel-name').textContent=g.title
  $('#panel-tip').textContent=g.note
  const child=document.createElement('iframe')
  child.title=g.title+' · 接手游戏与改版'
  child.setAttribute('sandbox','allow-scripts allow-downloads')
  child.allow='fullscreen'
  frameUrl=url(g);child.src=frameUrl
  $('#frame').replaceChildren(child)
  panel.showModal()
}
$('#back').onclick=()=>panel.close()
panel.addEventListener('close',()=>{
  $('#frame').replaceChildren()
  if(frameUrl)URL.revokeObjectURL(frameUrl)
  frameUrl=null
})
try{
  await Promise.all(games.map(install))
  select(0)
}catch(e){console.error(e);fail()}
