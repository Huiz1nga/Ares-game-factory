import {fruit} from './rules.mjs'

const controls={
  route:[['left','左道','←'],['right','右道','→'],['slow','慢行','↓'],['fast','快行','↑']],
  garden:[['berry','莓果','1'],['pear','雪梨','2'],['grape','葡萄','3'],['undo','放回','Z'],['ship','发货','空格']],
  grid:[['left','向左','←'],['up','向上','↑'],['down','向下','↓'],['right','向右','→'],['undo','退一步','Z']]
}
const titles={route:'穿过光环',garden:'完成订单',grid:'收集晶石'}
const goals={route:'穿环',garden:'发货',grid:'晶石'}
const chainGoals={route:['连穿两环','再穿一环'],garden:['连发两单','再发一单'],grid:['连拾两颗','再拾一颗']}
const victories={route:'全程通过',garden:'订单已全部送达',grid:'晶石收齐了'}
const shapes={
  route:'M3 18 12 3l9 15-9-4-9 4Zm9-15v11',
  garden:'M3 10h18l-3 10H6L3 10Zm4 0 5-7 5 7M9 14l.5 2M15 14l-.5 2',
  grid:'M3 9 8 4h8l5 5-9 12L3 9Zm0 0h18M8 4l4 17 4-17',
  reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',
  up:'M12 20V4M5 11l7-7 7 7',down:'M12 4v16M5 13l7 7 7-7',
  undo:'M3 9h11a6 6 0 1 1 0 12h-3M9 3 3 9l6 6',
  slow:'M4 9l8 7 8-7',fast:'M4 12l8-7 8 7M4 19l8-7 8 7',
  ship:'M3 12l6 6L21 5'
}

export function keyAction(engine,key) {
  const k=key.toLowerCase()
  if(k==='r') return 'reset'
  if(engine==='garden') return ({'1':'berry','2':'pear','3':'grape','z':'undo',' ':'ship'})[k]
  const dir=({arrowleft:'left',arrowright:'right',arrowup:'up',arrowdown:'down',a:'left',d:'right',w:'up',s:'down',z:'undo'})[k]
  if(engine==='route') return dir==='up'?'fast':dir==='down'?'slow':dir
  return dir
}

export function createUI(el,s) {
  const doc=el.ownerDocument
  const kind=s.engine
  function add(parent,name,tag='div',value='') {
    const node=doc.createElement(tag)
    node.className='zcp-'+name
    if(value) node.textContent=value
    parent.append(node)
    return node
  }
  function icon(parent,id) {
    const ns='http://www.w3.org/2000/svg'
    const svg=doc.createElementNS(ns,'svg')
    svg.setAttribute('viewBox','0 0 24 24')
    svg.setAttribute('aria-hidden','true')
    const path=doc.createElementNS(ns,'path')
    path.setAttribute('d',shapes[id])
    svg.append(path)
    parent.append(svg)
  }
  function button(parent,name,action,text,shortcut) {
    const btn=add(parent,name,'button')
    btn.type='button'
    btn.dataset.zcAction=action
    btn.setAttribute('aria-label',text)
    btn.title=shortcut ? text+'（'+shortcut+'）' : text
    return btn
  }
  const root=add(el,'play')
  root.tabIndex=0
  root.setAttribute('role','group')
  root.setAttribute('aria-label',titles[kind]+'，按 R 重玩')
  root.dataset.engine=kind
  root.dataset.palette=s.params.palette
  const css=add(root,'style','link')
  css.rel='stylesheet'
  css.href=new URL('./preview.css',import.meta.url).href
  const top=add(root,'bar')
  const count=add(top,'count')
  icon(count,kind)
  const score=add(count,'score','span')
  const dots=add(count,'dots')
  const progress=Array.from({length:s.target},()=>add(dots,'dot','span'))
  const extra=add(top,'extra')
  const retries=add(top,'retries')
  const reset=button(top,'reset','reset','重玩','R')
  icon(reset,'reset')
  const scene=add(root,'scene')
  const canvas=add(scene,'art','canvas')
  canvas.setAttribute('role','img')
  const objective=add(scene,'objective')
  const target=add(objective,'goal','span')
  const time=add(objective,'timer','span')
  objective.hidden=kind==='grid'
  time.hidden=kind!=='garden'
  const line=add(scene,'track')
  line.hidden=kind==='grid'
  const bar=add(line,'meter','progress')
  bar.max=1
  bar.setAttribute('aria-label',kind==='garden'?'订单剩余时间':'距下个光环的航程进度')
  const result=add(scene,'result')
  result.hidden=true
  const title=add(result,'title')
  const detail=add(result,'detail')
  const restart=button(result,'restart','reset','再来一局','R')
  restart.textContent='再来一局'
  const bottom=add(root,'bottom')
  const hint=add(bottom,'hint')
  hint.setAttribute('role','status')
  hint.setAttribute('aria-live','polite')
  const message=s.chain ? add(hint,'message','span') : hint
  const bonus=s.chain ? add(hint,'bonus','span') : null
  const pad=add(bottom,'pad')
  const buttons=new Map()
  for(const [action,text,key] of controls[kind]) {
    const btn=button(pad,'key',action,text,key)
    if(shapes[action]) icon(btn,action)
    const label=add(btn,'text','span',text)
    if(kind==='grid' && action!=='undo') label.hidden=true
    if(kind!=='grid' || action==='undo') add(btn,'shortcut','span',key)
    buttons.set(action,btn)
  }

  function timer(state) {
    if(kind==='garden') {
      const value=Math.ceil(state.remainingMs/1000)+' 秒'
      if(value!==time.textContent) time.textContent=value
      bar.value=state.remainingMs/state.limitMs
      const urgent=state.remainingMs<=3000
      if(time.classList.contains('urgent')!==urgent) time.classList.toggle('urgent',urgent)
    } else if(kind==='route') bar.value=state.distance
  }
  function update(state,event) {
    const playing=state.status==='playing',won=state.status==='won'
    const bad=event==='retry'||event==='lost'
    root.dataset.status=state.status
    score.textContent=goals[kind]+' '+state.score+' / '+state.target
    progress.forEach((el,i)=>el.classList.toggle('on',i<state.score))
    retries.textContent=state.chain ? '重试 '+state.retries+' · 护盾 '+state.shield :
      state.retries ? '可重试 '+state.retries+' 次' : '失误即败'
    result.hidden=playing
    if(!playing) {
      title.textContent=won?victories[kind]:'本局结束'
      detail.textContent=(won?'':state.reason+' · ')+score.textContent+(kind==='garden'?' · '+state.coins+' 枚金币':'')
    }
    hint.classList.toggle('bad',bad)
    let instruction
    if(kind==='route') {
      const lane=state.gate.lane==='left'?'左道':'右道'
      const speed=state.gate.speed==='fast'?'快行':'慢行'
      const match=state.lane===state.gate.lane && state.speed===state.gate.speed
      target.textContent='目标　'+lane+' · '+speed
      instruction=!state.running?'选航道出发，穿环时方向和速度都要对':
        match?'已对准，保持到穿环':'调整到'+lane+'，选择'+speed
      objective.classList.toggle('ready',match)
      canvas.setAttribute('aria-label',target.textContent+'。'+instruction)
    } else if(kind==='garden') {
      const order=state.order.map((n,i)=>n ? fruit[i]+'×'+n : '').filter(Boolean).join('　')
      target.textContent='订单　'+order
      extra.textContent=state.coins+' 金币'
      instruction=state.running?'按订单装篮，配齐后发货':'按单采果再发货，摘第一颗开始计时'
      canvas.setAttribute('aria-label',target.textContent+'。已装篮'+fruit.map((name,i)=>name+state.basket[i]+'个').join('，'))
    } else {
      extra.textContent='余 '+state.steps+' 步'
      const pos=n=>(Math.floor(n/5)+1)+'行'+(n%5+1)+'列'
      instruction='点相邻格或按方向键，避开红色裂石'
      canvas.setAttribute('aria-label','五行五列，位于'+pos(state.cell)+'。晶石在'+state.crystals.map(pos).join('、')+'。裂石在'+state.cracks.map(pos).join('、'))
    }
    message.textContent=!playing?(won?'已达目标，按 R 或点再来一局':state.reason+'，再试一次'):
      (kind==='route' && !bad ? instruction : state.message || instruction)
    if(bonus) {
      bonus.hidden=!playing
      bonus.textContent=state.shield ? '护盾已满，可抵消一次失误' :
        chainGoals[kind][state.streak]+'得护盾，可抵消一次失误'
    }
    for(const [key,btn] of buttons) {
      btn.disabled=!playing || (key==='undo'&&!state.canUndo)
      if(kind==='route') btn.setAttribute('aria-pressed',String(state.lane===key || state.speed===key))
    }
    timer(state)
  }
  return {root,canvas,update,timer,restart,buttons}
}
