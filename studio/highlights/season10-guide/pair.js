// 直接打开 index.html 也能用。按原片播放头重演生产组件，不合成视频。
;(()=>{
  'use strict'
  const $=s=>document.querySelector(s),video=$('video'),canvas=$('canvas'),bar=$('#progress')
  const ctx=canvas.getContext('2d'),masks=Array.from({length:32},(_,m)=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)}))
  let row,v,game,keys,tick,epoch=0,schedule=0
  function redraw(){
    if(!row||!v)return
    const frame=Math.max(0,Math.min(+bar.max,Math.floor(video.currentTime*30+.0001)))
    const t=row.firstTick+2*frame
    if(!game||t<tick){game=rescueGames[v.config.engine](v.config);tick=0}
    while(tick<t&&game.snapshot().status==='playing')game.step(1/60,masks[keys[tick++]])
    game.draw(ctx)
    const state=game.snapshot()
    canvas.dataset.tick=tick
    canvas.dataset.status=state.status
    canvas.dataset.score=state.score
    canvas.dataset.key=v.key
    $('#change').textContent=v.note+(state.status==='lost'?' · 已出局':'')
    bar.value=frame
    $('#clock').textContent=(frame/30).toFixed(2)+' s'
  }
  function drawLoop(){
    redraw()
    if(!video.paused&&!video.ended)schedule=requestAnimationFrame(drawLoop)
  }
  function stop(){cancelAnimationFrame(schedule);$('#play').textContent='一起播'}
  video.addEventListener('play',()=>{stop();$('#play').textContent='暂停';drawLoop()})
  video.addEventListener('pause',stop)
  video.addEventListener('seeked',redraw)
  video.addEventListener('ended',()=>{stop();redraw()})
  function jump(s){
    video.pause()
    if(video.readyState<1)return
    if(Math.abs(video.currentTime-s)>.0001)video.currentTime=s
    redraw()
  }
  function select(item){
    v=item;game=null;video.pause()
    $('#status').textContent=''
    $('#effect').textContent=item.effect
    $('#moment').textContent='同样的按键 · '+((v.tick-row.firstTick)/60).toFixed(2)+' 秒'
    $('#tip').textContent='轮到你了　'+item.tip
    for(const b of document.querySelectorAll('#picks button'))b.setAttribute('aria-pressed',String(b.dataset.key===item.key))
    history.replaceState(null,'','#'+v.key)
    if(video.readyState)jump(v.seek)
  }
  function open(i,n=0){
    const token=++epoch
    video.pause();game=null
    row=guideData[(i+guideData.length)%guideData.length]
    const original=rescueClips.find(x=>x.clip.id===row.id)
    keys=original.timeline.runs.flatMap(([m,t])=>Array(t).fill(m))
    bar.max=(row.lastTick-row.firstTick)/2
    $('nav [aria-current="true"]')?.removeAttribute('aria-current')
    $('nav [data-id="'+row.id+'"]').setAttribute('aria-current','true')
    $('#subject').textContent='#'+row.id.slice(5)+'　'+row.subject+'　/　'+original.author
    $('#caption').textContent=row.caption
    $('#original').textContent=row.subject+' · 编辑部实机'
    $('#return').href='../season10/index.html#'+row.id
    $('#picks').replaceChildren(...row.variants.map(item=>{
      const b=document.createElement('button'),label=document.createElement('b')
      label.textContent=item.label;b.dataset.key=item.key
      b.append(label,item.action);b.onclick=()=>select(item)
      return b
    }))
    video.poster=row.poster
    video.onloadedmetadata=()=>{if(epoch===token)jump(v.seek)}
    video.src=row.video
    video.load()
    select(row.variants[n])
  }
  $('#prev').onclick=()=>open(guideData.indexOf(row)-1)
  $('#next').onclick=()=>open(guideData.indexOf(row)+1)
  $('#play').onclick=async()=>{
    if(!video.paused){video.pause();return}
    if(video.ended||video.currentTime>=video.duration-.04||Math.abs(video.currentTime-v.seek)<.0001)video.currentTime=0
    try{await video.play()}catch{$('#status').textContent='请检查本地第十季原片。'}
  }
  $('#seek').onclick=()=>jump(v.seek)
  bar.oninput=()=>jump((+bar.value+.5)/30)
  function save(name,body,type){
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type}))
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  $('#recipe').onclick=()=>{
    save(v.key+'.json',JSON.stringify(v.recipe,null,2),'application/json')
    $('#status').textContent='在工作台点「导入配方」，就能改这版。'
  }
  $('#save').onclick=async()=>{
    const item=v,compressed=archives[row.id]
    $('#save').disabled=true
    try{
      const bytes=Uint8Array.from(atob(compressed),c=>c.charCodeAt(0))
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      const html=(await new Response(stream).text()).replace('__ZC_EMBED_CONFIG__',JSON.stringify(item.config))
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(html))
      const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
      if(hex!==item.sha256)throw Error('文件不一致')
      save(item.filename,html,'text/html')
      if(v===item)$('#status').textContent='打开这份 HTML 可以试玩、改版、再下载。'
    }catch{if(v===item)$('#status').textContent='无法校验文件。请存配方，导入工作台后导出可改分享版。'}
    finally{$('#save').disabled=false}
  }
  for(const [i,c] of guideData.entries()){
    const b=document.createElement('button'),img=document.createElement('img')
    b.dataset.id=c.id;img.src=c.poster;img.alt=''
    b.append(img,c.id.slice(5)+'　'+c.subject)
    b.onclick=()=>{open(i);window.scrollTo(0,0)}
    $('nav').append(b)
  }
  function route(){
    const key=location.hash.slice(1),i=guideData.findIndex(r=>r.id===key||r.variants.some(x=>x.key===key))
    open(Math.max(0,i),i>=0&&guideData[i].variants[1].key===key?1:0)
  }
  window.onhashchange=route
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()})
  route()
})()
