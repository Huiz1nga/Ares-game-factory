const el=id=>document.getElementById(id)
const txt=(id,val)=>el(id).textContent=val
const spec=specs[index]
let mode=0,path=[]
txt('theme','造场　/　'+spec.theme)
txt('question',spec.question)
txt('goal',spec.goal)
txt('tip','新手提示　'+spec.hint)
txt('rule',spec.rules)
const playAt=(p,focus=false)=>{
 path=p
 render()
 if(focus)el('play').scrollIntoView({block:'nearest'})
}
for(const j of [0,1]){
 txt('m'+j,spec.scenario[j])
 el('m'+j).onclick=()=>{if(mode!==j){mode=j;playAt([])}}
}
el('undo').onclick=()=>playAt(path.slice(0,-1))
el('reset').onclick=()=>playAt([])
function render(){
 const s=run(index,mode,path),last=s.log.at(-1),end=s.phase===3
 const visible=facts(s)
 for(const j of [0,1])el('m'+j).setAttribute('aria-pressed',String(mode===j))
 el('picture').innerHTML=draw(s)
 el('picture').setAttribute('aria-label',spec.title+'，'+visible.join('，'))
 el('stats').innerHTML=visible.map(label=>'<b>'+label+'</b>').join('')
 txt('turn',end?'本局结束':'第 '+(1+s.phase)+' / 3 步')
 el('undo').disabled=!path.length
 txt('prompt',end?spec.end:spec.prompts[s.phase])
 el('buttons').replaceChildren()
 for(const [k,c] of choices(s).entries()){
   const b=document.createElement('button')
   b.dataset.key=k;b.disabled=c.off
   b.innerHTML=c.title+'<small>'+c.help+'</small>'
   b.onclick=()=>playAt([...path,k])
   el('buttons').append(b)
 }
 el('done').hidden=!end
 txt('done',end?s.total+' '+spec.unit:'')
 txt('message',last?last.msg:'选一个动作，看看接下来的选择会怎么变。')
 el('history').replaceChildren()
 for(const [n,c] of s.log.entries()){
   const b=document.createElement('button')
   b.textContent=(n+1)+' '+c.title;b.title='回到这一步之前'
   b.onclick=()=>playAt(path.slice(0,n))
   el('history').append(b)
 }
 const pair=compare(index,mode)
 for(const j of [0,1]){
   const c=pair[j],prefix='AB'[j],r=el('r'+j)
   r.innerHTML='<div class="line"><strong>'+prefix+' · '+spec.first[j]+'</strong><b>'+c.total+' '+spec.unit+'</b></div><p>'+c.log.slice(1).map(t=>t.title).join(' → ')+'</p><small>'+c.log[1].msg+'</small>'
   const b=document.createElement('button')
   b.id='try'+j;b.textContent='接着走 '+prefix+' 路'
   b.onclick=()=>playAt([j],true)
   r.append(b)
 }
 txt('effect',spec.variants[mode])
}
render()
