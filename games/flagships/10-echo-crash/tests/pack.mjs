// Exercise an existing local server. No background process or restart required.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {defaults} from '../src/config.js'

const root=new URL('../',import.meta.url)
const read=path=>readFile(new URL(path,root))
const bytes=await read('dist/play.json.gz')
const play=JSON.parse(gunzipSync(bytes))
const full=JSON.parse(gunzipSync(await read('packs/full.json.gz')))
const keys=['asset_map','game_code','game_config','persistent_storage_config','game_metadata','task_plan']
assert.deepEqual(Object.keys(play),keys)
assert.deepEqual(Object.keys(full),[...keys,'workspace','workspace_url','session_version_id'])
for(const key of keys)assert.deepEqual(full[key],play[key],key)
assert.equal(play.game_metadata.game_id,'echo-crash')
assert.equal(full.session_version_id,'echo-crash@'+play.game_metadata.version)
assert.equal(full.workspace_url,'./workspace.tar.gz')
assert.equal(play.game_code,(await read('work/embedded.html')).toString().trimEnd(),'Stale inline code')
assert.deepEqual(play.game_config,defaults)
assert.deepEqual(play.asset_map,{})
const files=full.workspace.files
const sourceNames=Object.keys(files)
for(const path of ['src/config.js','package-lock.json','tools/build.mjs','tools/serve.mjs','tools/pack.mjs','tests/pack.mjs'])assert(path in files,path)
const archive=fileURLToPath(new URL('packs/workspace.tar.gz',root))
const tar=mode=>execFileSync('tar',[mode,archive],{windowsHide:true,maxBuffer:64*1024*1024})
assert.deepEqual(tar('-tzf').toString().trimEnd().split(/\r?\n/),sourceNames)
const chunks=[]
for(const path of sourceNames) {
  assert(!path.includes('..')&&!path.includes(':')&&!path.startsWith('/')&&!path.includes('\\'))
  assert(!/^(?:node_modules|qa|dist|work|packs|\.git|art-direction)\//.test(path))
  const original=await read(path)
  assert(original.equals(Buffer.from(files[path])), 'Stale file: '+path)
  chunks.push(original)
}
assert(tar('-xOzf').equals(Buffer.concat(chunks)),'Archived contents differ from source')
const base=new URL(process.argv[2]||'http://127.0.0.1:47922/')
assert(['127.0.0.1','localhost'].includes(base.hostname)&&base.protocol==='http:')
const resp=await fetch(new URL('/play.json.gz',base))
assert.equal(resp.status,200)
assert.equal(resp.headers.get('content-encoding'),null)
assert(bytes.equals(Buffer.from(await resp.arrayBuffer())),'Player endpoint does not match dist/play.json.gz')
for(const path of ['/full.json.gz','/workspace.tar.gz','/packs/full.json.gz','/packs/workspace.tar.gz','/src/config.js','/work/embedded.html']){
  const res=await fetch(new URL(path,base))
  assert([403,404].includes(res.status),path+' served '+res.status)
}

const browser=await chromium.launch({channel:'chrome',headless:true})
const requests=[],errors=[]
try {
  const page=await browser.newPage({viewport:{width:1280,height:840}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())})
  await page.route('**/*',route=>{
    const target=new URL(route.request().url())
    if(/^https?:/.test(target.protocol)&&target.origin!==base.origin)return route.abort()
    return route.continue()
  })
  await page.goto(new URL('/host.html',base).href)
  const status=page.locator('#status'),rules=page.locator('#rules')
  const wait=async (selector,fragment)=>{
    try {await page.waitForFunction(([s,f])=>document.querySelector(s)?.textContent.includes(f),[selector,fragment],{timeout:28000})}
    catch(e){throw Error('Expected '+selector+' '+fragment+'; got '+await status.textContent()+' / '+await rules.textContent()+' / '+errors.join(', '),{cause:e})}
  }
  const checkGame=async (label,n)=>{
    await wait('#rules',label+'　·　目标 '+n+'　')
    assert.equal(await page.locator('#version').textContent(),play.game_metadata.version)
    assert.equal(await page.locator('iframe').count(),1)
    const canvas=page.frameLocator('iframe').locator('canvas:visible').first()
    await canvas.waitFor()
    const box=await canvas.boundingBox()
    assert(box.width>100&&box.height>100)
    await page.locator('iframe').focus()
    await page.keyboard.down('w')
    try {await wait('#status','行驶中')}
    finally {await page.keyboard.up('w')}
  }
  const alt=defaults.goal===5?4:5
  await checkGame('原版',defaults.goal)
  await page.click('#pause')
  await wait('#status','已暂停')
  await page.click('#pause')
  await wait('#status','行驶中')
  await page.click('#restart')
  await page.selectOption('#goal',String(alt))
  await page.click('#apply')
  await checkGame('临时版',alt)
  await page.click('#restore')
  await checkGame('原版',defaults.goal)
  await page.click('#quit')
  await wait('#status','已退出')
  await wait('#stats','已释放 3 局')
  assert.equal(await page.locator('iframe').count(),0)
  assert.deepEqual(requests.map(url=>new URL(url).pathname),['/host.html','/play.json.gz'])
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({tested:full.session_version_id,browser:browser.version(),sourceCount:sourceNames.length,
    playSha256:createHash('sha256').update(bytes).digest('hex'),requests,goals:[defaults.goal,alt,defaults.goal],
    release:await page.locator('#stats').textContent(),errors},null,2))
} finally {await browser.close()}
