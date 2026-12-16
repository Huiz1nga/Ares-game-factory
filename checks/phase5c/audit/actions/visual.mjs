// Standalone, offline, headless scratch page. No user profile, HTTP endpoint or debugging port.
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,realpathSync,rmSync,lstatSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,dirname,basename,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {ensure,rules} from './contracts.mjs'
import {tapProbe} from './drivers.mjs'
import {edges,visualDifference} from '../signals.mjs'
function measure(factories,cases,commands,frames){
  const marks=new WeakMap()
  function add(ctx,x,y){
    const m=ctx.getTransform()
    if(!marks.has(ctx.canvas))marks.set(ctx.canvas,new Set())
    const X=Math.round((m.a*x+m.c*y+m.e)/15),Y=Math.round((m.b*x+m.d*y+m.f)/15)
    if(X>=0&&Y>=0&&X<64&&Y<36)marks.get(ctx.canvas).add(X+Y*64)
  }
  // Block label changes in both the foreground and cached scenery.
  for(const proto of [CanvasRenderingContext2D.prototype,globalThis.OffscreenCanvasRenderingContext2D?.prototype].filter(Boolean)){
    proto.fillText=proto.strokeText=()=>{}
    const image=proto.drawImage
    proto.drawImage=function(source,...args){
      const [dx,dy,w=source.width,h=source.height]=args
      if(args.length<=4)for(const p of marks.get(source)||[])
        add(this,dx+p%64*15*w/source.width,dy+Math.floor(p/64)*15*h/source.height)
      return image.call(this,source,...args)
    }
    for(const name of ['lineTo','arc','ellipse','bezierCurveTo','quadraticCurveTo','fillRect','rect','roundRect']){
      const fn=proto[name]
      if(!fn)continue
      proto[name]=function(...args){
        if(this.canvas.width>=900&&this.canvas.height>=250){
          const i=name==='bezierCurveTo'?4:name==='quadraticCurveTo'?2:0
          add(this,args[i],args[i+1])
        }
        return fn.apply(this,args)
      }
    }
  }
  let vertices
  function take(c){
    const game=factories[c.engine](c)
    const canvas=document.createElement('canvas')
    canvas.width=960;canvas.height=540
    const g=canvas.getContext('2d',{willReadFrequently:true})
    const pics=[],points=[]
    let at=0
    for(const n of frames){
      while(at<n){
        const m=commands[at++]
        game.step(1/60,{left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
      }
      if(game.snapshot().status!=='playing')throw Error('unmatched visual')
      vertices=new Set();marks.set(canvas,vertices)
      const before=JSON.stringify(game.snapshot())
      game.draw(g)
      if(before!==JSON.stringify(game.snapshot()))throw Error('draw mutated state')
      points.push([...vertices])
      pics.push(edges(g.getImageData(0,0,960,540).data))
    }
    return {pics,points}
  }
  return cases.map(([a,b])=>{
    const x=take(a),y=take(b),rerun=take(a)
    const structural=visualDifference(x.points,y.points),pixels=visualDifference(x.pics,y.pics)
    const stable=JSON.stringify(x)===JSON.stringify(rerun)
    return {engine:a.engine,stable,structural,pixels,geometryEffect:stable&&pixels.changed&&structural.changed}
  })
}

export function visual(cases,sources){
  const local=dirname(fileURLToPath(import.meta.url))
  const scratch=join(local,'.scratch')
  mkdirSync(scratch,{recursive:true})
  ensure(!lstatSync(scratch).isSymbolicLink()&&realpathSync(scratch)===resolve(scratch),'unsafe scratch')
  const job=mkdtempSync(join(scratch,'probe-'))
  const file=join(job,'scene.html')
  try{
    const code=Object.entries(sources).map(([k,v])=>{
      ensure(/^[a-z]+$/.test(k)&&v.includes('export function createScene(')&&
        !/import\s*[\s({]|fetch\s*\(|XMLHttpRequest|WebSocket|<\/script|eval\s*\(/i.test(v),'nonlocal module')
      return k+':(function(){'+v.replace('export function createScene(','function createScene(')+'\nreturn createScene})()'
    }).join(',\n')
    const doc='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; connect-src \'none\'"><body><script>\n'+
      'try{const check=(ok,why)=>{if(!ok)throw Error(why)};\n'+edges.toString()+'\n'+visualDifference.toString()+'\n'+measure.toString()+
      '\nconst result=measure({'+code+'},'+JSON.stringify(cases)+','+JSON.stringify(tapProbe)+','+JSON.stringify(rules.frames)+');'+
      'document.body.textContent=JSON.stringify(result)}catch(e){document.body.textContent=JSON.stringify({error:e.message})}</script>'
    writeFileSync(file,doc,{flag:'wx'})
    const chrome=join(process.env.ProgramFiles,'Google','Chrome','Application','chrome.exe')
    const r=spawnSync(chrome,['--headless=new','--disable-gpu','--no-first-run','--disable-sync','--no-default-browser-check',
      '--disable-background-networking','--disable-component-update','--disable-extensions','--disable-breakpad',
      '--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+join(job,'isolated'),
      '--screenshot='+join(job,'result.png'),'--dump-dom',pathToFileURL(file).href],{cwd:job,windowsHide:true,timeout:45000,encoding:'utf8',
      env:{...process.env,TEMP:job,TMP:job},maxBuffer:8*1024*1024})
    ensure(!r.error&&r.status===0,'offline browser unavailable')
    const body=r.stdout.match(/<body>([^<]*)<\/body>/)?.[1]
    ensure(body&&readFileSync(join(job,'result.png')).length>1024,'missing rendered output')
    const data=JSON.parse(body)
    ensure(Array.isArray(data)&&data.length===cases.length,data.error||'missing frames')
    return data
  }finally{
    // Only this call's unique child, no user browser path or other project's temp files.
    const actual=realpathSync(job)
    if(dirname(actual)===scratch&&actual===resolve(job)&&/^probe-[a-zA-Z0-9]+$/.test(basename(actual)))
      rmSync(actual,{recursive:true,maxRetries:4,retryDelay:250})
  }
}

