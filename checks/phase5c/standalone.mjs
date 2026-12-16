// Self-contained editor. Sources come only from the studio's browser import graph.
// Build with node --experimental-vm-modules. No remote compiler or CDN is required.
import {SourceTextModule} from 'node:vm'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve,posix as path,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {available,profiles} from '../../studio/forge/all.mjs'

const entry='studio/forge/app.mjs'
export const kitPath=resolve(process.env.ZC_RELEASE_DIR||'.local/releases','造场-离线工作台.html')
const load=file=>readFile(file,'utf8')
function allowed(file){
  assert(/^(studio|production|library|fusion|research)\/[\w/-]+\.mjs$/.test(file),file)
  assert(!/(?:^|\/)(?:tests?|credentials|server|secrets?|private|audit)(?:\.|\/)/.test(file),file)
}
async function bundle(entry){
  const modules=new Map(),source=new Map()
  const queue=[entry,...[...available,'roster','promise'].map(e=>'production/forge/'+e+'/index.mjs')]
  while(queue.length){
    const file=queue.shift()
    if(modules.has(file))continue
    allowed(file)
    // Browser-only code is kept above the producer replay helper in this module.
    const input=await load(file)
    const src=file==='production/forge/expedition/adapter.mjs'?input.split('// 测试用。')[0]:input
    if(file.startsWith('production/forge/'))assert(!src.includes('function makeDriver('),file)
    const deps=new SourceTextModule(src,{identifier:file}).dependencySpecifiers
    const rewrite=specifier=>{
      assert(specifier.startsWith('.'),file+' '+specifier)
      const target=path.join(path.dirname(file),specifier)
      allowed(target)
      queue.push(target)
      return 'zc/'+target
    }
    let code=src.replace(/\b(from\s*|import\s*)(['"])(\.[^'"\n]+)\2/g,(full,prefix,quote,name)=>
      deps.includes(name)?prefix+quote+rewrite(name)+quote:full)
    // Dynamic imports are local, explicit modules except for this bounded list of engines.
    code=code.replace(/\bimport\(\s*(['"])(\.[^'"\n]+)\1\s*\)/g,(_,q,name)=>'import('+q+rewrite(name)+q+')')
    if(file===entry)code=code.replaceAll("import('../../production/forge/'+","import('zc/production/forge/'+")
    assert(!/\bimport\(\s*['"]\./.test(code),'unresolved lazy import '+file)
    if(code.includes('import.meta.url')){
      assert(['studio/forge/export.mjs','studio/forge/embed.mjs','studio/highlights/portable/index.mjs','studio/highlights/decisions.mjs'].includes(file),file)
      code=code.replaceAll('import.meta.url',JSON.stringify('https://zaochang.invalid/'+file))
    }
    const check=new SourceTextModule(code,{identifier:file})
    assert(check.dependencySpecifiers.every(d=>d.startsWith('zc/')),'unresolved import '+file)
    modules.set(file,code)
    // Use byte-identical, untransformed sources when the user downloads a playable game.
    if(/^production\/forge\/[\w-]+\/index\.mjs$/.test(file)||['production/goals/index.mjs','studio/forge/gestures/index.mjs','studio/forge/extra-controls/index.mjs','studio/forge/finish.mjs','studio/forge/runtime.mjs'].includes(file)){
      assert.equal(code,src,'embedding changed '+file)
      source.set(file,true)
    }
  }
  for(const code of modules.values())for(const m of code.matchAll(/\bimport\(['"](zc\/[^'"]+)['"]\)/g)){
    assert(modules.has(m[1].slice(3)),m[1])
  }
  return {modules,raw:[...source.keys()]}
}
function boot(data){
  const {parts,raw,review,gallery,entry,css,timelines,cuts}=data
  const source=new Map(raw.map(k=>[k,parts[k]]))
  source.set('studio/forge/player.css',css)
  const imports=Object.create(null)
  for(const [file,code] of Object.entries(parts)){
    imports['zc/'+file]=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
  }
  async function read(url){
    const key=url.pathname.slice(1)
    if(url.origin!=='https://zaochang.invalid'||!source.has(key))throw Error('找不到对应的离线组件')
    return source.get(key)
  }
  globalThis.__ZC_OFFLINE__=Object.freeze({read,review,gallery,timelines,cuts})
  const tag=document.createElement('script')
  tag.type='importmap'
  tag.textContent=JSON.stringify({imports})
  document.head.append(tag)
  import('zc/'+entry).catch(error=>{
    const message=document.querySelector('#notice')||document.querySelector('main').prepend(document.createElement('p'))||document.querySelector('main p')
    message.hidden=false
    message.textContent='工作台载入失败。请用较新的桌面浏览器打开完整 HTML 文件。'
    console.error(error)
  })
}

export async function buildKit(file=kitPath,{gallery=false}={}){
  const {modules,raw}=await bundle(entry)
  const [template,theme,css,log]=await Promise.all(['studio/forge/index.html','studio/forge/forge.css','studio/forge/player.css','library/dna/review.json'].map(load))
  const review={records:JSON.parse(log).records.map(({id,level})=>({id,level}))}
  const data=JSON.stringify({parts:Object.fromEntries(modules),raw,review,gallery,entry,css}).replaceAll('<','\\u003c')
  const policy="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' blob: data:; img-src data: blob:; frame-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'"
  const nav='<a class="brand" href="?"><i aria-hidden="true"></i>造场</a>'+(gallery?'<a href="./index.html">实机接力</a><a href="./tasting/index.html">对照放映室</a>':'<a href="?guide=1">选参考</a><a href="?idea=1">写想法</a>')+'<a aria-current="page" href="?">离线工作台</a>'
  const styles='.reference .ref{grid-template-columns:minmax(0,1fr) 14px;padding-block:8px}.ref .cover{display:none}#list .result{grid-template-columns:minmax(0,1fr);padding-inline:12px}.ref[aria-label] b{white-space:normal}.ref[aria-label] small{white-space:normal}.ref[aria-label] div{min-width:0}'
  const html=template.replace('<title>三款造新游 · 造场</title>','<title>离线工作台 · 造场</title><meta http-equiv="Content-Security-Policy" content="'+policy+'">')
    .replace(/<link rel="stylesheet"[\s\S]*?<\/script>/,()=>'<style>'+theme+'\n'+css+'\n'+styles+'</style>')
    .replace(/<nav>.*?<button id="theme"/,'<nav>'+nav+'<button id="theme"')
    .replace('<a class="start-choices" href="/studio/highlights/decide/">看实机，做选择 ↗</a>',gallery?'<a class="start-choices" href="./choose.html">看实机，做选择 ↗</a>':'')
    .replace('<a href="/studio/highlights/tasting/">← 对照放映室</a>',gallery?'<a href="./tasting/index.html">← 对照放映室</a>':'')
    .replace('href="/studio/forge/"','href="?"')
    .replace(/<a id="try-lab"[^>]*>[^<]+<\/a>/,gallery?'<a id="try-lab" href="./research/opensource/workbench/index.html" target="_blank" rel="noopener">玩法实验室 ↗</a>':'')
    .replace('<a href="/studio/orchard/">经营果园 ↗</a>',gallery?'<a href="./orchard/index.html">经营果园 ↗</a>':'')
    .replace(/<footer>.*?<\/footer>/,'<footer>离线版使用游戏名称和可借特征，联网版另有官方封面。保存配方可跨设备继续改，导出的游戏不含原作素材。</footer>')
    .replace('</body>',()=>'<script>('+boot.toString()+')('+data+')</script></body>')
  assert(!html.includes('src="./app.mjs"'))
  assert(!html.split('<script>')[0].includes('href="/studio/'))
  await mkdir(dirname(file),{recursive:true})
  await writeFile(file,html)
  return {file,engines:available.length,titles:profiles.length,modules:modules.size,bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex')}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(await buildKit())

// Same feature player, time offsets, input adapter and two-outcome decisions as the web discovery page.
export async function buildDiscovery(file,{timelines,cuts}){
  const entry='studio/highlights/feed.mjs'
  const {modules}=await bundle(entry)
  const template=await load('studio/highlights/index.html')
  const styles=await Promise.all(['studio/highlights/feed.css','studio/highlights/peek.css','studio/forge/player.css'].map(load))
  const policy="default-src 'none'; media-src file:; style-src 'unsafe-inline'; script-src 'unsafe-inline' blob:; img-src data: blob: file:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'"
  const data=JSON.stringify({parts:Object.fromEntries(modules),raw:[],gallery:true,entry,timelines,cuts}).replaceAll('<','\\u003c')
  const html=template.replace('<title>发现 · 造场</title>','<title>离线发现 · 造场</title><meta http-equiv="Content-Security-Policy" content="'+policy+'">')
    .replace(/<link rel="stylesheet"[\s\S]*?<\/script>/,()=>'<style>'+styles.join('\n')+'\n#mine[hidden],#orchard[hidden]{display:none}</style>')
    .replace('href="/"','href="./index.html"')
    .replaceAll('href="/studio/orchard/decision17/play.html"','href="./orchard/quote.html"')
    .replaceAll('href="/studio/orchard/market16/play.html"','href="./orchard/market.html"')
    .replaceAll('href="/studio/orchard/queue-trial/"','href="./orchard/lunch.html"')
    .replace('href="/studio/experiments/workbench/"','href="./research/opensource/workbench/index.html"')
    .replace('href="/studio/highlights/"','href="./index.html"')
    .replace('href="/studio/#browse">游戏百科','href="./editor.html?guide=1">选参考')
    .replaceAll('href="/studio/forge/','href="./editor.html')
    .replace('href="./decide/"','href="./choose.html"')
    .replace('href="./tasting/"','href="./tasting/index.html"')
    .replace('href="/studio/orchard/" id="orchard"','href="./editor.html?mode=workshop" id="orchard"')
    .replace('href="/studio/orchard/">橘子山小铺 · 玩经营','href="./orchard/index.html">橘子山小铺 · 玩经营')
    .replace('</body>',()=>'<script>('+boot.toString()+')('+data+')</script></body>')
  assert(!html.includes('src="./feed.mjs"'))
  assert(!html.split('<script>')[0].includes('href="/studio/'))
  await mkdir(dirname(file),{recursive:true})
  await writeFile(file,html)
  return {file,modules:modules.size,bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex')}
}
