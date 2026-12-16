// The screen capture and the fixed-step tests are independent.
import assert from 'node:assert/strict'
import {readFile,writeFile,realpath,mkdtemp,rm,readdir} from 'node:fs/promises'
import {dirname,basename,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import {browser,origin,sha} from '../survive-recovery15/browser.mjs'
import {readRecipe,compact} from '../../../studio/forge/all.mjs'

const dir=await realpath(dirname(fileURLToPath(import.meta.url)))
const facts=JSON.parse(await readFile(join(dir,'facts.json')))
const out=await mkdtemp(join(dir,'screens-'))
const temp=await mkdtemp(join(dir,'local-'))
console.log(out)
const report={created:new Date().toISOString(),size:[360,740],boards:[],live:[],studio:[]}
async function local({version,go,read,until,shot,key,press,tap,point}){
  report.version=version
  const visit=file=>go(pathToFileURL(join(dir,file)).href)
  await visit('compare.html')
  await until('document.querySelectorAll("article strong").length===2')
  assert.equal(await read('navigator.onLine'),false)
  for(let i=0;i<4;i++){
    const trial=facts.trials[i],selector='#choices button:nth-child('+(i+1)+')'
    await tap(selector,true)
    await until('document.querySelector("'+selector+'").ariaPressed==="true"')
    await read('document.querySelector("#choices").scrollIntoView({block:"start"}); window.scrollBy(0,-8)')
    await wait(80)
    const actual=await read('[...document.querySelectorAll("article strong")].map(x=>x.textContent)')
    assert.deepEqual(actual,[trial.flow,trial.snap].map(s=>s.score+' / 5 枚　'+s.hp+' 心'))
    await shot(trial.id)
    report.boards.push({id:trial.id,actual})
    console.log(trial.id,actual)
  }
  await tap('#play',true)
  await until('Number(document.querySelector("#slider").value)<150')
  await until('Number(document.querySelector("#slider").value)===180')
  for(const [id,trial] of [['original','delayed'],['edited','delayed'],['edited','recover']]){
    const version=facts[id],feel=version.config.feel, name=feel+'-'+trial
    await go(pathToFileURL(join(dir,feel+'.html')).href+'?press='+trial)
    await until('location.search==="?press='+trial+'" && document.querySelector("[data-caption]")?.innerText.includes("剩 2 心")')
    assert.deepEqual(await read('JSON.parse(document.querySelector("#zc-config").textContent)'),version.config)
    assert.deepEqual(await read('JSON.parse(document.querySelector("#zc-baton").textContent)'),version.point)
    if(trial==='delayed')await shot(feel+'-ready')
    for(let i=0;i<9&&!await read('document.activeElement.matches("[data-start]")');i++)await press('Tab')
    assert.ok(await read('document.activeElement.matches("[data-start]")'))
    const t=performance.now(),events=[]
    async function at(ms,code,down){
      await wait(Math.max(0,t+ms-performance.now()))
      events.push([Math.round(performance.now()-t),code,down])
      await key(code,down)
    }
    const gap=trial==='recover'?150:267
    await at(0,'ArrowUp',true);await at(gap,'Space',true);await at(gap+50,'Space',false)
    await at(400,'ArrowUp',false);await at(400,'ArrowLeft',true)
    await wait(955)
    // Independent approximate read: exact red heart pixels below the player.
    const seen=await read(`(()=>{
      const c=document.querySelector('.zcplay canvas')
      const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      let x0=Infinity,x1=-Infinity,n=0
      for(let i=0;i<d.length;i+=4)if(d[i]===255&&d[i+1]===74&&d[i+2]===101){
        const x=i/4%c.width;n++;x0=Math.min(x0,x);x1=Math.max(x1,x)
      }
      return {score:document.querySelector('[data-score]').textContent,mode:document.querySelector('.zcplay').dataset.state,
        heartSpan:n?x1-x0+1:0,n,hint:document.querySelector('[data-hint]').textContent}
    })()`)
    await shot(name)
    await key('ArrowLeft',false)
    report.live.push({name,events,seen})
    console.log(name,seen)
  }
}
async function studio({go,until,tap,shot}){
  // The shared helper's download() accepts only HTML. Match the test's exported
  // JSON filename explicitly in its new disposable download directory.
  const targets=(await readdir(temp)).filter(k=>k.startsWith('chrome-')).map(k=>join(temp,k))
  const received=new Set()
  async function exported(){
    for(let n=0;n<100;n++){
      for(const target of targets)for(const name of await readdir(target)){
        if(!/^zaochang-survive-[a-f0-9]+\.json$/.test(name)||received.has(name))continue
        const bytes=await readFile(join(target,name))
        received.add(name)
        return {name,sha256:sha(bytes),data:JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''))}
      }
      await wait(70)
    }
    throw Error('未发现导出配方')
  }
  for(const v of [facts.original,facts.edited]){
    await go('about:blank')
    await until('location.href==="about:blank"')
    await go(origin+v.path)
    // The workbench consumes ?mix and removes it from the address bar.
    await until('document.querySelector("#json")?.disabled===false && document.querySelector("#remix-panel")?.offsetWidth',13000)
    await tap('#json',true)
    const {data,...downloaded}=await exported()
    const recipe=compact(readRecipe(data))
    assert.deepEqual(recipe,v.recipe)
    report.studio.push({feel:v.config.feel,downloaded,recipe})
    console.log('studio',v.config.feel,recipe.options)
    await shot('studio-'+v.config.feel)
  }
}
try{
  if(!process.argv.includes('--studio'))await browser(temp,true,out,local)
  if(!process.argv.includes('--offline'))await browser(temp,false,out,studio)
  report.complete=true
}finally{
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  if(dirname(await realpath(temp))===dir&&basename(temp).startsWith('local-'))
    await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:150})
}
