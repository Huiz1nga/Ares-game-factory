import assert from 'node:assert/strict'
import {draw} from '../../studio/mixer/selection.mjs'
import {canonical,digest,distribution,masksFor,measure,opts,rng,rounds} from './common.mjs'

export const engines=['drive','jump','fly'], worlds=['alpine','dusk','neon','ink']
export const feels=['flow','snap','weight'], patterns=['sweep','switch','pulse']
export const scenario=c=>[c.engine,c.world,c.pattern,c.feel].join('/')
const matches=[
  r=>engines.includes(r?.engine)&&patterns.includes(r?.pattern),
  r=>worlds.includes(r?.world),
  r=>feels.includes(r?.feel)
]
const trim=s=>typeof s==='string'?s.trim():''
function catalogue(profiles,ids){
  assert(Array.isArray(profiles)&&profiles.length>0,'没有档案')
  const universe=new Set(ids), seen=new Set(), index=new Map(), issues=[],unknown=[],duplicates=new Set()
  for(const [i,r] of profiles.entries()){
    const id=trim(r?.id),key=trim(r?.gameId)||id
    if(!id||!key){issues.push({i,why:'缺少编号'});continue}
    if(seen.has(id)||index.has(key)){duplicates.add(key);issues.push({i,id,why:'编号重复'});continue}
    seen.add(id)
    if(!universe.has(key)){unknown.push(key);continue}
    if(!trim(r.title))issues.push({id,why:'无作品名'})
    if(r.engine!=null&&!matches[0](r))issues.push({id,why:'玩法或排列无效'})
    if(r.world!=null&&!matches[1](r))issues.push({id,why:'画面无效'})
    if(r.feel!=null&&!matches[2](r))issues.push({id,why:'操控无效'})
    index.set(key,r)
  }
  for(const key of duplicates)index.delete(key)
  const allowed=matches.map((test,i)=>new Set(ids.filter(id=>{
    const item=index.get(id);return !!item&&test(item)
  })))
  // Conservative non-default comparison. Alpine and flow are control values in this audit.
  const strict=allowed.map((s,i)=>new Set([...s].filter(k=>i===0||(i===1?index.get(k).world!=='alpine':index.get(k).feel!=='flow'))))
  const distinct=new Set([...index.values()].map(r=>canonical([r.engine,r.pattern,r.world,r.feel])))
  return {index,allowed,strict,stats:{count:profiles.length,uniqueObjects:new Set(profiles).size,
    linked:index.size,unknown,issues,distinctDirections:distinct.size,hash:digest(profiles),
    roles:measure(ids,allowed),nonDefault:measure(ids,strict)}}
}
export function checkTriple(compose,selected,options=opts){
  const originals=canonical(selected)
  const args=structuredClone(selected),o={...options}
  const a=compose(args,o)
  assert.equal(canonical(args),originals,'编排改写了输入档案')
  assert.deepEqual(o,options,'编排改写了参数')
  const again=compose(structuredClone(selected),{...options})
  assert.deepEqual(a,again,'同组三款再次编排不同')
  const ready=selected.length===3&&new Set(selected.map(r=>r?.id)).size===3&&
    selected.every((r,i)=>!!r?.id&&matches[i](r))&&options.seed>=1&&options.seed<=9999&&
    Number.isInteger(options.seed)&&['normal','easy','hard'].includes(options.difficulty)&&[3,5,7].includes(options.target)
  assert.equal(a?.status,ready?'ready':'blocked','没有按原位档案能力接受或拦截')
  assert(Array.isArray(a.gaps),'缺少 gaps 列表')
  if(!ready){
    assert(a.config==null&&a.gaps.length,'拦截后仍有配置或无解释')
    return {status:'blocked',gaps:a.gaps}
  }
  const [play,art,feel]=selected
  const expected={engine:play.engine,pattern:play.pattern,world:art.world,feel:feel.feel,...options}
  assert.deepEqual(a.config,expected,'角色错配、擅自调整或多传字段')
  assert(Array.isArray(a.contributions)&&a.contributions.length===3,'贡献无法逐项核对')
  const textual=selected.map((r,i)=>({...structuredClone(r),title:'合成题名'+i,play:'描述甲',art:'描述乙',touch:'描述丙',source:'内测',limit:'保留简化边界'}))
  const rewritten=compose(textual,{...options})
  assert.equal(rewritten.status,'ready')
  assert.deepEqual(rewritten.config,expected,'改写文案改变实效')
  return {status:'ready',config:expected,key:scenario(expected),gaps:a.gaps,contributions:a.contributions}
}
function checks(compose,rows){
  if(!rows)return {status:'unverified'}
  const issues=[],passed=[]
  function run(name,fn){
    try{fn();passed.push(name)}catch(e){issues.push({name,why:e.message.slice(0,350)})}
  }
  const [a,b,c]=rows
  const controls=[[a,b,b],[a,b],[{...a,engine:null},b,c],[a,{...b,world:null},c],[a,b,{...c,feel:null}]]
  controls.forEach((x,i)=>run('blocked-'+i,()=>assert.equal(checkTriple(compose,x).status,'blocked')))
  run('bad-seed',()=>assert.equal(checkTriple(compose,rows,{...opts,seed:0}).status,'blocked'))
  for(const [slot,field,list] of [[0,'engine',engines],[0,'pattern',patterns],[1,'world',worlds],[2,'feel',feels]]){
    for(const value of list)run(field+'-'+value,()=>{
      const copy=structuredClone(rows)
      copy[slot][field]=value
      assert.equal(checkTriple(compose,copy).config[field],value)
    })
  }
  run('unassigned-fields',()=>{
    const zero=structuredClone(rows)
    for(const [i,keys] of [['world','feel'],['engine','pattern','feel'],['engine','pattern','world']].entries())
      for(const k of keys)zero[i][k]=null
    assert.deepEqual(checkTriple(compose,zero).config,checkTriple(compose,rows).config)
  })
  run('seed-only',()=>assert.equal(scenario(checkTriple(compose,rows,{...opts,seed:9999}).config),scenario(checkTriple(compose,rows).config)))
  return {status:issues.length?'issue':'checked',passed,issues}
}
function summary(rows){
  const ready=rows.filter(r=>r.status==='ready')
  return {attempted:rows.length,first:rows[0],missing:rows.filter(r=>r.missing?.length).length,
    fixed:rows.filter(r=>r.fixed).length,flexible:rows.filter(r=>r.flexible).length,ready:ready.length,
    blocked:rows.filter(r=>r.status==='blocked').length,issues:rows.filter(r=>r.status==='issue').length,
    sequenceHash:digest(rows.map(r=>r.ids)),inputs:distribution(rows.map(r=>r.ids.join('/'))).unique,
    declared:distribution(ready.map(r=>r.key)),engines:distribution(ready.map(r=>r.config.engine))}
}
export function evaluate({profiles,compose},blind,frame){
  const {index,allowed,strict,stats}=catalogue(profiles,blind.catalog)
  const get=ids=>ids.map(id=>index.get(id)??null)
  function attempt({n,ids}){
    const result={n,ids,...masksFor(ids,allowed),missing:ids.filter(id=>!index.has(id))}
    try{
      if(ids.length!==3){result.status='blocked';result.gaps=['严格池无三款独立候选']}
      else Object.assign(result,checkTriple(compose,get(ids)))
    }catch(e){result.status='issue';result.why=e.message.slice(0,360)}
    return result
  }
  // Draw exactly once per question, before any calls to compose. No adaptive retries.
  const pools=strict.map(s=>[...s].map(id=>({id,items:[{game:{id}}]})))
  const random=rng()
  const first=Array.from({length:rounds},(_,i)=>({n:i+1,ids:(draw(pools,null,random)??[]).map(x=>x.game.id)}))
  const full=blind.rows.map(attempt)
  const within=frame.rows.map(attempt)
  const selected=first.map(attempt)
  const ready=[...full,...within,...selected].filter(r=>r.status==='ready')
  const configs=Array.from(new Map(ready.map(r=>[r.key,r.config])).values())
  const independent=checks(compose,ready.length?get(ready[0].ids):null)
  assert.equal(digest(profiles),stats.hash,'原始档案被修改')
  return {stats,blind:summary(full),archive:summary(within),strict:summary(selected),independent,configs,full,within,selected}
}
