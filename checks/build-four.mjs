// Rebuild four actual synthetic browser exports on disk, then score with networking off.
import {createRequire} from 'node:module'
import {readFile,mkdir,mkdtemp,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const load=async path=>JSON.parse(await readFile(path,'utf8'))
const old=(await load('docs/pm/tools/phase4-migration.json')).samples
const deck=await load('production/deck/tests/editions/A-v2-e887fd801400.json')
const expected=(await readFile('docs/pm/evidence/phase4/editions.jsonl','utf8')).trim().split('\n').map(line=>JSON.parse(line))
await mkdir('.local/phase4',{recursive:true})
const dest=await mkdtemp(resolve('.local/phase4/rebuild-'))
const hash=b=>createHash('sha256').update(b).digest('hex')
const builds=[]
const run=(doc,path)=>spawnSync(process.execPath,['production/pipeline/harness.mjs','build','-','--atlas','--out',path],{input:JSON.stringify(doc),encoding:'utf8',windowsHide:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 for(const [engine,actions] of Object.entries({grid:['up','up'],garden:['berry','pear','ship'],route:['left'],deck:['far','card3','send']})){
  const sample=engine==='deck'?deck:old['fresh-'+engine].chosen.doc
  const path=dest+'/'+engine+'.html'
  const out=run(sample,path)
  assert.equal(out.status,0,out.stderr)
  const result=JSON.parse(out.stdout)
  assert.equal(result.humanEvidence,false)
  assert.equal(result.output.verified,true)
  const bytes=await readFile(path)
  const sha256=hash(bytes)
  const match=expected.find(r=>r.stage==='selected'&&r.selection===null&&r.config.engine===engine)
  assert.equal(sha256,match.sha256)
  assert.equal(sha256,result.output.sha256)
  assert(!bytes.toString().includes(sample.intent||sample.original.text))
  const ctx=await browser.newContext({offline:true})
  const p=await ctx.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(11500)
  await p.goto(pathToFileURL(path).href)
  const cards=engine==='deck'
  const score=p.locator(cards?'.zd-hud b:first-child':'.zcp-score').first()
  const normal=async()=> (await score.innerText()).replace(/\s+/g,'')
  const click=k=>p.locator((cards?'[data-act="':'[data-zc-action="')+k+'"]:visible').first().click()
  const start=await normal()
  for(const k of actions)await click(k)
  await score.filter({hasText:/1\s*\//}).waitFor()
  const earned=await normal()
  await click('reset')
  assert.equal(await normal(),start)
  assert.deepEqual(errors,[])
  await ctx.close()
  assert.notEqual(run(sample,path).status,0)
  assert.equal(hash(await readFile(path)),sha256)
  builds.push({engine,sha256,actions,start,earned,reset:true,noOverwrite:true})
  console.log(engine,start,earned,'OK')
 }
 const refused=structuredClone(deck)
 refused.original.text+='必须两台手机实时联机。'
 const path=dest+'/blocked.html'
 assert.notEqual(run(refused,path).status,0)
 await assert.rejects(readFile(path),{code:'ENOENT'})
 await writeFile(dest+'/results.json',JSON.stringify({synthetic:true,builds,rejected:true},null,2)+'\n')
 console.log(dest)
}finally{await browser.close()}
