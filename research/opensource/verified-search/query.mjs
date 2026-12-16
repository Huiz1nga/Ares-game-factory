// 本地命令行。只读用户显式传入的 JSON，不扫描邻接目录。
import {readFileSync,statSync} from 'node:fs'
import {createSearch} from './index.mjs'
const args=process.argv.slice(2)
const options={}
let patch
try{
  if(args.length&&!args[0].startsWith('--'))options.q=args.shift()
  while(args.length){
    const key=args.shift()
    if(key==='--literal'){options.literal=true;continue}
    const v=args.shift()
    if(v===undefined)throw Error('选项缺值')
    if(key==='--patch'){
      if(!/\.json$/i.test(v)||statSync(v).size>3*1024*1024)throw Error('需要本地 JSON，最大 3 MiB')
      patch=JSON.parse(readFileSync(v,'utf8').replace(/^\uFEFF/,''))
    }else if(['--limit','--offset'].includes(key))options[key.slice(2)]=Number(v)
    else if(['--q','--mechanism','--topic','--device','--status','--engine','--license','--licenseStatus','--role'].includes(key))options[key.slice(2)]=v
    else throw Error('未知选项')
  }
  const result=createSearch(patch).search(options)
  console.log(JSON.stringify(result,null,2))
}catch(error){
  console.error(error instanceof SyntaxError?'补丁 JSON 无法解析':error.message)
  process.exitCode=1
}
