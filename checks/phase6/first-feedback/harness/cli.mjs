import {measure,listGuides} from './index.mjs'

try{
  const args=process.argv.slice(2)
  if(args.length===1&&args[0]==='--list'){
    console.log(JSON.stringify(listGuides(),null,2))
  }else{
    if(args.length)throw Error('传入 --list 或通过标准输入提供 JSON')
    let text=''
    process.stdin.setEncoding('utf8')
    for await(const chunk of process.stdin)text+=chunk
    const task=JSON.parse(text.replace(/^\uFEFF/,''))
    if(!task||Object.keys(task).some(k=>!['config','inputs','options'].includes(k)))throw Error('只接受 config、inputs、options')
    console.log(JSON.stringify(measure(task.config,task.inputs,task.options),null,2))
  }
}catch(error){
  console.error(JSON.stringify({error:error.message}))
  process.exitCode=1
}
