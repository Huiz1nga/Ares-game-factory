import {open} from './flows.mjs'
import {readFile} from 'node:fs/promises'
import {hash} from './session.mjs'
import assert from 'node:assert/strict'
import {sized,issues} from './measure.mjs'
const io=await open(process.argv[2])
const {p,action,snap,fresh,step,choose,record,finish,wait}=io
await finish(async()=>{
  if(process.argv[3]==='prior-css'){
    // Isolated comparison: use the recorded, unmodified CSS with today's picker JS.
    const css=await readFile(new URL('../../../../.local/visual-release/l/before.css',import.meta.url))
    assert.equal(hash(css),'51344f185760cfe906700870eafd757308ae11234bc6088876a91bfa2784287f')
    await p.route('http://127.0.0.1:47361/studio/forge/forge.css',route=>route.fulfill({contentType:'text/css',body:css}))
    record.priorCSS=true
  }
  await fresh()
  await action('nav a[href="/studio/forge/"]','/studio/forge/')
  await step('start')
  record.sizes=[]
  const visit=async(key,sizes,mode)=>{
    for(const [width,height,pic] of sizes){
      const state=await sized(io,width,height)
      const problems=issues(state)
      record.sizes.push({key,mode,state,problems})
      if(pic)await snap(key+width+'x'+height)
      const b=state.filters[0]
      console.log(key,width,height,'strip',state.strip.h,'ink',b.inkVisible+'/'+b.ink,'list',state.list.inside,problems)
    }
  }
  await action('#guide')
  await visit('intro',[[390,844,1],[320,568,1],[280,560],[300,480],[352,740],[375,667],[412,915],[480,320],[568,320],[667,375,1],[844,390],[390,844]],'guided')
  await action('#query')
  await visit('keyboard',[[390,495],[390,390,1],[320,310,1],[280,280],[667,218,1],[844,196]],'focused')
  await sized(io,390,844)
  await action('#choose [data-close]')
  await action('#theme')
  await action('[data-slot="1"]')
  await visit('replace',[[390,844,1],[320,568],[320,306],[667,375],[390,844]],'replace')
  await choose('宣誓')
  const title=await step('long')
  await p.locator('.preview-title').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  await wait()
  await snap('long')
  console.log('lines',title.layout.title.lines)
})
