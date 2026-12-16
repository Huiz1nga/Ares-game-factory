// Runs inside the recipient's file. It must not close over the studio or import network modules.
// This tag distinguishes different playable configurations. Use SHA-256 for integrity.
export function revisionTag(config){
  let tag=2166136261
  for(const char of JSON.stringify(config))tag=Math.imul(tag^char.charCodeAt(0),16777619)
  return (tag>>>0).toString(16).padStart(8,'0')
}
// One optional prior target can travel with the file. Its only purpose is a
// one-click, same-settings comparison, not a saved game or edit history.
export function targetLabel(config,target=config.target){
  if(config.engine==='settle'&&config.pattern==='sweep')return '入住 '+target+' 人'
  if(config.engine==='harvest')return '交付 '+target+' 瓶'
  if(config.engine==='promise')return '送达 '+target+' 封信'
  if(config.engine==='roster')return '赢下 '+target+' 轮'
  if(config.engine==='traverse')return '点亮 '+target+' 盏灯'
  if(config.engine==='workshop')return '完成 '+target+' 笔订单'
  if(config.engine==='survive')return '收集 '+target+' 枚能量'
  if(config.engine==='quest')return '完成 '+target+' 次任务'
  return '得分达到 '+target
}
export function portableEditor(createScene,mountPlayer,createGestures,openingPrompt,revisionTag,targetLabel,receiptFor,receiptLine,batonKit,mountBaton,host=null,choice=null){
  const $=query=>document.querySelector(query)
  const original=JSON.parse($('#zc-config').textContent)
  const kit=batonKit()
  let receivedPoint
  try{receivedPoint=JSON.parse($('#zc-baton').textContent)}catch{receivedPoint={}}
  let receivedTake=null
  try{receivedTake=JSON.parse($('#zc-take')?.textContent||'null')}catch{}
  let receivedTicket=null
  try{receivedTicket=choice?.goals?.clean(JSON.parse($('#zc-ticket')?.textContent||'null'),kit,original,receivedPoint)}catch{}
  const variations=JSON.parse($('#zc-variations').textContent)
  const incoming=JSON.parse($('#zc-compare').textContent)
  const note=receiptLine(JSON.parse($('#zc-note').textContent),original,variations)
  const compare=[3,5,7].includes(incoming)&&incoming!==original.target?incoming:null
  const patterns=$('#pattern'), goal=$('[data-challenge]')
  // Capture the static template before any runtime DOM, accessibility state or canvas is added.
  const bridge=!!host||location.href==='about:srcdoc'&&document.documentElement.hasAttribute('data-workbench')
  document.documentElement.removeAttribute('data-workbench')
  // Only a first view in the local screening room can ask to start in the
  // middle. Strip this hint before cloning the sender's download template.
  const jump=document.documentElement.getAttribute('data-first-tick')
  document.documentElement.removeAttribute('data-first-tick')
  let firstTick=location.href==='about:srcdoc'&&/^\d{1,3}$/.test(jump||'')?Number(jump):0
  const template=host?.template||document.documentElement.cloneNode(true)
  const labels={
    pattern:Object.fromEntries(Object.entries(variations).map(([k,v])=>[k,v.verb])),
    world:{neon:'夜色都市',alpine:'雪岭晨光',dusk:'落日沙海',ink:'水墨江山'},
    feel:{flow:'平顺',snap:'灵敏',weight:'惯性'},
    difficulty:{easy:'轻松',normal:'标准',hard:'挑战'},
    look:{ember:'余烬沙尘',spectrum:'参考配色',gallery:'天然光影',tech:'冷光电子',noir:'夜雨灯影',candy:'糖霜色',
      pastel:'暖阳斑影',duskfilm:'旧片暖光',pixel:'街机像素',deep:'幽夜薄雾',paper:'印刷纸本',mystic:'流萤幻境',
      violet:'梦境色散',field:'林荫',clean:'几何平涂',mono:'黑白剪影',cosmos:'深空星轨',ocean:'潮汐水光',
      vintage:'铜色旧梦',manga:'漫画网点',anime:'风中花瓣',aurora:'极光雪原'},
    tempo:{think:'松键留白',relaxed:'舒缓速度',quick:'紧凑速度',watch:'松键观察',strike:'得分顿挫',steady:'连贯节奏'}
  }
  const fields=['pattern','world','feel','difficulty'], extras=['look','tempo']
  let saved={...original},active
  // Only a locally rebuilt frame accepts a direct question from its host.
  // No unsolicited messages. The one-shot port is local to this page.
  // A bounded local resume is discarded on settings change and cannot be shared.
  if(bridge)window.addEventListener('message',event=>{
    if(event.source!==window.parent||event.data!=='zc-read-settings'||event.ports.length!==1)return
    active?.pause()
    let local=null
    try{local=active?.localResume?.()||null}catch{}
    event.ports[0].postMessage({config:saved,local})
    event.ports[0].close()
  })
  const form=$('.changes')
  const steps=[3,5,7], offer=$('#carry')
  const sendNote=$('#send-note')
  const received=$('#received-note')
  received.hidden=!note
  if(note)received.textContent='收到的改动　'+note
  let lastNote='',lastShareTarget=null
  function changeTarget(n){
    if(!steps.includes(n)||n===saved.target)return
    saved.target=n
    render()
  }
  $('#targets').onclick=e=>{
    const b=e.target.closest('button[data-target]')
    if(b)changeTarget(Number(b.dataset.target))
  }
  $('#compare-switch').onclick=()=>{
    if(compare===null)return
    changeTarget(saved.target===compare?original.target:compare)
  }
  function showTargets(){
    const n=saved.target,changed=n!==original.target
    for(const b of $('#targets').querySelectorAll('button')){
      const t=Number(b.dataset.target)
      b.setAttribute('aria-pressed',String(t===n))
      b.setAttribute('aria-label',targetLabel(saved,t))
    }
    $('#target-caption').textContent=targetLabel(saved)
    $('#carry-row').hidden=!changed
    if(n!==lastShareTarget)offer.checked=false
    lastShareTarget=n
    $('#carry-label').textContent=changed?'附上原目标 '+original.target+'，让朋友对照试玩':''
    $('#compare-panel').hidden=compare===null
    if(compare!==null){
      $('#compare-info').textContent='收到的目标改动　'+compare+' → '+original.target
      $('#compare-switch').textContent=n===compare?'回到 '+original.target:'试试 '+compare
    }
    const text=receiptLine(receiptFor(original,saved),saved,variations)
    $('#note-row').hidden=!text
    if(lastNote!==text)sendNote.checked=false
    lastNote=text
    $('#note-label').textContent=text?'附上改动说明　'+text:''
    const changes=[]
    if(changed)changes.push('目标 '+original.target+' → '+n)
    for(const key of fields)if(saved[key]!==original[key])changes.push(labels[key][original[key]]+' → '+labels[key][saved[key]])
    if((original.challenge||'')!==(saved.challenge||''))changes.push(saved.challenge?'开启进阶':'取消进阶')
    if((original.composition||'')!==(saved.composition||''))changes.push(saved.composition?'换了背景构图':'恢复默认构图')
    for(const key of extras)if(original[key]&&!saved[key])changes.push('移除'+(labels[key][original[key]]||'附加效果'))
    $('#delta').textContent=changes.length?'本次改动　'+changes.join(' · '):'设置与收到的版本相同'
  }
  const updateHost=host?.art?.(form,createScene,labels.world,next=>{saved=next;render()})
  function render(retrace=null){
    updateHost?.(saved)
    active?.destroy()
    active=mountBaton($('#game'),createScene,{...saved},createGestures,openingPrompt,mountPlayer,kit,{
      take:!retrace&&!receivedTicket&&!receivedPoint&&kit.tag(saved)===kit.tag(original)?receivedTake:null,
      firstTick,exportTake:take=>exportGame(null,take),
      ticket:!retrace&&kit.tag(saved)===kit.tag(original)?receivedTicket:null,invite:ticket=>exportGame(ticket),
      choice,retrace,received:!retrace&&kit.tag(saved)===kit.tag(original)?receivedPoint:null,localResume:bridge,download:()=>$('#download').click(),
      onPoint(attached,detail){
        $('#share-start').textContent=attached?'朋友将从接力点开始'+(detail?' · '+detail:''):'朋友将从头开始'
      }
    })
    firstTick=0
    const rule=variations[saved.pattern]
    patterns.replaceChildren(...Object.entries(variations).map(([k,v])=>{
      const option=new Option(v.verb,k)
      option.disabled=!!saved.challenge&&!v.goal
      if(option.disabled)option.textContent+='（先取消进阶）'
      return option
    }))
    if(Object.keys(variations).length===1){patterns.disabled=true;patterns.parentElement.firstElementChild.textContent='本局规则'}
    $('#decision').textContent=rule.choice
    $('#risk').textContent=rule.cost
    $('#advanced').hidden=!rule.goal
    goal.checked=!!saved.challenge
    $('#task').textContent=rule.goal?rule.goal+' · '+rule.tasks[saved.target]:''
    for(const key of fields)$('[data-change='+key+']').value=saved[key]
    for(const key of extras){
      const control=$('[data-keep='+key+']')
      control.parentElement.hidden=!original[key]||(key==='tempo'&&original.engine==='pulse')
      control.checked=!!saved[key]
      control.nextElementSibling.textContent='保留'+(labels[key][original[key]]||'附加效果')
    }
    const extra=extras.filter(key=>saved[key]&&!(key==='tempo'&&saved.engine==='pulse')).map(key=>labels[key][saved[key]]).filter(Boolean)
    showTargets()
    const objective='本局目标　'+targetLabel(saved)+(saved.challenge&&rule.goal?' · '+rule.goal:'')
    $('#objective').textContent=objective+(receivedTicket&&kit.tag(saved)!==kit.tag(original)?' · 新版已移除原题':'')
    $('#save-goal').textContent=objective
    $('#state').textContent=rule.verb+(saved.challenge?' · '+rule.goal:'')+'　场景 '+labels.world[saved.world]+'　操控 '+labels.feel[saved.feel]+'　难度 '+labels.difficulty[saved.difficulty]+(extra.length?'　'+extra.join('、'):'')
  }
  form.addEventListener('change',event=>{
    const control=event.target,{change,keep}=control.dataset
    const retrace=control===goal?active?.previous?.():null
    if(control===goal&&variations[saved.pattern].goal){
      if(goal.checked)saved.challenge='decision'
      else delete saved.challenge
    }else if(fields.includes(change)&&Object.hasOwn(labels[change],control.value)){
      if(change==='pattern'&&saved.challenge&&!variations[control.value].goal){
        patterns.value=saved.pattern
        return
      }
      saved[change]=control.value
    }else if(extras.includes(keep)){
      for(const key of keep==='look'?['look','grade']:['tempo']){
        if(control.checked&&original[key])saved[key]=original[key]
        else delete saved[key]
      }
      // Reinsert restored layers in their original JSON order, without
      // restoring other layers the recipient chose to remove.
      if(control.checked){
        const ordered={...original,...saved}
        for(const key of Object.keys(original))if(!Object.hasOwn(saved,key))delete ordered[key]
        saved=ordered
      }
    }else return
    render(retrace)
    if(retrace){
      const button=$('#game [data-baton=retrace]')
      button?.scrollIntoView({block:'center'});button?.focus({preventScroll:true})
    }
  })
  $('#restore').onclick=()=>{saved={...original};render()}
  $('#jump-form').onclick=()=>{
    active.pause()
    $('.share-col').scrollIntoView({block:'start'})
    $('[data-target][aria-pressed="true"]')?.focus({preventScroll:true})
  }
  $('#jump-game').onclick=()=>{
    $('#objective').scrollIntoView({block:'start'})
    $('#game button:not(:disabled)')?.focus({preventScroll:true})
  }
  $('#save-settings').onclick=()=>{
    active.pause()
    const blob=new Blob([JSON.stringify(saved,null,2)],{type:'application/json'})
    const url=URL.createObjectURL(blob),a=document.createElement('a')
    a.href=url
    a.download='zaochang-settings-'+saved.engine+'-'+revisionTag(saved)+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  $('#download').onclick=()=>exportGame()
  function exportGame(ticket=null,record=null){
    // No history is forwarded. A checked comparison includes one number
    // from this handoff only, and never a previous recipient's number.
    const base=offer.checked&&saved.target!==original.target?original.target:null
    const note=sendNote.checked?receiptFor(original,saved):null
    active.pause()
    const take=choice?.takes?.clean(kit,saved,record)||null
    if(record&&(!take||ticket))return false
    const baton=take?null:active.baton?.()||null
    if(ticket&&!choice?.goals?.clean(ticket,kit,saved,baton))return false
    const clone=template.cloneNode(true)
    const data=clone.querySelector('#zc-take')
    if(data)data.textContent=JSON.stringify(take)
    if(take&&!data)return false
    clone.querySelector('#zc-ticket').textContent=JSON.stringify(ticket)
    clone.querySelector('#zc-baton').textContent=JSON.stringify(baton)
    clone.querySelector('#zc-note').textContent=JSON.stringify(note)
    clone.querySelector('#zc-compare').textContent=JSON.stringify(base)
    clone.querySelector('#zc-config').textContent=JSON.stringify(saved).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
    const blob=new Blob(['<!doctype html>'+clone.outerHTML],{type:'text/html'})
    const url=URL.createObjectURL(blob),link=document.createElement('a')
    link.href=url
    link.download='zaochang-remix-'+saved.engine+'-'+revisionTag({...saved,...(base===null?{}:{targetFrom:base}),...(note?{note}:{}),...(baton?{baton}:{}),...(ticket?{ticket}:{}),...(take?{take}:{})})+'.html'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
    return true
  }
  render()
}

// Compiled only for quest. Neither this installer nor its labels are shipped
// with another game. No reference data or player-supplied text enters source.
export function installQuestChoices(form,createScene,worldLabels,apply){
  const names={...worldLabels}
  const art=document.createElement('div')
  art.dataset.questControls=''
  const label=document.createElement('label')
  label.append('背景构图')
  const select=document.createElement('select')
  select.setAttribute('data-composition','')
  select.setAttribute('aria-describedby','quest-art-note')
  label.append(select)
  const note=document.createElement('div')
  note.id='quest-art-note'
  note.className='notes'
  note.style.marginTop='6px'
  note.setAttribute('role','status')
  art.append(label,note)
  form.querySelector('[data-change=world]').parentElement.after(art)
  const undo=document.createElement('button')
  undo.type='button'
  undo.id='undo'
  undo.dataset.questControls=''
  undo.textContent='撤回上一步'
  form.querySelector('#restore').before(undo)
  const designs={
    ink:{key:'waterwheel',before:'茶阁',after:'水车',tip:'水车在左上方，溪面从山脚展开。'},
    neon:{key:'station',before:'飞鲸',after:'高架站',tip:'高架站横跨上方，街道从两侧展开。'}
  }
  // Do not advertise a renderer that is absent from an older export or
  // disabled by this browser. Compare two throw-away opening frames only
  // once per distinct world/treatment. No second player or animation loop.
  const checks=new Map()
  function supported(config,key){
    if(typeof OffscreenCanvas!=='function'||typeof Path2D!=='function'||typeof Proxy!=='function')return false
    const signature=JSON.stringify([config.world,config.look,config.grade,config.pattern])
    if(checks.has(signature))return checks.get(signature)
    let ok=false
    try{
      const a={...config}
      delete a.composition
      const b={...a,composition:key}
      const canvas=document.createElement('canvas')
      canvas.width=960;canvas.height=540
      const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
      const frame=c=>{
        createScene(c).draw(ctx)
        return ctx.getImageData(0,0,960,320).data
      }
      const left=frame(a)
      canvas.width=960
      const right=frame(b)
      let n=0
      for(let i=0;i<left.length;i+=16){
        if(Math.max(Math.abs(left[i]-right[i]),Math.abs(left[i+1]-right[i+1]),Math.abs(left[i+2]-right[i+2]))>=8&&++n>=64){
          ok=true;break
        }
      }
    }catch{}
    checks.set(signature,ok)
    return ok
  }
  const stack=[]
  let current=null,back=false
  select.onchange=()=>{
    const d=designs[current.world]
    if(!d||select.disabled||!['',d.key].includes(select.value))return
    const next={...current}
    if(select.value)next.composition=d.key
    else delete next.composition
    apply(next)
  }
  undo.onclick=()=>{
    if(!stack.length)return
    back=true
    try{apply(stack.pop())}finally{back=false}
  }
  return saved=>{
    const d=designs[saved.world]
    const ready=!!d&&supported(saved,d.key)
    const dropped=!!saved.composition&&(!ready||saved.composition!==d.key)
    if(!ready||saved.composition!==d.key)delete saved.composition
    worldLabels[saved.world]=names[saved.world]+(saved.composition?' · '+d.after:'')
    // revisionTag hashes key order. Turning a layer off and back on must
    // give the same file name as the original design.
    for(const key of ['look','grade','tempo','challenge','composition']){
      if(!Object.hasOwn(saved,key))continue
      const value=saved[key]
      delete saved[key]
      saved[key]=value
    }
    if(!back&&current&&JSON.stringify(saved)!==JSON.stringify(current)){
      stack.push(current)
      if(stack.length>24)stack.shift()
    }
    current={...saved}
    undo.disabled=!stack.length
    undo.style.opacity=undo.disabled?'.55':'1'
    label.hidden=!ready
    select.disabled=!ready
    select.replaceChildren()
    if(ready){
      select.append(new Option(d.before+' · 默认',''),new Option(d.after,d.key))
      select.value=saved.composition||''
    }
    note.textContent=!d?'这个世界使用默认背景。':
      !ready?'本机无法切换构图，已使用默认背景。':
      saved.composition?d.tip:'可换成'+d.after+'。只换背景，改动后重新开局。'
    if(dropped&&ready)note.textContent='已切换世界。'+note.textContent
  }
}

// Attach the extra art controls at the saved-design boundary after the
// clean template is captured. Only quest needs the optional controls.
// Only fixed local source is composed, never recipe values. Fail closed when
// the shared editor changes instead of exporting a half-working control.
export function questEditorSource(){
  let body=portableEditor.toString()
  function insert(at,code,after=''){
    if(body.split(at).length!==2)throw Error('分享版编辑器已更新，请检查构图接入点。')
    body=body.replace(at,()=>code+at+after)
  }
  insert('function render(retrace=null){','const refreshArt=('+installQuestChoices.toString()+')(form,createScene,labels.world,next=>{saved=next;render()})\n  ','\n    refreshArt(saved)')
  return body
}
