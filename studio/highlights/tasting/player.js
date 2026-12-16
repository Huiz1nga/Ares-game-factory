// 两个视频保持原速。暂停、逐帧和跳转使用同一个显示帧号。
;(()=>{
  'use strict'
  const $=s=>document.querySelector(s)
  const all=JSON.parse($('#pairs').textContent),keys=['a','b']
  const kindName={grade:'只换取色',brush:'取色与画法',world:'更换世界',play:'只换玩法',feel:'只换手感'}
  const roleNames=['玩法','画面','手感']
  const expand=runs=>runs.flatMap(([m,n])=>Array(n).fill(m))
  const range=$('input'),play=$('#play')
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag)
    if(cls)el.className=cls
    if(text!==undefined)el.textContent=text
    return el
  }
  const served=location.protocol==='http:'||location.protocol==='https:'
  if(served){
    const back=node('a','return-link','← 返回发现页')
    back.href='/studio/highlights/'
    $('#nav-back').replaceChildren(back)
  }
  let current,lanes=[],active=false,frame=0,version=0,run=0,poster=false
  function note(item){
    if(item.kind==='grade')return '取色实验　两边都用同一夜景和像素笔触。每侧三个色块来自该参考的一张商店截图，对应暗部、中间调和亮部。'
    if(item.kind==='brush')return '画法实验　世界和路线保持一致。三枚色块取自每款参考各一张商店截图，画法由画风线索选出，笔触和动态效果由造场绘制。'
    if(item.kind==='world')return '换世界　直接切换造场的两套原创场景，这组没有叠加商店截图取色。'
    if(item.kind==='play')return item.a.engine==='sport'
      ?'换玩法　片中各得两分。另跑完整通关路线，互换两边的按键，结果都以零分落败。'
      :'换玩法　看右上角的入住和开工数。另跑完整路线再互换操作，同一时限内 A 得 4 分，B 只得 1 分。'
    return item.a.engine==='fly'
      ?'换手感　按键相同，转向响应和游戏时钟都变了。真实四秒内，A 走了 268 步，B 走了 196 步，两段都按原速播放。'
      :'同速换手感　停在 0.80 秒看转身，A 已经往左，B 还在向右滑。第二次按闪避时，B 还得等 0.24 秒。'
  }
  function lane(item,k){
    const data=item[k],box=node('article'),head=node('div','head')
    const tag=node('b','letter',k.toUpperCase())
    head.append(tag,node('strong','',data.label))
    if(data.colors)for(const color of data.colors){
      const dot=node('i','swatch')
      dot.style.backgroundColor=color
      dot.title=color
      head.append(dot)
    }
    const subtitle=node('span','subtitle')
    head.append(subtitle)
    if(served&&data.sample){
      const action=node('a','create','用这版创作 ↗')
      action.href='/studio/forge/?sample='+data.sample
      action.target='_blank'
      action.rel='noopener'
      action.setAttribute('aria-label','用这版创作 · '+tag.textContent+' '+data.label)
      action.addEventListener('click',()=>{if(active)seek(frame)})
      head.append(action)
    }else if(served){
      head.append(node('span','changed','配置有变，保留原片'))
    }
    const video=node('video')
    video.muted=true
    video.playsInline=true
    video.preload='auto'
    video.poster=data.poster
    video.src=data.video
    video.setAttribute('aria-label',data.label+'实机片段')
    video.addEventListener('error',()=>{if(current===item)fail()})
    const input=node('div','keys')
    const buttons=['←','→','↑','↓','空格'].map(key=>node('kbd','',key))
    const speed=node('span','rate'),score=node('b','score')
    input.append(...buttons,speed,score)
    box.append(head,video,input)
    $('.pair').append(box)
    const section=node('section')
    section.append(node('h2','',k.toUpperCase()+'　'+data.label))
    data.sources.forEach((text,j)=>{
      const row=node('div',item.index===j?'swap':'')
      row.append(node('small','',roleNames[j]),node('span','',text))
      section.append(row)
    })
    const links=node('aside')
    for(const [key,title] of [['game','试玩 ↗'],['recipe','下载配方'],['video','原片 ↗']]){
      const a=node('a','',title)
      a.href=data[key]
      if(key==='recipe'){
        a.download=data.recipe.split('/').pop()
        // file: 目录间链接可能被视为跨源。使用内嵌的同一份配方，保留 href 供工作台读取。
        a.addEventListener('click',e=>{
          e.preventDefault()
          const local=node('a')
          local.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(data.recipeData,null,2)+'\n')
          local.download=a.download
          document.body.append(local)
          local.click()
          local.remove()
        })
      }else {a.target='_blank';a.rel='noopener'}
      links.append(a)
    }
    section.append(links)
    $('.recipes').append(section)
    const masks=expand(data.runs),rates=expand(data.rates)
    function paint(n){
      const line=data.cues.findLast(([f])=>f<=n)[1]
      if(subtitle.textContent!==line)subtitle.textContent=line
      const m=(masks[2*n-2]||0)|(masks[2*n-1]||0)
      buttons.forEach((b,j)=>b.classList.toggle('held',!!(m&1<<j)))
      speed.textContent='游戏时钟 '+rates[Math.max(0,2*n-1)].toFixed(2)+'×'
      score.textContent=(data.scores.filter(([w])=>w<=n*2).at(-1)?.[1]||0)+' / 5'
    }
    return {video,paint}
  }
  function display(n){
    frame=n
    range.value=String(frame)
    $('output').textContent=(frame/30).toFixed(2)+' 秒 · '+frame+' 帧'
    lanes.forEach(l=>l.paint(n))
    $('#prev').disabled=!frame
    $('#next').disabled=frame===current.frames-1
  }
  function stop(){
    active=false
    version++
    cancelAnimationFrame(run)
    for(const {video} of lanes)video.pause()
    play.textContent='同步播放'
  }
  function fail(){
    stop()
    $('#error').textContent='本地视频加载失败，请检查 reels 目录，或直接打开下方原片。'
  }
  function seek(n){
    stop()
    poster=false
    n=Math.min(current.frames-1,Math.max(0,n))
    for(const {video} of lanes)video.currentTime=n?(n+.5)/30:0
    display(n)
  }
  function refresh(){
    if(!active)return
    const times=lanes.map(l=>l.video.currentTime)
    const slower=Math.min(...times),f=Math.min(current.frames-1,Math.floor(slower*30+.00001))
    if(lanes.some(l=>l.video.ended)){seek(current.frames-1);play.textContent='从头再看';return}
    // 解码堵塞时暂停并回到共同帧，禁止用加速来追帧。
    if(Math.max(...times)-slower>2/30){
      seek(f)
      $('#error').textContent='两边已停在同一帧，点「同步播放」继续。'
      return
    }
    if(f!==frame)display(f)
    run=requestAnimationFrame(refresh)
  }
  async function start(){
    if(active){seek(frame);return}
    if(poster||frame===current.frames-1)seek(0)
    const token=++version
    $('#error').textContent=''
    active=true
    play.textContent='暂停'
    try{
      await Promise.all(lanes.map(l=>l.video.play()))
      if(version===token)refresh()
    }catch{if(version===token)fail()}
  }
  function select(item){
    stop()
    current=item
    $('#error').textContent=''
    for(const {video} of lanes){video.removeAttribute('src');video.load()}
    $('.pair').replaceChildren()
    $('.recipes').replaceChildren()
    lanes=keys.map(k=>lane(item,k))
    ;[...$('nav').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(item===all[i])))
    alignNav()
    $('#kind').textContent=kindName[item.kind]+'　/　'+(item.kind==='play'?'分别操作':'相同按键')
    $('h1').textContent=item.title
    $('#effect').textContent=item.effect
    $('#note').textContent=note(item)
    range.max=String(item.frames-1)
    poster=true
    display(item.posterFrame)
    play.textContent='从头播放'
  }
  function alignNav(){
    const nav=$('nav'),el=nav.querySelector('[aria-pressed=true]')
    if(el&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft=el.offsetLeft-nav.offsetLeft-(nav.clientWidth-el.clientWidth)/2
  }
  window.addEventListener('resize',alignNav)
  all.forEach((item,i)=>{
    const b=node('button','',String(i+1).padStart(2,'0')+' '+item.short)
    b.onclick=()=>{if(current!==item){select(item);location.hash=item.id}}
    $('nav').append(b)
  })
  play.onclick=start
  $('#prev').onclick=()=>seek(frame-1)
  $('#next').onclick=()=>seek(frame+1)
  $('#hero').onclick=()=>seek(current.posterFrame)
  range.oninput=()=>seek(Number(range.value))
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)seek(frame)})
  window.addEventListener('hashchange',()=>{
    const item=all.find(x=>x.id===location.hash.slice(1))||all[0]
    if(item!==current)select(item)
  })
  select(all.find(x=>x.id===location.hash.slice(1))||all[0])
})()
