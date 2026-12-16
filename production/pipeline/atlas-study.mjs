// 只读合成样例复核。目录与榜单取自本机，不向 Steam 发请求。
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {loadAtlas,searchRows} from './atlas.mjs'
import {runDirectory,verify} from './archive.mjs'
import {replay} from './proof.mjs'
import {build} from './pipeline.mjs'
import {demand,parseJSON,sha} from './input.mjs'
import {standard} from './decision.mjs'

const board=await readFile(new URL('../../library/chart.json',import.meta.url))
const chart=JSON.parse(board)
const ranks=new Map(chart.games)
const atlas=await loadAtlas()
const original=new Set(standard.games.map(g=>g.id))
const gameIndex=new Map(atlas.games.map(g=>[g.id,g]))
function source(game) {
  const steamId=Number(game.steamId || game.url?.match(/\/app\/(\d+)/)?.[1])
  return {steamId,rank:ranks.get(steamId),gameId:game.id,title:game.title,legacy:original.has(game.id)}
}
function top() {
  const games=atlas.games.filter(g=>source(g).rank && !original.has(g.id))
  for(const g of games.sort((a,b)=>source(a).rank-source(b).rank)) {
    const moments=g.moments.filter(m=>m.tag!=='unsupported')
    if(moments.length) console.log(JSON.stringify({...source(g),moments:moments.map(m=>[m.id,m.label,m.tag])}))
  }
}
function verifyPlay(row) {
  const {base,edit,without}=row
  demand(base && edit?.variant && edit.mode==='changed','缺少可验证的改版')
  demand(edit.restoredSha256===base.sha256 && base.sha256!==edit.variant.sha256,'改版或恢复摘要不一致')
  for(const v of [base,edit.variant]) {
    const {win,losses}=v.proof
    demand(win.final.status==='won' && win.final.score===v.config.params.target,'未达到真实目标')
    demand(losses.length>=2 && losses.every(l=>l.final.status==='lost'),'缺少真实失败路径')
    for(const trace of [win,...losses]) replay(v.config,trace)
  }
  demand(without.mode==='recompiled' && without.rows.length>=row.refs.length,'缺少移除参考后的重算')
  return {engine:base.config.engine,params:base.config.params,win:base.proof.win.final.score,
    changed:edit.edit.change,restored:edit.restoredSha256===base.sha256,losses:base.proof.losses.map(t=>t.final.reason),
    without:without.rows.map(r=>({status:r.status,changes:r.changes}))}
}

async function check(name,seal) {
  const {report,manifest,compilerChanged,seal:actual}=await verify(name,seal,atlas)
  const raw=await readFile(join(runDirectory(name),'input.json'))
  demand(sha(raw)===manifest.inputSha256,'工单已变更')
  const data=parseJSON(raw)
  demand(Array.isArray(data) && data.every(r=>r.synthetic===true),'只能核对合成批次')
  const sources=new Map(),engines=new Set(),primary=new Set()
  const cases=report.items.map((row,i)=>{
    const entry=data[i]
    demand(!row.failure && entry.text?.trim() && entry.picks.length>=1 && entry.picks.length<=3,'工单或规则验证异常')
    const refs=entry.picks.map(({gameId,momentId,priority})=>{
      const game=gameIndex.get(gameId)
      const m=game?.moments.find(x=>x.id===momentId)
      demand(m,'无效的作品或时刻编号不能算能力缺口')
      const meta=source(game)
      demand(meta.rank && !meta.legacy,'样例应来自本次新增且位于榜单的作品')
      if(!sources.has(meta.steamId)) {
        const matches=searchRows(atlas,meta.title)
        demand(matches.some(row=>row.gameId===gameId),'按中文名称未找到榜单作品 '+meta.title)
        sources.set(meta.steamId,meta)
      }
      return {rank:meta.rank,gameId,momentId,priority,tag:m.tag,label:m.label}
    })
    // 判断被退回的是新增要求，而不是单有参考就已经冲突。
    const proof=row.status==='ready'?verifyPlay(row):null
    if(proof) {engines.add(proof.engine);primary.add(refs[0].gameId)}
    else demand(!row.base && !row.edit && (row.reasons.length || row.questions.length),'未交付项缺少说明')
    return {id:entry.id,text:entry.text,refs,status:row.status,...(proof?{proof}:{reasons:row.reasons,questions:row.questions})}
  })
  const checks=[]
  for(const item of cases.filter(x=>/^A\d+$/.test(x.id))) {
    const other=cases.find(x=>x.id==='B'+item.id.slice(1))
    const aligned=other && JSON.stringify(item.refs)===JSON.stringify(other.refs) && other.text.startsWith(item.text) && other.text.length>item.text.length
    checks.push({base:item.id,negative:other?.id,aligned:Boolean(aligned),won:item.status==='ready',blocked:other?.status==='unsupported'})
  }
  const result={name,seal:actual,compilerChanged,asOf:chart.asOf,source:chart.source,chartSha256:sha(board),
    games:[...sources.values()].sort((a,b)=>a.rank-b.rank),counts:report.counts,checks,cases}
  console.log(JSON.stringify(result,null,2))
  demand(sources.size===6 && primary.size===6 && engines.size===3,'实际结果未覆盖六款榜单作品与三个引擎')
  demand(checks.length===6 && cases.length===12 && checks.every(c=>c.aligned && c.won && c.blocked),
    '部分合成对照未满足预期，请检查实际结果')
}
async function tags(name,seal) {
  const {manifest,report}=await verify(name,seal,atlas)
  const raw=await readFile(join(runDirectory(name),'input.json'))
  demand(sha(raw)===manifest.inputSha256,'原始工单摘要不匹配')
  const labels=new Map([[730,'组队排位'],[570,'五人分路'],[2694490,'刷宝'],[2868840,'牌组构建'],[1030300,'平台游戏'],[1091500,'义体定制']])
  const probes=[]
  const data=parseJSON(raw)
  demand(Array.isArray(data) && data.every(x=>x.synthetic===true),'只复核合成样例')
  for(const item of report.items.filter(row=>row.status==='ready')) {
    const {picks,text,id}=data[item.index-1]
    const game=gameIndex.get(picks[0].gameId)
    const label=labels.get(source(game).steamId)
    const moment=game.moments.find(m=>m.sourceTag && m.label===label)
    demand(moment,'原始标签已经变化，请检查选样')
    // 保留第一项。先确认仅保留首项仍然可玩，再在同一原话中加一个原始玩法标签。
    const main={text,id,synthetic:true,picks:[picks[0]]}
    const base=build(main,atlas).items[0]
    const extra={gameId:game.id,momentId:moment.id,priority:'must'}
    const other=build({...main,picks:[...main.picks,extra]},atlas).items[0]
    probes.push({main,base:base.status,extra,label,tag:moment.tag,status:other.status,
      reasons:other.reasons,delivered:Boolean(other.base),failure:other.failure})
  }
  console.log(JSON.stringify(probes,null,2))
  demand(probes.length===6 && probes.every(x=>x.base==='ready' && !x.failure && !x.delivered && x.status==='unsupported'),
    '原始玩法标签对照没有全部按预期退回，请检查实际结果')
}
const [mode,name,flag,seal]=process.argv.slice(2)
if(mode==='list') top()
else if(mode==='check' && name && (!flag || flag==='--seal' && seal)) await check(name,seal)
else if(mode==='tags' && name && (!flag || flag==='--seal' && seal)) await tags(name,seal)
else throw Error('使用 list、check 或 tags 封存名 [--seal 摘要]')
