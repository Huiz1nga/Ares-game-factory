// 全库只读复算。只对照当前菜单中的相同动作，不调用资格判定，不改变排序。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {collect,verify} from './build.mjs'
import {digest} from './corpus.mjs'
import {candidates} from './index.mjs'
import {records} from '../live-catalog.mjs'
import {linkedActions} from '../decision-links18/index.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {compare} from './replay.mjs'
const path=name=>new URL(name,import.meta.url)
const tally=(items,selector)=>items.reduce((res,row)=>{
  const key=selector(row)
  res[key]=(res[key]||0)+1
  return res
},{})
const label={pass:'同键已有依据',confirm:'同键待确认',absent:'无同键',integrated:'本轮已接入'}
export function audit(){
  const build=collect(),sha=verify(build)
  const source=new Map(build.captured.map(item=>[item.record.id,item]))
  const details=[],all=new Set()
  for(const r of records){
    const list=candidates(r)
    const original=source.get(r.id)
    assert.equal(list.length,original?.hits.length??0)
    const local=new Set()
    for(const item of list){
      const {engine,pattern,rule,store,witness}=item
      const key=engine+'.'+pattern
      assert.ok(!local.has(key)&&!all.has(rule)&&rule.startsWith('zh.compare.'))
      local.add(key);all.add(rule)
      const hit=original.hits.find(x=>x.type===witness.relation)
      const {at,size}=hit
      assert.deepEqual(store,{appid:r.steamId,locale:'schinese',digest:original.digest,evidence:[{code:rule,at,size}]})
      assert.deepEqual(witness.words,hit.words)
      assert.equal(item.source,'https://store.steampowered.com/app/'+r.steamId+'/?l=schinese')
      const previous=byId.get(r.id).available[0].find(v=>v.key===key)
      const state=previous?.rule?.startsWith('zh.compare.')?'integrated':previous?.proof?.decision||'absent'
      const duplicate=linkedActions(r).some(x=>x.engine===engine&&x.pattern===pattern)
      const fragment=original.text.slice(at,at+size)
      details.push({title:r.title,id:r.id,app:r.steamId,source:item.source,identity:original.identity,
        group:original.split==='independent'?'second':'first',key,rule,at,size,fragmentHash:digest(fragment),
        words:witness.words,relation:hit.type,state,duplicate,limit:item.limit})
    }
  }
  details.sort((a,b)=>a.key.localeCompare(b.key)||a.app-b.app)
  const result={...build.stats,spansSha256:sha,engines:tally(details,d=>d.key),relationsByType:tally(details,d=>d.relation),
    origin:tally(details,d=>d.identity),batch:tally(details,d=>d.group),host:tally(details,d=>d.state),
    repeatedFromLinks18:details.filter(d=>d.duplicate).length}
  return {result,details,trials:compare()}
}
function markdown(details){
  const head=['# 中文动作核对表','',
    '每行链接指向原商店介绍。最后一列是交付时的旧菜单状态，不是本批评分。按同一作品、同一操作键查重，不按题材归并。',
    '','位置按清洗后的简中摘要、一个换行、完整描述依次相接计算，采用 UTF-16 零起点。下列只列短线索，完整指纹及边界见 [coverage.json](coverage.json)。','',
    '|作品与应用号|可借操作|原文位置|短词与关系|原菜单|','|---|---|---:|---|---|']
  const lines=details.map(d=>'|['+d.title.replaceAll('|','／').replaceAll('[','【').replaceAll(']','】')+']('+d.source+') '+d.app+
    '|'+d.key+'|'+d.at+' + '+d.size+'|'+d.words.join(' · ')+' / '+d.relation+'|'+(label[d.state]||d.state)+'|')
  return head.concat(lines,'').join('\n')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const current=audit()
  if(process.argv.includes('--write')){
    writeFileSync(path('coverage.json'),JSON.stringify(current,null,2)+'\n',{flag:'wx'})
    writeFileSync(path('CANDIDATES.md'),markdown(current.details),{flag:'wx'})
  }
  const saved=JSON.parse(readFileSync(path('coverage.json'),'utf8'))
  const ignoreMenu=p=>({...p,result:{...p.result,host:null},details:p.details.map(d=>({...d,state:null}))})
  assert.deepEqual(ignoreMenu(current),ignoreMenu(saved))
  assert.equal(readFileSync(path('CANDIDATES.md'),'utf8').replaceAll('\r\n','\n'),markdown(saved.details))
  const changed=current.details.filter((d,i)=>d.state!==saved.details[i].state)
  if(changed.length)console.warn('交付后宿主同键状态变化',changed.length,'行。保留初始记录。')
  console.log(JSON.stringify(current.result,null,2))
}
