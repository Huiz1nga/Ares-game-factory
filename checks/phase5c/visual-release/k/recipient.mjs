import {open,report} from './flows.mjs'
import assert from 'node:assert/strict'
const [source,stem]=process.argv.slice(2)
const work=await report(source)
const again=stem+'-child'
const controls=p=>p.locator('[data-change]').evaluateAll(fields=>Object.fromEntries(fields.map(f=>[f.dataset.change,f.value])))
const receive=async(from,key,label)=>{
  const io=await open(label,{offline:true})
  const {p,record,portable,play,snap,show,extract,action,wait,download,finish}=io
  await finish(async()=>{
    await portable(from,key)
    const settings=async step=>extract(step,{online:await p.evaluate(()=>navigator.onLine),controls:await controls(p),players:await p.locator('.zcplay').count()})
    const first=await settings('opened')
    await play('trial')
    if(key==='v1'){
      const box=p.locator('[data-change=difficulty]')
      await box.tap()
      await p.keyboard.press(first.controls.difficulty==='easy'?'End':'Home')
      await p.keyboard.press('Enter')
      await wait(250)
      const second=await settings('changed')
      assert.notEqual(second.controls.difficulty,first.controls.difficulty)
      await play('edited')
      await download('#download','v2')
      await action('#restore')
      const base=await settings('restored')
      assert.deepEqual(base.controls,first.controls)
      await download('#download','noEdit')
      await p.reload({waitUntil:'domcontentloaded'})
      await show('.zcplay[data-state=ready]')
      const original=await settings('revisit')
      assert.deepEqual(original.controls,first.controls)
      assert.equal(first.controls.world,work.design.applied.world)
      assert.equal(first.controls.feel,work.design.applied.feel)
      record.renamed=work.files.v1.filename!==record.files.v2.filename
      record.variantNamesDiffer=record.files.v2.filename!==record.files.noEdit.filename
    }else{
      const expected=(await report(from)).steps.changed.controls
      assert.deepEqual(first.controls,expected)
      await p.reload({waitUntil:'domcontentloaded'})
      await show('.zcplay[data-state=ready]')
      const back=await settings('revisit')
      assert.deepEqual(back.controls,expected)
      assert.equal(back.players,1)
      await snap('child')
      await action('#restore')
      assert.deepEqual(await controls(p),expected)
      await play('childReplay')
    }
    console.log(label,first.controls,record.renamed,record.variantNamesDiffer)
  })
}
await receive(source,'v1',stem)
if(!process.exitCode)await receive(stem,'v2',again)
