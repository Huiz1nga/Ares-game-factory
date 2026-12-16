const by=id=>document.getElementById(id)
const text=(id,t)=>by(id).textContent=t
const ctx=context(location.href)
const state={text:'',action:'',effect:'',decision:''}
const picks=new Map()
const themes=matchMedia('(prefers-color-scheme: dark)')
let manual=false,selected,active=[]
function theme(on){
  document.documentElement.dataset.theme=on?'dark':'light'
  by('theme').setAttribute('aria-label',on?'切换到浅色':'切换到深色')
  by('theme').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(on?'<circle cx="12" cy="12" r="6"/><path stroke="currentColor" stroke-width="2" d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>':'<path d="M19 16A9 9 0 0 1 8 4 9 9 0 1 0 19 16Z"/>')+'</svg>'+(on?'浅色':'深色')
  if(selected)show()
}
function choose(c){
  selected=c
  for(const button of by('list').children)button.setAttribute('aria-pressed',String(button.dataset.id===c.id))
  show()
  by('question').focus({preventScroll:true})
  by('hero').scrollIntoView({block:matchMedia('(max-width:860px)').matches?'start':'nearest'})
}
function show(){
  const c=selected,h=landing(c,compact),pick=picks.get(c.id)??null
  text('ribbon',h.group+' · '+(c.g===4?'第 '+c.tab+' 组':c.tab))
  by('art').innerHTML=poster(c,pick)
  text('crumb',c.action+' / '+c.decision+'　·　看'+c.effect)
  text('question',c.q)
  text('prompt',c.prompt)
  for(const [j,id] of ['a','b'].entries()){
    const button=by(id)
    button.textContent=c.choices[j]
    button.setAttribute('aria-pressed',String(pick===j))
    if(pick!==null){
      const outcome=document.createElement('strong')
      outcome.textContent=c.results[j]
      button.append(outcome)
    }
    button.onclick=()=>{picks.set(c.id,j);show()}
  }
  text('readout',pick===null?'先选一个做法，就能比较两种结果。':c.why)
  text('hint',h.hint)
  text('step',c.step)
  by('go').setAttribute('href',h.file)
  const direct=c.g===2&&!compact
  by('full').hidden=!direct
  if(direct){
    by('full').setAttribute('href',landing(c,true).file)
    text('hint',h.hint+' · 整册内点同名页签')
  }else by('full').removeAttribute('href')
  by('go').textContent='打开'+(direct?'「'+c.tab+'」':h.group)
  const arrow=document.createElement('span')
  arrow.textContent='↗';arrow.setAttribute('aria-hidden','true')
  by('go').append(arrow)
  by('go').setAttribute('aria-label','打开'+h.group+'，'+h.hint+'，在新标签打开')
}
function refresh(){
  state.text=by('search').value
  for(const key of ['effect','decision'])state[key]=by(key).value
  active=find(state,ctx)
  for(const tab of document.querySelectorAll('.tabs button'))tab.setAttribute('aria-pressed',String(state.action===tab.dataset.action))
  text('count',active.length+' 个实验 · 点击预览')
  by('match').hidden=!ctx.engine
  const matched=active.filter(c=>rank(c,ctx)).length
  if(ctx.engine)text('match',engineNames[ctx.engine]+(matched?'相关 · '+matched+' 项优先':'暂无匹配 · 按动作浏览'))
  by('grid').hidden=!active.length
  by('empty').hidden=!!active.length
  by('jumpList').hidden=!active.length
  text('jumpList','挑选实验 · '+active.length+' 项 ↓')
  by('list').replaceChildren()
  by('list').scrollTop=0
  selected=active[0]
  if(!selected){by('go').removeAttribute('href');by('full').removeAttribute('href');return}
  for(const c of active){
    const button=document.createElement('button')
    button.type='button'
    button.dataset.id=c.id
    button.className='entry'
    button.setAttribute('aria-pressed',String(c===selected))
    button.innerHTML=icon(c)+'<span><small>'+(rank(c,ctx)?'<em>相关</em>':'')+(c.g===4?c.title:c.tab)+' · '+c.decision+' · '+c.effect+'</small>'+c.q+'</span><i aria-hidden="true">›</i>'
    button.onclick=()=>choose(c)
    by('list').append(button)
  }
  show()
}
for(const key of ['effect','decision']){
  for(const value of new Set(items.map(c=>c[key])))by(key).add(new Option(value,value))
  by(key).onchange=refresh
}
for(const label of ['',...new Set(items.map(c=>c.action))]){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=label||'全部'
  button.dataset.action=label
  button.onclick=()=>{state.action=label;refresh()}
  by('match').before(button)
}
function clearAll(){
  for(const key of ['search','effect','decision'])by(key).value=''
  state.action=''
  refresh()
}
by('search').oninput=refresh
by('clear').onclick=clearAll
by('reset').onclick=()=>{clearAll();by('search').focus()}
by('theme').onclick=()=>{manual=true;theme(document.documentElement.dataset.theme!=='dark')}
themes.addEventListener('change',()=>{if(!manual)theme(themes.matches)})
theme(themes.matches)
refresh()
