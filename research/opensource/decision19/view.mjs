import {unpack} from './index.mjs'
import {plan,branch,showAt,tapes} from './examples.mjs'
const $=id=>document.getElementById(id)
const put=(id,msg)=>{$(id).textContent=msg}
const names=['左','右','上','下','确认']
const labels={outcome:'结果不同','timing-only':'仅时序变化','response-only':'只改变操作反馈','no-effect':'观察项未变',identical:'完全相同',pending:'待后续结算',unstable:'复演不稳定'}
const channels={status:'胜负',score:'得分',hearts:'心数',resting:'轮休名单',needRescue:'是否需要换防',hits:'命中',misses:'失误',lives:'心数',combo:'连击',perfect:'精准数',repairs:'恢复次数'}
const shown=mask=>names.filter((_,i)=>mask&1<<i).join(' + ')||'松开'
const ctx=[$('a'),$('b')].map(x=>x.getContext('2d'))
let p,edit,idx,result,cursor,scenes=[],raf=0,playing=false,fromFork=false
function stop(){
  playing=false;cancelAnimationFrame(raf)
  put('play',cursor===p.frames.length?'重播片段':'播放')
}
function summary(s){
  if(s.engine==='roster'){
    const rest=s.resting<0?'无人轮休':s.players[s.resting].skill+'轮休'
    return s.score+' 分 · '+s.hearts+' 心 · '+rest+(s.needRescue?' · 需换防':'')
  }
  return s.score+' 分 · '+s.lives+' 心 · 命中 '+s.hits+' · 失误 '+s.misses
}
function dispose(){
  for(const s of scenes)s.dispose?.()
  scenes=[];cursor=-1
}
function draw(tick){
  const t=Math.max(0,Math.min(tick,p.frames.length))
  if(t<cursor||cursor===-1){
    dispose()
    scenes=[result.a,result.b].map(inputs=>showAt(p,inputs,t))
  }else for(let i=cursor;i<t;i++){
    scenes[0].step(1/60,unpack(result.a[i]))
    scenes[1].step(1/60,unpack(result.b[i]))
  }
  cursor=t
  scenes.forEach((s,i)=>{
    const c=ctx[i]
    c.save()
    s.draw(c)
    c.restore()
    const key=i?'B':'A'
    put('read'+key,summary(s.snapshot()))
    put('key'+key,t?'本帧 · '+shown((i?result.b:result.a)[t-1]):'开局')
  })
  $('tick').value=String(t)
  put('counter',t+' / '+p.frames.length+' 帧')
  $('prev').disabled=t===0;$('next').disabled=t===p.frames.length
  $('jump').disabled=!t
  for(const b of document.querySelectorAll('.marks button'))b.setAttribute('aria-current',String(+b.dataset.tick===t))
  if(!playing)put('play',t===p.frames.length?'重播片段':'播放')
}
function seek(t){fromFork=false;stop();draw(t)}
function marker(id,tick){
  const el=$(id)
  el.disabled=!tick;el.dataset.tick=tick?String(tick):''
  el.querySelector('b').textContent=tick?tick+' 帧':'未见'
}
function describe(r){
  const e=r.firstOutcome
  if(r.state==='unstable')return '同局复演未通过，不能将差别归因于按键。'
  if(r.state==='timing-only')return '第 '+r.firstAligned.tick+' 帧两边暂时不同。按发生顺序对齐，前后 '+r.changes[0]+' 次结算内容完全一致。'
  if(r.state==='pending')return '一边多了一次变化，另一边尚无对应结果。延长片段后再判断。'
  if(r.state==='identical')return '两条输入逐帧一致，核对的玩法结果也一致。'
  if(r.state==='response-only')return '选中项或按住反馈有变化，本片段没有看到结算差。'
  if(!e)return '虽然按键不同，所检查的结果和操作反馈都相同。'
  const action=r.firstInput.tick
  const lag=e.aTick!==e.bTick?'A 第 '+e.aTick+' 帧、B 第 '+e.bTick+' 帧各自结算。':'第 '+e.tick+' 帧结算。'
  const change=e.fields.map(f=>channels[f]).join('、')
  const before=r.firstResponse&&r.firstResponse.tick<e.tick?'先有选择变化。':''
  const part=r.final.fields.length?'末尾 A 为 '+r.final.a.score+' 分、'+(r.final.a.hearts??r.final.a.lives)+' 心，B 为 '+r.final.b.score+' 分、'+(r.final.b.hearts??r.final.b.lives)+' 心。':'这次差别在片段末尾已经消失。'
  return '第 '+action+' 帧改键。'+before+lag+'最先不同的是'+change+'。'+part
}
function update(focusResult=true){
  stop();dispose()
  result=branch(p,edit)
  const r=result.report
  $('tapes').value=JSON.stringify(tapes(p,result))
  $('tick').max=String(r.frames)
  $('state').dataset.code=r.state
  put('state',labels[r.state]);put('explain',describe(r))
  put('story',idx===0?p.description:p.config.engine==='roster'?'先检查轮休名单，再看下一回合有没有得分或扣心。':'对齐两次长音的结算内容，比较心数、命中和得分。')
  put('rule',idx<0?'已改为自选按键。再点上方任一预设可恢复。':edit.why)
  put('editInfo','第 '+edit.tick+' 帧　A '+shown(result.a[edit.tick-1])+'　→　B '+shown(edit.mask))
  put('meta','内部演练 · 种子 '+r.config.seed+' · 60 步/秒 · '+(r.replays||0)+' 次复演 · 不写回作品')
  marker('first',r.firstInput?.tick)
  marker('outcome',r.firstOutcome?.verifiedAt)
  marker('cost',r.firstCostAligned?.tick)
  marker('final',r.frames)
  for(const b of document.querySelectorAll('[data-preset]'))b.setAttribute('aria-pressed',String(+b.dataset.preset===idx))
  for(const b of document.querySelectorAll('[data-bit]'))b.setAttribute('aria-pressed',String(!!(edit.mask&1<<Number(b.dataset.bit))))
  draw(focusResult?(r.firstOutcome?.verifiedAt??r.firstAligned?.tick??edit.tick):edit.tick)
  fromFork=!!r.firstInput
  if(fromFork)put('play','重看分歧')
}
function preset(i){idx=i;edit={...p.edits[i]};update()}
function load(engine){
  p=plan(engine)
  put('question',p.title)
  for(const b of document.querySelectorAll('[data-engine]'))b.setAttribute('aria-pressed',String(b.dataset.engine===engine))
  $('options').replaceChildren(...p.edits.map((o,i)=>{
    const b=document.createElement('button');b.textContent=o.name;b.dataset.preset=i
    return b
  }))
  preset(0)
  $('warning').hidden=true
}
function play(){
  if(playing){stop();return}
  if(fromFork){
    fromFork=false
    draw(Math.max(0,result.report.firstInput.tick-50))
  }else if(cursor===p.frames.length)draw(0)
  const from=cursor,time=performance.now()
  playing=true;put('play','暂停')
  function render(now){
    const next=from+Math.floor(Math.max(0,now-time)*60/1000)
    if(next!==cursor)draw(next)
    if(next>=p.frames.length)stop()
    else raf=requestAnimationFrame(render)
  }
  raf=requestAnimationFrame(render)
}
$('tapes').addEventListener('click',()=>{$('tapes').select()})
$('tick').addEventListener('input',()=>seek(+$('tick').value))
document.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b||b.disabled)return
  const d=b.dataset
  if(d.engine)return load(d.engine)
  if(d.preset!==undefined)return preset(+d.preset)
  if(d.bit!==undefined){idx=-1;edit.mask^=1<<Number(d.bit);update(false);return}
  if(d.tick)return seek(+d.tick)
  if(b.id==='jump'){idx=-1;edit={tick:cursor,mask:result.a[cursor-1]};update(false)}
  if(b.id==='prev')seek(cursor-1)
  if(b.id==='next')seek(cursor+1)
  if(b.id==='play')play()
})
window.addEventListener('pagehide',()=>{stop();dispose()})
window.addEventListener('pageshow',()=>{if(cursor===-1)draw(0)})
load(new URLSearchParams(location.search).get('engine')==='pulse'?'pulse':'roster')
