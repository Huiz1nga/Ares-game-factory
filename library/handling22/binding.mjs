import {stamp} from '../actions/binding.mjs'

// 复用宿主目录标记。补上同名移植、年代和来源差异。凭据来自原始目录对象。
export function signature(r){
  if(!r||typeof r.title!=='string'||!r.title||typeof r.en!=='string'||!r.en||
    typeof r.id!=='string'||!r.id||typeof r.url!=='string'||!Number.isSafeInteger(r.year)||
    !Number.isSafeInteger(r.steamId)||r.steamId<0||
    !['aliases','art','play','platforms','stores'].every(k=>Array.isArray(r[k])&&r[k].every(x=>typeof x==='string')))return null
  return stamp(r)+'.'+stamp({id:r.url,steamId:r.year,title:r.group,en:r.series,genre:r.origin,
    play:r.platforms,aliases:r.stores,summary:r.art})
}
