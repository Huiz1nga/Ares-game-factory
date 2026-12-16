import {openSession,place} from './session.mjs'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const [prior,label]=process.argv.slice(2)
const original=JSON.parse(await readFile(new URL('report.json',place(prior))))
const {p,action,show,extract,fresh,play,snap,record,finish,wait,download}=await openSession(label,{prior,tomorrow:true})
const ready=()=>show('.zcplay[data-state=ready]')
const mine=async()=>{await action('#mine');await show('.edit-card a');return p.locator('.edit-card').allInnerTexts()}
await finish(async()=>{
  await fresh()
  assert.notEqual(record.day,original.day)
  await action('a.inspire','/studio/highlights/')
  await show('#take')
  const list=await mine()
  record.shelf=list
  await action('.edit-card a','/studio/forge/')
  await ready()
  const reopened=await extract('nextDay')
  assert.deepEqual(reopened.roles,original.steps.kept.roles)
  await play('resumed')
  // No manual storage edits. Look backwards through real undo steps until the guided game is visible.
  let n=0
  while(n<4&&await p.locator('#undo').isEnabled()){
    await action('#undo')
    await show('#player .zcplay,#player .missing')
    const item=await extract('previous'+(++n))
    if(item.title===original.steps.shorter.title)break
  }
  for(let j=0;j<n;j++){await action('#redo');await show('#player .zcplay,#player .missing')}
  await ready()
  const back=await extract('backToRemix')
  assert.deepEqual(back.roles,reopened.roles)
  // Restore the downloaded, unrelated guide recipe from the currently open remix.
  const [chooser]=await Promise.all([p.waitForEvent('filechooser'),action('#read')])
  await chooser.setFiles(fileURLToPath(new URL('guide.json',place(prior))))
  await p.waitForFunction(()=>document.querySelector('#notice').innerText.includes('配方')||document.querySelector('#notice').innerText.includes('失败'))
  await ready()
  await wait(320)
  const fromFile=await extract('imported')
  assert.deepEqual(fromFile.roles,original.steps.shorter.roles)
  assert.deepEqual(fromFile.configure,original.steps.shorter.configure)
  await snap('importNotice','#notice')
  if(fromFile.origin){
    await snap('importOrigin','#remix-panel')
    if(await p.locator('#keep').isEnabled()){
      await action('#keep')
      await extract('savedImport')
      await action('#looks a','/studio/highlights/')
      await show('.edit-card')
      record.afterImport=await p.locator('.edit-card').allInnerTexts()
      await snap('shelfAfter')
      await action('.edit-card a','/studio/forge/')
      await ready()
      await extract('reloadedImport')
    }
  }
})
