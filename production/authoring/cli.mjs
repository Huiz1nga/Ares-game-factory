import {readFile,stat} from 'node:fs/promises'
import {inspectIdea} from './plan.mjs'
import {deliver,writeDelivery} from './deliver.mjs'
const [mode,file,...args]=process.argv.slice(2)
const out=value=>process.stdout.write(JSON.stringify(value,null,2)+'\n')
try{
  if(!['inspect','make','say'].includes(mode)||!file)throw Error('先用 inspect 文件名 或 say "一句想法" 查看建议，再用 make 文件名 确认码 新目录。')
  let body
  if(mode==='say')body={version:1,idea:file}
  else{
    if((await stat(file)).size>32768)throw Error('请使用不超过 32 KB 的本地制作单。')
    body=JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''))
  }
  if(mode!=='make'){
    if(args.length)throw Error('查看建议只需提交一份制作单。')
    out(inspectIdea(body).report)
  }else{
    const [review,folder,flag]=args
    if(!folder||args.length>3||flag&&flag!=='--partial')throw Error('请填写确认码和新目录，部分试玩另行指定 --partial。')
    const materials=await deliver(body,{review,allowPartial:flag==='--partial'})
    const path=await writeDelivery(folder,materials)
    out({local:path,review,probe:materials.receipt.proof.status,partial:materials.receipt.partial,published:false})
  }
}catch(e){
  const reason=e.code==='EEXIST'?'请换一个空白的新目录。':e.code?'未能读写本地文件。':e instanceof SyntaxError?'制作单的 JSON 格式不正确。':e.message
  out({status:'stopped',reason})
  process.exitCode=1
}
