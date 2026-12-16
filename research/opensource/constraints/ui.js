const el=id=>document.getElementById(id)
const put=(id,text)=>{el(id).textContent=text}
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on))
let id='store',variant=1,path=[],answer=4,assist=false,visible=0
const labels=['甲','乙','丙','丁','戊','己']
const tabs=designs.map(d=>{
  const button=document.createElement('button')
  button.textContent=d.tab
  button.onclick=()=>{id=d.id;variant=pairs.find(p=>p.id===id).variant;answer=4;assist=false;path=[];render()}
  document.querySelector('nav').append(button)
  return button
})
const outcomes=s=>s.id==='proof'?(value(s)?'已确认':'未确认'):value(s)+design(s.id).unit
function render(note=''){
  const d=design(id),result=resume(id,variant,path,answer),s=result.state
  visible=result.events.length
  const main=document.querySelector('main')
  main.classList.toggle('ongoing',visible>0)
  if(!visible){main.classList.remove('showrules');el('explain').setAttribute('aria-expanded','false');put('explain','规则')}
  const finished=done(s),opt=plan(s),ex=pairs.find(p=>p.id===id)
  const last=result.events.at(-1),order=result.events.map(e=>e.label)
  const legal=actions(s)
  const names=legal.filter(a=>opt.best.includes(a.key)).map(a=>a.name).join(' 或 ')
  const remain=s.max-s.turn
  tabs.forEach((tab,i)=>pressed(tab,designs[i]===d))
  put('tag','0'+(designs.indexOf(d)+1)+' / '+d.topic+(id==='proof'?' · 信件 '+labels[(answer+2)%6]:''))
  document.querySelector('h1').textContent=d.title
  document.querySelector('.goal').textContent=d.goal
  document.querySelector('.rule').textContent=d.rule
  for(let i=0;i<=1;i++){put('v'+i,d.settings[i]);pressed(el('v'+i),variant===i)}
  el('picture').innerHTML=illustration(s)
  el('picture').role='img'
  el('picture').setAttribute('aria-label',id==='proof'?indices(s.pool).map(i=>boats[i]+'有'+marks.filter((m,q)=>has(flags[i],q)).join('和')).join('，'):status(s))
  put('status',status(s));put('turn',s.turn+' / '+s.max+(id==='pay'?' 日':id==='proof'?' 问':' 步'))
  let help=''
  if(id==='store')help='木和花各占一格。腾空优先退木，不给邮票。'
  if(id==='map')help='珊瑚圈标当前位置，打勾的岛已盖印。绿泉'+(has(s.seen,2)?'已经用过。':'只补一次。')
  if(id==='queue')help='待抽从左取，回收从左往右记录。当前已回流 '+s.laps+' 次。'
  if(id==='proof')help='黄格表示有这项标记。旗、帆、铃、星分别指红旗、双帆、船铃、星徽。'
  if(id==='pay')help='现金包含本金。窑收在当天行动后入账，不能用来支付当天开窑费。'
  put('help',help)
  el('actions').replaceChildren()
  for(const a of legal){
    const b=document.createElement('button')
    b.dataset.key=a.key
    b.disabled=!a.ok
    const delta=opt.branches.find(x=>x.key===a.key)
    const cap=assist&&delta?(id==='proof'?' · 最多 '+delta.result+' 问':' · 终局至多 '+delta.result):''
    if(assist&&opt.best.includes(a.key)&&!(id==='map'&&!opt.result))b.className='best'
    b.textContent=a.name
    const detail=document.createElement('small')
    detail.textContent=a.detail+cap
    b.append(detail)
    b.onclick=()=>{path=path.slice(0,visible);path.push(a.key);render()}
    el('actions').append(b)
  }
  el('actions').hidden=finished
  el('result').hidden=!finished
  if(finished){
    const best=plan(start(id,variant)).result
    const verdict=id==='proof'?(value(s)?'已确认来信，剩 '+remain+' 问。':'还有多种解释。撤一步，试试更能区分船只的问题。'):
      id==='map'&&s.place!==5?'没能回港，印章未寄出。撤一步，留够回程水量。':
      '本局 '+outcomes(s)+' · 同档最高 '+best+d.unit+'。'+(value(s)===best?'已达到上限。':'撤一步，试试新走法。')
    put('result',verdict)
  }
  el('new').hidden=id!=='proof'
  el('undo').disabled=!visible
  pressed(el('assist'),assist)
  put('assist',assist?'藏提示':'看后果')
  const base=last?last.label+'　'+last.effect:'选一个动作开始。换档会重放你已走的步骤。'
  const suggestion=!assist||finished?'':id==='proof'?'　最坏还要 '+opt.result+' 问。'+(opt.result>remain?'剩余机会已不够保证成功。':'可以问 '+names):
    '　'+(opt.result===0&&id==='map'?'这条路已无法带印回港。':'想达到 '+opt.result+d.unit+'，下一步可选 '+names+'。')
  put('callout',result.blocked?'原路线第 '+result.blocked+' 步'+(finished?'前本局已结束。':'已不可执行。')+'已停在最后有效位置。切回可恢复。':(note||base)+suggestion)
  el('tape').replaceChildren()
  if(!visible)put('tape','还没出发')
  for(const [i,evt] of result.events.entries()){
    const item=document.createElement('button')
    const n=document.createElement('b');n.textContent=i+1;item.append(n)
    item.append(document.createTextNode(evt.label+(id==='proof'?evt.effect[0]:'')))
    item.title=evt.effect
    item.onclick=()=>{path=path.slice(0,i+1);render()}
    el('tape').append(item)
  }
  const other=resume(id,1-variant,path.slice(0,visible),answer)
  put('recap',visible?'同样的操作换到「'+d.settings[1-variant]+'」'+(other.blocked?'，第 '+other.blocked+' 步前停止。':'，'+status(other.state)+'。'):'')
  for(const key of ['a','b']){
    const trial=example(id,variant,key)
    put(key,key.toUpperCase()+' · '+(trial.blocked?'第 '+trial.blocked+' 步受阻':outcomes(trial.state)))
  }
  put('why','当前为「'+d.settings[variant]+'」'+(id==='proof'?'。示例用信件甲':'')+'。'+((variant!==ex.variant&&ex.otherWhy)||ex.why))
  const answerInfo=id==='proof'?' · 信件'+labels[(answer+2)%6]:''
  const tape=result.events.map(e=>e.label+(id==='proof'?e.effect[0]:'')).join(' → ')
  const outcome=finished?(id==='proof'?outcomes(s):'结算 '+outcomes(s)):(id==='proof'?'最坏需 '+opt.result+' 问':'剩余最优结算 '+opt.result+d.unit)
  put('ticket',d.topic+' · '+d.settings[variant]+answerInfo+'。'+(tape||'尚未行动')+'。'+status(s)+'。'+outcome+'。'+(result.blocked?'原路线第 '+result.blocked+' 步已不可用。':'')+el('recap').textContent)
  put('author',d.author)
  el('refs').replaceChildren()
  for(const key of d.refs){
    const p=document.createElement('p')
    p.textContent=references[key]
    el('refs').append(p)
  }
}
for(const key of ['a','b'])el(key).onclick=()=>{
  answer=4;path=example(id,variant,key).path
  render('示例 '+key.toUpperCase()+' 已走完。点记录中的步骤可以重走后半程。')
}
for(let i=0;i<=1;i++)el('v'+i).onclick=()=>{variant=i;render()}
el('explain').onclick=()=>{
  const show=document.querySelector('main').classList.toggle('showrules')
  el('explain').setAttribute('aria-expanded',String(show))
  put('explain',show?'收起':'规则')
}
el('reset').onclick=()=>{path=[];render()}
el('undo').onclick=()=>{path=path.slice(0,visible-1);render()}
el('assist').onclick=()=>{assist=!assist;render()}
el('new').onclick=()=>{path=[];answer=(answer+1)%6;render()}
render()
