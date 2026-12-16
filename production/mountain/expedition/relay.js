// Fixed, inert editor template. A new file carries only the validated active six fields.
const cardBase='@@CARD@@'
const token=k=>'@@'+k+'@@'
function createCard(selected){
  let page=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(cardBase),v=>v.charCodeAt(0)))
  for(const [k,value] of [['STARTER',json(valid(selected))],['PACK',get('payload').textContent.trim()],['ART',json(stills)],['CARD',cardBase]]){
    const needle=token(k)
    if(page.indexOf(needle)<0||page.indexOf(needle)!==page.lastIndexOf(needle))throw Error('bad template')
    page=page.replace(needle,()=>value)
  }
  if(/@@[A-Z]+@@/.test(page))throw Error('incomplete')
  return page
}
get('editable').onclick=()=>{
  if(!same(applied,draft)||busy||phase==='error')return
  try{
    const body=createCard(applied)
    const link=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type:'text/html;charset=utf-8'}))
    link.href=url
    link.download='造场-可改版-'+desc(applied).replace(' · ','-')+'-'+(applied.scene==='blue'?'蓝调夜场':'暮光')+'.html'
    document.body.append(link);link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),45000)
    say('已请求下载可改版。打开这份 HTML 就能继续改赛制。')
  }catch{say('这份文件不完整。请先保存设置，再从原版工坊载入。')}
}
