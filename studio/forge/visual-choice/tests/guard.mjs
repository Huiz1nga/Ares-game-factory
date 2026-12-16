import {launch,output,hash} from './browser.mjs'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const save=await output('guard')
const page=await readFile(new URL(process.argv.includes('--recheck')?'../evidence/recheck.html':'../index.html',import.meta.url),'utf8')
const modules=JSON.parse(page.match(/const sources=(.+),hashes=/)[1])
const ui=(await readFile(new URL('../index.mjs',import.meta.url),'utf8')).replace("'./composition.mjs'",JSON.stringify(modules.option))
modules.ui='data:text/javascript;base64,'+Buffer.from(ui).toString('base64')
const baseline=await readFile(new URL('../../finish.mjs',import.meta.url))
modules.baseline='data:text/javascript;base64,'+baseline.toString('base64')
await launch(async({version,invoke,errors,outside})=>{
  const facts=await invoke(async paths=>{
    const url=async name=>import(paths[name])
    const {createScene}=await url('engine'),{decorate}=await url('finish'),{selectScene}=await url('layer')
    const {withComposition,compositionLayer}=await url('option')
    const baseline=(await url('baseline')).decorate
    const {mountVisualChoice,stillPair}=await url('ui')
    const canvas=()=>{const el=document.createElement('canvas');el.width=960;el.height=540;return el}
    const ctx=el=>el.getContext('2d',{alpha:false,willReadFrequently:true})
    const data=el=>ctx(el).getImageData(0,0,960,540).data
    const A=canvas(),B=canvas(),O=canvas(),a=ctx(A),b=ctx(B),o=ctx(O)
    const eq=(el,ref)=>data(el).every((x,i)=>x===ref[i])
    const core={engine:'quest',seed:489,difficulty:'normal',target:5,pattern:'sweep',world:'ink',feel:'flow'}
    const metrics=[]
    for(const world of ['ink','neon'])for(const pattern of ['sweep','switch','pulse'])for(const feel of ['flow','snap','weight']){
      const config={...core,world,feel,pattern,...feel==='snap'?{look:'mono'}:{}}
      const pair=stillPair(config,{create:createScene,decorate,selectScene})
      const scene=baseline(createScene)(config)
      for(const k of [0,1,2]){
        const observed=pair(A,B,k)
        if(!observed)throw Error(JSON.stringify(config))
        scene.reset()
        for(let i=0;i<observed.tick;i++)scene.step(1/60,{action:i===0||i===47,right:i>2})
        scene.draw(o)
        const prod=data(O)
        metrics.push({world,pattern,feel,look:config.look,k,observed,sameOriginal:eq(A,prod),changed:!eq(B,prod)})
      }
    }
    // Synthetic insertion failure: a magenta partial candidate must never reach the destination.
    let attempts=0,warnings=0
    const c=withComposition(core,'waterwheel')
    const ref=baseline(createScene)(core)
    const broken=decorate(createScene,true,(c,base)=>compositionLayer(c,base,()=>({drawScene(ctx){
      attempts++;ctx.fillStyle='#ff00ff';ctx.fillRect(0,0,960,265);return false
    }}),{onFallback(){warnings++}}))(c)
    let exact=true
    for(let i=0;i<3;i++){
      for(const g of [ref,broken])g.step(1/60,{action:i===0})
      ref.draw(o);broken.draw(b)
      exact&&=eq(B,data(O))&&JSON.stringify(broken.snapshot())===JSON.stringify(ref.snapshot())
    }
    const host=document.createElement('div')
    let revision=true,calls=0
    const options={config:core,create:createScene,decorate,selectScene,onApply:()=>{calls++},valid:()=>revision}
    const mounted=mountVisualChoice(host,options)
    revision=false
    host.firstChild.shadowRoot.querySelector('#go').click()
    const invalid=!mounted.available
    mounted.destroy()
    const oldHost=mountVisualChoice(host,{...options,valid:()=>true,decorate:baseline})
    const unsupported=!oldHost.available
    oldHost.destroy()
    return {metrics,attempts,warnings,exact,calls,invalid,unsupported}
  },modules)
  await save('guard.json',{version,page:hash(page),baseline:hash(baseline),errors,outside,...facts})
  const {metrics,attempts,warnings,exact,calls,invalid,unsupported}=facts
  console.log(metrics.length,metrics.filter(r=>!r.changed||!r.sameOriginal).slice(0,3),{attempts,warnings,exact,calls,invalid,unsupported})
  assert.ok(metrics.length===54&&metrics.every(q=>q.sameOriginal&&q.changed))
  assert.ok(attempts===1&&warnings===1&&exact&&calls===0&&invalid&&unsupported)
})
