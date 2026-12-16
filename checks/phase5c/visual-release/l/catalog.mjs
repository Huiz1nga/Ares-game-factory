import assert from 'node:assert/strict'
import {open} from './flows.mjs'
import {inspect} from './measure.mjs'
const io=await open(process.argv[2],{width:390,height:844})
const {p,fresh,action,show,snap,ready,record,wait,choose,finish}=io
await finish(async()=>{
  await fresh()
  await action('.cta a.solid','/studio/forge/')
  record.groups=[]
  for(const name of ['光遇','宣誓','无人深空']){
    await show('#filters button')
    const filters=await p.locator('#filters button').allInnerTexts()
    const group={title:await p.locator('#choose-title').innerText(),choices:[]}
    record.groups.push(group)
    for(const [i,label] of filters.entries()){
      const el=p.locator('#filters button').nth(i)
      await el.evaluate(b=>b.scrollIntoView({inline:'center',block:'nearest',behavior:'instant'}))
      await wait(100)
      const s=await p.evaluate(inspect),b=s.filters[i]
      assert.ok(b.hit&&b.inkVisible===b.ink&&b.inside===b.h&&b.xVisible>=b.w-.1,label)
      await p.touchscreen.tap(b.x+b.w/2,b.y+b.h/2)
      await wait()
      assert.equal(await el.getAttribute('aria-pressed'),'true')
      const results=await p.locator('#list [data-choice]').count()
      assert.ok(results>0,label)
      group.choices.push({label,results,w:b.w,h:b.h,ink:b.ink})
    }
    if(record.groups.length===1)await snap('last')
    await action('#filters [data-filter=""]')
    await choose(name)
    console.log(group.title,group.choices.length)
  }
  await ready()
  record.roles=await p.locator('#roles [data-slot] b').allInnerTexts()
  assert.deepEqual(record.roles,['光遇','宣誓','无人深空'])
})
