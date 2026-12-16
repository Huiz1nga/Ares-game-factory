// Public method inventory, artificial preview, or authorized post-closure local aggregate.
// No CLI for individual rows, groups, dimensions, output names, alternate sources or credentials.
import {existsSync,lstatSync,mkdirSync,realpathSync,writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {must,digest,same,sha} from '../bridge/plan.mjs'
import {markdown} from './render.mjs'

const file=name=>new URL(name,import.meta.url)
const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const bytes=u=>{
  const p=fileURLToPath(u)
  must(lstatSync(p).isFile()&&realpathSync(p)===resolve(p),'file')
  return readFileSync(p)
}
const json=u=>JSON.parse(bytes(u))
const once=(u,text)=>{
  if(!existsSync(u))writeFileSync(u,text,{flag:'wx',flush:true})
  must(bytes(u).toString('utf8')===text,'output already differs')
}
const encoded=obj=>JSON.stringify(obj,null,2)+'\n'
export function methods(){
  const refs=['run.mjs','observe.mjs','report.mjs','render.mjs','reader.mjs','mock.mjs','fixture.mjs',
    'aggregate.test.mjs','.gitignore','../bridge/plan.mjs','../draw.mjs','../actions/contracts.mjs',
    '../custody/packet.mjs','../custody/metadata.mjs','../custody/session.mjs','../custody/ledger.mjs','../custody/flow.mjs']
  const doc={version:'11g-aggregate-1',purpose:'post-closure diagnostic only',rows:1000,roles:3000,
    humanEvidence:false,officialScore:null,methods:Object.fromEntries(refs.map(name=>[name,sha(bytes(file(name)))]))}
  return {doc,key:digest(doc)}
}
export function checkVersion(expected,saved){
  const now=methods()
  must(valid(expected)&&now.key===expected&&digest(saved)===expected&&same(saved,now.doc),'method mismatch')
}
export function command(args){
  if(args.length===0||args.length===1&&args[0]==='prepare')return 'prepare'
  if(args.length===1&&args[0]==='demo')return 'demo'
  if(args.length===3&&args[0]==='report'&&valid(args[1])&&valid(args[2]))return 'report'
  throw Error('command')
}
function publish(report,demo){
  const prefix=demo?'example':'.private/report'
  if(!demo){
    const dir=fileURLToPath(file('.private'))
    if(!existsSync(dir))mkdirSync(dir)
    must(lstatSync(dir).isDirectory()&&realpathSync(dir)===resolve(dir),'output directory')
  }
  once(file(prefix+'.md'),markdown(report))
  once(file(prefix+'.json'),encoded(report))
  console.log(demo?'已生成人造演示汇总。':'已在本机保管目录生成汇总，正式得分和真人反馈待验。')
}
async function report(expectation,version){
  checkVersion(version,json(file('version-'+version+'.json')))
  const doc=json(file('../custody/expectations/'+expectation+'.json'))
  must(digest(doc)===expectation&&doc.format==='11f-expectation-v1'&&
    digest(doc.inventory.doc)===doc.inventory.key&&digest(doc.prior)===doc.protocols,'F method')
  for(const name of ['packet.mjs','metadata.mjs','flow.mjs','session.mjs','ledger.mjs'])
    must(sha(bytes(file('../custody/'+name)))===doc.custody[name],'F API')
  const {publicMetadata}=await import('../custody/metadata.mjs')
  const metadata=publicMetadata(),registration=metadata.meta.registration
  must(valid(registration)&&metadata.protocols===doc.protocols,'prior registration')
  const marker=json(file('../custody/.private/release-'+registration+'.json'))
  must(marker.mode==='authorized'&&marker.expectation===expectation,'unreleased')
  const summaryBytes=bytes(file('../custody/.private/aggregate-'+registration+'.bin'))
  const {consume}=await import('./reader.mjs')
  const output=consume({metadata,doc,expectation,marker,summaryBytes,synthetic:false,
    // Closed F evidence only. The original sealed key is needed locally to authenticate this exact archive.
    loadPacket:()=>({poolText:bytes(file('../pool.json')).toString('utf8'),blob:bytes(file('../.vault/first.dpapi'))}),
    readEntry:(run,n,k)=>{
      must(/^out-[a-f0-9]{28}$/.test(run)&&Number.isInteger(n)&&n>=1&&n<=1000&&['result','claim'].includes(k),'entry')
      return bytes(file('../custody/.private/'+run+'/'+n+'.'+k+'.bin'))
    }})
  checkVersion(version,json(file('version-'+version+'.json')))
  publish(output,false)
}
async function run(args){
  const action=command(args)
  if(action==='prepare'){
    const {doc,key}=methods()
    once(file('version-'+key+'.json'),encoded(doc))
    console.log(JSON.stringify({diagnosticOnly:true,methodDigest:key,file:'checks/phase5c/audit/aggregate/version-'+key+'.json'}))
  }else if(action==='demo'){
    const {mockArchive}=await import('./mock.mjs'),{consume}=await import('./reader.mjs')
    publish(consume(mockArchive().args),true)
  }else await report(args[1],args[2])
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const fail=()=>{console.error('完整性或授权检查未通过，停止汇总。不得据此重发原题。');process.exitCode=1}
  process.on('unhandledRejection',fail)
  process.setUncaughtExceptionCaptureCallback(fail)
  run(process.argv.slice(2)).catch(fail)
}
