import {open,lstat,realpath,unlink} from 'node:fs/promises'
import {resolve,relative,dirname,extname} from 'node:path'
import {prepareEdition} from './edition.mjs'
import {demand,sha} from './input.mjs'

const remote=/^[\\/]{2}/
const device=/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³]|conin\$|conout\$) *(?:\.|$)/i

async function destination(path){
  const error='请用 --out 指定本地新文件的 .html 路径'
  demand(typeof path==='string' && !remote.test(path) && /\.html$/i.test(path) &&
    extname(path).toLowerCase()==='.html',error)
  // 排除 URL、网络共享、设备名、盘符相对路径和 Windows 备用数据流。
  const local=process.platform==='win32'?path.replace(/^[a-z]:(?=[\\/])/i,''):path
  demand(!/[:*?"<>|\x00-\x1f]/.test(local) && !local.split(/[\\/]/).some(s=>device.test(s)),error)
  const target=resolve(path)
  demand(!remote.test(target),error)
  const dir=dirname(target)
  const actual=await realpath(dir)
  demand(!remote.test(actual) && relative(dir,actual)==='','请指定未经过目录链接的本地输出位置')
  return target
}

const sameFile=(a,b)=>b?.isFile() && a.dev===b.dev && a.ino===b.ino

export async function buildStandalone(doc,adapter,path){
  const target=await destination(path)
  const {summary,html}=await prepareEdition(doc,adapter)
  const bytes=Buffer.from(html,'utf8')
  const expected=summary.standalone
  demand(bytes.length===expected.bytes && sha(bytes)===expected.sha256,'生成内容与核验版本不一致，未写入文件')

  // 独占新建，不能先判断文件不存在再普通写入。失败清理仅针对本次打开的同一文件。
  const file=await open(target,'wx+',0o600).catch(error=>{
    if(error.code==='EEXIST')throw Error('输出文件已存在，请指定新的 .html 文件名，原文件未改动')
    throw error
  })
  let created,verified=false
  try{
    created=await file.stat({bigint:true})
    await file.writeFile(bytes)
    await file.sync()
    const saved=Buffer.alloc(bytes.length)
    let offset=0
    while(offset<saved.length){
      const {bytesRead}=await file.read(saved,offset,saved.length-offset,offset)
      demand(bytesRead>0,'离线文件写入不完整')
      offset+=bytesRead
    }
    const current=await lstat(target,{bigint:true})
    const hash=sha(saved)
    demand(sameFile(created,current) && current.size===BigInt(expected.bytes) && hash===expected.sha256,
      '离线文件与实选版本不一致')
    verified=true
    return {...summary,operation:'build',output:{verified,bytes:saved.length,sha256:hash}}
  }finally{
    await file.close()
    if(!verified && created && sameFile(created,await lstat(target,{bigint:true}).catch(()=>null)))await unlink(target)
  }
}
