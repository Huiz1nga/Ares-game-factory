import {mkdir,readFile,writeFile,lstat,realpath} from 'node:fs/promises'
import {join,relative,isAbsolute,dirname,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
import {parseJSON,sha,digest,demand,maxBytes} from './input.mjs'
import {build} from './pipeline.mjs'

const here=dirname(fileURLToPath(import.meta.url))
const vault=join(here,'private')
const production=dirname(here)
const project=dirname(production)
const engineFiles=['index.mjs','rules.mjs','renderer.mjs','scenery.mjs','route.mjs','garden.mjs','grid.mjs','ui.mjs','preview.css']
const viewerFiles=['viewer.html','viewer.mjs','viewer.css']
const sourceFiles=['lab/reference.mjs','studio/model.mjs','library/catalog.mjs','fusion/index.mjs','fusion/core.mjs','fusion/parse.mjs','fusion/rules.mjs',
  ...['archive','pipeline','proof','decision','input','harness','server'].map(s=>'production/pipeline/'+s+'.mjs')]

export const makeName=()=> 'run-'+randomUUID().slice(0,13)
export function runDirectory(name) {
  demand(typeof name==='string' && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(name) &&
    !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(name),'封存名限小写英文、数字、下划线和连字符，最长 64 位')
  return join(vault,name)
}

async function folder(dir) {
  const s=await lstat(dir)
  demand(s.isDirectory() && !s.isSymbolicLink() && (await realpath(dir))===dir,'封存目录不能是链接或重定向')
}
async function readFixed(path,max=16*1024*1024) {
  const s=await lstat(path)
  demand(s.isFile() && !s.isSymbolicLink() && s.size<=max,'不是有效的本地文件或超出大小上限')
  return readFile(path)
}
export async function loadInput(path,{edition=false}={}) {
  // 旧工单限五层。指定版本含组牌历史、胜负轨迹和账本，单独允许更深的记录。
  const depth=edition?12:5
  if(path==='-') {
    let size=0
    const chunks=[]
    for await(const chunk of process.stdin) {
      size+=chunk.length
      demand(size<=maxBytes,'输入最多 256 KiB')
      chunks.push(chunk)
    }
    return parseJSON(Buffer.concat(chunks),depth)
  }
  demand(typeof path==='string' && extname(path).toLowerCase()==='.json' && !/^[/\\]{2}/.test(path),'需要本地 .json 文件或 -')
  if(!edition) {
    const rel=relative(here,await realpath(path))
    demand(!isAbsolute(rel) && !rel.startsWith('..'),'请从本目录读取匿名工单，其他位置可用标准输入')
  }
  return parseJSON(await readFixed(path,maxBytes),depth)
}

// 运行时只从固定清单读入当前受信任模块。归档永远是数据，不导入历史脚本。
export async function runtimeFiles() {
  const entries=await Promise.all([
    ...engineFiles.map(async file=>['/'+file,await readFixed(join(production,file))]),
    ...viewerFiles.map(async file=>['/'+file,await readFixed(join(here,file))])
  ])
  return new Map(entries)
}
const fingerprint=entries=>digest([...entries].map(([name,bytes])=>[name,sha(bytes)]))
// Git writes LF to the downloadable archive. The original sealed pilot used a single
// terminal CRLF in these seven text files. Only these exact historical endings are
// reconstructed for old hashes. Input, report, manifest and all other bytes stay strict.
const mixedTail=new Set(['/route.mjs','/garden.mjs','/grid.mjs','/preview.css','/viewer.html','/viewer.mjs','/viewer.css'])
function runtimeHash(files,pilot=false){
 return fingerprint([...files].map(([name,data])=>{
   if(!mixedTail.has(name)||data.at(-1)!==10)return [name,data]
   const prefix=data.subarray(0,data.length-(data.at(-2)===13?2:1))
   return [name,Buffer.concat([prefix,Buffer.from(pilot?'\r\n':'\n')])]
 }))
}
async function compilerHash(adapter) {
  const sources=adapter?.id==='explore-atlas-v1'?[...sourceFiles,'library/explore.mjs','library/database.mjs','library/registry.mjs','library/words.mjs','production/pipeline/atlas.mjs','production/pipeline/brief.mjs']:sourceFiles
  const entries=await Promise.all(sources.map(async name=>[name,await readFixed(join(project,name))]))
  if(adapter?.id==='explore-atlas-v1') entries.push(['catalogue',adapter.catalogue])
  return fingerprint(entries)
}

function versions(report) {
  return report.items.map(it=>({
    index:it.index,status:it.status,inputSha256:it.inputSha256,
    ...(it.base?{v1:it.base.sha256,v2:it.edit.variant?.sha256??null,restored:it.edit.restoredSha256}:{})
  }))
}
const encode=data=>JSON.stringify(data)+'\n'
export async function archive(data,name=makeName(),adapter) {
  const dir=runDirectory(name)
  const input=encode(data)
  demand(Buffer.byteLength(input)<=maxBytes,'输入超过大小上限')
  const report=build(data,adapter)
  const json=encode(report)
  const manifest={
    schema:1,name,adapter:report.adapter,createdAt:new Date().toISOString(),
    inputSha256:sha(input),reportSha256:sha(json),
    runtimeSha256:runtimeHash(await runtimeFiles()),compilerSha256:await compilerHash(adapter),
    counts:report.counts,versions:versions(report)
  }
  await mkdir(vault,{recursive:true,mode:0o700})
  await folder(vault)
  try {await mkdir(dir,{mode:0o700})} catch(e) {
    if(e.code==='EEXIST') throw new Error('这个封存名已存在。请保留旧版并使用新名称。')
    throw e
  }
  await folder(dir)
  // 目录先独占，文件均使用 wx，最后写清单。中断留下的目录不能再占用。
  const put=(file,body)=>writeFile(join(dir,file),body,{flag:'wx',mode:0o600})
  await put('input.json',input)
  await put('report.json',json)
  await put('manifest.json',encode(manifest))
  return {manifest,report,seal:sha(encode(manifest))}
}

export async function verify(name,expectedSeal,adapter) {
  const dir=runDirectory(name)
  await folder(vault)
  await folder(dir)
  const bytes=await readFixed(join(dir,'manifest.json'),128*1024)
  const seal=sha(bytes)
  if(expectedSeal!==undefined) demand(expectedSeal===seal,'封存摘要与保留的凭据不一致')
  const manifest=JSON.parse(bytes)
  demand(manifest.schema===1 && manifest.name===name,'封存清单不匹配')
  demand(manifest.adapter===(adapter?.id??'lab-reference-v1'),'编译入口不一致。请使用与封存时相同的 --atlas 设置或适配器。')
  const input=await readFixed(join(dir,'input.json'),maxBytes)
  const json=await readFixed(join(dir,'report.json'))
  demand(sha(input)===manifest.inputSha256 && sha(json)===manifest.reportSha256,'封存文件摘要不一致')
  const files=await runtimeFiles()
  demand(runtimeHash(files)===manifest.runtimeSha256||runtimeHash(files,true)===manifest.runtimeSha256,'预览运行时已变化，请另存新版本后复核')
  // 复算后只把新计算出的配置传给浏览器，拒绝用目录中的任意数据直接挂载。
  const report=build(parseJSON(input),adapter)
  demand(encode(report)===json.toString('utf8') && digest(versions(report))===digest(manifest.versions)
    && digest(report.counts)===digest(manifest.counts) && report.adapter===manifest.adapter,'当前编译或规则回放与封存版本不一致')
  return {manifest,report,files,seal,compilerChanged:manifest.compilerSha256!==await compilerHash(adapter)}
}
