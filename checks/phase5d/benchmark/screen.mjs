// Same paired vectors and 0/30/60 measurements as H. No request or archived result enters Chrome.
import {spawnSync} from 'node:child_process'
import {freemem} from 'node:os'
import {join,resolve,dirname,basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdtempSync,realpathSync,rmSync} from 'node:fs'
import {H,ref,local,read,sha,validator,safeDir,must,write} from './paths.mjs'
const {edges,visualDifference}=await validator(H,'signals')
const {contrastConfig}=await validator(H,'actions/probe')
function part(name,a,b){
  const s=read(join(H,ref+name+'.mjs')).toString('utf8')
  const i=s.indexOf(a),j=s.indexOf(b,i+a.length)
  must(i>0&&j>i,'missing public probe')
  return s.slice(i,j)
}
const measure=part('actions/visual','function measure(','export function visual(')
const original=part('commons/paint','function paint(source,items)','function capture(rows)')
const old="catch{result[key]={error:'unmatched_frames_or_paint'}}"
must(original.includes(old),'paint version')
const draw=original.replace(old,
  "catch(e){result[key]={error:({'short':'short_tape','invalid schedule':'bad_schedule','unmatched visual':'ended_before_frame','draw mutated state':'state_mutation'})[e.message]||'draw_exception'}}")
const code=(dir,p)=>{
  const src=read(join(dir,p)).toString('utf8')
  must(!/import\s*[\s({]|fetch\s*\(|XMLHttpRequest|WebSocket|<\/script|eval\s*\(/i.test(src),'external dependency')
  return src
}
export const configuration=r=>r.E?.layered?.config??r.D?.config
export function reason(r){
  if(r.I?.actionError)return 'action_error'
  const c=configuration(r),e=r.E
  if(!c)return 'no_bound_plan'
  if(!r.runtime)return e?.issues?.some(x=>x.code==='unregistered_engine')?'unregistered':'no_runtime'
  if(!e?.artInput){
    const first=e?.first??r.screen??r.D?.screen
    return first?.status==='lost'?'lost_no_tape':first?.status==='playing'?'unfinished_no_tape':
      first?.status==='won'?'won_no_tape':'no_motion_tape'
  }
  const art=e.art?.screenWorld
  if(!art)return 'no_render_record'
  if(art.error)return art.error
  return !art.stable?'unstable':art.geometryEffect?'geometry':!art.structural?.changed?'structure_below':'edges_below'
}
export const fail=(r,k)=>{r.E??={};r.E.art={screenWorld:{error:k}}}
export function processFault(x){
  if(x.error?.code==='ETIMEDOUT')return 'render_timeout'
  if(['ENOMEM','EAGAIN'].includes(x.error?.code)||[0xc0000017,0xc000012d].includes(x.status>>>0))return 'memory_error'
  if(x.error?.code==='ENOBUFS')return 'output_limit'
  if(x.error||x.status!==0)return 'renderer_exit'
  return null
}
const argsFor=(job,html)=>['--headless=new','--disable-gpu','--disable-sync','--disable-pings','--disable-component-update',
  '--disable-background-networking','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-breakpad',
  '--renderer-process-limit=1','--user-data-dir='+join(job,'browser'),'--host-resolver-rules=MAP * ~NOTFOUND',
  '--screenshot='+join(job,'capture.png'),'--dump-dom',pathToFileURL(html).href]
function browser(script){
  const scratch=safeDir(join(local,'scratch')),job=mkdtempSync(join(scratch,'display-'))
  let out
  try{
    const html=join(job,'screen.html')
    write(html,'<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; connect-src \'none\'"><body><script>\n'+script+'\n</script>')
    const exe=join(process.env.ProgramFiles,'Google','Chrome','Application','chrome.exe')
    const x=spawnSync(exe,argsFor(job,html),{cwd:job,windowsHide:true,encoding:'utf8',timeout:90000,maxBuffer:12*1024*1024,
      env:{SystemRoot:process.env.SystemRoot,TMP:job,TEMP:job,LOCALAPPDATA:job,APPDATA:job,USERPROFILE:job}})
    const fault=processFault(x)
    if(fault)return {fault}
    const body=x.stdout.match(/<body>([^<]*)<\/body>/)?.[1]
    if(!body||read(join(job,'capture.png')).length<1024)return {fault:'render_output'}
    out=JSON.parse(body)
    return {out}
  }catch{return {fault:'render_output'}}
  finally{
    if(realpathSync(job)===resolve(job)&&dirname(job)===scratch&&/^display-[a-z0-9]+$/i.test(basename(job)))
      rmSync(job,{recursive:true,maxRetries:4,retryDelay:250})
  }
}
export function render(dir,rows){
  must(rows.length>0&&rows.length<=5,'render width')
  const jobs=[],factory=new Map(),inputs=[]
  for(const r of rows){
    const c=configuration(r)
    if(!c||!r.runtime||!r.E?.artInput)continue
    try{
      must(/^[a-z][a-z0-9_-]{0,31}$/.test(c.engine),'key')
      const src=code(dir,'production/forge/'+c.engine+'/index.mjs')
      must(sha(src)===r.runtime,'runtime')
      const item={base:c,changed:contrastConfig(c,'world'),bare:Object.fromEntries(Object.entries(c).filter(([k])=>k!=='look')),
        actual:r.E.artInput,fixed:{ticks:Array(60).fill(1),actual:[...Array(30).fill(2),...Array(30).fill(0)]}}
      inputs.push(item);jobs.push(r)
      factory.set(c.engine,JSON.stringify(c.engine)+':(function(){'+src.replace('export function createScene','function createScene')+'\nreturn createScene})()')
    }catch{fail(r,'render_config')}
  }
  if(!jobs.length)return
  const low=freemem()<1024**3
  for(const r of jobs){r.I??={};r.I.lowMemory=low}
  try{
    const finish=code(dir,'studio/forge/finish.mjs').replace('export function decorate','function decorate')
    const script='const check=(ok,why)=>{if(!ok)throw Error(why)};\n'+edges.toString()+'\n'+visualDifference.toString()+'\n'+measure+
      '\n'+finish+'\nconst factories={'+[...factory.values()].join(',')+'};\nconst cases='+JSON.stringify(inputs).replaceAll('<','\\u003c')+
      ';\n('+draw+')(factories,cases);'
    const {out,fault}=browser(script)
    if(fault||!Array.isArray(out)||out.length!==jobs.length){for(const r of jobs)fail(r,fault??'render_output');return}
    jobs.forEach((r,i)=>{
      if(out[i]?.engine===inputs[i].base.engine&&out[i]?.screenWorld)r.E.art=out[i]
      else fail(r,'render_output')
    })
  }catch{for(const r of jobs)fail(r,'render_cleanup_or_setup')}
}
