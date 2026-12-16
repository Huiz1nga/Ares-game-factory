import {readFileSync,writeFileSync} from 'node:fs'
import {runCases,sample} from './cases.mjs'
const url=name=>new URL(name,import.meta.url)
const check=process.argv.includes('--check')
const results=runCases()
const data=JSON.stringify(results)
const template=readFileSync(url('view.html.in'),'utf8')
const page=template.replace('/*CASES*/',()=>data.replaceAll('<','\\u003c'))
for(const [name,contents] of Object.entries({'request.json':JSON.stringify(sample,null,2)+'\n','examples.json':data+'\n','index.html':page})){
  if(check){
    if(readFileSync(url(name),'utf8').replaceAll('\r\n','\n')!==contents.replaceAll('\r\n','\n'))throw Error(name+' 与本地真实组件复算不符')
  }else writeFileSync(url(name),contents)
}
console.log(check?'已对齐':'已生成',results.length,'组对照')
