// Local original spotlight. It launches from the beginning; no fabricated takeover state.
export function tideFeature({onFocus,release}){
  let hot=false,userPaused=matchMedia('(prefers-reduced-motion: reduce)').matches,seen=false
  const tile=document.createElement('section')
  tile.id='tide-feature'
  tile.setAttribute('aria-label','造场主推 · 潮汐回路')
  tile.hidden=true
  tile.innerHTML='<div class="tide-film"><video muted loop playsinline preload="none" aria-label="潮汐回路实机高光"></video><button type="button" class="tide-toggle" aria-label="暂停高光"></button></div>'+
    '<div class="tide-info"><div class="tide-brand"><i></i>造场主推<span>像素机甲</span></div>'+
    '<h2>潮汐回路</h2><p>和绯鸢单挑，或穿过溪谷重启三站。<br>蓄满松手，看脉冲在敌机间折射。</p>'+
    '<div class="tide-cta"><a id="tide-play" href="/lab/tidebreak/play/">开始试玩 <span>↗</span></a><a id="tide-make" href="/lab/tidebreak/play/?make=1">做我的版本</a></div>'+
    '<small>造场原创 · 双模式 · 可离线导出</small></div>'
  const film=tile.querySelector('video'),button=tile.querySelector('button')
  const root='/lab/tidebreak/release/'
  const update=()=>{
    button.textContent=film.paused?'▶':'Ⅱ'
    button.setAttribute('aria-label',film.paused?'播放高光':'暂停高光')
  }
  function refresh(){
    const active=seen&&!document.hidden&&!tile.hidden&&!document.querySelector('dialog[open]')
    const before=hot
    hot=active&&!userPaused
    if(hot){
      onFocus()
      film.play().catch(()=>{if(hot){userPaused=true;refresh()}update()})
    }else{
      film.pause()
      if(before)release()
    }
    update()
  }
  button.onclick=film.onclick=()=>{userPaused=!film.paused;refresh()}
  film.onplay=film.onpause=update
  film.onerror=()=>{userPaused=true;button.hidden=true;refresh()}
  document.querySelector('#feature').before(tile)
  document.addEventListener('visibilitychange',refresh)
  const dialogs=new MutationObserver(refresh)
  document.querySelectorAll('dialog').forEach(o=>dialogs.observe(o,{attributes:true,attributeFilter:['open']}))
  new IntersectionObserver(([entry])=>{
    seen=entry.isIntersecting&&entry.intersectionRatio>.48
    refresh()
  },{threshold:[0,.49,.7]}).observe(film)
  return {
    busy:()=>hot,
    relinquish(){userPaused=true;refresh()},
    visible(){return !tile.hidden},
    show(open){
      tile.hidden=!open
      if(open&&!film.getAttribute('src')){
        film.poster=root+'duel-cover.jpg'
        film.muted=true
        film.src=root+'spotlight.mp4'
      }
      refresh()
    }
  }
}
