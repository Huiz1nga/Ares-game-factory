import {format,shelfKey,validId,exact} from './protocol.mjs'

const $=id=>document.getElementById(id)
const pendingKey='zaochang.deck.pending.v1'
const describe=p=>[p.target+' 单',({ink:'墨线',neon:'霓虹',dusk:'暮色',mint:'薄荷'})[p.palette],
  p.pace==='brisk'?'高风阻':'标准风力',p.forgiving?'可重选':'失误即结束'].join(' · ')

export async function request(body) {
  const r=await fetch('/api/deck',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),cache:'no-store',redirect:'error'})
  if(!r.headers.get('content-type')?.includes('application/json'))throw Error('组牌交付服务暂不可用，请稍后刷新。')
  const result=await r.json()
  if(!r.ok)throw Error(result.error||'版本核对失败。')
  if(body.op!=='export' && (result.format!==format||result.version?.status!=='ready'||result.version.engine!=='deck')) {
    throw Error('没有收到已核对的组牌版本。')
  }
  return result
}

function shelf() {
  let rows
  try {rows=JSON.parse(localStorage.getItem(shelfKey)??'[]')}catch {}
  if(!Array.isArray(rows))throw Error('无法读取本机作品，未覆盖原有记录。')
  return rows
}
export function savedRow(id) {
  if(!validId(id))throw Error('作品编号无效。')
  const matches=shelf().filter(row=>row?.id===id)
  if(matches.length!==1||!Number.isFinite(matches[0].updatedAt)||!matches[0].brief)throw Error('本机找不到唯一、完整的作品记录。')
  return matches[0]
}
function save(id,brief,baseline) {
  const rows=shelf()
  if(id!==null) {
    const old=savedRow(id)
    if(old.brief?.version?.digest!==baseline||JSON.stringify(old.brief.original)!==JSON.stringify(brief.original)||
       old.brief.choice!==brief.choice)throw Error('另一页已修改这件作品。请先下载本版设计单，再重新打开作品。')
  } else {
    id=crypto.randomUUID()
    if(rows.some(x=>x?.id===id))throw Error('作品编号冲突，请再试。')
  }
  const next=[{id,updatedAt:Date.now(),brief},...rows.filter(x=>x?.id!==id)]
  try {localStorage.setItem(shelfKey,JSON.stringify(next))}
  catch {throw Error('本机存储空间不足或不可用。请下载本版设计单。')}
  return id
}

function download(content,type,name) {
  const link=document.createElement('a')
  link.download=name
  link.href=URL.createObjectURL(new Blob([content],{type}))
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}

function notice(text,error=false) {
  $('feedback').dataset.error=String(error)
  $('feedback').textContent=text
}

// 只恢复这一条浏览器历史对应的标签页草稿。打开同样的新原话不能命中另一件未保存作品。
function cache(brief,id,baseline) {
  try {
    const token=crypto.randomUUID()
    history.replaceState({deckToken:token},'')
    sessionStorage.setItem(pendingKey,JSON.stringify({token,id,baseline,brief}))
    return true
  } catch {return false}
}
async function resume(initial,id) {
  let saved
  const token=history.state?.deckToken
  if(!token)return initial
  try {saved=JSON.parse(sessionStorage.getItem(pendingKey))}catch {return initial}
  if(saved?.token!==token||saved.id!==id||saved.baseline!==initial.version.digest||
     saved.brief?.choice!==initial.choice||JSON.stringify(saved.brief.original)!==JSON.stringify(initial.original))return initial
  return request({op:'verify',brief:saved.brief})
}
function editorValues() {
  const {target,palette,forgiving,pace}=$('editor').elements
  return {target:Number(target.value),pace:pace.value,palette:palette.value,forgiving:forgiving.value==='true'}
}

export async function workspace(initial,id,show) {
  let brief=await resume(initial,id)
  let baseline=initial.version.digest
  let busy=false
  const restored=brief!==initial
  const controls=['save','download-html','download-json']
  function dirty() {
    return Object.entries(editorValues()).some(([k,v])=>brief.version.params[k]!==v)
  }
  function updateButtons() {
    const v=brief.version
    for(const button of controls)$(button).disabled=busy||dirty()
    $('edit').disabled=busy
    $('restore').disabled=busy||v.history.length===1
    for(const select of $('editor').querySelectorAll('select'))select.disabled=busy||Object.hasOwn(v.locks,select.name)
    for(const button of $('history').querySelectorAll('button'))button.disabled=busy
    $('save-state').textContent=id!==null&&v.digest===baseline?'已保存':'未保存'
  }
  function display(scroll=false) {
    const v=brief.version
    show(v,scroll)
    const n=v.history.length
    $('title').textContent='第 '+n+' 版试玩'
    $('edition').textContent='第 '+n+' 版'
    $('count').textContent='（'+n+'）'
    $('history').replaceChildren()
    for(const row of [...v.history].reverse()) {
      const li=document.createElement('li'),title=document.createElement('b'),summary=document.createElement('p')
      const active=row.id===v.id
      title.textContent='第 '+row.id.slice(1)+' 版 · '+(row.op==='create'?'首版':row.op==='restore'?'恢复自第 '+row.source.slice(1)+' 版':'作者改版')+(active?' · 当前':'')
      li.setAttribute('aria-current',String(active))
      summary.textContent=describe(row.params)
      li.append(title,summary)
      if(!active) {
        const b=document.createElement('button')
        b.type='button'
        b.dataset.source=row.id
        b.textContent='按第 '+row.id.slice(1)+' 版恢复'
        b.addEventListener('click',()=>operate('restore',{source:row.id}))
        li.append(b)
      }
      $('history').append(li)
    }
    updateButtons()
  }
  async function operate(op,extra={}) {
    if(busy)return
    if(controls.includes(op)&&dirty())return notice('请先点「试改并重开」应用设置，再保存或下载。',true)
    busy=true
    updateButtons()
    notice('正在核对这一版…')
    try {
      const operation=op==='download-html'?'export':op==='download-json'||op==='save'?'verify':op
      const result=await request({op:operation,brief,...extra})
      if(op==='save') {
        id=save(id,result,baseline)
        baseline=result.version.digest
        history.replaceState({},'','?saved='+id)
        notice('已保存第 '+result.version.history.length+' 版，可从创作室「我的作品」打开。')
      } else if(op==='download-json') {
        download(JSON.stringify(result,null,2),'application/json','云港邮路-'+result.version.id+'-'+result.version.digest.slice(0,10)+'.json')
        notice('已发起第 '+result.version.history.length+' 版设计单下载，含原话与历史。')
      } else if(op==='download-html') {
        if(result.id!==brief.version.id||typeof result.html!=='string'||!/^deck-[a-f0-9]{16}\.html$/.test(result.filename))throw Error('未收到本版试玩文件。')
        download(result.html,result.mediaType,'云港邮路-'+brief.version.id+'-'+brief.version.digest.slice(0,10)+'.html')
        notice('已发起第 '+brief.version.history.length+' 版试玩下载，可离线打开。')
      } else {
        brief=result
        display(true)
        const kept=cache(brief,id,baseline)
        notice(kept?'已暂存在本标签页。关闭前请保存作品。':'无法暂存本标签页，请立即保存作品。',!kept)
      }
    } catch(error) {notice(error.message,true)}
    finally {busy=false;updateButtons()}
  }
  $('editor').addEventListener('change',()=>{
    updateButtons()
    notice(dirty()?'先点「试改并重开」，再保存或下载新设置。':'')
  })
  $('editor').addEventListener('submit',e=>{e.preventDefault();operate('edit',{patch:editorValues()})})
  $('restore').addEventListener('click',()=>operate('restore',{source:'v1'}))
  for(const act of controls)$(act).addEventListener('click',()=>operate(act))
  $('delivery').hidden=false
  display()
  if(restored)notice('已找回本标签页的改版。关闭前请保存作品。')
}
