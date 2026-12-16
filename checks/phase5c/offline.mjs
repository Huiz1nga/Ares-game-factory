// Run a downloaded single-file game through its public controls with the network disabled.
// Scores are read from the visible HUD. No saved state, engine import or score injection inside the browser.
import {createRequire} from 'node:module'
import {writeFile,readFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as equal} from 'node:util'
import {plan,compact,readRecipe,available,profiles} from '../../studio/forge/all.mjs'
import {assemble} from '../../studio/forge/export.mjs'
import {trace,virtualClock,runKeyboard,displaySchedule} from './playback.mjs'
import {digest} from '../phase5/common.mjs'

const root=resolve('.local/weave/portable')
const source=file=>readFile(file,'utf8')
const hash=data=>createHash('sha256').update(data).digest('hex')

function sampleFirstFrame(){
  const canvas=document.querySelector('.zcplay canvas')
  const el=document.createElement('canvas')
  el.width=96;el.height=54
  const ctx=el.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(canvas,0,0,el.width,el.height)
  return Array.from(ctx.getImageData(0,0,el.width,el.height).data)
}
export function artDifference(a,b){
  if(!a||a.length!==96*54*4||b?.length!==a.length)throw Error('首帧不完整')
  let delta=0,changed=0,total=0,edge=0
  const lum=(x,i)=>(x[i]*.2126+x[i+1]*.7152+x[i+2]*.0722)
  for(let y=3;y<51;y++)for(let x=5;x<91;x++){
    const i=4*(y*96+x)
    const d=(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3
    delta+=d;changed+=Number(d>=12);total++
    // A change in edge magnitude is only a diagnostic. This does not identify the artwork or subject.
    const gradient=s=>Math.hypot(lum(s,i)-lum(s,i-4),lum(s,i)-lum(s,i-384))
    edge+=Number(Math.abs(gradient(a)-gradient(b))>=18)
  }
  return {mean:+(delta/total).toFixed(3),area:+(changed/total).toFixed(4),edge:+(edge/total).toFixed(4),
    visible:delta/total>=6&&changed/total>=.1}
}
export async function offlinePlayer(folder=root){
  await mkdir(folder,{recursive:true})
  const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
  const browser=await chromium.launch({channel:process.env.EDGE||'msedge',headless:true})
  const requests=[],errors=[]
  const context=await browser.newContext({offline:true,viewport:{width:1280,height:860},serviceWorkers:'block'})
  await context.addInitScript(virtualClock)
  const page=await context.newPage()
  page.on('request',q=>{if(/^https?:/.test(q.url()))requests.push(q.url())})
  page.on('pageerror',e=>errors.push(e.message.slice(0,270)))
  page.on('console',q=>{if(q.type()==='error')errors.push(q.text().slice(0,210))})
  page.setDefaultTimeout(15000)
  return {close:()=>browser.close(),async verify(p,proof,fileKey,{sample=false}={}){
    errors.length=0;requests.length=0
    if(!/^[a-z0-9._-]+$/i.test(fileKey))throw Error('invalid file key')
    const {html,recipe}=await assemble(compact(p),source)
    const {sha256}=recipe
    const file=resolve(folder,fileKey+'-'+sha256.slice(0,10)+'.html')
    await writeFile(file,html)
    const integrity=hash(await readFile(file))===sha256&&equal(p.config,readRecipe(recipe).config)&&equal(recipe.ids,p.ids)
    await page.goto(pathToFileURL(file).href)
    const pixels=sample?await page.evaluate(sampleFirstFrame):null
    const replay=await page.evaluate(runKeyboard,displaySchedule(p.config,proof))
    const scores=proof.events.map(([,value])=>value+' / '+proof.target)
    const replayed=equal(scores,replay.scores)&&replay.elapsed===proof.frame&&replay.outcome===proof.status
    const reset=equal(replay.restart,{state:'playing',score:'0 / '+proof.target})
    const ok=integrity&&replayed&&reset&&proof.status==='won'&&!requests.length&&!errors.length
    return {ok,integrity,replayed,reset,sha256,...replay,requests:requests.slice(),errors:errors.slice(),...(pixels?{pixels}:{})}
  }}
}
// Deliberately cover every reachable variant, including unfavoured non-default candidates.
// This matrix is disjoint from the frozen coverage experiment and has no sampling interpretation.
export function representatives(){
  const cases=[],missing=[],manual=[]
  const art=profiles.filter(p=>p.available[1][0]?.measurement)
  const feel=profiles.filter(p=>p.available[2][0]?.extractor==='handling')
  for(const engine of available)for(const pattern of ['sweep','switch','pulse']){
    const key=engine+'.'+pattern
    let play=profiles.find(p=>p.available[0].some(v=>v.key===key)),pick=key
    if(!play){
      play=profiles.find(p=>p.engine===engine)
      if(!play){missing.push(key);continue}
      pick='@'+key;manual.push(key)
    }
    const i=cases.length
    const visual=art.slice(i).find(p=>p!==play)
    const touch=feel.slice(i).find(p=>p!==play&&p!==visual)
    const p=plan([play.id,visual.id,touch.id],{seed:42,difficulty:'normal',target:5,picks:[pick,null,null]})
    if(p.config?.engine!==engine||p.config.pattern!==pattern)throw Error('Wrong variant '+key)
    cases.push({key,recipe:compact(p)})
  }
  return {cases,missing,manual}
}
export async function verifyRepresentatives(){
  const sample=representatives()
  const runner=await offlinePlayer()
  const results=[]
  try{
    for(const {key,recipe} of sample.cases){
      try{
        const p=readRecipe(recipe),proof=await trace(p.config)
        const result=await runner.verify(p,proof,key)
        results.push({key,recipe,config:p.config,trace:digest(proof.runs),...result})
        console.log(key,result.ok?'OK':'FAILED',result.elapsed,result.requests.length,result.errors.join(' ').slice(0,90))
      }catch(e){
        results.push({key,recipe,ok:false,error:e.message.slice(0,260)})
        console.error(key,e.message.slice(0,165))
      }
    }
  }finally{await runner.close()}
  const summary={synthetic:true,humanEvidence:false,method:'offline Edge, real exported file, synthetic display time and five-key events, no scene injection',missing:sample.missing,manual:sample.manual,
    total:results.length,ok:results.filter(v=>v.ok).length,network:results.reduce((n,v)=>n+(v.requests?.length||0),0),cases:results}
  await writeFile(resolve(root,'report.json'),JSON.stringify(summary,null,2)+'\n')
  console.log('OFFLINE',summary.ok,summary.total,'manual only',summary.manual,'unavailable',summary.missing,'requests',summary.network)
  if(summary.ok!==summary.total)process.exitCode=1
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1]||'.')).href)await verifyRepresentatives()
