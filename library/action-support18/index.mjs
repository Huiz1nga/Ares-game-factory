// 浏览器与 Node 共用。导入仅建立索引，不触网、不读存储、不注册任何候选。
import {rows,revision} from './facts.mjs'
import {binding,describe} from './contract.mjs'
import {version} from './recognize.mjs'
export {recognize} from './guard.mjs'
const table=new Map(rows.map(([app,mark,hits])=>[app,{mark,hits:hits.map(h=>({...h}))}]))
const validHash=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s)

// 不提供 current 时仅代表已核对的离线版。若传当前版本，缺失、损坏或变更一律弃权。
// current 为本作品的 {appid,english?:整段SHA256,schinese?:整段SHA256}。
export function leadsFor(record,current){
  const appid=record?.steamId
  const item=table.get(appid)
  if(!item||revision!==version||item.mark!==binding(record))return []
  const out=[]
  for(const e of item.hits){
    if(!['schinese','english'].includes(e.lang)||e.source!==record.url+'?l='+e.lang||
       !validHash(e.digest)||!validHash(e.span)||!Number.isSafeInteger(e.at)||e.at<0||
       !Number.isSafeInteger(e.size)||e.size<1)continue
    if(current!==undefined&&(!current||current.appid!==appid||current[e.lang]!==e.digest))continue
    const option=describe(e.variant)
    if(!option)continue
    out.push({type:option.pair.length?'ask':'gesture',...option,
      evidence:{...e,appid,field:'summary+LF+description'}})
  }
  return out
}

// 只给当前玩法已具备的两种操作对照。两项次序固定，无首选含义。
// 合成和特殊挑战未复验。得分顿挫只允许比较开局到首次得分，不触发第二回合。
export function supportFor(record,config,current){
  if(!config||typeof config.engine!=='string'||typeof config.pattern!=='string'||
    config.challenge||config.composition||!['normal','easy','hard'].includes(config.difficulty)||
    !['alpine','ink','dusk','neon'].includes(config.world)||!Number.isInteger(config.seed)||
    config.seed<1||config.seed>9999||![3,5,7].includes(config.target)||
    !['snap','flow','weight'].includes(config.feel)||
    (config.tempo!==undefined&&!['standard','steady','relaxed','quick','think','watch','strike'].includes(config.tempo))||
    (config.engine!=='pulse'&&config.tempo!==undefined&&!['standard','steady','strike'].includes(config.tempo))||
    !['sweep','switch','pulse'].includes(config.pattern))return []
  const scene=config.engine+'.'+config.pattern
  return leadsFor(record,current).flatMap(lead=>{
    if(lead.type!=='ask'||!lead.pair.includes(config.feel))return []
    const variant=lead.evidence.variant
    if(variant==='response'&&config.engine==='duel')return [{...lead,scene,compare:'按一次方向，比较第十二帧是否落地。',limit:'只试移动起步和落地时间，不能推断真实设备延迟。'}]
    const match=variant==='power'?scene===lead.scene:config.engine===lead.scene.split('.')[0]
    return match?[{...lead,scene}]:[]
  })
}
