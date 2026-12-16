#!/usr/bin/env node
import {readFileSync,realpathSync} from 'node:fs'
import {resolve,join,relative,isAbsolute,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {build,resolveTasks} from './batch.mjs'
import {insist} from './select.mjs'
const base=fileURLToPath(new URL('./',import.meta.url))
function json(file){
  if(file==='-')return JSON.parse(readFileSync(0,'utf8'))
  insist(file&&/\.json$/i.test(file),'请指定工具目录内 JSON 或用 - 从标准输入读取')
  const path=resolve(base,file),rel=relative(base,path)
  insist(!isAbsolute(rel)&&!rel.split(sep).includes('..')&&!/(^|[\\/])\.(?!work[\\/])/i.test(rel),'仅读工具目录内的公开输入')
  insist(realpathSync(path)===path,'请传普通文件')
  return JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
}
async function main(){
  const [mode,file,runs]=process.argv.slice(2)
  if(!mode||mode==='help'||mode==='--help')return console.log(
    'node cli.mjs plan demo.json           预选，不录制\n'+
    'node cli.mjs make demo.json           输出到独立的 .work/cut-*/\n'+
    'node cli.mjs make recipe.json keys.json  配方和 runs 数组分开提供\n'+
    'node cli.mjs make -                   从标准输入读入\n'+
    '所有相对路径以 reel-maker 目录为起点。用 index.html 播放。')
  insist(['plan','make','example'].includes(mode),'支持 plan、make 或 example')
  let input=json(mode==='example'?'demo.json':file)
  if(runs){const controls=json(runs);input={recipe:input,runs:controls.runs??controls,hz:controls.hz,caption:controls.caption}}
  if(mode==='plan'){
    for await(const {data} of resolveTasks(input)){
      const {firstTick,lastTick,handoff,frames,action,from,through,reasons,alternate}=data.cut
      console.log(JSON.stringify({name:data.title,caption:data.caption,firstTick,lastTick,handoff,frames,
        key:action,from,through,reasons,other:[alternate.status,alternate.score]}))
    }
    return
  }
  const out=await build(input,mode==='example')
  console.log('成片',join(out,'index.html'))
}
main().catch(e=>{console.error('未生成完整成片。'+e.message.slice(0,450));process.exitCode=1})
