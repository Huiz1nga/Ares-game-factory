import {sampleFor} from '../samples.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
// 首次离线导出时打印的摘要，保留原样。只做额外对照，严格全字节比较仍由 ../samples.mjs 执行。
const original={
  workshop:'d3708b5d617ec4cc0a2c31bba8556db238c2806681ca8d7609dbbc781a2cb6c0',
  settle:'8dd1feec8833baeb070186f9f78b712fd696e0246f3c0ea9a4daedb6a8b71bb8',
  story:'3400a1847b52f9f37bfae857cccf779bd4cf2e926cabbc163eb8f56fcc15b716'
}
const sha=x=>createHash('sha256').update(x).digest('hex')
const report={}
for(const [engine,hash] of Object.entries(original)){
  const body=readFileSync(new URL('../samples/'+engine+'.html',import.meta.url),'utf8').replace(/\r\n/g,'\n')
  assert.equal(sha(body),hash)
  const candidate=sampleFor(engine),fresh=sha(candidate)
  const style=x=>x.match(/<style>([\s\S]+?)<\/style>/)[1]
  const rest=x=>x.replace(style(x),'')
  const before=style(body).split('\n'),after=style(candidate).split('\n')
  const delta=[]
  for(let i=0;i<Math.max(before.length,after.length);i++)
    if(before[i]!==after[i])delta.push({line:i+1,from:before[i],to:after[i]})
  const outsideStyleSame=rest(body)===rest(candidate)
  report[engine]={original:hash,current:fresh,exact:fresh===hash,outsideStyleSame,delta}
  console.log(engine,'原版摘要匹配。现版逐字节相同',fresh===hash,'样式外相同',outsideStyleSame,'改动样式行',delta.length)
  assert.ok(outsideStyleSame,'样式以外也发生改变，请另行复核')
}
if(process.argv.includes('--save'))writeFileSync(new URL('../sample-diff.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
