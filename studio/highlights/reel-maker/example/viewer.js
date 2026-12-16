// 同一个放映页适配所有目录。实际游玩使用工作台导出的 mountPlayer 和对应手势。
;(()=>{
  const $=id=>document.getElementById(id)
  const {components,items}=library
  const video=$('movie'),canvas=$('ghost'),stage=$('game'),rail=$('gallery')
  const keys=['left','right','up','down','action']
  const decode=m=>Object.fromEntries(keys.map((k,i)=>[k,!!(m&1<<i)]))
  const expand=runs=>runs.flatMap(([m,n])=>Array(n).fill(m))
  const number=n=>String(n).padStart(2,'0')
  let item,live,sequence=0,raf=0,current=0,poster=false,mode='video',recorded=[]
  function cancel(){
    sequence++;video.pause();cancelAnimationFrame(raf)
    canvas.dataset.done='no'
    for(const k of ['tick','status','score'])delete canvas.dataset[k]
    live?.destroy();live=null;recorded=[]
    stage.replaceChildren();stage.removeAttribute('data-tick')
    $('save').hidden=$('rec').hidden=true
  }
  function display(next){
    mode=next
    video.hidden=$('transport').hidden=mode!=='video'
    $('return').hidden=mode==='video'
    canvas.hidden=mode!=='other'
    stage.hidden=!(mode==='take'||mode==='record')
    $('here').disabled=mode!=='video'
  }
  function report(text){$('status').textContent=text}
  function progress(){
    $('here').textContent=poster?'从封面接手':'从当前帧接手'
    if(poster){
      current=item.media.options[0].frame
      $('seek').value=current
      $('clock').textContent='封面 · '+(current/30).toFixed(2)+' 秒'
      return
    }
    current=Math.min(item.cut.frames-1,Math.floor(video.currentTime*30+.00001))
    $('seek').value=current
    $('clock').textContent=(current/30).toFixed(2)+' / '+item.media.seconds.toFixed(2)+' 秒'
  }
  function watch(showPoster=false){
    cancel();display('video')
    poster=showPoster
    if(!poster)video.currentTime=.5/30
    progress()
    report('橙线是接手点。也可以暂停在你想改的那一帧。')
  }
  function select(i){
    if(!items[i])return
    cancel();item=items[i]
    const c=item.cut
    video.poster=item.media.poster;video.src=item.media.video
    $('title').textContent=item.title
    $('num').textContent=number(i+1)+' / '+number(items.length)
    $('caption').textContent=item.caption
    $('when').textContent='接手点 · '+(c.handoffFrame/30).toFixed(2)+' 秒'
    $('prompt').textContent='要是没按「'+item.button+'」呢？'
    $('other').textContent='看看少按一次的结果'
    $('help').textContent=item.help
    $('seek').max=c.frames-1
    const ratio=c.handoffFrame/(c.frames-1)
    $('mark').style.left='calc('+ratio*100+'% + '+(7-14*ratio)+'px)'
    $('recipe').href=item.recipeFile;$('film').href=item.media.video
    Array.from(rail.children).forEach((b,j)=>b.setAttribute('aria-current',String(i===j)))
    if(location.hash!=='#'+item.id)history.replaceState(null,'','#'+item.id)
    watch(true)
  }
  function play(){
    if(mode!=='video')return
    if(!video.paused)return video.pause()
    if(video.ended)video.currentTime=0
    video.play().catch(()=>{if(mode==='video')report('播放未启动，请确认 MP4 与页面在同一目录。')})
  }
  video.onplay=()=>{poster=false;progress();$('play').textContent='暂停'}
  video.onpause=()=>{$('play').textContent='播放'}
  video.ontimeupdate=video.onseeked=progress
  video.onclick=$('play').onclick=play
  $('seek').oninput=()=>{poster=false;video.pause();video.currentTime=(Number($('seek').value)+.5)/30;progress()}
  function recordStep(scene,token){
    const step=scene.step.bind(scene),reset=scene.reset.bind(scene)
    scene.step=(dt,pressed)=>{
      if(sequence===token&&scene.snapshot().status==='playing'&&recorded.length<3600){
        const mask=keys.reduce((a,k,i)=>a|(pressed?.[k]?1<<i:0),0)
        recorded.push(mask)
        if(recorded.length%6===0||recorded.length===1)$('rec').textContent='本局已录 '+recorded.length+' 步'+(recorded.length===3600?'，已到上限':'')
      }
      return step(dt,pressed)
    }
    scene.reset=()=>{recorded=[];$('rec').textContent='已重开，本局从第零步起录。';return reset()}
  }
  async function enter(next,frame=item.cut.handoffFrame){
    cancel();display(next)
    const token=sequence,r=item
    const tick=next==='record'?0:r.cut.frameTicks[frame]
    report('正在还原实机…')
    const [{createScene},{mountPlayer,createGestures}]=await Promise.all([import(components[r.scene]),import(components[r.player])])
    if(sequence!==token)return
    const s=createScene({...r.config}),stream=expand(r.timeline.runs)
    for(let j=0;j<tick;j++)s.step(1/60,decode(stream[j]))
    const initial=s.snapshot()
    if(initial.status!=='playing')throw Error('该帧无法接手')
    if(next==='other'){
      const alt=r.cut.alternate,inputs=expand(alt.runs)
      const ctx=canvas.getContext('2d',{alpha:false})
      const timeline=alt.frameTicks||r.cut.frameTicks.slice(frame)
      let f=-1,t=tick,start
      report('只去掉这次「'+r.button+'」，其余按键保留。')
      canvas.dataset.done='no'
      function draw(now){
        if(sequence!==token)return
        start??=now
        const aimFrame=Math.min(timeline.length-1,Math.floor((now-start)*.03))
        const target=Math.min(alt.tick,timeline[aimFrame])
        while(t<target){s.step(1/60,decode(inputs[t-tick]));t++}
        if(f!==aimFrame||t===tick)s.draw(ctx)
        f=aimFrame
        if(t<alt.tick){raf=requestAnimationFrame(draw);return}
        const actual=s.snapshot()
        canvas.dataset.tick=t;canvas.dataset.score=actual.score;canvas.dataset.status=actual.status
        const result=actual.status==='lost'?'提前结束':actual.status==='won'?'已完成':'仍可继续'
        const ok=actual.status===alt.status&&actual.score===alt.score
        report(ok?'少按一次后'+result+'，得 '+actual.score+' 分。原片结束时是 '+r.cut.endScore+' 分。':'对照数据不一致，请重新生成。')
        canvas.dataset.done=ok?'yes':'error'
      }
      raf=requestAnimationFrame(draw)
      return
    }
    if(next==='record'){
      $('rec').hidden=$('save').hidden=false
      $('rec').textContent='只记录游戏动作。重来会清空本局，最多录 3600 步。'
      recordStep(s,token)
    }
    live=mountPlayer(stage,()=>s,r.config,createGestures)
    stage.dataset.tick=tick
    report(next==='record'?'点击开始后操作，完成后导出本局按键。':'已接到 '+initial.score+' / '+initial.target+' 分。'+(initial.hint||''))
  }
  const launch=(...args)=>enter(...args).catch(e=>report('加载失败。'+e.message.slice(0,80)))
  $('other').onclick=()=>launch('other')
  $('here').onclick=()=>{video.pause();progress();launch('take',current)}
  $('take').onclick=()=>launch('take')
  $('new').onclick=()=>launch('record')
  $('back').onclick=()=>watch()
  $('save').onclick=()=>{
    if(!recorded.length)return report('先开始试玩，再导出按键。')
    live?.pause()
    const runs=[]
    for(const m of recorded)if(runs.at(-1)?.[0]===m)runs.at(-1)[1]++
    else runs.push([m,1])
    const source=JSON.stringify({recipe:item.recipe,runs,hz:60})
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([source],{type:'application/json'}))
    link.download='take-'+item.id+'.json';link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),10000)
    report('已请求导出本局 '+recorded.length+' 步。短片还需通过自动选段。')
  }
  items.forEach((r,i)=>{
    const b=document.createElement('button'),img=document.createElement('img'),summary=document.createElement('div')
    const title=document.createElement('b'),n=document.createElement('small')
    title.textContent=r.title;n.textContent=number(i+1)+' · '+r.media.seconds.toFixed(1)+' 秒'
    img.src=r.media.poster;img.alt=''
    summary.append(title,n);b.append(img,summary);rail.append(b)
    b.onclick=()=>{select(i);window.scrollTo(0,0)}
  })
  const initial=()=>select(Math.max(0,items.findIndex(r=>location.hash==='#'+r.id)))
  initial();window.onhashchange=initial
})()
