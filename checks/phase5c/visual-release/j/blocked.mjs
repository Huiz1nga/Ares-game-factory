import {openSession,place} from './session.mjs'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [prior,label]=process.argv.slice(2)
const walk=JSON.parse(await readFile(new URL('report.json',place(prior))))
const {p,action,show,extract,snap,fresh,record,wait,finish,play}=await openSession(label,{prior})
const ready=()=>show('#player .zcplay,#player .missing')
const intended=['王者荣耀','星露谷物语','光遇']
await finish(async()=>{
  await fresh()
  await action('.cta a.line','/studio/')
  await show('#results [data-do=detail]')
  record.intent='玩法想要多人分队协作，画面选田园，手感平顺。优先保留三款原选。'
  record.picked=[]
  for(const [i,name] of intended.entries()){
    await p.locator('#query').fill(name)
    await action('#results [data-do=detail]:has(b:text-is("'+name+'"))')
    await show('#sheet[open] [data-do=use-forge]')
    const button='#sheet [data-do=use-forge][data-i="'+i+'"]'
    record.picked.push({title:await p.locator('#sheet-title').innerText(),offer:await p.locator(button).innerText()})
    await action(button)
    await p.locator('#sheet').waitFor({state:'hidden'})
    await wait(200)
  }
  record.tray=await p.locator('#weave-dock').innerText()
  await action('#weave-dock .tray-actions a.primary','/studio/forge/')
  await ready()
  await wait(240)
  const first=await extract('blocked')
  assert.deepEqual(first.roles,intended)
  await snap('blocked','.missing:visible,#player .zcplay:visible')
  // Ordinary browser reload tests recovery of a blocked draft before making any choice.
  await p.reload({waitUntil:'domcontentloaded'})
  await ready()
  const reload=await extract('reload')
  assert.deepEqual(reload.roles,first.roles)
  if(reload.blocked){
    assert.equal(reload.download,false)
    if(await p.locator('#player [data-answer]').count()){
      const suggestions=await p.locator('#player [data-answer]').allInnerTexts()
      record.suggestions=suggestions
      await action('#player [data-answer]')
    }else{
      await action('#player [data-assign]')
      await show('#trait-list button')
      record.suggestions=await p.locator('#trait-list button').allInnerTexts()
      await action('#trait-list button')
    }
    await ready()
    const ok=await extract('adapting')
    assert.deepEqual(ok.roles,intended)
    if(ok.game){
      await play('adaptedPlay')
      await snap('adapted','#scope')
    }
    await action('#undo')
    await ready()
    const back=await extract('undoChoice')
    assert.deepEqual(back.roles,intended)
  }
  await action('#undo')
  await ready()
  const saved=await extract('realWork')
  assert.deepEqual(saved.roles,walk.steps.kept.roles)
  assert.equal(saved.keeper,walk.steps.kept.keeper)
  await action('#redo')
  await ready()
  const again=await extract('recoveredQuestion')
  assert.deepEqual(again.roles,intended)
  if(await p.locator('#redo').isEnabled()){
    await action('#redo')
    await ready()
    await extract('recoveredEdit')
  }
  await action('header nav a[href="/studio/highlights/"]','/studio/highlights/')
  await show('#take')
  await action('#mine')
  await show('.edit-card')
  record.shelf=await p.locator('.edit-card').allInnerTexts()
  await action('.edit-card a','/studio/forge/')
  await ready()
  const item=await extract('fromShelf')
  assert.deepEqual(item.roles,walk.steps.kept.roles)
})
