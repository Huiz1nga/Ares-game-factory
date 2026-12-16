// No profile reuse, no server. Browser runner only; index.mjs has no imports.
import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {cases,read,sha,file} from './score.mjs'
import {reviseIntent} from './index.mjs'
process.env.TEMP=process.env.TMP=process.env.TMPDIR=fileURLToPath(file('./'))
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const source=read('index.mjs')
const practice=read('../../checks/phase6/author-lab/corpus.txt').trim().split(/\r?\n/).map(line=>line.split('|')[0])
const extra=JSON.parse(read('explore-first.json')).map(x=>x.raw)
const phrases=[...cases.map(x=>x.raw),...extra,...practice]
const expected=phrases.map(s=>reviseIntent(s))
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--disable-background-networking','--disable-sync','--mute-audio','--no-first-run']})
try{
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block'})
  let requests=0
  await ctx.route('**/*',route=>{requests++;return route.abort()})
  const page=await ctx.newPage()
  const result=await page.evaluate(async({uri,phrases})=>{
    const api=await import(uri)
    const t0=performance.now()
    const output=phrases.map(s=>api.reviseIntent(s))
    return {exports:Object.keys(api),output,milliseconds:performance.now()-t0}
  },{uri:'data:text/javascript;base64,'+Buffer.from(source).toString('base64'),phrases})
  assert.deepEqual(result.exports,['reviseIntent'])
  assert.deepEqual(result.output,expected)
  assert.equal(requests,0)
  const report={time:new Date().toISOString(),version:browser.version(),node:process.version,source:sha(source),requests,
    input:{locked:cases.length,extra:extra.length,practice:practice.length},parity:phrases.length,
    milliseconds:result.milliseconds,outputs:sha(JSON.stringify(expected))}
  console.log(report)
  if(process.argv.includes('--save'))writeFileSync(file('browser.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
}finally{await browser.close()}

