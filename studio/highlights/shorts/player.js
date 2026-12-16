(()=>{
'use strict'
const $=q=>document.querySelector(q),video=$('#video'),seek=$('#seek'),reels=window.ZC_REELS
const local=location.protocol==='file:',key='zaochang.studio.v1.theme',two=x=>String(x).padStart(2,'0')
const stamp=t=>Math.floor(t/60)+':'+two(Math.floor(t)%60)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const buttons=[],chapters=[]
let scene=-1,current=-1,reel,generation=0
const params=new URLSearchParams(location.search)
function theme(light){
  const value=light?'paper':'night'
  document.documentElement.dataset.theme=value
  $('meta[name=theme-color]').content=light?'#f5f3eb':'#0b1119'
  $('#theme').textContent=light?'深色':'浅色'
  try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}
try{theme(JSON.parse(localStorage.getItem(key))==='paper')}catch{theme(false)}
$('#theme').onclick=()=>theme(document.documentElement.dataset.theme!=='paper')
function locationFor(i){
  const ref=reel.rows[i]
  if(ref.versions)return '../tasting/'+(local?'index.html':'')+'#'+ref.id
  return (local?'../index.html':'../')+'?clip='+ref.id+'&fork=1&from=shorts'
}
function select(i){
  if(scene===i)return
  scene=i
  chapters.forEach((button,k)=>button.setAttribute('aria-current',String(k===i)))
  const row=reel.rows[i]
  $('#join').href=locationFor(i)
  // Keep a shared URL and the browser Back button at the chapter in view.
  // Local file URLs vary by browser and must never leak a filesystem path.
  if(!local){
    const link=new URL(location.href)
    link.searchParams.set('film',reel.name)
    link.searchParams.set('clip',row.id)
    if(link.href!==location.href)try{history.replaceState(null,'',link)}catch{}
  }
  const opts=$('#versions')
  opts.hidden=!row.versions
  if(row.versions){
    for(const [k,side] of row.versions.entries()){
      const a=opts.querySelectorAll('a')[k]
      a.href=(local?'../editor.html':'../../forge/')+'?sample='+side.key
      a.textContent='改 '+('AB'[k])+' · '+side.label+' ↗'
    }
    $('#join').firstChild.nodeValue='对照回放 · '+row.name+' '
    $('#note').textContent='从片中的起点开一份副本，原草稿不变。'
    return
  }
  $('#join').firstChild.nodeValue='接手 · '+row.name+' '
  $('#note').textContent=row.id==='clip-57'?'《'+row.title+'》为作者改编，可回到原局重新选。':
    '回到《'+row.title+'》的同一刻，试试你的选择。'
}
function paint(t=video.currentTime){
  if(!reel)return
  const frame=Math.min(Math.floor(t*reel.fps+.0001),reel.total)
  seek.value=frame
  $('#pos').textContent=stamp(t)
  const i=reel.rows.findIndex(row=>frame<row.next)
  select(i===-1?reel.rows.length-1:i)
}
function state(){
  $('#play').textContent=video.ended?'重播':video.paused?'播放':'暂停'
  $('#movie').setAttribute('aria-label',$('#play').textContent+'短片')
  $('#playmark').hidden=!video.paused
}
function syncAudio(){
  const button=$('#sound')
  button.hidden=!reel?.sound
  button.textContent=video.muted?'开声音':'静音'
  button.setAttribute('aria-pressed',String(!video.muted))
  button.setAttribute('aria-label',video.muted?'打开短片声音':'关闭短片声音')
}
$('#sound').onclick=()=>{if(reel.sound){video.muted=!video.muted;syncAudio()}}
video.addEventListener('volumechange',syncAudio)
function play(){video.play().catch(()=>state())}
function seekTime(s){
  if(video.readyState<1)return
  video.currentTime=Math.min(video.duration,s)
  paint(s)
}
function move(i){
  const stage=$('.stage')
  if(matchMedia('(max-width:760px)').matches&&stage.getBoundingClientRect().top<0)
    stage.scrollIntoView({block:'start',behavior:'instant'})
  const dest=reel.rows[i].start/reel.fps
  if(video.readyState<1){
    const token=generation
    video.addEventListener('loadedmetadata',()=>{if(token===generation)seekTime(dest)},{once:true})
    select(i)
  }else seekTime(dest)
  play()
}
function load(index,start=0,auto=true){
  const token=++generation
  video.pause();reel=reels[index];scene=-1;current=index;chapters.length=0
  $('h1').textContent=reel.label
  document.title=reel.label+' · 造场竖屏精选'
  $('#episode').textContent='第 '+two(reels.length-index)+' 集'
  $('#copy').textContent=reel.copy
  $('#length').textContent=stamp(reel.total/reel.fps)
  $('#error').hidden=true
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  $('#list').replaceChildren()
  for(const [i,row] of reel.rows.entries()){
    const b=document.createElement('button')
    b.type='button';b.innerHTML='<span></span><strong></strong><time></time>'
    b.querySelector('span').textContent=two(i+1)
    b.querySelector('strong').textContent=row.question
    b.querySelector('time').textContent=stamp(row.start/reel.fps)
    b.onclick=()=>move(i)
    b.setAttribute('aria-label','播放第'+(i+1)+'局 · '+row.name+' · '+row.question)
    chapters.push(b);$('#list').append(b)
  }
  video.muted=true;syncAudio();video.poster='./'+reel.name+'.jpg'
  seek.max=reel.total;seek.value=0
  video.src='./'+reel.name+'.mp4'
  video.addEventListener('loadedmetadata',()=>{
    if(token!==generation)return
    seekTime(reel.rows[start].start/reel.fps)
    if(auto)play()
  },{once:true})
  paint(reel.rows[start].start/reel.fps);state()
}
for(const [i,row] of reels.entries()){
  const b=document.createElement('button')
  b.type='button';b.dataset.film=row.name;b.textContent=row.tab||row.label
  b.setAttribute('aria-label',row.label)
  b.onclick=()=>{if(current===i){move(0);return}load(i)}
  buttons.push(b);$('.series').append(b)
}
$('#movie').onclick=$('#play').onclick=()=>video.paused?play():video.pause()
video.addEventListener('play',state)
video.addEventListener('pause',state)
video.addEventListener('ended',state)
video.addEventListener('timeupdate',()=>paint())
video.addEventListener('seeked',()=>paint())
video.addEventListener('error',()=>{
  $('#error').hidden=false
  $('#error').textContent='短片未能播放。选一局，仍然可以直接接手。'
})
seek.oninput=()=>seekTime(Number(seek.value)/reel.fps)
for(const link of document.querySelectorAll('#join,#versions a')){
  link.addEventListener('pointerdown',()=>video.pause())
  link.addEventListener('focus',()=>video.pause())
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()})
$('#fs').hidden=!(document.fullscreenEnabled||video.webkitEnterFullscreen)
$('#fs').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.fullscreenEnabled)await $('.stage').requestFullscreen()
    else video.webkitEnterFullscreen()
  }catch{}
}
const index=Math.max(0,reels.findIndex(r=>r.name===params.get('film')))
load(index,Math.max(0,reels[index].rows.findIndex(r=>r.id===params.get('clip'))),!reduced)
})()
