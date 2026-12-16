// 对比录制时的精确配置与当前工作台。目录文案、导出器源码、HTML 哈希不参与判定。
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual as same} from 'node:util'
import {readRecipe} from '../../forge/all.mjs'
import {tastings} from './manifest.mjs'
import {samples} from './launch.mjs'

const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
const ledger=read('./replays.json')
export const shortCode=(item,side)=>'t'+item.id.slice(-2)+side

function compare(path,expected,actual,changes){
  if(same(expected,actual))return
  if(expected&&actual&&typeof expected==='object'&&typeof actual==='object'&&Array.isArray(expected)===Array.isArray(actual)){
    for(const k of new Set([...Object.keys(expected),...Object.keys(actual)]))
      compare(path+'.'+k,expected[k],actual[k],changes)
  }else changes.push({path,expected:expected??null,actual:actual??null})
}

export function inspect({list=samples,resolve=readRecipe}={}){
  const exact=[],drift=[],keys=new Set()
  for(const item of tastings){
    const pair=ledger.pairs.find(p=>p.id===item.id)
    for(const [j,side] of ['a','b'].entries()){
      const key=shortCode(item,side),changes=[]
      const {ids,options}=item[side]
      const original=pair.takes[j]
      const frozen=original.recipe
      const expected={version:frozen.version,ids:frozen.ids,options:{...frozen.options,picks:original.evidence.map(e=>e.key)}}
      const sample=list.get(key)
      if(keys.has(key))throw Error('重复样片编号 '+key)
      keys.add(key)
      compare('manifest',expected,{version:1,ids,options},changes)
      compare('sample',expected,sample,changes)
      try{
        const exported=read(item[side].recipe)
        for(const field of ['version','ids','options','applied'])compare('file.'+field,frozen[field],exported[field],changes)
        for(const [source,request] of [['sample',sample],['file',exported]]){
          if(!request)continue
          const p=resolve(structuredClone(request))
          compare(source+'.ids',frozen.ids,p.ids,changes)
          compare(source+'.selected',expected.options.picks,p.selections.map(s=>s?.key),changes)
          compare(source+'.config',frozen.applied,p.config,changes)
        }
      }catch(e){changes.push({path:'readRecipe',error:e.message})}
      if(changes.length)drift.push({key,id:item.id,side,changes})
      else exact.push(key)
    }
  }
  for(const key of list.keys())if(!keys.has(key))drift.push({key,changes:[{path:'sample',error:'未录制的短码'}]})
  return {reference:'replays.json',expected:keys.size,exact,drift}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const report=inspect()
  if(process.argv.includes('--save'))writeFileSync(new URL('./config-checks.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
  console.log('精确一致',report.exact.length,'/',report.expected,report.exact.join(' '))
  console.log('单列漂移',report.drift.length)
  if(report.drift.length){
    console.error(JSON.stringify(report.drift,null,2))
    process.exitCode=1
  }
}
