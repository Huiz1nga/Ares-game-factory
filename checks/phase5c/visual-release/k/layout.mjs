import {open} from './flows.mjs'
const io=await open(process.argv[2])
const {p,action,step,fresh,choose,snap,compare,wait,finish,record,download}=io
await finish(async()=>{
  await fresh()
  await action('nav a[href="/studio/forge/"]','/studio/forge/')
  await step('default')
  record.picks=[]
  for(const [i,name] of ['宣誓','Stronghold Crusader: Definitive Edition 要塞十字军东征：决定版'].entries()){
    await action('#roles [data-slot="1"]')
    record.picks.push(await choose(name))
    await step('changed'+i)
    if(!i)await download('#portable','styled')
    for(const [w,h] of [[390,844],[320,568],[667,375]]){
      await p.setViewportSize({width:w,height:h})
      await wait(250)
      const tag='item'+i+'w'+w
      await p.locator('.preview-title').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
      await wait(300)
      const info=await step(tag)
      if(w<=390)await snap(tag)
      const result=await compare('pair'+tag,true)
      console.log(name.slice(0,3),w,info.layout.title.lines,info.layout.badge.lines,result.preview.layout.names.map(b=>b.box[2]),result.preview.layout.captions.map(b=>b.overflow))
    }
    await p.setViewportSize({width:390,height:844})
  }
})
