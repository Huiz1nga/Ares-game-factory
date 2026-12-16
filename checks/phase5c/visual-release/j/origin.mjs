import {openSession,place} from './session.mjs'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [from,label]=process.argv.slice(2)
const recipe=from==='sample'?new URL('evidence/guide.json',import.meta.url):new URL('guide.json',place(from))
const data=JSON.parse(await readFile(recipe))
assert.ok(!data.clip)
const {p,action,extract,snap,fresh,record,wait,show,finish}=await openSession(label)
const ready=()=>show('#player .zcplay[data-state=ready]')
const load=async key=>{
  const [chooser]=await Promise.all([p.waitForEvent('filechooser'),action('#read')])
  await chooser.setFiles(fileURLToPath(recipe))
  await p.waitForFunction(title=>document.querySelector('#name').innerText===title,data.title)
  await ready()
  await wait(200)
  const r=await extract(key)
  assert.equal(r.title,data.title)
  return r
}
await finish(async()=>{
  await fresh()
  await action('nav a[href="/studio/forge/"]','/studio/forge/')
  await ready()
  await extract('default')
  const standalone=await load('plain')
  assert.ok(!standalone.origin)
  await action('nav a[href="/studio/highlights/"]','/studio/highlights/')
  await show('#remix')
  await action('#remix','/studio/forge/')
  await ready()
  const clip=await extract('source')
  const imported=await load('inRemix')
  assert.deepEqual(imported.roles,standalone.roles)
  record.inherited=!!imported.origin&&clip.origin===imported.origin
  console.log(JSON.stringify({plain:standalone.origin||null,viaRemix:imported.origin||null,inherited:record.inherited}))
  if(record.inherited){
    await action('#original')
    await ready()
    await extract('restore')
    await action('#undo');await ready()
    await extract('undoRestore')
  }
})
