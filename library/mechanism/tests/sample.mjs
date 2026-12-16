// 规则冻结后用独立随机种子抽样。只记录指纹、来源坐标、判定和改编，不写来源句子。
import {randomBytes} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {records} from '../../live-catalog.mjs'
import {baseline} from '../baseline.mjs'
import {sha,load,verified,extract} from '../build.mjs'
import {format} from '../format.mjs'
import {mechanismsFor} from '../index.mjs'
const target=new URL('../sample.json',import.meta.url)

export async function draw(seed,frame=[]){
  const num=(key,n)=>sha(seed+'|'+key+'|'+n)
  const groups=new Map()
  const others=[]
  for(const [i,r] of records.entries()){
    const picks=mechanismsFor(r)
    for(const v of picks){
      const group=(v.store?'store':'archive')+'.'+v.confidence
      if(!groups.has(group))groups.set(group,[])
      const random=num(group,i+'|'+v.rule)
      groups.get(group).push({v,r,group,random})
      frame.push([group,random.slice(0,12)])
    }
    // 与薄弱集分离。只用于终检，不参与候选库构建，不向已通过的记录增加玩法。
    if(!picks.length&&r.steamId&&baseline(r).kind==='pass')others.push({r,random:num('outside',i)})
  }
  const byRandom=(a,b)=>a.random.localeCompare(b.random)
  const rows=[...groups.values()].flatMap(list=>list.sort(byRandom).slice(0,8))
  for(const row of others.sort(byRandom)){
    const item=await load(row.r)
    if(!verified(row.r,item))continue
    const first=extract(row.r,item).find(x=>x.field==='store')
    if(!first)continue
    rows.push({...row,group:'outside',v:format(row.r,item.digest,first)})
    if(rows.filter(x=>x.group==='outside').length>=16)break
  }
  rows.sort(byRandom)
  return rows
}

export function ledger(rows){
  return rows.map(({r,v,random,group})=>({
    token:random.slice(0,12),group,rule:v.rule,confidence:v.confidence,origin:v.origin,
    action:v.label,reference:v.store??{stamp:sha(JSON.stringify([r.summary??'',r.play??[]])),...v.archive},
    witness:v.witness
  }))
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const fresh=process.argv.includes('--draw')
  const saved=fresh?null:JSON.parse(await readFile(target,'utf8'))
  const seed=fresh?randomBytes(16).toString('hex'):saved.seed
  const frame=[]
  const entries=ledger(await draw(seed,frame))
  const coverage=JSON.parse(await readFile(new URL('../coverage.json',import.meta.url),'utf8'))
  const report={seed,synthetic:true,human:false,rules:coverage.rules,proofs:coverage.proofs,entries,frame}
  if(fresh){
    await writeFile(target,JSON.stringify(report,null,2)+'\n')
    console.log('抽样行数',entries.length)
  }else{
    if(report.proofs===saved.proofs&&report.rules===saved.rules)assert.deepEqual(report,saved)
    // 规则修正后仍按冻结时的抽样框检查原判，按种子、规则和源坐标定位，不能用新版替换错例。
    for(const group of new Set(saved.frame.map(x=>x[0]))){
      const original=saved.frame.filter(x=>x[0]===group).map(x=>x[1]).sort().slice(0,8)
      assert.deepEqual(saved.entries.filter(x=>x.group===group).map(x=>x.token).sort(),original)
    }
    let modified=0
    for(const row of saved.entries){
      const i=records.findIndex((_,i)=>sha(seed+'|'+row.group+'|'+i+(row.group==='outside'?'':'|'+row.rule)).startsWith(row.token))
      assert.ok(i>=0)
      const r=records[i],item=await load(r)
      const ref=row.reference
      if(ref.appid){assert.ok(verified(r,item));assert.equal(item.digest,ref.digest)}
      else assert.equal(sha(JSON.stringify([r.summary??'',r.play??[]])),ref.stamp)
      const field=ref.field||'store'
      const proof=ref.evidence?.[0]??ref
      const s=field==='store'?item.summary+'\\n'+item.description:field==='summary'?r.summary:r.play[proof.at]
      const start=field==='play'?0:proof.at
      assert.ok(start>=0&&proof.size>0&&start+proof.size<=s.length)
      if(!extract(r,item).some(h=>h.code===proof.code&&h.field===field&&h.at===proof.at))modified++
    }
    console.log('原样本中已调整的动作判定',modified)
    const ratings=JSON.parse(await readFile(new URL('../review.json',import.meta.url),'utf8'))
    assert.equal(ratings.seed,saved.seed)
    assert.equal(ratings.ratings.length,saved.entries.length)
    const result={}
    for(const [i,entry] of saved.entries.entries()){
      const [token,judgment,note]=ratings.ratings[i]
      assert.equal(token,entry.token)
      assert.ok(['supported','uncertain','wrong'].includes(judgment)&&note.length>4)
      const g=result[entry.group]??={n:0,supported:0,uncertain:0,wrong:0}
      g.n++;g[judgment]++
    }
    console.log(result)
  }
}
