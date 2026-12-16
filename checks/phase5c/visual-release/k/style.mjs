import {open,report} from './flows.mjs'
const [source,sibling,tag]=process.argv.slice(2)
const io=await open(tag,{offline:true})
const {p,record,finish,portable,play,action,extract,snap,download,wait}=io
const values=async key=>extract(key,{online:await p.evaluate(()=>navigator.onLine),
    controls:await p.locator('[data-change]').evaluateAll(es=>Object.fromEntries(es.map(b=>[b.dataset.change,b.value]))),
    extras:await p.locator('[data-keep]:visible').evaluateAll(es=>es.map(b=>[b.dataset.keep,b.checked,b.parentElement.innerText]))})
await finish(async()=>{
  const a=(await report(source)).files.styled,b=(await report(sibling)).files.v1
  record.twoFirstNames=[a.filename,b.filename]
  await portable(source,'styled')
  const start=await values('first')
  await play('trial')
  await snap('style','#state')
  if(await p.locator('[data-keep=look]').isVisible()){
    await action('[data-keep=look]')
    await wait(180)
    const removed=await values('noLook')
    await download('#download','noLook')
    await action('#restore')
    const back=await values('restored')
    record.option=removed.summary!==start.summary&&back.summary===start.summary
  }
  console.log(start.controls,record.twoFirstNames,record.option)
})
