export function showChoices(episodes,invoke,initial){
  const $=id=>document.getElementById(id)
  const film=$('film'),cut=$('cut'),play=$('toggle'),freeze=$('freeze'),time=$('time')
  const buttons=document.querySelectorAll('[data-side]'),groups=[]
  const chapters={'clip-113':'别手滑','clip-111':'做取舍','clip-107':'拼手速','clip-105':'选搭档','clip-101':'逆转局',traverse:'出难题'}
  const tabs=document.querySelector('.tabs-list')
  for(let i=0;i<episodes.length;i+=3){
    const b=document.createElement('button')
    b.type='button';b.dataset.group=groups.length
    b.textContent=!i?'新上架':chapters[episodes[i].id]||'第'+(groups.length+1)+'组'
    groups.push(b)
  }
  tabs.replaceChildren(...groups)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const progress=document.querySelector('.timeline i'),marker=document.querySelector('.timeline b')
  let current=null,serial=0,request=0,atChoice=false,full=false,owned=null
  function change(label,on){
    play.dataset.running=String(on)
    play.title=label;play.setAttribute('aria-label',label)
  }
  const meter=t=>{
    const length=current.frames/30
    time.textContent=t.toFixed(1)+' / '+length.toFixed(1)+' s'
    progress.style.width=Math.min(100,100*t/length)+'%'
  }
  function stop(){
    cancelAnimationFrame(request);request=0;film.pause()
  }
  function pin(){
    stop();atChoice=true;full=false
    cut.hidden=false;film.hidden=true
    meter(current.time)
    change('从头重播',false)
    freeze.textContent=current.feature?'看完整片段':'重看这段'
  }
  function update(){
    if(atChoice||!current||film.paused)return
    if(!full&&film.currentTime>=current.time){pin();return}
    meter(film.currentTime)
    request=requestAnimationFrame(update)
  }
  function pause(){
    stop();change('继续播放',false)
  }
  async function watch(all=false,again=false){
    const n=serial
    atChoice=false;full=all;stop()
    if(again)film.currentTime=0
    freeze.textContent='停在选择前'
    try{
      await film.play()
      if(n!==serial||film.paused||atChoice)return
      change('暂停',true);cut.hidden=true;film.hidden=false
      update()
    }catch{if(n===serial&&film.paused)pin()}
  }
  function enter(key){
    if(!current)return
    pause()
    invoke(key,current)
  }
  function load(id){
    const row=episodes.find(x=>x.id===id)||episodes[0]
    serial++;stop()
    current=row
    document.documentElement.style.setProperty('--accent',row.tint)
    const g=episodes.indexOf(row)
    for(const [i,node] of groups.entries())node.setAttribute('aria-pressed',String(i===Math.floor(g/3)))
    $('list').replaceChildren()
    const section=Math.floor(g/3)*3
    for(const item of episodes.slice(section,section+3)){
      const tile=document.createElement('button')
      tile.className='tile';tile.dataset.case=item.id
      tile.setAttribute('aria-pressed',String(item.id===row.id))
      tile.setAttribute('aria-label',item.title+' · '+item.kind)
      tile.innerHTML='<img alt=""><div><strong></strong><small></small></div>'
      tile.querySelector('img').src=item.tile
      tile.querySelector('strong').textContent=item.title
      tile.querySelector('small').textContent=item.kind
      tile.onclick=()=>{
        load(item.id)
        if(innerWidth<=805)$('film').parentElement.scrollIntoView({block:'start',behavior:'instant'})
        $('list').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
      }
      $('list').append(tile)
    }
    $('counter').textContent=String(g+1).padStart(2,'0')+' / '+String(episodes.length).padStart(2,'0')
    $('category').textContent='造场出品　/　'+row.kind+(row.editor?'　·　编辑手选':'')
    $('question').textContent=row.question
    $('hint').textContent=row.setup
    $('task').textContent=row.task
    for(const [i,action] of buttons.entries()){
      action.querySelector('b').textContent=row.labels[i]
      action.title='试试'+row.labels[i]+'，可再看另一种结果'
    }
    cut.alt=row.title+' · 接手时刻';cut.src=row.poster
    film.setAttribute('aria-label',row.title+' · 团队实机')
    film.poster=row.poster
    if(owned)URL.revokeObjectURL(owned)
    owned=null
    if(row.payload){
      const bytes=Uint8Array.from(atob(row.payload),x=>x.charCodeAt(0))
      owned=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}))
    }
    film.src=owned||row.movie
    marker.style.left='clamp(7px,'+row.time*3000/row.frames+'%,calc(100% - 7px))'
    pin()
    if(!reduced.matches)watch()
  }
  for(const b of buttons)b.onclick=()=>enter(b.dataset.side)
  play.onclick=()=>atChoice?watch(false,true):film.paused?watch(full):pause()
  freeze.onclick=()=>atChoice?watch(!!current.feature,true):pin()
  film.onended=pin
  film.onerror=()=>{if(film.error)pin()}
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!atChoice)pause()})
  for(const [i,b] of groups.entries())b.onclick=()=>load(episodes[i*3].id)
  $('enter').onclick=()=>enter('play')
  $('desk').onclick=()=>enter('desk')
  $('save').onclick=async()=>{
    const b=$('save')
    b.disabled=true
    const old=serial
    try{await invoke('save',current);b.textContent='已生成，再存一份 ↓'}
    catch{b.textContent='生成失败，请重试'}
    finally{b.disabled=false;setTimeout(()=>{if(old===serial||!b.disabled)b.textContent='存挑战版 ↓'},2400)}
  }
  $('inbox').onclick=()=>enter('inbox')
  load(initial)
  document.querySelector('main').inert=false
}
