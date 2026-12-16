// Extra diagnostic only. Apply the proposed CSS to an isolated throwaway context and remove it.
import {open} from './flows.mjs'
import {readFile} from 'node:fs/promises'
const io=await open(process.argv[2])
const {p,fresh,action,step,choose,record,wait,finish,snap}=io
const css=await readFile(new URL('title.css',import.meta.url),'utf8')
await finish(async()=>{
  await fresh()
  await action('nav a[href="/studio/forge/"]','/studio/forge/')
  await step('normal')
  record.candidate=true
  for(const [i,title] of ['宣誓','Stronghold Crusader: Definitive Edition 要塞十字军东征：决定版'].entries()){
    await action('[data-slot="1"]')
    await choose(title)
    for(const [w,h] of [[390,844],[320,568]]){
      await p.setViewportSize({width:w,height:h})
      await wait(160)
      const name='case'+i+'w'+w
      const before=await step('before'+name)
      const el=await p.addStyleTag({content:css})
      await wait()
      await p.locator('.preview-title').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
      const after=await step('after'+name)
      if(i===0&&w===390)await snap('candidate')
      console.log(name,before.layout.title.lines,after.layout.title.lines,after.layout.badge.lines,after.layout.pageOverflow)
      await el.evaluate(e=>e.remove())
    }
  }
})
