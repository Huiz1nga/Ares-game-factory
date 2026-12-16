#!/usr/bin/env node
import {archive,verify,loadInput,makeName} from './archive.mjs'
import {requestFromBrief} from './brief.mjs'
import {demand} from './input.mjs'
import {serve} from './server.mjs'
import {loadAtlas,searchRows} from './atlas.mjs'

const help=[
  '匿名创意的本地试玩与封存，所有命令均从项目根目录执行。',
  'node production/pipeline/harness.mjs run production/pipeline/examples/popular.json [--name 新名称]',
  'node production/pipeline/harness.mjs run - [--name 新名称]',
  'node production/pipeline/harness.mjs build 设计单.json --atlas --out 新文件.html',
  'node production/pipeline/harness.mjs build - --atlas --out 新文件.html',
  'build 核验实选版本后写入一个全新的本地 HTML，保留已有文件。',
  'node production/pipeline/harness.mjs edition 设计单.json --atlas',
  'node production/pipeline/harness.mjs edition - --atlas',
  'edition 只核验一份设计单的实选配置与离线文件摘要，不写入封存。',
  'run 只重算原意，v2 是自动试改。核验结果和未标明来源的工单均不能用作真人证据。',
  'node production/pipeline/harness.mjs verify 封存名 [--seal 摘要]',
  'node production/pipeline/harness.mjs serve 封存名 [--seal 摘要]',
  '如需使用扩展百科，为 run、verify、serve 各自追加 --atlas。',
  'node production/pipeline/harness.mjs search 作品名 --atlas',
  'run 默认新建唯一版本。serve 仅供本机访问，按 Ctrl+C 关闭。'
].join('\n')
function write(value) {process.stdout.write(JSON.stringify(value)+'\n')}

function summary(operation,{manifest,report,seal,compilerChanged}) {
  const {name,counts}=manifest
  if(report.items.some(i=>i.failure)) process.exitCode=1
  return {operation,name,seal,counts,compilerChanged,
    mode:'intent-recompile',humanEvidence:false,
    notice:'run 仅重新解析意图。v1 是重算首版，v2 为自动试改，均非真人证据。核验设计单选定的版本请用 edition。',...(report.adapter==='lab-reference-v1'?{}:{adapter:report.adapter}),record:'production/pipeline/private/'+name,
    items:report.items.map(i=>({
      index:i.index,id:i.id,synthetic:i.synthetic,source:i.synthetic?'synthetic':'unverified',status:i.status,
      ...(i.status==='ready'?{config:i.base.config,v1:i.base.sha256,v2:i.edit.variant?.sha256??null,
        restored:i.edit.restoredSha256===i.base.sha256,comparisons:i.without.rows.length}:
        {reasons:i.reasons,questions:i.questions,failure:i.failure})
    }))
  }
}

async function main(args) {
  const atlas=args.includes('--atlas')
  demand(args.filter(x=>x==='--atlas').length<=1,'--atlas 只能指定一次')
  args=args.filter(x=>x!=='--atlas')
  const [cmd,arg,flag,value]=args
  if(!cmd || cmd==='--help') return console.log(help)
  if(cmd==='search') {
    demand(atlas && args.length===2,'请使用 search 作品名 --atlas')
    return write(searchRows(await loadAtlas(),arg))
  }
  if(cmd==='build') {
    demand(atlas && args.length===4 && flag==='--out','请使用 build 设计单.json --atlas --out 新文件.html，或以 - 读取标准输入')
    const {buildStandalone}=await import('./build.mjs')
    const doc=await loadInput(arg,{edition:true})
    return write(await buildStandalone(doc,await loadAtlas(),value))
  }
  if(cmd==='edition') {
    demand(atlas && args.length===2,'请使用 edition 设计单.json --atlas 或 edition - --atlas')
    const doc=await loadInput(arg,{edition:true})
    const {verifyEdition}=await import('./edition.mjs')
    return write(await verifyEdition(doc,await loadAtlas()))
  }
  demand(['run','verify','serve'].includes(cmd),'未知命令，请查看 --help')
  demand(args.length===2 || (args.length===4 && flag===(cmd==='run'?'--name':'--seal')),'参数不完整或有未声明的选项，请查看 --help')
  const adapter=atlas?await loadAtlas():undefined
  if(cmd==='run'){
    const source=await loadInput(arg)
    const data=source?.format?requestFromBrief(source,adapter):source
    return write(summary(cmd,await archive(data,value??makeName(),adapter)))
  }
  if(cmd==='verify') return write(summary(cmd,await verify(arg,value,adapter)))
  const app=await serve(arg,value,adapter)
  write({operation:cmd,name:arg,url:app.url,compilerChanged:app.compilerChanged})
  let closing=false
  async function stop() {
    if(closing) return
    closing=true
    await app.close()
  }
  process.once('SIGINT',stop)
  process.once('SIGTERM',stop)
}
try {await main(process.argv.slice(2))}
catch(error) {
  const reason=error.code ? '读写或启动失败，请检查路径、编码和权限。' : error instanceof SyntaxError ? '封存 JSON 无效。' : error.message
  process.stderr.write(JSON.stringify({error:reason})+'\n')
  process.exitCode=1
}
