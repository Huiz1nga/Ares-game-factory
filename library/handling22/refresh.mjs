import {pages,parse} from './source.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'

// 网络复核是显式操作。三条公开正文串行，不用登录、缓存副本、私有接口或重定向。
if(!process.argv.includes('--online'))throw Error('默认离线请用 build.mjs。复核公开页需 --online')
const docs=[]
for(const url of pages){
  if(docs.length)await wait(1300)
  const resp=await fetch(url,{redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(11000)})
  if(resp.status!==200||resp.url!==url||!/^text\/html\b/i.test(resp.headers.get('content-type')||''))throw Error('停止核查 '+resp.status+' '+url)
  const doc=parse(await resp.text(),url)
  console.log(doc.title,doc.date,doc.paragraph,doc.kind,doc.topic)
  docs.push(doc)
}
const path=new URL('./locations.json',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(path,JSON.stringify(docs,null,2)+'\n',{flag:'wx'})
assert.deepEqual(docs,JSON.parse(readFileSync(path,'utf8')),'文章内容或位置变更，请停止使用这一批，不覆盖交付。')
