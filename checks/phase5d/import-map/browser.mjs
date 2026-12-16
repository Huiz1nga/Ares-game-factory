// Optional Windows browser smoke test. Fresh headless profile, single local file,
// no server, no debug socket, no network. Imports use an in-memory map of trusted sources.
import {readFileSync,writeFileSync,mkdtempSync,existsSync,rmSync} from 'node:fs'
import {join,dirname,basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {prepare,sample,selection,hash,root} from './fixtures.mjs'
const executable=[join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe'),
  join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe')].find(x=>existsSync(x))
assert.ok(executable,'Headless Chrome or Edge not installed')
const ctx=await prepare()
const examples=[]
for(const loss of ctx.removed){
  const {file,receipt}=await sample(ctx,selection(ctx,loss))
  examples.push({text:await file.text(),receipt})
}
const files=Object.keys(JSON.parse(readFileSync(join(root,'checks/phase5d/source-split/SUMMARY.json'),'utf8')).compiler.files)
const sources={}
for(const side of ['on','off'])for(const path of [...files,...Object.keys(ctx.info.identity)]){
  sources[side+'/'+path]=readFileSync(join(ctx.folder,side,path),'utf8')
}
sources['map/index.mjs']=readFileSync(new URL('index.mjs',import.meta.url),'utf8')
async function testPage({sources,examples,graphs}){
  const code={}
  const imports={}
  for(const [path,text] of Object.entries(sources)){
    if(!path.endsWith('.mjs'))continue
    const abs='file:///'+path
    const name=s=>'mod/'+new URL(s,abs).pathname.slice(1)
    const flattened=text.replace(/(^|\n)(\s*(?:import|export)\s+(?:[\w\s{},*]+\s+from\s*)?)['"](\.\.?\/[^'"]+)['"]/g,
      (_,nl,start,spec)=>nl+start+JSON.stringify(name(spec))).replaceAll('import.meta.url',JSON.stringify(abs))
    const id=URL.createObjectURL(new Blob([flattened],{type:'text/javascript'}))
    imports['mod/'+path]=id
  }
  const map=document.createElement('script')
  map.type='importmap'
  map.nonce='test'
  map.textContent=JSON.stringify({imports})
  document.head.append(map)
  async function compiler(side){
    const mod=p=>import('mod/'+side+'/'+p)
    const api=await mod('studio/forge/all.mjs')
    const {records}=await mod('library/live-catalog.mjs')
    const {assemble}=await mod('studio/forge/export.mjs')
    const read=url=>{
      const path=url.pathname.slice(1)
      if(!Object.hasOwn(sources,path))throw Error('asset')
      return sources[path]
    }
    return {graph:graphs[side],api,records:new Map(records.map(r=>[r.id,r])),assemble:r=>assemble(r,read)}
  }
  const old=await compiler('off'),active=await compiler('on')
  const {createImportMap}=await import('mod/map/index.mjs')
  const propose=createImportMap({old,active,receipts:examples.map(e=>e.receipt)})
  const input=document.createElement('input')
  input.type='file'
  const selected=async text=>{
    const dt=new DataTransfer()
    dt.items.add(new File([text],'archived.json',{type:'application/json'}))
    input.files=dt.files
    return propose(input.files[0])
  }
  const results=[]
  for(const e of examples){
    const r=await selected(e.text),negative=await selected(e.text+' ')
    if(r.status!=='review')throw Error('rejected-'+r.code)
    const next=JSON.parse(r.output)
    const original=await old.assemble(JSON.parse(e.text)),after=await active.assemble(next)
    results.push({key:r.trace.before,copy:r.trace.after,hash:r.trace.htmlDigest,identical:original.html===after.html,negative:negative.code})
  }
  map.remove()
  return {engine:navigator.userAgent.match(/HeadlessChrome\/[\d.]+/)?.[0],results}
}
const args=JSON.stringify({sources,examples,graphs:{off:ctx.old.graph,on:ctx.active.graph}}).replaceAll('<','\\u003c')
const html='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';script-src \'nonce-test\' blob:;connect-src \'none\'"><body><pre id="result">pending</pre><script nonce="test">document.currentScript.remove();('+testPage.toString()+')('+args+').then(data=>document.querySelector("pre").textContent=JSON.stringify(data)).catch(e=>document.querySelector("pre").textContent="failed-"+e.message.slice(0,150))</script>'
const work=mkdtempSync(join(ctx.folder,'web-'))
const profile=mkdtempSync(join(work,'ephemeral-'))
const target=join(work,'trial.html')
writeFileSync(target,html,{flag:'wx'})
try{
  const p=spawnSync(executable,['--headless=new','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-sync','--disable-component-update','--disable-extensions',
    '--disable-default-apps','--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND','--virtual-time-budget=12000',
    '--dump-dom',pathToFileURL(target).href],{cwd:work,windowsHide:true,timeout:45000,encoding:'utf8',maxBuffer:2e6,
    env:{...process.env,TMP:profile,TEMP:profile}})
  assert.equal(p.status,0,p.error?.message||'Browser exited')
  const field=p.stdout.match(/<pre id="result">([^<]*)<\/pre>/)?.[1]
  assert.ok(field?.startsWith('{'),field?.slice(0,160)||'Missing browser result')
  const report=JSON.parse(field)
  assert.equal(report.results.length,examples.length)
  for(const [i,s] of report.results.entries()){
    assert.ok(s.identical&&s.negative==='unregistered')
    assert.equal(s.hash,JSON.parse(examples[i].text).sha256)
  }
  const evidence={...report,fixture:hash(html)}
  writeFileSync(join(work,'browser.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify(evidence,null,2))
}finally{
  // Only a fresh child of this invocation's private temporary directory is disposable.
  if(dirname(work)===ctx.folder&&dirname(profile)===work&&/^ephemeral-[A-Za-z0-9]+$/.test(basename(profile))){
    try{rmSync(profile,{recursive:true,maxRetries:3,retryDelay:250})}catch{console.warn('Temporary browser profile retained in this run folder')}
  }
}
