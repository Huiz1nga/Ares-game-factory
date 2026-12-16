// Local builder only. The output embeds these three existing, self-contained
// functions. No calls back to the builder, the authoring site or a local server.
import {createHarvest} from '../../../production/forge/harvest/index.mjs'
import {createArt} from '../art.mjs'
import {mountOrchard} from '../app.mjs'

// This function is also serialized into the single file. It receives only the
// original static view and fixed functions. Never serialize the live document.
function emit({target=3,difficulty='easy'}={},view,modules){
  const names={easy:'轻松',normal:'普通',hard:'挑战'}
  if(![3,5,7].includes(target)||typeof difficulty!=='string'||!Object.hasOwn(names,difficulty))
    throw new RangeError('请选择 3、5 或 7 瓶和有效的拉枝难度。')
  const label=names[difficulty]+' · '+target+' 瓶'
  const source=modules.map(fn=>Function.prototype.toString.call(fn)).join(',\n').replace(/\r\n?/g,'\n')
  if(/<\/script/i.test(source))throw Error('组件无法安全写入离线文件')
  const data=JSON.stringify(view).replaceAll('<','\\u003c')
  const html=`<!doctype html>
<html lang="zh-CN" data-offline="true" data-target="${target}" data-difficulty="${difficulty}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="#fbf5e3">
<title>橘子山小铺 · 可改分享版</title>
<link rel="icon" href="data:,">
</head>
<body>
<noscript>请用支持 JavaScript 的浏览器打开这个文件。</noscript>
\x3cscript type="module">
const modules=[${source}]
modules[0](${data},modules)
<\/script>
</body>
</html>
`
  return {html,filename:'橘子山小铺-可改版-'+names[difficulty]+'-'+target+'瓶.html',label}
}

function start(view,modules){
  const [,emit,createHarvest,createArt,mountOrchard]=modules
  const sheet=document.createElement('style')
  sheet.textContent=view.css
  document.head.append(sheet)
  document.body.insertAdjacentHTML('afterbegin',view.body)

  function save(config){
    const {html,filename,label}=emit(config,view,modules)
    const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
    const link=document.createElement('a')
    link.download=filename
    link.href=url
    document.body.append(link)
    try{link.click()}finally{
      link.remove()
      setTimeout(()=>URL.revokeObjectURL(url),30000)
    }
    return label
  }
  mountOrchard(createHarvest,createArt,save)

  // Reuse the orchard's own radio controls, rule hints, pause and cancel.
  // Selecting "save only" never applies the draft to the running game.
  const dialog=document.getElementById('popup')
  document.addEventListener('click',()=>{
    if(!dialog.open||!dialog.querySelector('[name=target]')||dialog.querySelector('#copy-choice'))return
    const foot=dialog.querySelector('footer'),message=dialog.querySelector('#rule').nextElementSibling
    const copy=document.createElement('button')
    copy.type='button'
    copy.id='copy-choice'
    copy.className='primary'
    message.setAttribute('role','status')
    message.className='copy-info'
    foot.className='copy-actions'
    foot.querySelector('[data-cmd=apply]').classList.remove('primary')
    function explain(){
      message.textContent='另存不会重开当前局。新文件从零开始，收到的人也能改。'
      copy.textContent='另存新文件 · '+dialog.querySelector('[name=target]:checked + span').textContent+' · '+
        dialog.querySelector('[name=difficulty]:checked + span').textContent
    }
    for(const input of dialog.querySelectorAll('input'))input.addEventListener('change',explain)
    copy.onclick=()=>{
      try{
        const label=save({target:Number(dialog.querySelector('[name=target]:checked').value),
          difficulty:dialog.querySelector('[name=difficulty]:checked').value})
        message.textContent='已请求下载「'+label+'」的 HTML。点取消可回到原局。'
      }catch{message.textContent='无法生成文件，请检查选项或换用支持下载的浏览器。'}
    }
    foot.append(copy)
    explain()
  })
}

const additions=`
.edition{font-size:13px;font-weight:700;color:var(--green);background:#e5eed1;
border-radius:20px;padding:5px 12px;white-space:nowrap}
.copy-actions{display:grid;grid-template-columns:1fr 1.65fr;gap:10px;margin-top:16px}
#copy-choice{grid-column:1/-1;min-height:48px}
.copy-info{color:#4f624f;font-size:14px}
#popup .copy-actions button{min-width:0;padding-inline:5px}
@media(max-width:720px){.edition{font-size:12px;padding:4px 9px;margin-left:auto}}
@media(max-width:360px){.tools button{padding-inline:6px}#download{padding-inline:8px;margin-left:0}}
`

async function local(url){
  if(url.protocol!=='file:')throw Error('请在构建时传入本地页面和样式的读取函数。')
  return (await import('node:fs/promises')).readFile(url,'utf8')
}

// read is a trusted build-time asset reader, never supplied by a recipient.
export async function buildPassAlong(config={},read=local){
  const [page,styles]=await Promise.all(['../index.html','../style.css'].map(path=>read(new URL(path,import.meta.url))))
  const base=page.match(/<body>([\s\S]*?)<\/body>/i)?.[1]
  if(!base||!base.includes('id="view"')||!base.includes('id="popup"')||!base.includes('id="settings"'))
    throw Error('现有小铺外壳缺少必要控件')
  const body=base.replace(/<nav>[\s\S]*?<\/nav>/,'<span class="edition">可改分享版</span>')
    .replace('下载<span>离线版</span>','下载<span>本版</span>').trim().replace(/\r\n?/g,'\n')
  const css=(styles+additions).replace(/\r\n?/g,'\n')
  if(/<(script|iframe|object|embed|form|link)\b|\b(?:src|action)\s*=|href\s*=\s*["'](?!#)/i.test(body)||
     /@import|url\s*\(|<\/style/i.test(css))throw Error('离线内容包含额外依赖')
  return emit(config,{body,css},[start,emit,createHarvest,createArt,mountOrchard])
}
