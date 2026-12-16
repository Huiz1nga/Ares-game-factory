// Optional compatibility check with the workstation's existing Chrome. Production code never imports this file.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {scopeIntent} from './index.mjs'
const file=f=>new URL(f,import.meta.url)
const dir=fileURLToPath(file('./'))
process.env.TEMP=process.env.TMPDIR=process.env.TMP=dir
const moduleBytes=readFileSync(file('index.mjs'))
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--disable-background-networking','--disable-sync','--mute-audio','--no-first-run']})
try{
  const read=f=>JSON.parse(readFileSync(file(f),'utf8'))
  const phrases=read('examples.json').map(r=>r.text).concat(read('explore.json'))
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block'})
  const page=await ctx.newPage()
  let requests=0
  await ctx.route('**/*',r=>{requests++;return r.abort()})
  const res=await page.evaluate(async ({uri,phrases})=>{
    const {scopeIntent}=await import(uri)
    return phrases.map(s=>scopeIntent(s))
  },{uri:'data:text/javascript;base64,'+moduleBytes.toString('base64'),phrases})
  assert.equal(requests,0)
  assert.deepEqual(res,phrases.map(s=>scopeIntent(s)))
  const evidence={browser:browser.version(),node:process.version,requests,identical:phrases.length,source:createHash('sha256').update(moduleBytes).digest('hex')}
  if(process.argv.includes('--save'))writeFileSync(file('browser.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'})
  console.log(evidence)
  await ctx.close()
}finally{await browser.close()}
