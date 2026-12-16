// Only this function and the data for the selected game travel with a download.
// All preview frames are painted by disposable copies. Closing never advances the author's run.
export function mountPreview({root,fork,turn,enter,pause,config,restore}){
  const button=document.createElement('button')
  button.type='button';button.dataset.split='open'
  button.textContent=turn.here?'这一步怎么选？':restore?'新局试两招':'试两种走法'
  button.className='zc-split-trigger'
  button.setAttribute('aria-haspopup','dialog')
  const box=document.createElement('dialog')
  box.className='zc-split'
  box.setAttribute('aria-label','同一局面的两种选择')
  box.innerHTML='<header><span data-kicker></span><button type="button" data-close aria-label="关闭，保留原局">✕</button></header>'+
    '<h2></h2><div class="zc-split-view"><canvas width="960" height="540" aria-label="选择前的实机画面"></canvas>'+
    '<div class="zc-finish" hidden></div></div><div class="zc-split-meter"><i></i></div>'+
    '<div class="zc-split-status" role="status"></div><div class="zc-picks"></div>'+
    '<div class="zc-split-end"><button type="button" data-again>回到选择前</button><button type="button" data-enter></button></div>'+
    '<p>两次用同一局，只改一段按法。预演不计入你的进度。</p>'
  const $=q=>box.querySelector(q)
  const paint=$('canvas'),foot=$('.zc-split-status'),grid=$('.zc-finish'),meter=$('.zc-split-meter i')
  let ctx=null
  const ready=window.matchMedia('(prefers-reduced-motion: reduce)')
  let playing=-1,request=0,loaded=-1,disposed=false
  const seen=new Set(),renders=[],rows=[]
  const activeName=i=>turn.labels[i]
  const outcomes=[]
  const answer=i=>outcomes[i]||turn.extra?.choices[i]?.result||turn.impact.summary[i]
  // Only after seeing an ending may the viewer learn what confirming it would do.
  // Confirm on the discarded preview alone. Keep the visible frame at the choice.
  function explainConfirmation(i,scene){
    if(!config.challenge||config.engine!=='story'||config.pattern!=='sweep')return
    const s=scene.snapshot()
    if(!s.ending||s.status!=='playing'||s.score!==s.target-1||s.options?.[s.selectionPosition]?.label!=='收下结局')return
    const end=fork.roll(scene,[[0,38],[16,4],[0,45]]).snapshot()
    if(!end.goal||end.status==='playing')return
    const first=end.history[0]?.actor,last=end.history.at(-1)?.actor
    const lead=end.people[first]
    if(end.goal.baseStatus==='won'){
      outcomes[i]=end.goal.complete?'收下结局会送达，接力挑战也完成。':first===last&&lead?
        '收下会送达，但首尾都是'+lead+'，接力未完成。':'收下会送达，但伙伴的心不够，接力未完成。'
    }else if(end.goal.baseStatus==='lost'&&s.stock.oil<0)outcomes[i]='灯油不够，收下会停船。还可以改口。'
  }
  const atCut=()=>{const scene=turn.at();scene.draw(ctx);return scene}
  const power=[turn.tape[1],turn.tape[2]].map(fork.unpack)
  const selected=turn.kind==='example'
  $('[data-kicker]').textContent=selected?'造场出品　/　'+turn.extra.title:turn.here?'接力点　/　同场对照':restore?'本局开头　/　另开预演':'本局实机　/　两种走法'
  $('h2').textContent=turn.question
  $('[data-enter]').textContent=turn.here?'从这一步亲自玩':turn.point?'从示例处亲自玩':'从头亲自玩'
  function stop(){
    cancelAnimationFrame(request);request=0;playing=-1
  }
  function showSplit(both=false){
    paint.hidden=both;grid.hidden=!both
    box.classList.toggle('zc-paired',both)
    if(both){
      grid.replaceChildren()
      for(let i=0;i<2;i++){
        const card=document.createElement('section'),b=document.createElement('b'),small=document.createElement('span')
        b.textContent=(i?'B  ':'A  ')+activeName(i)
        small.textContent=answer(i)
        card.append(renders[i],b,small);grid.append(card)
      }
    }
  }
  function update(i){
    loaded=i
    for(const [k,r] of rows.entries()){
      r.setAttribute('aria-pressed',String(i===k))
      r.dataset.seen=String(seen.has(k))
      r.querySelector('i').textContent=playing===k?'…':seen.has(k)?'↻':'↗'
    }
    $('[data-again]').disabled=i===-1
  }
  function reset(){
    stop();showSplit()
    paint.setAttribute('aria-label','选择前的实机画面')
    atCut();meter.style.width='0%'
    foot.textContent='选一种，看看接下来会发生什么。'
    update(-1)
  }
  function play(i){
    if(disposed||!box.open||i!==0&&i!==1)return
    stop()
    playing=i
    showSplit()
    const scene=atCut(),frames=power[i],total=frames.length
    paint.setAttribute('aria-label',activeName(i)+' · 实机回放')
    update(i)
    const render=()=>scene.draw(ctx)
    let n=0,prev,dt=0
    function show(now){
      if(disposed||playing!==i||!box.open)return
      dt+=prev==null?0:Math.max(0,Math.min(135,now-prev))*.06
      prev=now
      const next=ready.matches?total:Math.min(total,Math.floor(dt))
      for(;n<next;n++)scene.step(1/60,fork.frame(frames[n]))
      render()
      meter.style.width=(n/total*100)+'%'
      const changing=n>=turn.d.from&&n<turn.d.end
      const mark=(i?'B':'A')+'　'+activeName(i)
      const text=mark+(changing?'　·　换这一手':'　·　实机预演')
      if(foot.textContent!==text)foot.textContent=text
      if(n<total){request=requestAnimationFrame(show);return}
      stop()
      // A change to the drawn scene must never be replaced by a stale caption.
      const live=fork.marks(config,scene.snapshot())
      const agreed=turn.impact.changed.every(k=>(live[k]??(k==='结果'?'进行中':null))===turn.impact.values[i][k])
      if(!agreed){foot.textContent='这次没能复现同一结果，请回到原局自己试。';return}
      const shot=document.createElement('canvas')
      shot.width=960;shot.height=540;shot.setAttribute('aria-label',mark+'的实际结果')
      shot.getContext('2d').drawImage(paint,0,0)
      renders[i]=shot;seen.add(i)
      explainConfirmation(i,scene)
      foot.textContent=answer(i)
      update(i)
      if(seen.size===2){
        showSplit(true)
        foot.textContent='同一时刻的两个结果。点任一选项，可再看一次。'
      }
    }
    request=requestAnimationFrame(show)
  }
  for(let i=0;i<2;i++){
    const r=document.createElement('button')
    r.type='button';r.dataset.pick=String(i)
    r.innerHTML='<span>'+(i?'B':'A')+'</span><b></b><i aria-hidden="true">↗</i>'
    r.querySelector('b').textContent=turn.labels[i]
    r.onclick=()=>play(i)
    $('.zc-picks').append(r);rows.push(r)
  }
  function open(preselect){
    if(disposed)return
    pause()
    if(!box.open){
      if(!box.isConnected)root.append(box)
      paint.width=960;paint.height=540
      ctx=paint.getContext('2d',{alpha:false})
      box.showModal()
    }
    box.scrollTop=0
    seen.clear()
    reset()
    rows[0].focus({preventScroll:true})
    if(preselect===0||preselect===1)play(preselect)
  }
  button.onclick=()=>open()
  $('[data-close]').onclick=()=>box.close()
  // Leave only the live game on the page. A long session may open many replays.
  function release(){
    if(box.open)return
    stop()
    paint.width=0;paint.height=0;ctx=null
    for(const preview of renders)if(preview){preview.width=0;preview.height=0}
    renders.length=0;seen.clear();grid.replaceChildren()
    box.remove()
  }
  box.onclose=release
  $('[data-again]').onclick=()=>{seen.clear();reset()}
  $('[data-enter]').onclick=()=>{
    stop();box.close()
    enter(turn)
  }
  const controls=root.querySelector('.zc-baton-tools')
  controls.prepend(button)
  return {open,destroy(){disposed=true;if(box.open)box.close();release();button.remove()}}
}
