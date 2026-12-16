// 项目经理复核。只读已公开的游戏目录与项目内封面候选，默认不触网、不读取用户记录、不写文件。
import { readFile, readdir } from 'node:fs/promises'
import { games, compile, search } from '../../../library/explore.mjs'

const dir = new URL('../../../library/covers/', import.meta.url)
const files = (await readdir(dir)).filter(k => k.endsWith('.json')).sort()
const refs = new Set()
const maps = {}
for (const file of files) {
  const data = JSON.parse(await readFile(new URL(file, dir), 'utf8'))
  const rows = games.filter(game => {
    if (file === 'steam.json') {
      const entry = game.steamId && data[game.steamId]
      return Array.isArray(entry) && entry.some((v,i)=>i!==3 && typeof v==='string' && /\.(jpg|jpeg|png|webp)(\?|$)/i.test(v))
    }
    const entry = data[game.id]
    return !!entry?.title && /^https:\/\//.test(entry?.source) && /^https:\/\//.test(entry?.url)
  })
  for (const game of rows) refs.add(game.id)
  maps[file] = rows.length
}

const play = new Set(['grid','route','garden'])
const canCompile = (g,m) => {
  const result = compile({text:'',picks:[{gameId:g.id, momentId:m.id, priority:'must'}]})
  return play.has(result.engine)
}
const hasEffect = g => g.moments.some(m=>m.tag && m.tag!=='unsupported')
const hasCore = g => g.moments.some(m=>play.has(m.tag))
const count = (list, fn) => list.filter(fn).length
const source = games.flatMap(g=>g.moments).filter(m=>m.sourceTag)
const report = list => ({
  rows:list.length, candidates:count(list,g=>refs.has(g.id)), effect:count(list,hasEffect), core:count(list,hasCore)
})
const summary={
  at:new Date().toISOString(), all:report(games), noSteamId:report(games.filter(g=>!g.steamId)),
  candidateRowsPerFile:maps,
  singleCoreCompiles:count(games,g=>g.moments.some(m=>play.has(m.tag) && canCompile(g,m))),
  rawLabels:source.length, rawLabelsUnmapped:count(source,m=>m.tag==='unsupported'),
  searchExamples:Object.fromEntries(['使命召唤','地平线5','地平线 西之绝境','战锤','无人深空'].map(q=>[q,report(search(q))])),
  rawFieldsOfSingleQuery:Object.fromEntries(['play','art','platforms','stores'].map(k=>[k,[...new Set(search('无人深空').flatMap(g=>g[k]))]]))
}

// 用给定条件下公开检索的实得数核对候选计数。仅验证四组下拉，不替代浏览器走查。
const {facets} = await import('../../../library/facets.mjs')
const scenarios = [
  ['无人深空',{}], ['地平线',{platform:'Windows'}], ['使命召唤',{store:'Steam'}],
  ['战锤',{platform:'Windows',store:'Steam'}], ['',{platform:'iOS'}],
  ['',{store:'Steam'}], ['',{play:'开放世界',platform:'Windows'}]
]
summary.cascade = scenarios.map(([q,filters])=>{
  const {list,counts} = facets(search(q),filters)
  const run = {query:q,filters,total:list.length,available:{},checked:0,mismatch:0,zero:0,examples:[]}
  for (const key of ['play','art','platform','store']){
    const entries=[...counts[key]].filter(([,n])=>n>0)
    run.available[key]=entries.length
    const step=Math.max(1,Math.ceil(entries.length/45))
    for (let i=0;i<entries.length;i+=step){
      const [value,n]=entries[i]
      const actual=search(q,{...filters,[key]:value}).length
      run.checked++
      if (!actual) run.zero++
      if (actual!==n){
        run.mismatch++
        if (run.examples.length<3) run.examples.push({key,value,n,actual})
      }
    }
  }
  return run
})
summary.totals=Object.fromEntries(['checked','mismatch','zero'].map(k=>[k,summary.cascade.reduce((t,r)=>t+r[k],0)]))
summary.compatibility={iosSteam:search('',{platform:'iOS',store:'Steam'}).length}
// 使用 --live 时只请求已运行本机服务的公开来源索引，不请求图片本身。
if(process.argv.includes('--live')){
  const response=await fetch('http://127.0.0.1:47361/covers/index.json',{redirect:'error',signal:AbortSignal.timeout(8000)})
  if (!response.ok) throw Error('本机来源索引不可用，HTTP '+response.status)
  const index=await response.json()
  const live=g=>Object.hasOwn(index,g.id)
  const groups={all:games,noSteamId:games.filter(g=>!g.steamId),...Object.fromEntries(Object.keys(summary.searchExamples).map(q=>[q,search(q)]))}
  summary.live=Object.fromEntries(Object.entries(groups).map(([k,list])=>[k,{mapped:count(list,live),total:list.length}]))
  summary.coverDifference={onlyInLive:games.filter(g=>live(g)&&!refs.has(g.id)).length,onlyInFiles:games.filter(g=>!live(g)&&refs.has(g.id)).length}
}
console.log(JSON.stringify(summary,null,2))
