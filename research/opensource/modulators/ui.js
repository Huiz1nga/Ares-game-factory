// 仅使用本地按钮和合成状态，插图不影响判定。
const q=selector=>document.querySelector(selector)
const put=(selector,value)=>{q(selector).textContent=value}
const slider=q('#value'), choose=[q('#k0'),q('#k1')]
const scenes=standalone?[axis(standalone)]:axes
let s,b,selected,gap,firstTap=null,timer=0,frame=0
const lanes=['A','B'].map(tag=>{
  const lane=document.createElement('article')
  lane.className='lane'
  lane.innerHTML='<canvas width="1520" height="380" aria-hidden="true"></canvas><footer><span><i>'+tag+'</i><b></b></span><span class="why"></span><strong></strong></footer>'
  q('#lanes').append(lane)
  return lane
})
const nav=scenes.map(spec=>{
  const button=document.createElement('button')
  button.textContent=spec.tab
  button.onclick=()=>start(spec)
  q('nav').append(button)
  return button
})
q('nav').hidden=!!standalone
function stopTap(note=''){
  clearTimeout(timer)
  firstTap=null
  put('#tap','点两下')
  put('#tempo',note||'间隔 '+gap+' 毫秒 · 试打或按空格')
}
function start(spec){
  s=spec;b=s.b;selected=s.select;gap=175
  stopTap()
  nav.forEach((el,i)=>el.setAttribute('aria-pressed',scenes[i]===s))
  document.title=s.tab+' · 一招两局'
  put('#tag',String(axes.indexOf(s)+1).padStart(2,'0')+' / '+s.tab+' · '+s.label)
  put('h1',s.title);put('#intro',s.intro)
  put('#label','B 局 · '+s.label);put('#unit','收益（'+s.metric+'）')
  put('#limit',s.boundary)
  q('.beat').hidden=s.id!=='beat'
  Object.assign(slider,{min:s.lo,max:s.hi,step:s.step,value:b})
  choose.forEach((el,i)=>el.textContent=s.actions[i])
  q('details').open=false
  q('#notes').replaceChildren()
  for(const line of [s.idea,...s.links.map(id=>references[id]),'固定版本、许可及行号见 SOURCES.md。']){
    const el=document.createElement('p')
    el.textContent=line
    q('#notes').append(el)
  }
  show(false)
}
function show(motion){
  const pair=[match(s.id,s.a,gap),match(s.id,b,gap)]
  choose.forEach((el,i)=>el.setAttribute('aria-pressed',selected===i))
  put('#readout',b+' '+s.unit)
  slider.setAttribute('aria-valuetext',b+' '+s.unit)
  q('#minus').disabled=b===s.lo
  q('#plus').disabled=b===s.hi
  const win=k=>k<0?'平手':s.actions[k]
  const [left,right]=pair
  put('#flip',left.winner===right.winner?'优选相同':left.winner<0||right.winner<0?'出现平手':'优选反转')
  put('#brief',brief(s.id,b,selected,gap))
  put('#lead','A '+win(left.winner)+'  /  B '+win(right.winner))
  put('#ha','A · '+s.a+s.unit);put('#hb','B · '+b+s.unit)
  q('#grid').innerHTML=s.actions.map((action,i)=>'<tr><th scope="row">'+action+'</th>'+
    pair.map(v=>'<td class="'+(v.winner===i?'win':'')+'">'+v.results[i].score+(v.winner===i?' ✓':'')+'</td>').join('')+'</tr>').join('')
  const runs=bands(s.id,gap)
  q('#bands').innerHTML=runs.map(v=>'<div data-win="'+v.winner+'">'+v.start+(v.start===v.end?'':'–'+v.end)+s.unit+'<br><b>'+win(v.winner)+'</b></div>').join('')
  const deviation=Math.abs(gap-240)
  put('#shift',s.id==='beat'&&gap!==175?'这次相隔 '+gap+' 毫秒，偏差 '+deviation+' 毫秒。'+
    (deviation>s.hi?'即使调到上限也只能中首拍。':deviation<=s.lo?'最小容差也能接住这两拍。':'容差调到 '+runs.at(-1).start+' 毫秒起，双拍得分超过长音。'):s.shift)
  lanes.forEach((lane,i)=>{
    const v=pair[i],result=v.results[selected]
    lane.querySelector('b').textContent=v.setting+s.unit+' · '+s.actions[selected]
    lane.querySelector('.why').textContent=result.why
    lane.querySelector('strong').textContent=result.score+' '+s.metric
  })
  cancelAnimationFrame(frame)
  const draw=t=>lanes.forEach((lane,i)=>paint(lane.querySelector('canvas'),s.id,pair[i].setting,selected,pair[i].results[selected],t))
  if(!motion || matchMedia('(prefers-reduced-motion: reduce)').matches)return draw(1)
  const origin=performance.now()
  function animate(now){
    const t=Math.max(0,Math.min(1,(now-origin)/1030))
    draw(t)
    if(t<1)frame=requestAnimationFrame(animate)
  }
  animate(origin)
}
function move(value){
  b=Math.max(s.lo,Math.min(s.hi,value));slider.value=b;show(false)
}
function act(choice){
  stopTap();selected=choice;show(true)
}
function tap(at){
  if(firstTap===null || at-firstTap>2000){
    stopTap('再点一下，目标间隔 240 毫秒')
    firstTap=at
    put('#tap','第二下')
    timer=setTimeout(()=>stopTap('超过 2 秒，请重新试打'),2010)
  }else{
    gap=Math.max(0,Math.round(at-firstTap))
    act(1)
  }
}
slider.oninput=()=>move(Number(slider.value))
q('#minus').onclick=()=>move(b-s.step)
q('#plus').onclick=()=>move(b+s.step)
q('#reset').onclick=()=>start(s)
choose.forEach((el,i)=>el.onclick=()=>act(i))
q('#tap').onpointerdown=e=>{if(e.isPrimary && e.button===0)tap(e.timeStamp)}
q('#tap').onclick=e=>{if(e.detail===0)tap(e.timeStamp)}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey || e.repeat)return
  if(e.key==='1'||e.key==='2')act(+e.key-1)
  if(e.code==='Space'&&s.id==='beat'&&(e.target===document.body||e.target===q('#tap')||e.target===slider)){
    e.preventDefault();tap(e.timeStamp)
  }
})
start(scenes[0])
