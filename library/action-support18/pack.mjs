// 离线生成和校验，不替换任何旧版本。先核验应用号、原名/别名和整段摘要，再提取。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {inventory,sha} from './inventory.mjs'
import {binding,family,describe} from './contract.mjs'
import {version} from './recognize.mjs'
import {recognize} from './guard.mjs'
export function proofs({record:r,sources}){
  const seen=new Set(),hits=[]
  for(const {lang,source,digest,value} of sources){
    for(const {rule,at,size} of recognize(value)){
      if(seen.has(rule))continue
      const fragment=value.slice(at,at+size)
      const variant=family(rule,fragment)
      assert.ok(describe(variant)&&binding(r)&&fragment.length===size,r.id)
      hits.push({rule,variant,lang,source,digest,at,size,span:sha(fragment)})
      seen.add(rule)
    }
  }
  return hits
}
export function packet(items){
  const rows=[]
  for(const item of items){
    const r=item.record,marks=proofs(item)
    if(!marks.length)continue
    rows.push([r.steamId,binding(r),marks])
  }
  assert.equal(new Set(rows.map(a=>a[0])).size,rows.length)
  rows.sort((a,b)=>a[0]-b[0])
  return {version,rows}
}
export function packed(items){
  const p=packet(items)
  return '// 仅位置与指纹。两种语言不叠加计票。\nexport const revision='+JSON.stringify(p.version)+
    '\nexport const rows=[\n'+p.rows.map(row=>JSON.stringify(row)).join(',\n')+'\n]\n'
}
export function verifyPack(items){
  const onDisk=readFileSync(new URL('facts.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n')
  assert.ok(onDisk===packed(items),'数据、定位或规则有变化。停用旧事实并复核，禁止用新位置自动替代。')
  return sha(onDisk)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const items=[...inventory()]
  if(process.argv.includes('--once'))writeFileSync(new URL('facts.mjs',import.meta.url),packed(items),{flag:'wx'})
  console.log('离线核验',verifyPack(items))
}
