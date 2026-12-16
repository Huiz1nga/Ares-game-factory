import {readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {catalog,check,maxExpanded} from './catalog.mjs'
import {sha,root,git,verify,getSchema,schemaBlob} from './verify.mjs'

const here=join(root,'integration/parabox')
const baseline=join(here,'runtime-baseline.json')
export async function inputs(dir,rows){
  const files={}
  for(const name of ['build.mjs','catalog.mjs','field.mjs','host.html','host.mjs','probe.mjs','verify.mjs']){
    files[name]=sha(await readFile(join(here,name)))
  }
  const players={}
  for(const row of rows){
    const data=await readFile(join(dir,row.manifest.artifact.path))
    // Preserve the original .gz bytes. zlib encodes the build OS in the gzip
    // header, so playback equivalence compares the original uncompressed JSON.
    players[row.gameId]=sha(gunzipSync(data,{maxOutputLength:maxExpanded}))
  }
  // Bind the compiled host as well. Only its embedded per-platform manifest
  // list varies, and that list is validated against the three packs separately.
  const html=await readFile(join(dir,'host.html'),'utf8')
  const serialized=JSON.stringify(JSON.parse(await readFile(join(dir,'catalog.json'),'utf8')))
  check(html.includes('const releases='+serialized+';const embedded=null;'),'Host catalog mismatch')
  files['compiled-host']=sha(html.replace('const releases='+serialized+';','const releases=[];'))
  return {files,players,schemaBlob}
}
export function confirmRuntime(proof,current){
  check(proof?.format==='ares-rendered-baseline-v1' && /^[a-f0-9]{40}$/.test(proof.checkedCommit) &&
    proof.runtime?.disposals===10 && proof.runtime.corruptionRetry && proof.runtime.touchEmulation==='390x844' &&
    proof.runtime.offlineNetworkRequests===0 && catalog.every(g=>g.modes.every(m=>proof.runtime.modes.includes(g.id+'/'+m.id))),
    '缺少完整的桌面与触控模拟记录')
  check(JSON.stringify(proof.inputs)===JSON.stringify(current),
    '玩家包、宿主或测试已变更。请在具备 WebGL 的机器上重新验收并更新 runtime-baseline.json。')
}
export async function crossCheck(dir,rows){
  const proof=JSON.parse(await readFile(baseline,'utf8'))
  confirmRuntime(proof,await inputs(dir,rows))
  console.log('MATCH previously rendered inputs at',proof.checkedCommit,'(no cloud WebGL claim)')
  return proof
}
async function record(dir){
  const report=JSON.parse(await readFile(join(dir,'verification.json'),'utf8'))
  check(report.format==='ares-parabox-check-v1'&&report.passed&&report.clean&&report.schemaBlob===schemaBlob&&
    report.scope==='Ares local integration only'&&report.sourceSha===git(root,'rev-parse','HEAD').toString().trim()&&
    git(root,'status','--porcelain','--untracked-files=no').length===0,'只能从同一干净提交的实际浏览器验收记录生成基线')
  const {validate}=await getSchema()
  const rows=await verify(dir,validate)
  for(const row of rows){
    check(report.games.some(g=>g.passed&&g.gameId===row.gameId&&g.sha256===row.sha256),'玩家包与实玩记录不一致')
  }
  const hashes=await inputs(dir,rows)
  const proof={format:'ares-rendered-baseline-v1',checkedCommit:report.sourceSha,environment:report.environment,
    runtime:report.runtime,inputs:hashes}
  confirmRuntime(proof,hashes)
  await writeFile(baseline,JSON.stringify(proof,null,2)+'\n')
  console.log('Updated integration/parabox/runtime-baseline.json')
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  check(process.argv[2],'Specify the verified kit directory')
  await record(resolve(process.argv[2]))
}
