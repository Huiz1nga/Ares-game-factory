// Optional offline browser parity test on the existing local browser. No HTTP server or saved profile.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {requestLimits} from './index.mjs'
const file=f=>new URL(f,import.meta.url)
const dir=fileURLToPath(file('./'))
process.env.TEMP=process.env.TMPDIR=process.env.TMP=dir
const moduleBytes=readFileSync(file('index.mjs'))
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--disable-background-networking','--disable-sync','--mute-audio','--no-first-run']})
try{
  const phrases=['examples.json','challenge.json','boundaries.json'].flatMap(f=>JSON.parse(readFileSync(file(f),'utf8')).map(x=>x.text))
  const configs=[null,{engine:'quest',pattern:'switch'},{engine:'idle',pattern:'pulse'},{engine:'drive',pattern:'sweep'},{engine:'construct'},{engine:'unknown'}]
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block'})
  const page=await ctx.newPage()
  let requests=0
  await ctx.route('**/*',route=>{requests++;return route.abort()})
  const result=await page.evaluate(async({uri,phrases,configs})=>{
    const {requestLimits}=await import(uri)
    return configs.map(c=>phrases.map(s=>requestLimits(s,c)))
  },{uri:'data:text/javascript;base64,'+moduleBytes.toString('base64'),phrases,configs})
  assert.equal(requests,0)
  assert.deepEqual(result,configs.map(c=>phrases.map(s=>requestLimits(s,c))))
  const evidence={browser:browser.version(),node:process.version,requests,phrases:phrases.length,configs,identical:configs.length*phrases.length,source:createHash('sha256').update(moduleBytes).digest('hex')}
  if(process.argv.includes('--save'))writeFileSync(file('browser.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'})
  console.log(evidence)
  await ctx.close()
}finally{await browser.close()}
