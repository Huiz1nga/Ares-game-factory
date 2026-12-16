// This view lives in the trusted local player and in the standalone download.
// A replay is not a result. Only step() calls from the live scene reach judge().
export function mountInvite({root,book,goals,point,incoming,staged=false,received,selected,official,retry,pause,deliver}){
  let disposed=false,finished=false,watch=null,active=null,picking=null,priorState=''
  const node=(tag,cls,text)=>{
    const n=document.createElement(tag)
    if(cls)n.className=cls
    if(text)n.textContent=text
    return n
  }
  const button=(name,text,click)=>{
    const b=node('button','',text)
    b.type='button';b.dataset.invite=name;b.onclick=click
    return b
  }
  const tools=root.querySelector('.zc-baton-tools')
  const launch=button('open',incoming?'看这道题':point?'从这一步出题':'给朋友出题',open)
  launch.setAttribute('aria-haspopup','dialog')
  const box=node('dialog','zc-invite-modal')
  box.setAttribute('aria-label',incoming?'这份挑战':'出一道题给朋友')
  const top=node('header')
  const close=button('close','×',()=>box.close())
  close.setAttribute('aria-label','关闭，不改当前局面')
  top.append(node('span','',incoming?'这份挑战':'给朋友出题'),close)
  const lead=node('h2','',point?'从同一刻开始':'从头开始')
  const menu=node('div','zc-invite-options')
  const hint=node('p','zc-invite-tip')
  const policy=node('p','zc-invite-privacy',incoming?
    '收到的操作只留在本机。改一下设置，或从头玩一局，再给朋友出题。':
    point?'只附已选的接力点和题目。你之后的操作和成绩都不带走。':
    '只带走这局的设置和题目。接收者无需账号，可以直接玩，也能继续改。')
  const actions=node('div','zc-invite-actions')
  const practice=button('try','从起点试这题',()=>{
    if(!picking||disposed)return
    box.close();retry(picking.key)
  })
  const send=button('save','下载挑战版 ↓',async()=>{
    if(!picking||disposed||!deliver||incoming||send.disabled)return
    const item=picking
    send.disabled=true;confirmation.textContent='正在生成离线文件…'
    try{
      const ok=await deliver(item.ticket)
      if(disposed||!box.open||picking!==item)return
      if(!ok)throw Error()
      confirmation.textContent='已生成「'+item.title+'」。把下载的 HTML 交给朋友就能玩。'
    }catch{if(!disposed)confirmation.textContent='刚才的起点或版本已变，请关闭后重新出题。'}
    finally{send.disabled=false}
  })
  const confirmation=node('p','zc-invite-receipt')
  confirmation.setAttribute('role','status')
  actions.append(practice)
  if(!incoming&&deliver)actions.append(send)
  box.append(top,lead,menu,hint,policy,actions,confirmation)
  const strip=node('section','zc-invite')
  strip.setAttribute('aria-label','本局小挑战')
  const body=node('div','zc-invite-body'),line=node('div'),badge=node('b'),title=node('strong')
  const note=node('span'),replay=button('again','重试这题',()=>retry(active.key))
  const detail=button('detail',incoming?'看提示':'出题',open)
  detail.setAttribute('aria-haspopup','dialog')
  line.append(badge,title)
  body.append(line,note);strip.append(body,replay,detail)
  const picks=book.map((g,i)=>{
    const b=button('item','',()=>choose(g))
    b.dataset.goal=g.key
    const index=node('span','',book.length===1?'目标':String(i+1).padStart(2,'0'))
    b.append(index,node('b','',g.title))
    menu.append(b);return b
  })
  function choose(g){
    picking=g;hint.textContent='提示　'+g.hint;confirmation.textContent=''
    for(let i=0;i<book.length;i++)picks[i].setAttribute('aria-pressed',String(book[i]===g))
  }
  function open(){
    if(disposed)return
    pause()
    if(!box.isConnected)root.append(box)
    choose(active||book[0])
    if(!box.open)box.showModal()
    box.scrollTop=0
    picks[book.indexOf(picking)].focus({preventScroll:true})
  }
  const find=key=>book.find(g=>g.key===key)
  const attached=find(received?.key)
  if(received&&!attached){
    // A stale challenge must not silently become a different goal.
    strip.dataset.result='miss'
    badge.textContent='题目已失效'
    title.textContent='可以照常试玩'
    note.textContent='当前规则没能复现这道题。'
    replay.hidden=detail.hidden=true
  }else{
    active=staged?null:find(selected)||attached||(official?book[0]:null)
    if(!active){tools.append(launch)}
    else{
      watch=goals.judge(active)
      strip.dataset.result='ready';strip.dataset.goal=active.key
      badge.textContent=active===attached?'随附挑战':'本局小挑战'
      title.textContent=active.title
      replay.hidden=true
      note.textContent=book.length>1?'可换题试玩，普通下载不附题。':'按下方向或动作开始，完成后还能继续。'
      if(incoming)note.textContent='可以重试。改设置会从头玩。'
      if(!incoming)detail.textContent=book.length>1?'换题 / 出题':'出题 ↓'
    }
  }
  if(active||received)root.querySelector('.zcplay').before(strip)
  // The compact header may scroll above the game on a phone. Put a second
  // entry beside the download button, bound to the exact same dialog.
  if(active&&point&&!incoming&&deliver){
    launch.textContent='从这一步出题'
    launch.dataset.invite='alongside'
    tools.append(launch)
  }
  function describe(s){
    switch(active.key){
      case 'budget':return '已交 '+s.score+' 单 · '+s.coins+' 币 · 退单 '+s.rejected+' 次'
      case 'lamp':return '点灯 '+s.score+' 盏 · 灯油 '+Math.ceil(s.fuel)
      case 'wind':return '提速 '+s.wind+' 枚 · '+s.hp+' 心'+(s.shield?' · 有盾':'')
      case 'bend':return s.offRoad?'冲上路肩，试试先转向再加速':'已穿过第 '+s.score+' 道绿门'
      case 'ring':return '穿过 '+s.score+' 环 · 漏掉 '+s.misses+' 环'
      case 'ledge':return s.score?'捡回一颗星':'先回头捡星，再往前跳'
      case 'align':return '已完成 '+s.done.length+' 列 · 余心 '+s.hp
      case 'link':return '可投递 '+s.ready.length+' 处 · 余下 '+s.stock+' 块桥板'
      case 'note':return '接住 '+s.hits+' 枚音符 · 漏掉 '+s.misses+' 枚'
      case 'return':case 'beat':return '已回弹 '+s.score+' 次 · 完美 '+s.perfects+' · 余心 '+s.hp
      case 'leftover':case 'income':case 'cash':return '已交 '+s.score+' 单 · '+s.coins+' 币 · 成品 '+s.goods+' 份'
      case 'bright':case 'save':return '累计产光 '+s.generated+' · 能量 '+s.energy
      case 'defend':return '回合 '+s.turn+' · 失守 '+s.lost+' 次 · 余心 '+s.hp
      case 'shadow':return '到达第 '+(s.x+1)+' 列 · 余心 '+s.lives
      case 'clue':return '已排除 '+s.phase+' 站 · 失误 '+s.errors+' 次'
      case 'grow':return '升级果实 '+s.productive+' 颗'
      case 'stock':case 'balance':return '已交 '+s.score+' 单 · '+s.coins+' 币 · 剩 '+s.goods+' 瓶'
      case 'reserve':case 'stop':case 'coast':return '点亮 '+s.score+' 盏 · 灯油 '+Math.ceil(s.fuel)
      case 'armor':case 'rush':return '已拿 '+s.score+' 枚 · '+s.hp+' 心 · 盾 '+s.shield+' · 提速 '+s.wind
      case 'star':case 'fruit':return '星 '+s.stars+' · 果子 '+s.fruits+' · 体力 '+s.stamina+'/'+s.maxStamina
      case 'oil':return '灯油 '+s.stock.oil+' · 进度 '+s.score+'/'+s.target
      case 'guard':return '守住 '+s.score+' · 余心 '+s.hp
      case 'ticket':return '查明 '+s.score+' · 余心 '+s.lives
      case 'shot':return '拍中 '+s.score+' · 余下 '+s.remaining+' 次'
      case 'shine':return '已点亮 '+s.score+' · 能量 '+s.energy
      default:return '当时进度 '+s.score+' / '+s.target
    }
  }
  function step(s,input){
    if(disposed||finished||!watch)return
    const state=watch.step(s,input)
    if(priorState===state)return
    priorState=state;strip.dataset.result=state
    if(state==='playing'){
      replay.hidden=false
      note.textContent='本局继续计分，重试可回到这道题的起点。'
    }else if(state==='won'||state==='miss'){
      finished=true
      body.setAttribute('role','status')
      badge.textContent=state==='won'?'小挑战完成':'这次没达成'
      note.textContent=describe(s)
      replay.hidden=false
    }
  }
  return {
    step,observing:()=>!!watch&&!finished&&!disposed,
    destroy(){disposed=true;watch=null;strip.remove();launch.remove();if(box.open)box.close();box.remove()}
  }
}
