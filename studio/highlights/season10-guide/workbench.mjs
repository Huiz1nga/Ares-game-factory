// 在空白用户目录打开原版工作台。静态文件从磁盘经独立浏览器管道应答，无本地 HTTP 服务。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,realpathSync,existsSync} from 'node:fs'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {isolated} from './browser.mjs'
import {choices} from './catalog.mjs'
import {mkdtempSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dir} from './browser.mjs'
const base=f=>new URL(f,import.meta.url)
mkdirSync(dir,{recursive:true})
const output=mkdtempSync(resolve(dir,'workstation-'))
const clips=choices.flatMap(r=>r.variants)
const hash=x=>createHash('sha256').update(x).digest('hex')
import {readRecipe} from '../../forge/all.mjs'
const root=realpathSync(fileURLToPath(base('../../../'))).replace(/[\\/]$/,'')
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}
const host='http://127.0.0.1'
await isolated(async({request,route,product,evaluate})=>{
  await route(async({requestId,request:r})=>{
    const u=new URL(r.url)
    const rel=decodeURIComponent(u.pathname).slice(1)+(u.pathname.endsWith('/')?'index.html':'')
    const send=(code,body=Buffer.alloc(0))=>request('Fetch.fulfillRequest',{requestId,responseCode:code,body:body.toString('base64'),
      responseHeaders:[{name:'Content-Type',value:mime[extname(rel)]||'text/plain'}]})
    if(u.origin!==host||r.method!=='GET')throw Error('禁止外部请求')
    if(rel==='favicon.ico')return send(204)
    if(!/^(studio|production|library|fusion|covers)\/[\w./-]+$/.test(rel)||/(^|\/)\.|audit|benchmark|first-draw|\.private|\.scratch|\.vault|blind|reserve/i.test(rel)||!mime[extname(rel)])return send(404)
    const file=resolve(root,rel)
    if(!existsSync(file))return send(404)
    assert.ok(realpathSync(file).startsWith(root+sep))
    return send(200,readFileSync(file))
  })
  await request('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:output},null)
  await request('Page.navigate',{url:host+'/studio/forge/'})
  const read=async(expected=null)=>{
    for(let i=0;i<280;i++){
      const state=await evaluate(()=>{
        const h=JSON.parse(localStorage.getItem('zaochang.studio.v1.forge'))
        if(!h||!document.querySelector('#player .zcplay[data-state=ready]')||!document.querySelector('#route:enabled'))return null
        const {ids,options}=h.entries[h.cursor]
        return {version:1,ids,options}
      })
      if(state&&(!expected||JSON.stringify(readRecipe(expected).config)===JSON.stringify(readRecipe(state).config)))return state
      await new Promise(r=>setTimeout(r,40))
    }
    throw Error('导入未还原 '+await evaluate(()=>document.querySelector('#notice')?.textContent))
  }
  await read()
  const {root:doc}=await request('DOM.getDocument',{depth:1})
  const {nodeId}=await request('DOM.querySelector',{nodeId:doc.nodeId,selector:'#file'})
  const results=[]
  for(const c of clips){
    const filename=resolve(output,c.key+'.json')
    const recipe=await evaluate(async key=>{
      const {mountChoices}=await import('/studio/highlights/season10-guide/component.mjs')
      const box=document.createElement('div')
      let chosen
      const dispose=mountChoices(box,key.slice(0,-2),value=>chosen=value)
      box.querySelector('[data-key="'+key+'"]').click()
      dispose()
      if(box.children.length)throw Error('组件未卸载')
      return chosen
    },c.key)
    assert.deepEqual(recipe,c.recipe)
    writeFileSync(filename,JSON.stringify(recipe))
    await request('DOM.setFileInputFiles',{nodeId,files:[filename]})
    const original=await read(c.recipe)
    assert.deepEqual(readRecipe(original).config,c.config)
    // 工作台会将默认选择压成 null。保留原始历史值，复查每一项实际采用的来源和特征。
    const resolved=readRecipe(original).selections.map(s=>s.key)
    assert.deepEqual(resolved,c.recipe.options.picks)
    const expectedFile=resolve(output,c.filename)
    await evaluate(()=>document.querySelector('#portable').click())
    for(let j=0;j<200&&!existsSync(expectedFile);j++)await new Promise(d=>setTimeout(d,40))
    assert.equal(hash(readFileSync(expectedFile)),c.sha256)
    await evaluate(()=>document.querySelector('#route').click())
    const next={...original,options:{...original.options,seed:original.options.seed+1}}
    const changed=await read(next)
    assert.deepEqual(readRecipe(changed).config,{...c.config,seed:next.options.seed})
    await evaluate(()=>document.querySelector('#undo').click())
    assert.deepEqual(await read(original),original)
    results.push({key:c.key,portable:c.sha256,config:c.config,storedPicks:original.options.picks,resolved,editedSeed:changed.options.seed,undo:true})
    console.log('组件选择、工作台导入、分享版对照、改版和撤销通过',c.key)
  }
  if(process.argv.includes('--record'))writeFileSync(base('./imports.json'),JSON.stringify({product,results},null,2)+'\n')
  else assert.deepEqual(results,JSON.parse(readFileSync(base('./imports.json'))).results)
})
