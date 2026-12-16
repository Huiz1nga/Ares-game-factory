import assert from 'node:assert/strict'
import {launch,output} from './browser.mjs'
import {config} from './scenes.mjs'
const save=await output('paired')
await launch(async({invoke,call,sources,version,errors,outside})=>{
 const cases=[
  ['deck','pulse'],['logic','switch'],['merge','switch'],
  ['expedition','switch'],['traverse','sweep'],['collect','sweep'],
  ['tactics','pulse'],['circuit','pulse'],['survive','sweep']
 ]
 const log=[]
 for(const look of ['mono','deep']){
  const mobile=look==='deep',width=mobile?352:960,height=mobile?198:540,extra=mobile?30:80
  const winW=mobile?720:1936,winH=(height+extra+12)*(mobile?3:1)
  await call('Emulation.setDeviceMetricsOverride',{width:winW,height:winH,mobile,deviceScaleFactor:1})
  await call('Emulation.setTouchEmulationEnabled',{enabled:mobile})
  const per=mobile?3:1
  for(let i=0;i<cases.length;i+=per){
   const configs=cases.slice(i,i+per).map(([e,p])=>config(e,p,look))
   const obs=await invoke((configs,width,height,extra)=>{
    const records=[]
    document.body.style.cssText='margin:0;display:grid;grid-template-columns:repeat(2,'+width+'px);gap:12px 16px;background:#1c2534'
    document.body.replaceChildren()
    for(const c of configs){
      const aid=tools.createSignalAid(c),s=standard(games[c.engine])(c)
      for(let t=0;t<66;t++){
        const keys={up:c.engine==='traverse',right:c.engine==='merge'&&t===30,
          action:c.engine==='deck'&&t===3||c.engine==='merge'&&t===1||c.engine==='circuit'&&t===20}
        s.step(1/60,keys)
      }
      const before=s.snapshot(),r=aid.read(before)
      if(!r)throw Error('missing '+c.engine)
      for(const side of ['before','after']){
        const v=document.createElement('section')
        v.style.cssText='height:'+(height+extra)+'px'
        document.body.append(v)
        const frames=[]
        for(const h of [540,80]){
          const q=document.createElement('canvas')
          q.width=960;q.height=h;q.style='display:block;width:'+width+'px;height:'+(h===540?height:extra)+'px'
          v.append(q);frames.push(q.getContext('2d'))
        }
        if(side==='before'){
          s.draw(frames[0]);window.original=frames[0].canvas
        }else{
          frames[0].drawImage(original,0,0)
          if(!(r.inline?aid.draw(frames[0],before):aid.drawStrip(frames[1],before)))throw Error('not drawn')
        }
      }
      records.push({c,caption:r.text,inline:r.inline,same:JSON.stringify(before)===JSON.stringify(s.snapshot())})
    }
    return records
   },configs,width,height,extra)
   const name=look+'-'+configs[0].engine+'.webp'
   const {data}=await call('Page.captureScreenshot',{format:'webp',quality:94,fromSurface:true})
   log.push({name,obs,hash:await save(name,data)})
   assert.ok(obs.every(r=>r.same))
  }
 }
 await save('records.json',{version,log,sources,errors,outside})
},true)
