// Package only reviewed, local runtime modules. The creator's input is never embedded.
import {normalize} from '../production/rules.mjs'
const modules=['index','ui','rules','renderer','garden','route','grid','scenery']
const title={grid:'花影迷宫',route:'极光航道',garden:'山间果市'}
export const downloadTitle=engine=>title[engine]
const encode=(s,type)=>{
 const bytes=new TextEncoder().encode(s)
 let bin=''
 for(let i=0;i<bytes.length;i+=4096)bin+=String.fromCharCode(...bytes.subarray(i,i+4096))
 return 'data:'+type+';base64,'+btoa(bin)
}
async function source(file){
 const r=await fetch(new URL('../production/'+file,import.meta.url),{cache:'no-store'})
 if(!r.ok)throw Error('缺少离线文件 '+file)
 return (await r.text()).replace(/\r\n?/g,'\n')
}
export async function makeGame(plan) {
 const p=normalize(plan)
 for(const [key,value] of Object.entries(p.params))if(plan.params?.[key]!==value)throw Error('请先应用有效参数')
 const imports={}
 const css=encode(await source('preview.css'),'text/css')
 await Promise.all(modules.map(async stem=>{
  let code=await source(stem+'.mjs')
  code=code.replace(/from\s+['"]\.\/(\w+)\.mjs['"]/g,(_,id)=>{
   if(!modules.includes(id))throw Error('未登记依赖 '+id)
   return "from 'zc-"+id+"'"
  })
  if(stem==='ui') {
   const expr=/new URL\(['"]\.\/preview\.css['"],\s*import\.meta\.url\)\.href/
   if(!expr.test(code))throw Error('预览样式已变化，请重检离线版本')
   code=code.replace(expr,()=>JSON.stringify(css))
  }
  imports['zc-'+stem]=encode(code,'text/javascript')
 }))
 const name=title[p.engine]
 const sorted=Object.fromEntries(Object.entries(imports).sort(([a],[b])=>a.localeCompare(b)))
 return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src data: 'unsafe-inline'; style-src data: 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"><title>${name} · 造场</title>
 <style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-content:center;background:radial-gradient(ellipse at 65% 0%,#173043,#08121d 70%);color:white;font:15px/1.6 'Microsoft YaHei UI',sans-serif}h1{font-size:24px;font-weight:600;margin:0}header{display:flex;justify-content:space-between;align-items:center;padding:18px 0}div#app{width:min(960px,95vw);height:clamp(420px,75svh,630px)}small{color:#9bf0d4;letter-spacing:.1em}footer{font-size:12px;color:#a9bbca;padding:14px 0}</style>
 <header><h1>${name}</h1><small>造场 · 离线试玩</small></header><div id="app"></div><footer>点击画面后可用键盘操作，也可以直接点按按钮。按 R 重来。</footer>
 <script type="importmap">${JSON.stringify({imports:sorted})}</script><script type="module">import {mount} from 'zc-index';mount(document.querySelector('#app'),${JSON.stringify(p)})</script></html>`
}
export async function artifactName(plan,data){
 if(data===undefined)data=await makeGame(plan)
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data)))).slice(0,4).map(x=>x.toString(16).padStart(2,'0')).join('')
 return '造场-'+title[plan.engine]+'-'+hash
}
export async function downloadGame(plan,suffix=''){
 const data=await makeGame(plan)
 const a=document.createElement('a')
 a.download=await artifactName(plan,data)+suffix+'.html'
 a.href=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}))
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
