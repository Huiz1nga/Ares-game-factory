// Optional narrow-screen companion. Read a public snapshot, return one line
// or '' (keep the normal hint). No renderer, timer, inferred answer or state.
export function compactStatus(config,snapshot){
  const s=snapshot
  if(!config||!s||s.status!=='playing'||(s.mode!=null&&s.mode!=='playing'))return ''
  const {engine,pattern}=config
  if(s.engine!=null&&s.engine!==engine||s.pattern!=null&&s.pattern!==pattern)return ''
  const n=v=>Number.isSafeInteger(v)&&v>=0
  const word=v=>typeof v==='string'&&v.length>0&&!/[\r\n]/.test(v)
  const seconds=v=>Number.isFinite(v)&&v>0?(v<1?'不足1秒':Math.ceil(v)+'秒内'):''
  const time=v=>String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0')
  if(engine==='survive'){
    // Pair labels refer to the two visible items relative to each other,
    // never to the player; they change only when a new pair actually appears.
    if(!n(s.hp)||!s.hp||!Array.isArray(s.foes))return ''
    const hp='生命'+s.hp
    if(s.foes.some(f=>f?.state==='aim'))return hp+' · 侧移避红线'
    if(!Array.isArray(s.cores)||s.cores.length!==2)return ''
    const a=s.cores.find(p=>p?.kind==='gold'),b=s.cores.find(p=>p?.kind==='wind')
    if(!a||!b||![a.x,a.y,b.x,b.y].every(Number.isFinite))return ''
    const dx=b.x-a.x,dy=b.y-a.y
    if(dx===0&&dy===0)return ''
    const pair=Math.abs(dx)>=Math.abs(dy)?
      (dx>0?'左护盾 右提速':'左提速 右护盾'):
      (dy>0?'上护盾 下提速':'上提速 下护盾')
    return hp+' · 靠近拾取 '+pair
  }
  if(!['sweep','pulse','switch'].includes(pattern)||s.pattern!==pattern)return ''
  if(engine==='dispatch'){
    if(!Array.isArray(s.lanes)||s.lanes.length!==3||!s.lanes.every(l=>l&&word(l.name)))return ''
    if(pattern==='switch'){
      if(!seconds(s.remaining)||![s.order,s.stock].every(row=>Array.isArray(row)&&row.length===2&&row.every(n)))return ''
      const [f,p]=s.stock,[u,v]=s.order
      const pack=s.lanes.find(l=>l.id===2)
      if(!pack||!n(pack.assigned)||!n(pack.workers)||![1,2].includes(s.packSlots))return ''
      const left='余'+Math.ceil(s.remaining)+'秒 '
      if(pack.assigned>s.packSlots)return left+'冷箱限'+s.packSlots+'艇 · 调走多余艇'
      if(f<u||p<v)return left+'备果'+f+'/'+u+' 纸'+p+'/'+v
      if(pack.workers>0)return left+'装箱到岗'+pack.workers+'艇'
      if(pack.assigned>0)return left+'装箱途中'+pack.assigned+'艇'
      return left+'料齐 · 装箱限'+s.packSlots+'艇'
    }
    let lane
    if(pattern==='pulse'){
      const w=s.window
      if(!w||!n(w.id)||!seconds(w.remaining))return ''
      lane=s.lanes.find(l=>l.id===w.id)
      if(lane?.stage!=='now'||lane.need!==w.need||lane.remaining!==w.remaining)return ''
    }else{
      // Earliest currently open port. Never promote a sealed or future port.
      for(const l of s.lanes){
        if(typeof l.ready!=='boolean'||l.ready&&!seconds(l.remaining))return ''
        if(l.ready&&(!lane||l.remaining<lane.remaining))lane=l
      }
    }
    if(!lane||![1,2].includes(lane.need)||!n(lane.workers)||!n(lane.incoming))return ''
    const flight=lane.incoming?' 在途'+lane.incoming:''
    const timeLeft=lane.remaining<1?'不足1秒':'约'+Math.round(lane.remaining)+'秒'
    return lane.name+timeLeft+' 需'+lane.need+'艇 已到'+lane.workers+flight
  }
  if(engine!=='deduce'||!n(s.phase)||s.phase>2||!n(s.selected)||!Array.isArray(s.options))return ''
  const ticket=s.options[s.selected]
  if(!word(ticket?.town)||!n(s.settling)||s.settling>0)return ''
  if(word(s.feedback))return s.feedback
  if(pattern==='pulse')return word(s.prompt)?'第'+(s.phase+1)+'步 '+s.prompt:''
  if(s.phase===2){
    if(!Array.isArray(s.proof)||s.proof.length!==2||!s.proof.every(i=>i===-1||n(i)&&i<s.options.length))return ''
    const done=s.proof.filter(i=>i!==-1).length
    return '已核'+done+'/2 · '+(done===2?'确认送往'+ticket.town:'先核记录')
  }
  if(!Array.isArray(s.notes)||!word(s.notes[s.phase]))return ''
  const note=s.notes[s.phase].replace(/\s+/g,'')
  if(pattern==='switch'){
    if(!word(ticket.mark)||!n(ticket.stripes))return ''
    return '核'+(s.phase+1)+' '+note+' · '+ticket.mark+'扣'+ticket.stripes+'纹'
  }
  if(!n(ticket.depart)||ticket.depart>=1440||!n(ticket.minutes))return ''
  const when=time(ticket.depart)
  return s.phase===0?'查发车'+when+' · '+note:'查'+when+'+'+ticket.minutes+'分 · '+note
}
