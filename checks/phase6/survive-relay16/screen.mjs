// Two independent observations. Browser input on the published checkpoint;
// deterministic Canvas replays for alternative histories, clearly labelled.
import {dirname,join,basename} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {mkdtemp,writeFile,readFile,rm,realpath} from 'node:fs/promises'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {browser,origin,sha} from '../survive-recovery15/browser.mjs'

const dir=await realpath(dirname(fileURLToPath(import.meta.url)))
const data=JSON.parse(await readFile(join(dir,'evidence.json'),'utf8'))
const source=await readFile(join(dir,'../../../production/forge/survive/index.mjs'))
assert.equal(sha(source),data.engine)
const report={time:new Date().toISOString(),engine:data.engine,frames:{}}
const output=await mkdtemp(join(dir,'screens-'))
const temp=await mkdtemp(join(dir,'local-run-'))
console.log(output)

async function live({version,go,read,until,tap,key,shot}){
  report.browser=version
  await go(origin+'/studio/highlights/?clip=clip-91')
  await until('document.querySelector("#clutch")?.offsetWidth')
  await wait(200);await tap('#clutch',true)
  const mode="document.querySelector('#stage .zcplay')?.dataset.state"
  const score="document.querySelector('#stage [data-score]')?.textContent"
  await until(mode+"==='ready'")
  const frame=async name=>{
    const item=report.frames[name]=await read('({ms:Math.round(performance.now()),tick:document.querySelector("#stage").dataset.tick,mode:'+mode+',score:'+score+',line:document.querySelector("#goal")?.textContent,hint:document.querySelector("#stage [data-hint]").textContent})')
    await shot(name);console.log(name,item.mode,item.score)
    return item
  }
  assert.equal(Number((await frame('01-cut')).tick),data.tick)
  await tap('#stage [data-start]');await until(mode+"==='playing'")
  await wait(130);await frame('02-wait')
  await until(mode+"==='lost'");await frame('03-idle-loss')
  await tap('#retry-cut');await until(mode+"==='ready'");await wait(100)
  // First intentional direction starts the simulation. No injected time or inputs.
  await key('ArrowUp',true);await wait(93);await key('Space',true);await wait(45)
  await key('Space',false);await wait(349);await key('ArrowUp',false);await key('ArrowLeft',true)
  await until(score+"==='2 / 5'||"+mode+"==='lost'",2500)
  await wait(295);const result=await frame('04-left');await key('ArrowLeft',false)
  assert.equal(result.score,'2 / 5')
  assert.equal(result.mode,'playing')
}

function markup(config,title,rows){
  const mod='data:text/javascript;base64,'+source.toString('base64')
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'">
  <style>*{box-sizing:border-box}body{margin:9px;background:#08111d;color:#ebf6ff;font:14px/1.4 system-ui,sans-serif}
  header{display:flex;align-items:center;justify-content:space-between;font-size:17px;font-weight:bold;height:36px}
  small{color:#b7cadf;font:12px system-ui}section{margin-top:7px;border-radius:10px;overflow:hidden;background:#17283c}
  div{padding:6px 10px}b{float:right;color:#baf894}canvas{width:100%;display:block}</style>
  <header>${title}<small>内部按键复演 · 60 Hz</small></header>
  <script type="module">import {createScene} from "${mod}"
  for(const [name,runs] of ${JSON.stringify(rows)}){
    const scene=createScene(${JSON.stringify(config)})
    for(const [m,n] of runs)for(let i=0;i<n;i++)scene.step(1/60,{left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
    const s=scene.snapshot()
    const box=document.createElement('section'),label=document.createElement('div'),b=document.createElement('b'),c=document.createElement('canvas')
    label.textContent=name
    b.textContent=s.score+' / '+s.target+' · '+s.hp+' 心'
    label.prepend(b);c.width=960;c.height=540;scene.draw(c.getContext('2d'))
    box.append(label,c);document.body.append(box)
  }
  document.body.dataset.drawn='yes'
  </script></html>`
}
async function contact({go,until,read,shot}){
  for(const row of data.cases){
    const {config,safe,wrong,lastThree}=row
    const name=config.feel==='flow'?'平顺':'灵敏'
    const spent=lastThree.spent.prefix
    const cards={
      fork:[['接手时刻',data.prefix],['上闪后转左',[...data.prefix,...safe.input]],['上闪后转右',[...data.prefix,...wrong.input]]],
      limit:[['剩三步，闪避可用',lastThree.freePrefix],['剩三步，已经用过闪避',spent],['仍尝试向上闪避',[...spent,[20,3]]]]
    }
    for(const [kind,rows] of Object.entries(cards)){
      const id=kind+'-'+config.feel,file=join(temp,id+'.html')
      await writeFile(file,markup(config,'#091 · '+name+' / '+(kind==='fork'?'转向分岔':'最后三步'),rows))
      await go(pathToFileURL(file).href)
      await until('document.body?.dataset.drawn==="yes" && location.href.endsWith("/'+id+'.html")')
      const visible=await read('({captions:[...document.querySelectorAll("section")].map(b=>b.innerText),bottom:document.querySelector("section:last-child").getBoundingClientRect().bottom})')
      assert.ok(visible.bottom<=740)
      report.frames[id]=visible
      await shot(id)
    }
  }
}
try{
  await browser(temp,true,output,contact)
  await browser(temp,false,output,live)
  report.completed=true
}finally{
  await writeFile(join(output,'screens.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  if(dirname(await realpath(temp))===dir&&basename(temp).startsWith('local-run-'))
    await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:180})
}
