// Lookup by a permanent recording number. Queue position changes with season and filters.
import {decisionFor} from '../forge/decision.mjs'
const fold=s=>String(s??'').normalize('NFKC').toLowerCase().trim()
export const clipCode=id=>id.slice(5).padStart(3,'0')
const keyTerm=s=>fold(s).replace(/[\s·/、，,。_!！?？-]+/gu,'')
const clipNumber=/^(?:(?:片号|第|clip|#)\s*[-#]?\s*)?(\d{1,4})(?:条|号|集)?$/i
export function clipSearch(feed,labels,shortNames,moments){
  const entries=feed.map(p=>{
    const {engine,world,feel}=p.config,moment=moments.get(p.id)
    const terms=[p.caption,p.challenge,p.tag,p.channel.name,p.title,shortNames[engine],labels[engine],
      labels[world],labels[feel],engine,moment?.tease,moment?.lead,moment?'险处接手':'',...Object.values(decisionFor(p.config)??{})].map(keyTerm).filter(Boolean)
    return {p,num:Number(clipCode(p.id)),terms}
  })
  return query=>{
    const text=fold(query),code=text.match(clipNumber)
    if(!text)return feed
    if(code)return entries.filter(row=>row.num===Number(code[1])).map(row=>row.p)
    const words=text.split(/[\s、，,]+/u).map(keyTerm).filter(Boolean)
    if(!words.length)return []
    return entries.filter(row=>words.every(w=>row.terms.some(t=>t.includes(w)))).map(row=>row.p)
  }
}

export function installFinder({feed,labels,shortNames,moments,clipFile,active,onPick,pause}){
  const $=s=>document.querySelector(s)
  const input=$('#find-text'),box=$('#finder'),list=$('#find-list'),clear=$('#find-clear')
  const find=clipSearch(feed,labels,shortNames,moments)
  const make=(type,text)=>{const el=document.createElement(type);el.textContent=text;return el}
  function render(){
    const query=input.value.trim(),source=find(query),first=active()
    const results=!query&&first?[first,...source.filter(r=>r!==first)]:source
    $('#find-count').textContent=query?'全库找到 '+results.length+' 条':'全部 '+feed.length+' 条 · 片号固定，顺序会变'
    clear.hidden=!query
    $('#find-lunch').hidden=!/(午市|橘子山|排队|备货|补货|出餐|经营|开店|果汁)/u.test(query)
    list.replaceChildren()
    list.scrollTop=0
    if(!results.length){
      list.append(make('p','没找到这段。试试“果汁”“建城”或片号 041。'))
      return
    }
    const fragment=document.createDocumentFragment()
    for(const item of results){
      const b=document.createElement('button'),image=document.createElement('img'),line=document.createElement('span')
      b.type='button';b.dataset.findId=item.id
      image.alt='';image.loading='lazy';image.src=clipFile(item.id)+'.jpg'
      const code=make('b',clipCode(item.id))
      line.append(make('strong',item.caption),make('small',[shortNames[item.config.engine]||labels[item.config.engine],item.channel.name,
        item===first?'正在看':moments.has(item.id)?'可从险处接手':''].filter(Boolean).join(' · ')))
      b.append(code,image,line);fragment.append(b)
    }
    list.append(fragment)
  }
  const open=()=>{
    if(document.querySelector('dialog[open]')||document.fullscreenElement)return
    pause();input.value='';box.showModal();render();input.focus()
  }
  $('#find-clip').onclick=open
  input.oninput=render
  clear.onclick=()=>{input.value='';render();input.focus()}
  list.onclick=e=>{
    const b=e.target.closest('[data-find-id]')
    if(!b)return
    const id=b.dataset.findId
    box.close();onPick(id)
  }
  input.onkeydown=e=>{
    if(e.isComposing)return
    if(e.key==='Escape'){e.preventDefault();box.close();return}
    if(e.key==='Enter'||e.key==='ArrowDown'){
      e.preventDefault()
      const first=list.querySelector('button')
      if(e.key==='Enter')first?.click()
      else first?.focus()
    }
  }
  list.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    const next=e.key==='ArrowUp'?(e.target.previousElementSibling||input):e.target.nextElementSibling
    next?.focus()
  }
  box.addEventListener('close',()=>list.replaceChildren())
  document.addEventListener('keydown',e=>{
    if(e.key!=='/'||e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return
    e.preventDefault();open()
  })
}
