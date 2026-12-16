import {openSession,place} from './session.mjs'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [source,tag]=process.argv.slice(2)
const original=JSON.parse(await readFile(new URL('guide.json',place(source))))
const run=async(from,key,id)=>{
  const {p,portable,record,play,download,snap,finish,wait,extract}=await openSession(tag+'-'+id,{offline:true})
  const controls=()=>p.locator('[data-change]').evaluateAll(els=>Object.fromEntries(els.map(e=>[e.dataset.change,e.value])))
  await finish(async()=>{
    await portable(from,key)
    const before=await extract('opened',{controls:await controls(),online:await p.evaluate(()=>navigator.onLine),buttons:await p.locator('button:visible').allInnerTexts()})
    if(key==='play'){
      assert.equal(original.sha256,record.received)
      assert.equal(before.score,'0 / '+original.options.target)
      assert.deepEqual(before.controls,{})
    }
    if(id==='again'){
      const sent=JSON.parse(await readFile(new URL('report.json',place(from))))
      assert.deepEqual(before.controls,sent.steps.changed.controls)
      record.sameFilename=sent.files.reedit.filename===JSON.parse(await readFile(new URL('report.json',place(source)))).files.editable.filename
      await snap('received')
    }
    await play('trial')
    if(key==='editable'){
      assert.deepEqual(Object.keys(before.controls).sort(),['difficulty','feel','world'])
      const box=p.locator('[data-change=difficulty]')
      await box.tap()
      await p.keyboard.press(before.controls.difficulty==='easy'?'ArrowDown':'ArrowUp')
      await p.keyboard.press('Enter')
      await wait(300)
      const out=await extract('changed',{controls:await controls()})
      assert.notEqual(out.controls.difficulty,before.controls.difficulty)
      assert.equal(out.controls.world,before.controls.world)
      assert.equal(out.controls.feel,before.controls.feel)
      await play('replayed')
      await download('#download','reedit')
    }
  })
}
await run(source,'play','plain')
await run(source,'editable','recipient')
if(!process.exitCode)await run(tag+'-recipient','reedit','again')
