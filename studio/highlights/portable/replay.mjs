// One disposable preview per mounted player. No audio, live points or
// achievement events are generated while watching or scrubbing.
export function mountReplay({root,player,begin,send,reel,received,explain,marks,c,offset=0,compare}){
  const origin=document.createElement('button')
  origin.type='button';origin.dataset.take='cut';origin.textContent='剪刚才几秒'
  origin.setAttribute('aria-haspopup','dialog')
  const tools=root.querySelector('.zc-baton-tools')
  tools.insertBefore(origin,tools.querySelector('[data-baton=pin]'))
  const bar=document.createElement('section')
  bar.className='zc-take-strip'
  bar.innerHTML='<div><b></b><small></small></div><button type="button" data-take="watch" aria-haspopup="dialog"></button>'
  const stripLabel=bar.querySelector('b'),stripNote=bar.querySelector('small'),watch=bar.querySelector('button')
  const tally=document.createElement('div')
  tally.className='zc-rival';tally.hidden=true
  tally.setAttribute('role','status')
  const box=document.createElement('dialog')
  box.className='zc-take'
  box.setAttribute('aria-label','游戏片段与接手')
  box.innerHTML='<div class="zc-take-top"><span></span><button type="button" aria-label="关闭回放，保留游戏进度" data-take="close">✕</button></div>'+
    '<h2></h2><div class="zc-take-film"><canvas width="960" height="540" aria-label="独立操作回放"></canvas></div><div class="zc-take-meta">'+
    '<output data-take="keys"></output><output data-take="points"></output></div>'+
    '<div class="zc-take-controls"><button type="button" data-take="play"></button><input type="range" aria-label="片段进度" value="0" min="0" step="1"><time></time></div>'+
    '<div data-take="spots" hidden class="zc-spots" aria-label="跳到按键之前"></div>'+
    '<div data-take="events" class="zc-take-events"></div>'+
    '<label class="zc-trim" hidden>接手点<input aria-label="朋友从第几秒接手" type="range" step="1"><span></span></label>'+
    '<div data-take="summary"></div>'+
    '<div class="zc-take-bottom"><p></p><div class="zc-join-actions"><button type="button" hidden data-take="here"></button><button type="button" data-take="go"></button></div></div><div role="status"></div>'
  const $=s=>box.querySelector(s),button=k=>$('[data-take='+k+']')
  const line=$('input'),play=button('play'),go=button('go')
  const here=button('here'),spots=button('spots')
  const clock=t=>(t/60).toFixed(2)
  const controls=mask=>['←','→','↑','↓','行动'].filter((_,i)=>mask&(1<<i)).join(' ')||'松开'
  const trim=$('.zc-trim'),start=trim.querySelector('input'),chosenStart=trim.querySelector('span')
  let ctx=null
  const keys=button('keys'),points=button('points'),stamp=$('time'),events=button('events'),note=$('[role=status]')
  const seconds=n=>n>0&&n<3?(n/60).toFixed(2):(n/60).toFixed(1)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let clip,cursor,book,watching=false,tick=0,raf=0,previous=0,carry=0,busy=false,active=false
  function describe(item){
    const a=item.before,b=item.after
    const n=a.score+' / '+a.target
    const title=b.status==='won'?'冲线前，换你来试':b.status==='lost'?'这一步，你能救回来吗？':
      a.score!==b.score?'从 '+a.score+' 到 '+b.score+'，你会怎么走？':'同一局，换种走法'
    let extra
    try{extra=explain?.(c,a,b)}catch{}
    if(!extra&&c.engine==='traverse'&&a.score===b.score&&Number.isFinite(b.fuel)&&b.status==='playing'){
      const oil=x=>Math.ceil(x.fuel)
      return {title:'下一盏灯还没点亮',detail:'灯油 '+oil(a)+' → '+oil(b)+'，进度仍是 '+b.score+'/'+b.target}
    }
    return {title:extra?.headline||title,detail:extra?.detail||('起点 '+n+'　→　片尾 '+b.score+' / '+b.target)}
  }
  if(received){
    stripLabel.textContent='原片 · '+describe(received).title
    stripNote.textContent=offset?'已选片中 '+clock(offset)+' 秒 · 按下才开始':'拖到片中接手，也可以从头试'
    watch.textContent='▶ 看 '+seconds(received.count)+' 秒操作'
    root.querySelector('.zcplay').before(bar)
    root.querySelector('.zcplay').after(tally)
  }
  function race(s,ticks){
    if(!received||!tally.hidden)return
    const early=ticks<received.count-offset
    // An early finish must be compared with that same instant in the
    // reference. Do not compare a half-run with a later original victory.
    const original=early?received.cursor().seek(offset+ticks).snapshot():received.after
    const outcome=x=>x.status==='won'?'完成':x.status==='lost'?'结束':''
    // Surface the same rule-level differences on both sides even when the
    // score is tied. Keep these narrow enough for phones.
    let fields=[],statsOf=()=>({})
    if(marks&&!['workshop','traverse','survive'].includes(c.engine))try{
      const a=marks(c,s),b=marks(c,original)
      fields=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>k!=='结果'&&k!=='进度')
        .sort((l,r)=>Number(a[l]===b[l])-Number(a[r]===b[r])).slice(0,2)
      statsOf=x=>x===s?a:b
    }catch{}
    const show=x=>{
      const stats=[x.score+'/'+x.target]
      if(c.engine==='workshop')stats.push(x.coins+' 币','库存 '+x.goods)
      if(c.engine==='traverse')stats.push('灯油 '+Math.ceil(x.fuel))
      if(c.engine==='survive')stats.push(x.hp+' 心',x.shield?'有盾':'无盾')
      for(const field of fields)stats.push(field+' '+(statsOf(x)[field]??'—'))
      if(outcome(x))stats.push(outcome(x))
      return stats.join(' · ')
    }
    const label='同一刻出发 · '+(offset?'片中 '+clock(offset)+' 秒起 · ':'')+clock(ticks)+' 秒后'+(early?' · 提前收局':'')
    const a=document.createElement('b'),b=document.createElement('span'),d=document.createElement('span')
    a.textContent=label;b.textContent='你　'+show(s);d.textContent='原片　'+show(original)
    const tryAgain=document.createElement('button')
    tryAgain.type='button';tryAgain.dataset.take='retry';tryAgain.textContent=offset?'重试这一刻':'从片头再试';tryAgain.onclick=()=>reel(offset)
    tally.replaceChildren(a,b,d,tryAgain)
    let detail
    try{detail=compare?.(c,original,s)}catch{}
    if(detail?.detail){
      const why=document.createElement('small')
      why.textContent=detail.detail
      tally.append(why)
    }
    tally.hidden=false
    stripLabel.textContent=detail?.headline||(show(s)===show(original)?'显示的结果相同，换一招试试？':'这次走出了不同的结果')
    stripNote.textContent='你 '+show(s)+'  /  原片 '+show(original)
  }
  function stop(){
    cancelAnimationFrame(raf);raf=0;previous=0;carry=0
    play.textContent=tick===clip?.count?'重看':tick?'继续':'播放'
  }
  function draw(t){
    tick=t
    const scene=cursor.seek(tick)
    ctx??=$('canvas').getContext('2d',{alpha:false})
    scene.draw(ctx)
    const mask=tick?clip.mask(tick-1):0
    keys.textContent=tick?controls(mask):'接手点'
    const s=scene.snapshot()
    points.textContent=s.score+' / '+s.target
    stamp.textContent=(watching?clock(tick):seconds(tick))+' / '+(watching?clock(clip.count):seconds(clip.count))+' s'
    line.value=String(tick)
    line.setAttribute('aria-valuetext',(watching?clock(tick):seconds(tick))+' 秒')
    if(watching){
      const valid=tick>0&&tick<=clip.last&&s.status==='playing'&&s.score<s.target
      here.disabled=!valid
      here.textContent=valid?'从 '+clock(tick)+' 秒接手':tick?'已到片尾':'拖动选时刻'
      for(const b of spots.children)b.setAttribute('aria-pressed',String(+b.dataset.at===tick))
    }
    box.dataset.replay=tick===clip.count?'ended':tick?'progress':'start'
  }
  function animate(now){
    if(previous)carry+=Math.min(120,now-previous)*.06
    previous=now
    const steps=Math.floor(carry)
    if(steps){
      carry-=steps
      draw(Math.min(clip.count,tick+steps))
    }
    if(tick>=clip.count){stop();return}
    raf=requestAnimationFrame(animate)
  }
  function resume(){
    if(raf)return
    if(tick===clip.count)draw(0)
    play.textContent='暂停'
    raf=requestAnimationFrame(animate)
  }
  function select(item,preview=true){
    stop();clip=item;cursor=item.cursor()
    line.max=item.count
    trim.hidden=true
    here.hidden=!watching||item.last<1
    spots.replaceChildren()
    if(watching){
      for(const edge of item.actions){
        const b=document.createElement('button')
        b.type='button';b.dataset.at=edge.at
        b.textContent=clock(edge.at)+'s · '+controls(edge.mask)+'前'
        b.setAttribute('aria-label','定位到 '+clock(edge.at)+' 秒，按 '+controls(edge.mask)+' 前')
        b.onclick=()=>{stop();draw(edge.at);stop()}
        spots.append(b)
      }
    }
    spots.hidden=!spots.childElementCount
    if(!watching){
      const a=item.file.at,t=a+item.count,[lo,hi]=book.boundaries(t)
      trim.hidden=lo>=hi
      start.min=String(lo);start.max=String(hi);start.value=String(a)
      chosenStart.textContent=seconds(a)+' 秒'
      start.setAttribute('aria-valuetext',seconds(a)+' 秒')
    }
    const desc=describe(item)
    $('.zc-take-top span').textContent=(watching?'收到的操作':'我的操作')+'　/　游戏时间 '+seconds(item.file.at)+' – '+seconds(item.file.at+item.count)+' 秒'
    $('h2').textContent='片尾 · '+desc.title
    button('summary').textContent=desc.detail.replace(/[，。； ]+$/u,'')+'。回放不计入进度。'
    $('p').textContent=watching?(item.last>0?'拖进度条或点按键时间，换一手再比。接手会替换当前局。':'这段很短，可以从片头接手。'):
      book.floor?'从团队实录接手。只播放你接手后的动作，附上官方开局供朋友复现。':
      '仅附开局到片尾的方向与行动，供朋友还原起点。不会带出后面的操作。'
    go.textContent=watching?'从片头接手':'导出这段和游戏 ↓'
    for(const b of events.querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.end===item.file.at+item.count))
    note.textContent=''
    draw(0);stop()
    if(preview&&!reduced.matches)resume()
  }
  function open(incoming){
    if(box.open)return
    player.pause()
    watching=incoming
    events.replaceChildren()
    if(!incoming){
      book=begin()
      if(!book)return
      const chosen=book.select()||book.select(book.latest)
      if(!chosen)return
      const ends=new Map([[book.latest,'最近操作']])
      if(book.n!==book.latest&&book.select(book.n))ends.set(book.n,'剪到当前')
      for(const m of book.marks.slice().reverse()){
        const end=m.until
        if(!ends.has(end)&&book.select(end))ends.set(end,m.label+' · '+seconds(m.t)+'s')
      }
      for(const [end,text] of ends){
        const b=document.createElement('button')
        b.type='button';b.textContent=text;b.dataset.end=end
        b.onclick=()=>{if(!busy){const v=book.select(end);if(v)select(v)}}
        events.append(b)
      }
      events.hidden=ends.size<2
      select(chosen)
    }else{events.hidden=true;select(received)}
    root.append(box)
    box.showModal();play.focus({preventScroll:true})
  }
  watch.onclick=()=>open(true)
  origin.onclick=()=>open(false)
  play.onclick=()=>raf?stop():resume()
  line.oninput=()=>{stop();draw(+line.value);stop()}
  start.oninput=()=>{
    if(!book||busy)return
    stop()
    const t=clip.file.at+clip.count
    chosenStart.textContent=seconds(+start.value)+' 秒'
    start.setAttribute('aria-valuetext',chosenStart.textContent)
    // Render at most one new prefix per display frame while dragging.
    if(!seeking)seeking=requestAnimationFrame(()=>{seeking=0;commit(t)})
  }
  let seeking=0
  function commit(t){
    if(!clip||watching||!book||busy)return
    if(t!==clip.file.at+clip.count||+start.value===clip.file.at)return
    const next=book.select(t,t-(+start.value))
    if(next)select(next,false)
  }
  start.onchange=()=>{if(clip)commit(clip.file.at+clip.count)}
  button('close').onclick=()=>box.close()
  const leave=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',leave)
  box.addEventListener('close',()=>{
    if(box.open)return
    cancelAnimationFrame(seeking);seeking=0
    stop();clip=cursor=book=null
    $('canvas').width=960;ctx=null
    box.remove()
  })
  here.onclick=()=>{
    if(!watching||!clip||here.disabled||tick<=0||tick>clip.last)return
    stop()
    const at=tick
    if(!reel(at))note.textContent='这一刻已结束。试试往前拖一点。'
  }
  go.onclick=async()=>{
    if(busy)return
    stop()
    if(watching){box.close();reel(0);return}
    commit(clip.file.at+clip.count)
    busy=true;go.disabled=true;start.disabled=true
    const selected=clip
    try{
      const sent=await send(selected.file)
      if(clip===selected)note.textContent=sent?'已生成单个 HTML。朋友打开就能看，也能玩。':'这次没有导出，请重新剪一段。'
    }catch{note.textContent='保存失败，请重试。'}
    finally{busy=false;go.disabled=false;start.disabled=false}
  }
  return {
    race,
    reset(){
      offset=0;tally.hidden=true
      if(received)stripLabel.textContent='原片 · '+describe(received).title
    },
    update(blocked,inPlay){
      origin.hidden=!!blocked||!send
      active=!!inPlay
      if(received&&tally.hidden){
        // Keep the strip mounted. It must not shift the touch controls mid-run.
        const at=offset?'从 '+clock(offset)+' 秒接手':'从片头接手'
        stripNote.textContent=active?at+' · 回看不会改动进度':offset?at+' · 按下才开始':'点开原片，拖到想接手的那一刻'
      }
    },
    destroy(){cancelAnimationFrame(seeking);stop();document.removeEventListener('visibilitychange',leave);if(box.open)box.close();box.remove();origin.remove();bar.remove();tally.remove()}
  }
}
