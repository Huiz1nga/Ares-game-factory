// 本地看片和试选。没有联网、登录或历史存储。
;(()=>{
  'use strict'
  const $=q=>document.querySelector(q),video=$('video'),canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false})
  const names=['left','right','up','down','action'],keyMap={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,Space:16}
  const decode=m=>Object.fromEntries(names.map((k,i)=>[k,!!(m&1<<i)]))
  const expand=runs=>runs.flatMap(([m,n])=>Array(n).fill(m))
  const pointers=new Map(),down=new Set()
  let elapsed=0,shown=0,current,keys,scene,mode='watch',playing=false,timer,prev,debt=0,buffer=[],last=0,auto,step=0
  function clear(){
    pointers.clear();down.clear();buffer=[];last=0
    for(const b of document.querySelectorAll('[data-bit]'))b.classList.remove('held')
  }
  function pause(){playing=false;cancelAnimationFrame(timer);debt=0;clear();$('#clock').textContent='继续计时'}
  // 用相同时间轴标出两路的真实输入。决策后共用的操作仍按各自的真实时间播放。
  function compare(){
    const root=$('#keys'),start=current.clip.handoff.tick,paths=[keys.slice(start),expand(current.otherRuns)]
    const labels={1:'←',2:'→',4:'↑',8:'↓',5:'↖',9:'↙',16:current.clip.button,18:'→跳'}
    const end=Math.min(...paths.map(p=>p.length))
    const first=paths[0].findIndex((m,k)=>k<end&&paths[1][k]!==m)
    root.replaceChildren()
    for(const [j,tape] of paths.entries()){
      const row=document.createElement('div'),name=document.createElement('b')
      name.textContent=j?'换招':'原片'
      row.append(name)
      row.dataset.side=j?'other':'main'
      for(let k=0;k<tape.length;){
        const m=tape[k]
        let to=k+1
        while(to<tape.length&&tape[to]===m&&to!==first)to++
        const changed=first>=k&&first<to
        const long=to-k>=30
        if(m||changed||(!k&&long)){
          const el=document.createElement('kbd')
          const release=!m&&changed&&k>0&&tape[k-1]===16
          el.textContent=release?'松手':(m?labels[m]:'等')+((long||(!m&&changed))?' '+((to-k)/60).toFixed(2)+'s':'')
          el.dataset.at=start+k+1
          el.dataset.end=start+to
          if(changed){el.className=j?'omit':'hit';el.dataset.tick=start+first+1}
          row.append(el)
        }
        k=to
      }
      if(tape.length<paths[0].length)row.append('结束')
      root.append(row)
    }
  }
  function mark(){
    for(const row of document.querySelectorAll('#keys div')){
      const selected=row.dataset.side===mode
      $('#'+row.dataset.side).setAttribute('aria-pressed',String(selected))
      row.classList.toggle('active',selected)
      for(const node of row.querySelectorAll('kbd')){
        node.classList.toggle('past',selected&&elapsed>=Number(node.dataset.at))
        node.classList.toggle('now',selected&&elapsed>=Number(node.dataset.at)&&elapsed<=Number(node.dataset.end))
      }
    }
  }
  function draw(){
    scene.draw(ctx)
    const s=scene.snapshot()
    const reserve=s.energy??s.stamina
    $('[data-bit="16"]').textContent=s.phase==='run'?'跳跃':s.action||'确认'
    $('#state').textContent=s.score+' / '+s.target+' 分'+(reserve===undefined?'':(s.energy===undefined?' · 体力 ':' · 脚力 ')+reserve)
    $('#hint').textContent=s.hint
    canvas.dataset.tick=elapsed
    canvas.dataset.status=s.status
    $('#clock').disabled=s.status!=='playing'
    canvas.dataset.score=s.score
    if(auto)mark()
    const m=shown
    for(const b of document.querySelectorAll('[data-bit]'))b.classList.toggle('held',!!(m&Number(b.dataset.bit)))
  }
  function tick(t){
    if(!playing)return
    debt+=Math.max(0,Math.min(100,t-prev));prev=t
    while(debt>=1000/60){
      debt-=1000/60
      const m=auto?auto[step++]:buffer.length?buffer.shift():last
      shown=m;scene.step(1/60,decode(m));elapsed++
      if(scene.snapshot().status!=='playing'||(auto&&step===auto.length)){
        pause()
        if(auto)$('#note').textContent=mode==='main'?current.clip.result:mode==='late'?current.reprise.result:current.clip.alternative
        else $('#note').textContent='本局结束。可以从选择点再来。'
        if(current.reprise&&mode==='other')$('#redoes').hidden=false
        canvas.dataset.done='yes'
        $('#carry').hidden=!(auto&&scene.snapshot().status==='playing')
        break
      }
    }
    draw()
    if(playing)timer=requestAnimationFrame(tick)
  }
  function go(){
    if(playing)return
    playing=true;$('#clock').textContent='暂停';prev=performance.now()
    timer=requestAnimationFrame(tick)
  }
  function press(){
    if(mode!=='live'||!scene||scene.snapshot().status!=='playing')return
    let m=0
    for(const bit of [...down,...pointers.values()])m|=bit
    if(m!==last){last=m;buffer.push(m)}
    if(m)go()
  }
  function enter(action){
    pause();$('#carry').hidden=true
    const {clip:c,timeline:t}=current
    const retry=(action==='redo'||action==='late')&&current.reprise
    $('#redoes').hidden=!retry;$('#keys').hidden=Boolean(retry)
    const chain=retry?expand(retry.runs):keys
    const pos=retry?retry.start:action==='reset'?0:action==='now'?t.firstTick+2*Math.min(c.frames-1,Math.max(0,Math.floor(video.currentTime*30+.00001))):c.handoff.tick
    video.pause();video.hidden=true;canvas.hidden=false;elapsed=pos;shown=0
    scene=rescueGames[c.engine](c.config)
    for(let i=0;i<pos;i++)scene.step(1/60,decode(chain[i]))
    mode=action==='main'||action==='other'||action==='late'?action:'live'
    canvas.dataset.mode=mode;canvas.dataset.done='no'
    $('#now').disabled=true
    $('.pad').hidden=mode!=='live'
    $('#clock').hidden=mode!=='live'
    auto=mode==='late'?chain.slice(pos):mode==='main'?keys.slice(pos,t.lastTick):mode==='other'?expand(current.otherRuns):null
    step=0
    $('#note').textContent=retry?(auto?'青豆重跑 · 第二跳稍晚一点。':retry.prompt):auto?'实机重放 · '+(mode==='main'?c.main:c.other):action==='try'?c.prompt:action==='now'?'已定位到刚才画面，首次操作开始计时。':'从第一步开始，自由试玩。'
    mark();draw()
    if(retry)canvas.scrollIntoView({block:'nearest',behavior:'instant'})
    if(auto)go()
  }
  function watch(){
    pause();$('#redoes').hidden=true;$('#keys').hidden=false;mode='watch';scene=null;auto=null;$('#carry').hidden=true;mark()
    video.hidden=false;canvas.hidden=true;$('.pad').hidden=true;$('#clock').hidden=true
    $('#now').disabled=false
    video.currentTime=0
    $('#state').textContent=current.clip.duration.toFixed(1)+' 秒'
    $('#hint').textContent='选择点在 '+current.clip.handoff.seconds.toFixed(2)+' 秒'
    $('#note').textContent=current.clip.prompt
  }
  function select(i){
    const next=rescueClips[i]
    if(!next)return
    current=next;keys=expand(next.timeline.runs)
    const c=next.clip
    $('.pad').classList.toggle('travel',c.engine==='quest')
    video.pause();video.poster=c.poster;video.src=c.video
    if(location.hash!=='#'+c.id)history.replaceState(null,'','#'+c.id)
    $('#no').textContent='#'+c.id.slice(-2)
    $('#author').textContent=next.author
    $('#type').textContent=c.name+' · '+(c.note.includes('手选')?'手选改编':c.tag)
    for(const name of ['caption','challenge','main','other'])$('#'+name).textContent=c[name]
    $('#recipe').href='./recipes/'+c.id+'.json'
    $('[data-bit="16"]').textContent=c.button
    Array.from($('nav').children).forEach((el,k)=>el.setAttribute('aria-current',String(k===i)))
    compare();watch()
  }
  rescueClips.forEach(({clip:c},i)=>{
    const b=document.createElement('button'),img=document.createElement('img'),label=document.createElement('span')
    img.src=c.poster;img.alt=''
    label.textContent=c.id.slice(-2)+'  '+c.topic
    b.append(img,label);b.onclick=()=>{select(i);window.scrollTo(0,0)}
    $('nav').append(b)
  })
  window.addEventListener('hashchange',()=>select(rescueClips.findIndex(({clip})=>clip.id===location.hash.slice(1))))
  for(const action of ['try','now','reset','main','other','late','redo'])$('#'+action).onclick=()=>enter(action)
  $('#carry').onclick=()=>{
    if(!auto||playing||scene.snapshot().status!=='playing')return
    auto=null;shown=0;mode='live';canvas.dataset.mode=mode;canvas.dataset.done='no'
    $('#carry').hidden=true;$('.pad').hidden=false;$('#clock').hidden=false
    $('#note').textContent='接着刚才的结果玩，首次操作开始计时。'
    mark();draw()
  }
  $('#clock').onclick=()=>{
    if(mode!=='live'||scene.snapshot().status!=='playing')return
    if(playing)pause();else go()
  }
  $('#back').onclick=()=>{watch();video.play().catch(()=>{})}
  for(const b of document.querySelectorAll('[data-bit]')){
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,Number(b.dataset.bit));press()}
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{if(pointers.delete(e.pointerId))press()}
    b.oncontextmenu=e=>e.preventDefault()
  }
  window.addEventListener('keydown',e=>{
    if(mode!=='live'||!keyMap[e.code]||e.ctrlKey||e.altKey||e.metaKey)return
    e.preventDefault();if(!e.repeat){down.add(keyMap[e.code]);press()}
  })
  window.addEventListener('keyup',e=>{if(down.delete(keyMap[e.code]))press()})
  window.addEventListener('blur',()=>{if(mode==='live')pause()})
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&mode==='live')pause()
    if(document.hidden)video.pause()
  })
  const start=rescueClips.findIndex(({clip})=>clip.id===location.hash.slice(1))
  select(Math.max(0,start))
})()
