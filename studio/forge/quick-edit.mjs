import {goalsFor} from '../../production/goals/index.mjs'
import {goalUnit} from '../highlights/portable/notice.mjs'

// A small staged editor next to the game. A cancelled change never mutates the
// live run. The host owns apply/undo, just like the regular workbench settings.
export function quickEdit(c,hasPoint,apply,inspect){
  const dialog=document.createElement('dialog')
  dialog.id='quick-edit';dialog.setAttribute('aria-labelledby','rule-title')
  dialog.innerHTML='<div class="heading"><h2 id="rule-title">改成我的版本</h2><button type="button" data-cancel aria-label="取消改动">✕</button></div>'+
    '<div data-target></div><div data-difficulty></div>'+
    '<section data-goal><button type="button" data-add></button><p></p></section>'+
    '<div data-compare><button type="button" data-art>对比画面 ↗</button><button type="button" data-feel>对比手感 ↗</button></div>'+
    '<p data-hint-edit role="status"></p><div class="actions"><button type="button" data-back>回原局</button><button type="button" class="primary" data-apply></button></div>'
  const q=s=>dialog.querySelector(s)
  const [task,unit]=goalUnit(c)
  const names={easy:'轻松',normal:'标准',hard:'挑战'}
  const choice={difficulty:c.difficulty,target:c.target,challenge:!!c.challenge}
  const changed=k=>choice[k]!==c[k]
  const modes=new Map()
  function group(key,title,pairs){
    const root=q('[data-'+key+']')
    const label=document.createElement('b')
    label.textContent=title
    const row=document.createElement('div')
    row.className='group';row.setAttribute('role','group');row.setAttribute('aria-label',title)
    const refs=pairs.map(([v,name])=>{
      const b=document.createElement('button')
      b.type='button';b.dataset.quick=String(v);b.textContent=name
      b.onclick=()=>{choice[key]=v;update()}
      row.append(b);return [v,b]
    })
    root.append(label,row);modes.set(key,refs)
  }
  group('target',task,[3,5,7].map(n=>[n,n+' '+unit]))
  group('difficulty','难度',Object.entries(names))
  function update(){
    const goal=goalsFor({...c,target:choice.target})
    q('[data-goal]').hidden=!goal
    if(goal){
      q('[data-add]').textContent=(choice.challenge?'✓ 已加进阶 · ':'再加个挑战 · ')+goal.title
      q('[data-add]').setAttribute('aria-pressed',String(choice.challenge))
      q('[data-goal] p').textContent=goal.description
    }else choice.challenge=false
    for(const [key,items]of modes)for(const [value,btn]of items)
      btn.setAttribute('aria-pressed',String(value===choice[key]))
    const sameBoard=!changed('target')&&!changed('difficulty')
    const same=sameBoard&&choice.challenge===!!c.challenge
    const use=q('[data-apply]')
    use.disabled=same
    use.textContent=same?'选一项来改':'应用并试玩'
    const edits=[]
    if(changed('target'))edits.push(c.target+unit+' → '+choice.target+unit)
    if(changed('difficulty'))edits.push(names[c.difficulty]+' → '+names[choice.difficulty])
    if(choice.challenge!==!!c.challenge)edits.push(choice.challenge?'加进阶':'取消进阶')
    q('[data-compare]').hidden=!inspect||!same
    q('[data-hint-edit]').textContent=same?'先挑一个变化。应用后保留三款分工，可撤销设置。':edits.join(' · ')+'。'+
      (hasPoint&&sameBoard?'重新开局后，可用原选择试新规则。':hasPoint?'新局会移除接力点和原题，从头开始。':'新局从头开始，原有三款保留。')
  }
  q('[data-compare]').hidden=!inspect
  for(const [name,slot]of [['art',1],['feel',2]])q('[data-'+name+']').onclick=()=>{
    if(!inspect)return
    dialog.close()
    inspect(slot)
  }
  q('[data-add]').onclick=()=>{choice.challenge=!choice.challenge;update()}
  q('[data-apply]').onclick=()=>{
    if(!dialog.open)return
    dialog.close()
    apply(choice)
  }
  q('[data-back]').onclick=q('[data-cancel]').onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  update()
  document.body.append(dialog)
  dialog.showModal()
}
