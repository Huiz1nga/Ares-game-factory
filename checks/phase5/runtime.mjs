import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,mkdtempSync,rmSync,realpathSync} from 'node:fs'
import {dirname,basename,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {engines,worlds,patterns,feels,scenario} from './compose.mjs'
import {digest,distribution,opts} from './common.mjs'

const dir=realpathSync(dirname(fileURLToPath(import.meta.url)))
const mount='http://127.0.0.1:48991'
export const matrix=engines.flatMap(engine=>worlds.flatMap(world=>patterns.flatMap(pattern=>
  feels.map(feel=>({engine,world,pattern,feel,...opts})))))
const entry=engine=>new URL('../../production/forge/'+engine+'/index.mjs',import.meta.url)
export async function exercise(available){
  const {chromium}=createRequire(import.meta.url)(process.env.PW||
    join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))
  const files=new Map([['/probe.mjs',readFileSync(join(dir,'probe.mjs'))]])
  for(const engine of available){
    assert(engines.includes(engine))
    files.set('/'+engine+'.mjs',readFileSync(entry(engine)))
  }
  const flags=['--disable-background-networking','--disable-accelerated-2d-canvas','--disable-gpu']
  const temp=mkdtempSync(join(dir,'phase5-tmp-'))
  const prev=[process.env.TMP,process.env.TEMP]
  let browser
  try{
    process.env.TEMP=process.env.TMP=temp
    browser=await chromium.launch({channel:'msedge',headless:true,downloadsPath:temp,args:flags})
    const page=await browser.newPage({viewport:{width:960,height:540},offline:true,serviceWorkers:'block'})
    const issues=[],evidence={}
    page.on('pageerror',e=>issues.push(e.message.slice(0,160)))
    // Fulfilled entirely from the allowlist in memory. No socket, server or CDP endpoint.
    await page.route('**/*',route=>{
      const u=new URL(route.request().url())
      if(u.origin===mount && u.pathname==='/' && !u.search)
        return route.fulfill({contentType:'text/html',body:'<!doctype html><title>本机合成演练</title>'})
      if(u.origin===mount&&!u.search&&files.has(u.pathname))
        return route.fulfill({contentType:'text/javascript',body:files.get(u.pathname)})
      issues.push('拒绝额外资源 '+u.pathname.slice(0,80))
      return route.abort()
    })
    await page.goto(mount+'/')
    assert(await page.evaluate(()=>!navigator.onLine))
    for(const engine of available){
      const configs=matrix.filter(c=>c.engine===engine)
      try{
        const data=await page.evaluate(async ({engine,configs})=>{
          const {probe}=await import('/probe.mjs')
          const mod=await import('/'+engine+'.mjs')
          if(Object.keys(mod).join()!=='createScene'||typeof mod.createScene!=='function')throw Error('需要单个命名导出 createScene')
          const rows=[]
          for(const c of configs){
            try{rows.push(await probe(mod.createScene,c))}
            catch(e){rows.push({issue:String(e).slice(0,220)})}
          }
          return rows
        },{engine,configs})
        for(const [i,c] of configs.entries())evidence[scenario(c)]=data[i]
      }catch(e){issues.push(engine+' '+e.message.slice(0,340))}
    }
    return {browser:browser.version(),flags,offline:true,issues,evidence,
      hashes:Object.fromEntries([...files].map(([k,b])=>[k,digest(b)]))}
  }finally{
    await browser?.close()
    for(const [i,key] of ['TMP','TEMP'].entries()){
      if(prev[i]===undefined)delete process.env[key]
      else process.env[key]=prev[i]
    }
    const path=realpathSync(temp)
    assert.equal(dirname(path),dir)
    assert.match(basename(path),/^phase5-tmp-[0-9A-Za-z_-]+$/)
    rmSync(path,{recursive:true,maxRetries:3})
  }
}
const ok=e=>e&&!e.issue
export function axes(evidence){
  const result={}
  for(const engine of engines){
    const rows=matrix.filter(c=>c.engine===engine)
    const tested=rows.filter(c=>ok(evidence[scenario(c)]))
    const byAxis={}
    for(const [axis,field,variants] of [['world','geometry',worlds],['pattern','layout',patterns],['feel','response',feels]]){
      const groups=rows.filter(c=>c[axis]===variants[0])
      const same=[],missing=[]
      for(const c of groups){
        const points=variants.map(v=>evidence[scenario({...c,[axis]:v})])
        if(!points.every(ok)){missing.push(scenario(c));continue}
        if(new Set(points.map(x=>x[field])).size!==variants.length||
          axis==='world'&&new Set(points.map(x=>x.frame)).size!==variants.length)same.push(scenario(c))
      }
      byAxis[axis]={all:groups.length,distinct:groups.length-missing.length-same.length,same,missing}
    }
    result[engine]={tested:tested.length,attempted:rows.filter(c=>evidence[scenario(c)]).length,expected:rows.length,byAxis}
  }
  return result
}
// Equate identical rendered thumbnails OR identical geometry in one behavior class.
// Neither text, a palette change, an invisible path nor a different scenario ID earns a class.
export function clusters(rows,evidence){
  const ready=rows.filter(r=>r.status==='ready')
  const usable=ready.filter(r=>ok(evidence[r.key]))
  const e=r=>evidence[r.key]
  const behavior=r=>digest([e(r).motion,e(r).response,e(r).layout])
  const parent=new Map(),aliases=new Map()
  const root=k=>parent.has(k)&&parent.get(k)!==k?root(parent.get(k)):k
  for(const r of usable){
    for(const f of ['geometry','frame']){
      const id=behavior(r)+'/'+f+'/'+e(r)[f]
      if(aliases.has(id))parent.set(root(r.key),root(aliases.get(id)))
      else aliases.set(id,r.key)
    }
  }
  const canonical=new Map()
  for(const r of usable){
    const k=root(r.key)
    if(!canonical.has(k))canonical.set(k,digest([behavior(r),e(r).geometry]))
  }
  const bins=fn=>distribution(usable.map(r=>fn(r).slice(0,24)))
  return {ready:ready.length,verified:usable.length,unverified:ready.length-usable.length,
    interaction:bins(behavior),withGeometry:bins(r=>canonical.get(root(r.key))),
    motion:bins(r=>e(r).motion),feedback:bins(r=>e(r).response),layout:bins(r=>e(r).layout)}
}
