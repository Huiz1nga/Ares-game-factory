// No service, existing browser profile, or network access is needed.
// Import the exact module bytes via a data URL in a disposable offline page.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {dirname,basename,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {compose} from '../index.mjs'
import {matrix} from './matrix.mjs'

const folder=dirname(fileURLToPath(import.meta.url))
const source=readFileSync(new URL('../index.mjs',import.meta.url))
const checks=readFileSync(new URL('./matrix.mjs',import.meta.url))
const fixture=readFileSync(new URL('./cases.json',import.meta.url))
const {rows}=JSON.parse(fixture)
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const browser=process.env.GAME_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const tmp=mkdtempSync(join(folder,'probe-'))
const data=bytes=>'data:text/javascript;base64,'+bytes.toString('base64')

try {
  const html=join(tmp,'check.html')
  writeFileSync(html,`<!doctype html><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src data: 'unsafe-inline'; connect-src 'none'">
    <output id="proof"></output><script type="module">
      import {compose} from '${data(source)}'
      import {matrix} from '${data(checks)}'
      const {rows}=JSON.parse(decodeURIComponent('${encodeURIComponent(fixture.toString()).replaceAll("'","%27")}'))
      const [a,b,c]=rows
      const proof={matrix:matrix(compose),sample:compose(rows),invalidFirst:compose([b,a,c]),
        duplicate:compose([a,b,b]),manualOrder:compose([c,b,a],{target:3,seed:9999,difficulty:'hard'})}
      document.getElementById('proof').textContent=encodeURIComponent(JSON.stringify(proof))
    </script>`)
  const child=spawnSync(browser,[
    '--headless=new','--disable-background-networking','--disable-component-update','--disable-gpu',
    '--disable-sync','--disable-extensions','--disable-default-apps','--no-first-run','--no-default-browser-check',
    '--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+join(tmp,'profile'),
    '--dump-dom',pathToFileURL(html).href
  ],{encoding:'utf8',windowsHide:true,timeout:20000})
  if(child.error) throw child.error
  assert.equal(child.status,0,'隔离浏览器未正常退出')
  const encoded=child.stdout.match(/<output id="proof">([^<]+)<\/output>/)?.[1]
  assert.ok(encoded,'未读到浏览器编排结果')
  const actual=JSON.parse(decodeURIComponent(encoded))
  const [a,b,c]=rows
  assert.deepEqual(actual,{matrix:matrix(compose),sample:compose(rows),invalidFirst:compose([b,a,c]),
    duplicate:compose([a,b,b]),manualOrder:compose([c,b,a],{target:3,seed:9999,difficulty:'hard'})})
  assert.equal(actual.matrix.configurations,2916)
  assert.equal(actual.sample.config.feel,'flow')
  assert.equal(actual.manualOrder.config.engine,'fly')
  assert.equal(actual.duplicate.config,null)
  assert.equal(actual.invalidFirst.config,null)
  const report={
    synthetic:true,humanEvidence:false,sceneExecuted:false,
    scope:'浏览器与 Node 分别校验全部抽样配置，另逐字段比对四份编排结果。',
    node:process.version,browser:basename(browser),moduleSha256:hash(source),fixtureSha256:hash(fixture),
    ...actual
  }
  if (process.argv.includes('--evidence')) writeFileSync(join(folder,'evidence.json'),JSON.stringify(report,null,2)+'\n')
  console.log('隔离浏览器及 Node 编排一致',JSON.stringify(actual.matrix))
} finally {
  if (dirname(tmp)===folder && /^probe-[a-z0-9]+$/i.test(basename(tmp))) {
    rmSync(tmp,{force:true,recursive:true,maxRetries:4})
  }
}
