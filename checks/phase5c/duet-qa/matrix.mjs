import {launch} from './browser.mjs'
import {draw,prepare,args,provenance,defaults} from './samples.mjs'
import {plan,compact,changeRoles} from '../../../studio/forge/all.mjs'
import {alternatives} from '../../../studio/forge/compare.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const {folder,save}=await prepare('matrix')
const {seed,cases}=draw()
const first=Number(args('from')||0),count=Number(args('count')||63)
const enabled=args('engines')?.split(',')
const samples=cases.slice(first,first+count).filter(q=>!enabled||enabled.includes(q.engine))
if(args('hand')){
  const [feel,tempo]=args('hand').split('.')
  for(const c of samples){
    const pool=defaults.filter(r=>!c.recipe.ids.includes(r.id)&&r.available[2][0].feel===feel&&(r.available[2][0].tempo||'base')===tempo)
    const ids=c.recipe.ids.slice()
    ids[2]=pool[c.config.seed%pool.length].id
    const p=plan(ids,changeRoles(ids,c.recipe.ids,c.recipe.options))
    c.recipe=compact(p);c.config=p.config;c.titles=p.rows.map(r=>r.title)
    c.options=[2,1].map(slot=>alternatives(p,slot).map(x=>({title:x.plan.rows[slot].title,config:x.plan.config,recipe:compact(x.plan)})))
    c.choice=c.options.map(a=>c.config.seed%a.length)
  }
}
const run={seed,version:null,sources:await provenance(),rows:[]}
console.log({seed,folder,first,count})
await save('recipes.json',{seed,cases:samples})
function peek(){
  const q=s=>document.querySelector(s)
  return {titles:[...document.querySelectorAll('#roles .ref b')].map(b=>b.textContent),state:q('.zcplay')?.dataset.state,
    save:q('#save-state')?.innerText,notice:q('#notice')?.innerText,ready:!q('#more').hidden,open:q('#compare-dialog').open}
}
function observe(slot,index){
  const dlg=document.querySelector('#compare-dialog')
  const q=s=>dlg.querySelector(s),all=s=>[...dlg.querySelectorAll(s)]
  if(q('[data-compare-slot="'+slot+'"]').getAttribute('aria-pressed')!=='true')q('[data-compare-slot="'+slot+'"]').click()
  const sel=q('select')
  if(sel.selectedIndex!==index){
    sel.selectedIndex=index
    sel.dispatchEvent(new Event('change',{bubbles:true}))
  }
  const track=q('progress')
  const canvases=all('canvas')
  const diff=()=>{
    const g=document.createElement('canvas');g.width=320;g.height=180
    const c=g.getContext('2d',{willReadFrequently:true})
    const [a,b]=canvases.map(x=>{c.drawImage(x,0,0,320,180);return c.getImageData(0,0,320,180).data})
    let n=0
    for(let i=0;i<a.length;i+=4){
      if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>=24)n++
    }
    return +(100*n/57600).toFixed(4)
  }
  const outputs=()=>all('output').map(o=>o.textContent)
  const result={slot,index,choices:[...sel.options].map(o=>o.textContent),titles:all('figcaption span').map(x=>x.textContent),
    labels:all('figcaption small').map(x=>x.textContent),guide:q('[data-direction]').textContent,
    descriptions:all('figure p').map(p=>p.innerText),limits:q('[data-limits]').textContent,
    size:canvases.map(x=>[x.width,x.height]),initial:outputs(),start:track.value,frames:track.max,
    visible:[],peak:0,startPixels:diff(),clip:dlg.scrollWidth-dlg.clientWidth}
  const start=performance.now()
  return new Promise((resolve,reject)=>{
    let next=0,seen=-1,previous=''
    function read(){
      const tick=track.value
      if(!dlg.open)return reject(Error('closed'))
      if(performance.now()-start>12500)return reject(Error('browser playback timeout'))
      const current=outputs(),key=current.join('|')
      if(seen!==tick&&key!==previous){
        result.visible.push([tick,...current]);previous=key
      }
      seen=tick
      if(tick>=next){
        const val=diff();result.peak=Math.max(val,result.peak);next=tick+9
      }
      if(tick===track.max&&q('[data-toggle]').textContent==='重播'){
        result.last=current;result.endPixels=diff();result.peak=Math.max(result.peak,result.endPixels)
        result.text=q('[data-observation]').textContent
        result.ms=Math.round(performance.now()-start)
        resolve(result)
      }else requestAnimationFrame(read)
    }
    read()
  })
}
await launch(async({version,invoke,call,wait,open,js,delay,outside,errors})=>{
  run.version=version;run.outside=outside;run.errors=errors
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
  await open('?mode=drive')
  const {root}=await call('DOM.getDocument')
  const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:'#file'})
  for(const data of samples){
    const file=await save('recipe-'+data.i+'.json',data.recipe)
    const old=await invoke(peek)
    await call('DOM.setFileInputFiles',{files:[file],nodeId})
    await wait('document.querySelector("#more")?.hidden===false && document.querySelector("#notice")?.innerText.includes("配方") && JSON.stringify([...document.querySelectorAll("#roles .ref b")].map(e=>e.textContent))==='+JSON.stringify(JSON.stringify(data.titles)))
    const before=await invoke(peek)
    await js('document.querySelector("#compare").click()')
    await wait('document.querySelector("#compare-dialog").open && document.querySelectorAll("#compare-dialog canvas").length===2')
    const rows=[]
    for(const [j,slot] of [2,1].entries()){
      const index=data.choice[j]
      const result=await invoke(observe,slot,index)
      const expected=data.options[j][index]
      assert.deepEqual(result.titles,[data.titles[slot],expected.title],JSON.stringify({current:data.titles,old,result}))
      rows.push(result)
      if(enabled&&slot===2||!enabled&&['pulse','logic','deck','drive','story'].includes(data.engine)&&data.pattern==='switch'){
        const image=await call('Page.captureScreenshot',{format:'png'})
        const bytes=Buffer.from(image.data,'base64')
        result.shot=`${data.engine}-${data.pattern}-slot${slot}.png`
        result.sha256=createHash('sha256').update(bytes).digest('hex')
        await save(result.shot,bytes)
      }
    }
    await js('document.querySelector("#compare-dialog [data-close]").click()')
    await wait('!document.querySelector("#compare-dialog").open && !document.querySelector("#compare-dialog canvas")')
    const after=await invoke(peek)
    assert.deepEqual(before,after)
    const row={i:data.i,engine:data.engine,pattern:data.pattern,source:data.source,before,after,rows}
    run.rows.push(row);await save('row-'+data.i+'.json',row)
    console.log(data.i,data.engine,data.pattern,rows[0].text,rows[1].text.startsWith('两边的操作')?'art-ok':rows[1].text)
  }
  run.ending=await provenance()
  await save('result.json',run)
})
