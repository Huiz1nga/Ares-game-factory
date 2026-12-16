// Synthetic checks only. Loads our local module as native ESM and as a
// closure with its export removed, never a downloaded script or live service.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,basename,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHarvest} from '../index.mjs'
import {rehearsal} from './scenarios.mjs'

const folder=dirname(fileURLToPath(import.meta.url))
const load=path=>readFileSync(new URL(path,import.meta.url))
const source=load('../index.mjs')
const tests=load('./scenarios.mjs')
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const recipes=load('../../../../research/opensource/recipes.json')
const reference=JSON.parse(recipes)
const active=['tension','capacity','water','process','dry-soil','collect']
for(const id of active) assert.ok(reference.some(row=>row.id===id && row.proposal && row.check))
const expected=rehearsal(createHarvest)
assert.deepEqual(expected.tension,{fail:[{frame:87,type:'overload'}],progressAfterFailure:0,retry:[{frame:84,type:'collected'}]})
assert.deepEqual(expected.capacity,{fifth:'full',kept:'branch-5',paid:12,replay:12,capacity:7,coins:2,recovered:'branch-5'})
assert.deepEqual(expected.water,{ripe:2,dry:'dry',overripe:'overripe'})
assert.deepEqual(expected.process,{missing:'short',made:'processed',double:'short',
  inventory:{fruit:[],juice:'juice-1',press:true}})
assert.equal(expected.lost,'lost')
assert.equal(expected.restarted,'playing')
assert.equal(expected.seasons.length,9)
for (const row of expected.seasons) {
  assert.equal(row.status,'won')
  assert.equal(row.counts.delivered,row.target)
  assert.equal(row.counts.collected,2*row.target)
}
const js=source.toString()
assert.equal((js.match(/^export /gm)||[]).length,1)
assert.doesNotMatch(js,/\b(?:import|eval|fetch|XMLHttpRequest|WebSocket)\b|<\/script/i)
const endpoint=js.replace('export function createHarvest','function createHarvest')
const data=bytes=>'data:text/javascript;base64,'+bytes.toString('base64')
const browser=process.env.GAME_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const temp=mkdtempSync(join(folder,'probe-'))
try {
  const file=join(temp,'test.html')
  writeFileSync(file,`<!doctype html><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; connect-src 'none'">
    <output id="result"></output>
    <script type="module">
      import {createHarvest} from '${data(source)}'
      import {rehearsal} from '${data(tests)}'
      const offline=(()=>{
        ${endpoint}
        return createHarvest
      })()
      const output={native:rehearsal(createHarvest),offline:rehearsal(offline)}
      document.getElementById('result').textContent=encodeURIComponent(JSON.stringify(output))
    </script>`)
  const result=spawnSync(browser,[
    '--headless=new','--disable-background-networking','--disable-component-update',
    '--disable-sync','--disable-gpu','--no-first-run','--no-default-browser-check',
    '--disable-extensions','--disable-default-apps','--host-resolver-rules=MAP * ~NOTFOUND',
    '--user-data-dir='+join(temp,'profile'),'--dump-dom',pathToFileURL(file).href
  ],{encoding:'utf8',windowsHide:true,timeout:20000})
  if (result.error) throw result.error
  assert.equal(result.status,0)
  const encoded=result.stdout.match(/<output id="result">([^<]+)<\/output>/)?.[1]
  assert.ok(encoded,'未读取到隔离浏览器结果')
  const actual=JSON.parse(decodeURIComponent(encoded))
  assert.deepEqual(actual.native,expected)
  assert.deepEqual(actual.offline,expected)
  const proof={
    synthetic:true,humanEvidence:false,renderedUI:false,stepHz:60,
    node:process.version,browser:basename(browser),moduleSha256:sha(source),scenarioSha256:sha(tests),
    reference:'research/opensource/recipes.json',recipesSha256:sha(recipes),active,
    nativeAndClosureMatchNode:true,...expected
  }
  if (process.argv.includes('--evidence')) writeFileSync(join(folder,'evidence.json'),JSON.stringify(proof,null,2)+'\n')
  console.log('Node、浏览器 ES 模块和去 export 闭包结果一致。九组交付完成。',sha(source))
} finally {
  if (dirname(temp)===folder && /^probe-[a-z0-9]+$/i.test(basename(temp))) {
    rmSync(temp,{recursive:true,force:true,maxRetries:4})
  }
}
