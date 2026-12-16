import {stamp} from '../actions/binding.mjs'
import {spans} from './spans.mjs'
import {describe} from './contract.mjs'

// 专供第三项。rank 仅为沿用传输结构的空值，不能参与认可、升档或排序。
export function candidates(record){
  if(!Number.isSafeInteger(record?.steamId)||record.steamId<=0||
    typeof record.id!=='string'||typeof record.title!=='string'||!Array.isArray(record.aliases)||
    !Array.isArray(record.play)||typeof record.url!=='string')return []
  const row=spans.get(stamp(record))
  if(!row)return []
  const [appid,locale,digest,type,at,size,words,alternate]=row
  const link='https://store.steampowered.com/app/'+appid+'/'
  if(appid!==record.steamId||record.url!==(alternate||link)||!['schinese','english'].includes(locale)||
    !/^[0-9a-f]{64}$/.test(digest)||!Number.isSafeInteger(at)||at<0||!Number.isSafeInteger(size)||
    size<1||!Array.isArray(words)||words.length<2||words.some(w=>typeof w!=='string'||!w))return []
  const data=describe(type)
  if(!data)return []
  const {feel,tempo,confidence,cue,action,limit}=data,zh=locale==='schinese'
  const rule=(zh?'zh':'en')+'.beat19.'+type+'.'+digest.slice(0,12)
  return [{feel,tempo,extractor:'localized',confidence,rank:0,rule,
    origin:zh?'原作中文介绍':'原作英文介绍',source:link+'?l='+locale,cues:[cue],
    reason:cue+'。本局可试'+action.replace(/^试试/u,'')+'。',limit,witness:{relation:type,words:[...words]},
    store:{appid,locale,digest,evidence:[{code:rule,at,size}]}}]
}

// 仅检查本次实际验证的玩法边界。不能用此方法代替来源核验、自动选择或用户同意。
export function supportsScene(option,config){
  if(!config||config.challenge||config.composition||option?.extractor!=='localized')return false
  const relation=option.witness?.relation,data=describe(relation)
  return !!data&&option.feel===data.feel&&option.tempo===data.tempo&&
    ['english','schinese'].includes(option.store?.locale)&&typeof option.store.digest==='string'&&
    /^[a-f0-9]{64}$/.test(option.store.digest)&&
    option.rule===(option.store?.locale==='schinese'?'zh':'en')+'.beat19.'+relation+'.'+option.store?.digest?.slice(0,12)&&
    data.scene===config.engine+'.'+config.pattern
}
