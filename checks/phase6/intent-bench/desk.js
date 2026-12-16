'use strict'
;(()=>{
  const $=id=>document.getElementById(id)
  const set=(id,text)=>{$(id).textContent=text}
  const node=(type,text)=>{const el=document.createElement(type);el.textContent=text;return el}
  const own={id:'own',category:'自拟',need:'先明确一个想亲手完成的动作，再看看三款组合是否仍能做到。',limit:'检查被排除的动作有没有混入，以及做不到的部分有没有提前告诉你。'}
  const categories=Array.from(new Set(intentCards.map(x=>x.category)))
  const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname)&&['http:','https:'].includes(location.protocol)
  const studio=local?'/studio/forge/?idea=1':'http://127.0.0.1:47361/studio/forge/?idea=1'
  const data={practice:{cursor:0,entries:new Map(),dirty:false},self:{cursor:0,entries:new Map(),dirty:false}}
  const state=()=>data[mode]
  let mode='practice',open=false
  const isSelf=()=>mode==='self'
  const card=()=>intentCards[state().cursor]||own
  const activeText=()=>card()===own?$('custom').value.trim():card().idea
  const cuts={
    reach:[['stopped','没拿到三款'],['asked','停在具体追问'],['offered','看到了三款'],['played','实际进入试玩']],
    fidelity:[['kept','动作保住了'],['explained','说清了取舍'],['gap','有偏差'],['unknown','还无法判断']],
    cause:[['missed','漏问','需要我选，却替我决定了'],['missing','无机制','理解了方向，做不出关键一步'],['promise','错误承诺','明确说能做，试了做不到'],['intent','意图识别','没听懂、漏掉或选反了'],['scope','范围','超出能力，没先说清限制']]
  }
  const label=(k,v)=>cuts[k].find(x=>x[0]===v)?.[1]||''
  for(const [id,options] of Object.entries(cuts))for(const [key,title,note] of options){
    const el=node('label',''),input=document.createElement('input'),span=node('span',title)
    input.type='radio';input.name=id;input.value=key;el.className='pill'
    if(note)span.append(node('small',note))
    el.append(input,span);$(id).querySelector('div').append(el)
  }
  const readChoice=id=>$('judge').elements.namedItem(id).value
  const update=()=>{$('cause').hidden=readChoice('fidelity')!=='gap';set('formMsg','')}
  $('judge').onchange=update
  const titleOf=id=>id==='own'?'自拟':id+' · '+intentCards[Number(id)-1].category
  function navigation(){
    const s=state(),count=s.entries.size-Number(s.entries.has('own'))
    set('count',count+' / 24');$('progress').value=count
    set('mobileNo',card().id==='own'?'自拟':card().id+'/24')
    set('total',s.entries.size)
    $('items').replaceChildren()
    for(const cat of categories){
      const div=node('div','');div.className='line'
      div.append(node('span',cat))
      for(const c of intentCards.filter(t=>t.category===cat)){
        const b=node('button',c.id),done=s.entries.has(c.id)
        b.type='button';b.classList.toggle('done',done);b.dataset.id=c.id
        b.setAttribute('aria-label',cat+' '+c.id+(done?'，已记录':''))
        if(c.id===card().id)b.setAttribute('aria-current','true')
        b.onclick=()=>pick(Number(c.id)-1)
        div.append(b)
      }
      $('items').append(div)
    }
    $('own').hidden=!isSelf()
    set('own',s.entries.has('own')?'查看自拟记录':'＋ 用自己的想法')
  }
  function menu(visible){
    $('bank').classList.toggle('visible',visible)
    $('menu').setAttribute('aria-expanded',String(visible))
  }
  function render(){
    const c=card(),self=isSelf(),custom=c===own
    const done=state().entries.has(c.id)
    open=false
    menu(false);navigation()
    $('practice').setAttribute('aria-pressed',String(!self));$('self').setAttribute('aria-pressed',String(self))
    set('modeNote',self?'请本人实际操作后再记。不会显示演练答案。':'看本次工作台的匹配记录。演练不计入人评。')
    set('category',c.category);set('counter',custom?'单独记录':c.id+' / 24'+(done?' · 已记':''))
    $('prev').disabled=state().cursor===0;$('next').disabled=state().cursor>=23
    $('idea').hidden=custom
    set('idea',c.idea||'');$('draft').hidden=!custom
    $('custom').readOnly=custom&&done
    $('custom').disabled=!custom
    set('need',c.need);set('limit',c.limit)
    set('instruction',self?(done?'可复核或移除当前记录。':'复制想法 → 在工作台点「写一句想法」→「匹配三款参考」。先看首次回应，有合适的组合再试玩。'+'请用空白工作区。链接需本机服务运行，原句由你粘贴。'):'先想想自己会怎么做，再看工作台当时给出的结果。')
    set('message','');set('formMsg','')
    set('reveal',self?(done?'复核我的记录':'试过了，去记录'):'查看匹配结果 →')
    $('openStudio').hidden=!self
    if(self)$('openStudio').href=studio
    else $('openStudio').removeAttribute('href')
    $('judge').reset()
    $('response').hidden=true;$('simulation').hidden=self
    for(const id of ['result','raw','actual','boundary'])set(id,'')
    $('affirm').hidden=!self;$('reach').hidden=!self
    $('remove').hidden=!done
  }
  function pick(i){
    state().cursor=i;render()
    if($('prompt').getBoundingClientRect().top<0)$('prompt').scrollIntoView({block:'start'})
    if(card()===own)$('custom').focus({preventScroll:true})
    else $('idea').focus({preventScroll:true})
  }
  for(const id of Object.keys(data))$(id).onclick=()=>{
    if(id===mode)return
    mode=id;render();$('practice').scrollIntoView({block:'nearest'})
  }
  $('menu').onclick=()=>menu(!$('bank').classList.contains('visible'))
  $('own').onclick=()=>pick(24)
  $('prev').onclick=()=>pick(Math.max(0,state().cursor-1))
  $('next').onclick=()=>pick(Math.min(23,state().cursor+1))
  $('custom').oninput=()=>{
    set('message','')
    if(open){open=false;$('response').hidden=true;$('judge').reset()}
  }
  $('copy').onclick=async()=>{
    const text=activeText(),current=card(),source=mode
    if(!text){set('message','请先写下自己的想法。');return}
    try{
      await navigator.clipboard.writeText(text)
      if(current===card()&&source===mode)set('message','已复制，可粘贴到工作台。')
    }catch{
      if(current!==card()||source!==mode)return
      if(card()===own)$('custom').select()
      else{
        const range=document.createRange(),sel=window.getSelection()
        range.selectNodeContents($('idea'));sel.removeAllRanges();sel.addRange(range)
      }
      set('message','浏览器没有复制权限。文字已选中，请长按或用系统复制。')
    }
  }
  $('reveal').onclick=()=>{
    if(!activeText()){set('message','先写一条想法，实际试过后再记录。');return}
    const c=card(),row=state().entries.get(c.id)
    if(!open){
      if(!isSelf()){
        const m=intentMatches.samples[state().cursor]
        set('result',m.action?'确认三款后，进入了试玩':m.offered?'已给出三款，仍需补选':'这次没有选出三款')
        set('raw',m.reply)
        set('actual',m.action?'实际操作 · '+m.action:'')
        set('boundary',m.scope?'应用后说明 · '+m.scope:'')
      }
      $('response').hidden=false;open=true
      if(row)for(const k of ['reach','fidelity','cause'])if(row[k])$('judge').elements.namedItem(k).value=row[k]
      update()
    }
    $('response').scrollIntoView({block:'start'})
    if(!isSelf())$('result').focus({preventScroll:true})
    else $('reach').querySelector('input').focus({preventScroll:true})
  }
  $('judge').onsubmit=e=>{
    e.preventDefault()
    if(!open)return
    const c=card(),s=state(),self=isSelf()
    const fidelity=readChoice('fidelity'),cause=readChoice('cause')
    const m=intentMatches.samples[s.cursor]
    const reach=self?readChoice('reach'):m.action?'played':m.offered?'offered':'stopped'
    if(!reach||!fidelity||fidelity==='gap'&&!cause){set('formMsg','请选完当前判断，再保存。');return}
    if(self&&!$('tested').checked){set('formMsg','仅本人实际尝试后可记录。想先体验请切换到演练。');return}
    s.entries.set(c.id,{id:c.id,reach,fidelity,...(fidelity==='gap'?{cause}:{})})
    s.dirty=true
    const next=Array.from({length:24},(_,i)=>(s.cursor+i+1)%24).find(i=>!s.entries.has(intentCards[i].id))
    if(next===undefined||c===own){render();ledger()}
    else{pick(next);set('message','已记录 '+c.id+'。可在「记录与导出」中修改。')}
  }
  $('remove').onclick=()=>{
    const s=state()
    s.entries.delete(card().id);s.dirty=!!s.entries.size;render();set('message','已移除，可重新记录。')
  }
  function ledger(){
    const self=isSelf(),s=state()
    set('recordTitle',(self?'本人实测':'演练')+' · '+s.entries.size+' 条')
    set('note',self?'仅含本人明确确认的尝试。自拟题单独标记。':'仅含演练判断，不可计为真人反馈。')
    $('list').replaceChildren()
    if(!s.entries.size)$('list').append(node('p','还没有记录。选一条想法，试完后再来。'))
    for(const r of s.entries.values()){
      const row=node('button',titleOf(r.id))
      row.append(node('span',label('reach',r.reach)+' · '+(label('cause',r.cause)||label('fidelity',r.fidelity))))
      row.onclick=()=>{$('ledger').close();pick(r.id==='own'?24:Number(r.id)-1);$('reveal').click()}
      $('list').append(row)
    }
    $('download').disabled=!s.entries.size
    $('ledger').showModal()
  }
  $('records').onclick=ledger
  $('close').onclick=()=>$('ledger').close()
  $('download').onclick=()=>{
    const s=state()
    if(!s.entries.size)return
    const payload={schema:'zaochang.intent.v1',kind:isSelf()?'self-reported':'practice',set:intentMatches.seal,
      ...(isSelf()?{}:{capture:intentMatches.capture}),entries:[...s.entries.values()]}
    const u=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}))
    const a=node('a','');a.href=u;a.download='造场-'+(isSelf()?'本人实测':'仅演练')+'.json'
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),15000)
    s.dirty=false
    set('note','已请求下载，请确认文件保存成功后再关闭。')
  }
  window.addEventListener('beforeunload',e=>{if(data.self.dirty||data.practice.dirty){e.preventDefault();e.returnValue=true}})
  render()
})()
