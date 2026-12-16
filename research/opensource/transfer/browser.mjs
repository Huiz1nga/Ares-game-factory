// 只导入自制模块字节。断网 Edge，无服务、无页面或原帖访问。
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {transferFor} from './index.mjs'
import {available,games} from '../../../fusion/weave/components.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const source=await readFile(new URL('./index.mjs',import.meta.url),'utf8')
const catalogue=JSON.parse(await readFile(new URL('./catalog.json',import.meta.url),'utf8'))
const queries=[]
for(const engine of available){
  for(const pattern of Object.keys(games[engine].variants)){
    const config={engine,pattern,world:'ink',feel:'weight',difficulty:'normal',seed:473,target:5}
    queries.push(config)
    for(const key of Object.keys(catalogue.aliases))queries.push({...config,designNeed:key})
  }
}
for(const c of catalogue.cards.filter(c=>c.issues.length)){
  queries.push({engine:c.engines[0]==='*'?'jump':c.engines[0],pattern:'sweep',issue:c.issues[0]})
}
const hash=x=>createHash('sha256').update(x).digest('hex')
const browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'msedge',
  args:['--disable-background-networking','--disable-sync','--mute-audio']})
const issues=[], reports=[]
try{
  for(const width of [352,1280]){
    const page=await browser.newPage({offline:true,serviceWorkers:'block',hasTouch:width===352,
      viewport:{width,height:720}})
    page.on('request',request=>{if(!request.url().startsWith('blob:'))issues.push('unexpected request')})
    page.on('pageerror',error=>issues.push(error.message))
    await page.route('**/*',route=>route.abort())
    await page.setContent('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src blob:; connect-src \'none\'">')
    const result=await page.evaluate(async ({source,queries})=>{
      const address=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
      try{
        const mod=await import(address)
        return {exports:Object.keys(mod),offline:!navigator.onLine,
          results:queries.map(q=>mod.transferFor(Object.freeze(q)))}
      }finally{URL.revokeObjectURL(address)}
    },{source,queries})
    assert.deepEqual(result.exports,['transferFor'])
    assert.equal(result.offline,true)
    assert.deepEqual(result.results,queries.map(q=>transferFor(q)))
    const distinct=new Set(result.results.flatMap(arr=>arr.map(c=>c.id)))
    assert.equal(distinct.size,catalogue.cards.length)
    reports.push({width,offline:true,queries:queries.length,reached:distinct.size,
      allEqualNode:true,outputSha256:hash(JSON.stringify(result.results))})
    await page.close()
  }
  assert.deepEqual(issues,[])
  const report={synthetic:true,browser:browser.version(),bytes:Buffer.byteLength(source),
    moduleSha256:hash(source),unexpectedRequestsOrErrors:issues.length,reports}
  if(process.argv.includes('--record')){
    const target=new URL('../../../.local/transfer/',import.meta.url)
    await mkdir(target,{recursive:true})
    await writeFile(new URL('browser.json',target),JSON.stringify(report,null,2)+'\n')
  }
  console.log(JSON.stringify(report,null,2))
}finally{await browser.close()}
