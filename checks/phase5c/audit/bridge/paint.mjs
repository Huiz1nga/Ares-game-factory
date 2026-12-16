// Render paired surfaces locally, in bounded chunks. The locked measurement body is reused verbatim.
// No scores, catalogue records, titles, private identifiers or source descriptions enter this page.
import {readFileSync,mkdirSync,writeFileSync,mkdtempSync,realpathSync,lstatSync,rmSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,dirname,basename,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {contrastConfig} from '../actions/probe.mjs'
import {edges,visualDifference} from '../signals.mjs'
import {root,sha,must,issue,clean} from './plan.mjs'

const code=()=>readFileSync(new URL('../actions/visual.mjs',import.meta.url),'utf8')
function measurement(){
  const source=code(),start=source.indexOf('function measure('),end=source.indexOf('export function visual(')
  must(start>0&&end>start,'visual protocol source')
  return source.slice(start,end)
}
function standalone(source){
  must(!/import\s*[\s({]|fetch\s*\(|XMLHttpRequest|WebSocket|<\/script|eval\s*\(/i.test(source),'nonlocal source')
  return source
}

function script(rows){
  const sources=new Map()
  for(const r of rows){
    const engine=r.plan.config.engine
    must(/^[a-z]+$/.test(engine),'engine')
    const file=readFileSync(new URL('production/forge/'+engine+'/index.mjs',root),'utf8')
    must(sha(file)===r.runtime,'source changed')
    const src=standalone(file).replace('export function createScene','function createScene')
    sources.set(engine,engine+':(function(){'+src+'\nreturn createScene})()')
  }
  const finish=standalone(readFileSync(new URL('studio/forge/finish.mjs',root),'utf8')).replace('export function decorate','function decorate')
  const configs=rows.map(r=>{
    const c=r.plan.config
    const identity={ticks:Array(60).fill(1),actual:[...Array(30).fill(2),...Array(30).fill(0)]}
    // The action and historical movement probes have identical inputs during the first 60 simulation ticks.
    return {base:c,changed:contrastConfig(c,'world'),bare:Object.fromEntries(Object.entries(c).filter(([k])=>k!=='look')),
      actual:r.artInput,fixed:identity}
  })
  const serialized=JSON.stringify(configs).replaceAll('<','\\u003c')
  return 'const check=(ok,why)=>{if(!ok)throw Error(why)};\n'+edges.toString()+'\n'+visualDifference.toString()+'\n'+
    measurement()+'\n'+finish+'\nconst factories={'+[...sources.values()].join(',')+'};\n'+
    'const cases='+serialized+';\n('+paint.toString()+')(factories,cases);'
}

function paint(source,items){
  const output=[]
  for(const x of items){
    const engine=x.base.engine
    const factory=decorate(source[engine])
    const sets=[['lockedWorld',x.base,x.changed,x.fixed],['screenWorld',x.base,x.changed,x.actual]]
    if(x.base.look)sets.push(['lookOnly',x.base,x.bare,x.actual])
    const result={engine}
    for(const [key,a,b,tape] of sets){
      const originals=[]
      for(const proto of [CanvasRenderingContext2D.prototype,globalThis.OffscreenCanvasRenderingContext2D?.prototype].filter(Boolean)){
        for(const name of ['fillText','strokeText','drawImage','lineTo','arc','ellipse','bezierCurveTo','quadraticCurveTo','fillRect','rect','roundRect'])
          if(proto[name])originals.push([proto,name,proto[name]])
      }
      try{
        if(tape.ticks.length!==60)throw Error('short')
        const wrap=c=>{
          const scene=factory(c)
          let wall=0,t=0
          return {draw:ctx=>scene.draw(ctx),snapshot:()=>scene.snapshot(),step(dt){
            const count=tape.ticks[wall++]
            for(let j=0;j<count;j++){
              const m=tape.actual[t++]
              if(!Number.isInteger(m))throw Error('invalid schedule')
              scene.step(dt,{left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
            }
          }}
        }
        result[key]=measure({[engine]:wrap},[[a,b]],[],[0,30,60])[0]
      }catch{result[key]={error:'unmatched_frames_or_paint'}}
      finally{for(const [p,n,f] of originals)p[n]=f}
    }
    output.push(result)
  }
  document.body.textContent=JSON.stringify(output)
}

function capture(rows){
  const dir=dirname(fileURLToPath(import.meta.url)),scratch=join(dir,'.scratch')
  mkdirSync(scratch,{recursive:true})
  must(!lstatSync(scratch).isSymbolicLink()&&realpathSync(scratch)===resolve(scratch),'scratch path')
  const job=mkdtempSync(join(scratch,'art-'))
  try{
    const html=join(job,'screen.html')
    const document='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; connect-src \'none\'"><body><script>\n'+script(rows)+'\n</script>'
    writeFileSync(html,document,{flag:'wx'})
    const browser=join(process.env.ProgramFiles,'Google','Chrome','Application','chrome.exe')
    const args=['--headless=new','--disable-gpu','--disable-sync','--disable-pings','--disable-component-update',
      '--disable-background-networking','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-breakpad',
      '--user-data-dir='+join(job,'browser'),'--host-resolver-rules=MAP * ~NOTFOUND',
      '--screenshot='+join(job,'capture.png'),'--dump-dom',pathToFileURL(html).href]
    const r=spawnSync(browser,args,{windowsHide:true,cwd:job,timeout:90000,maxBuffer:12*1024*1024,encoding:'utf8',
      env:{...process.env,TMP:job,TEMP:job}})
    must(!r.error&&r.status===0,'browser failure')
    const body=r.stdout.match(/<body>([^<]*)<\/body>/)?.[1]
    must(body&&readFileSync(join(job,'capture.png')).length>1024,'missing paint')
    const result=JSON.parse(body)
    must(Array.isArray(result)&&result.length===rows.length,'paint ledger')
    return result
  }finally{
    const p=realpathSync(job)
    if(p===resolve(job)&&dirname(p)===scratch&&/^art-[a-z0-9]+$/i.test(basename(p)))rmSync(p,{recursive:true,maxRetries:5,retryDelay:250})
  }
}

export function paintRows(rows,chunk=12){
  must(Number.isInteger(chunk)&&chunk>0&&chunk<=24,'render chunk')
  const eligible=rows.filter(r=>r.artInput&&r.runtime&&r.plan?.eligible)
  for(let i=0;i<eligible.length;i+=chunk){
    const queue=eligible.slice(i,i+chunk)
    try{
      const out=capture(queue)
      queue.forEach((r,k)=>{
        const v=out[k]
        r.art=v
        for(const key of ['lockedWorld','screenWorld','lookOnly']){
          if(!v[key])continue
          if(v[key].error)r.issues.push(issue('paint',key+'_missing'))
          else if(!v[key].geometryEffect)r.issues.push(issue('paint',key+'_unconfirmed'))
        }
      })
    }catch(e){for(const r of queue)r.issues.push(issue('paint',clean(e)))}
  }
  return rows
}
