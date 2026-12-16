// 从标准输入读取一条本地请求。没有文件读写、网络请求或对外发送。
import {readFileSync} from 'node:fs'
import {compare} from './index.mjs'
try{
  const request=JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''))
  const {recipe,change,options}=request
  if(options!==undefined&&(!options||typeof options!=='object'||Array.isArray(options)||Object.keys(options).some(x=>!['budget','tape','option','horizon'].includes(x))))throw new Error('无效的 options')
  const result=compare(recipe,change,options)
  process.stdout.write(JSON.stringify(result)+'\n')
}catch(err){
  console.error(err instanceof SyntaxError?'请求必须为一条完整 JSON':err.message)
  process.exitCode=1
}
