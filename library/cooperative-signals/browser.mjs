// Isolated, no network or web server. Runtime has no dependency on this test tool.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {file,read,clean,save,sha} from './panel.mjs'
import {records} from '../live-catalog.mjs'
import {teamworkFor} from './teamwork.mjs'
process.env.TEMP=process.env.TMP=process.env.TMPDIR=fileURLToPath(file('./'))
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--disable-background-networking','--disable-sync','--mute-audio','--no-first-run']})
try{
  const c=await browser.newContext({offline:true,serviceWorkers:'block'})
  let requests=0
  await c.route('**/*',r=>{requests++;return r.abort()})
  const p=await c.newPage()
  const src=read('teamwork.mjs'),base=read('index.mjs'),rows=records.map(clean)
  const actual=await p.evaluate(async({src,base,rows})=>{
    const url=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}))
    const b=url(base),entry=url(src.replace("'./index.mjs'",JSON.stringify(b)))
    const {teamworkFor}=await import(entry)
    const start=performance.now()
    const outputs=rows.map(teamworkFor)
    URL.revokeObjectURL(entry)
    URL.revokeObjectURL(b)
    return {outputs,ms:performance.now()-start}
  },{src,base,rows})
  const expected=rows.map(teamworkFor)
  assert.equal(requests,0)
  assert.deepEqual(actual.outputs,expected)
  const report={time:new Date().toISOString(),version:browser.version(),node:process.version,inputs:rows.length,ms:actual.ms,
    source:sha(src),dependency:sha(base),requests,match:sha(expected)}
  if(process.argv.includes('--save'))save('browser.json',report)
  console.log(report)
}finally{await browser.close()}

