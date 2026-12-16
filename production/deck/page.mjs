import {mount} from './index.mjs'
import {request,savedRow,workspace} from './workspace.mjs'
import {packetParts,intakeKey} from './protocol.mjs'
import {chooseGame} from '../choice.mjs'
import {games} from '../../library/database.mjs'
import {compile,editions} from './compiler.mjs'
import {samples,brief} from './samples.mjs'
const $=id=>document.getElementById(id)
const label={mint:'薄荷',dusk:'暮色',neon:'霓虹',ink:'墨线'}
let versions,current,version=1
const query=new URLSearchParams(location.search)
const fromStudio=query.has('saved')||query.getAll('brief').includes('1')
const plans=fromStudio?[]:samples.map(s=>compile(brief(s)))
function show(plan,returnToBoard=false) {
  const p=plan.params
  mount($('player'),plan)
  $('title').textContent=fromStudio?'原稿试玩':samples[current]?.name??'自定邮路'
  $('goal').textContent='投递 '+p.target+' 单，赚到至少 '+p.target*4+' 金币'
  $('edition').textContent=version===1?'首版':'试改 '+(version-1)
  $('restore').disabled=version===1
  for(const btn of $('samples').children) btn.setAttribute('aria-pressed',String(Number(btn.dataset.sample)===current))
  for(const [key,value] of Object.entries(p)) {
    const field=$('editor').elements[key]
    field.value=String(value)
    field.disabled=Object.hasOwn(plan.locks,key)
    for(const opt of field.options) opt.disabled=!!plan.excluded[key]?.some(v=>String(v)===opt.value)
  }
  $('note').textContent=plan.summary
  if(returnToBoard && matchMedia('(max-width:795px)').matches) {
    document.querySelector('.board .headline').scrollIntoView({block:'start'})
  }
}
function start(plan,index) {
  if(!plan.playable) {
    $('issue').textContent=[...plan.conflicts,...plan.gaps,...plan.questions].join(' ')+' 当前牌局已保留。'
    return
  }
  $('issue').textContent=''
  $('custom').open=false
  const moving=!!versions
  versions=editions(plan)
  current=index
  version=1
  show(plan,moving)
}
plans.forEach((plan,i)=>{
  const btn=document.createElement('button')
  btn.type='button'
  btn.dataset.sample=i
  const desc=document.createElement('span')
  const p=plan.params
  desc.textContent=p?[label[p.palette],p.target+' 单',p.forgiving?'可重选':'高风阻'].join(' · '):'参考不可用'
  btn.append(samples[i].name,desc)
  btn.disabled=!plan.playable
  btn.addEventListener('click',()=>start(plan,i))
  $('samples').append(btn)
})
$('editor').addEventListener('submit',event=>{
  event.preventDefault()
  if(!versions)return
  const {target,pace,forgiving,palette}=$('editor').elements
  try {
    const result=versions.edit({target:Number(target.value),pace:pace.value,forgiving:forgiving.value==='true',palette:palette.value})
    version++
    show(result,true)
  } catch(error){$('note').textContent=error.message+'，当前牌局已保留。'}
})
$('generate').addEventListener('submit',event=>{
  event.preventDefault()
  if(!fromStudio) start(compile({text:$('brief').value}),-1)
})
$('restore').addEventListener('click',()=>{
  if(!versions)return
  version=1
  show(versions.restore(),true)
})
$('help').addEventListener('click',()=>$('rules').showModal())
// 交接只读原稿。该模式从不回落到示例，也没有只提交文本、遗漏参考的入口。
async function fromDraft() {
  const box=$('handoff')
  box.hidden=false
  $('presets').hidden=true
  $('brief').value=''
  function stop(message,status='needs_input') {
    box.dataset.status=status
    $('decision').textContent=status==='unsupported'?'当前能力不足 · 未生成试玩':'需要确认 · 未生成试玩'
    $('reason').textContent=message+'\n请返回创作室处理原话和参考后再试。'
    document.querySelector('.board').hidden=true
    document.querySelector('aside').hidden=true
    $('help').hidden=true
  }
  const id=query.get('saved')
  let packet,saved
  try {
    if(id!==null) {
      if(query.has('brief')||query.getAll('saved').length!==1)return stop('不能同时打开交接稿和已保存作品。')
      saved=savedRow(id).brief
      packet={...saved.version?.draft,original:saved.original,choice:saved.choice}
      $('handoff-title').textContent='已保存作品 · 创作室原稿'
    } else {
      const raw=sessionStorage.getItem(intakeKey)
      if(raw===null)return stop('没有收到原稿，请使用创作室里的组牌入口。')
      packet=JSON.parse(raw)
    }
  } catch(error) {
    return stop(id===null?'无法读取此标签页的创作室原稿。':error.message)
  }
  const text=packet?.original?.text??packet?.text
  if(typeof text==='string') {
    $('original').textContent=text||'未填写原话'
    $('brief').value=text
  }
  try {
    const {original,choice}=packetParts(packet)
    const priorities=new Map([['must','必须'],['prefer','偏好'],['exclude','排除']])
    for(const p of original.picks) {
      const game=games.find(g=>g.id===p.gameId)
      const moment=game?.moments.find(m=>m.id===p.momentId)
      const item=document.createElement('li')
      item.textContent=priorities.get(p.priority)+' · '+(moment?moment.label:'未识别的参考 '+p.momentId)
      $('references').append(item)
    }
    const selected=chooseGame(original,choice)
    if(selected.kind==='choice')return stop(selected.canSelect?'请先选择航道或组牌。':'当前需求无法拆分为两个可交付的选项，请检查联机等额外条件。')
    const plan=selected.plan??compile(original)
    if(selected.kind!=='deck'||plan.status!=='ready'||!plan.playable||plan.sources.length!==original.picks.length) {
      const reasons=[...new Set([...plan.conflicts,...plan.gaps,...plan.questions])]
      return stop(reasons.join('\n')||'组牌需求或参考无法完整核对。',plan.status==='unsupported'?'unsupported':'needs_input')
    }
    const record=await request(saved?{op:'verify',brief:saved}:{op:'create',packet})
    if(record.choice==='deck') {
      $('selection').hidden=false
      $('selection').textContent='作者已选组牌送信，本版不含航道控速。'
    }
    await workspace(record,id,show)
    box.dataset.status='ready'
    $('decision').textContent='核对通过 · '+plan.sources.length+' 项参考'
  } catch(error){stop(error.message)}
}
if(fromStudio) await fromDraft()
else {
  const first=plans.findIndex(p=>p.playable)
  if(first>=0) start(plans[first],first)
  else start(compile({text:$('brief').value}),-1)
}
document.querySelector('main').hidden=false
