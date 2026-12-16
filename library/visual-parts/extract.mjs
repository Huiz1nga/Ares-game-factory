// Pure semantic extraction. No identifiers, titles, game series, filter names,
// screenshots, palette values, gameplay tags or review labels participate.
import {shapes} from './model.mjs'
export const motifs=Object.fromEntries(Object.entries(shapes).map(([code,[motif]])=>[code,motif]))
const zh={
  snow:/雪山|雪岭|雪峰|雪覆山峰|冰封山脉|白雪覆盖的?(?:高山|山峰|山脉|群山|群峰)|积雪的?(?:山岭|山峰|山谷)|冰雪山地|冰川山谷|群山覆雪|雪覆群山|覆雪群峰|雪盖群峰/g,
  mist:/雾林|雾中(?:森林|山林|树林|山谷|山峦)|薄雾笼罩的?(?:树林|山林|群山)|云雾(?:缭绕|笼罩)的?(?:山林|群山|山谷|森林)|林间雾气|林间薄雾/g,
  ranges:/层峦叠嶂|重峦叠嶂|群山|叠嶂|群峰|层叠的?山(?:林|水|峦|脉)|分层山林|山谷瀑布|远山|连绵的?(?:山脉|青山)|山峦|崇山峻岭|山川|青山绿水|山林层次|山水(?:风光|景观|风景)/g,
  towers:/城市天际线|都市天际线|高楼林立|鳞次栉比的?高楼|高楼(?:群|大厦|之间)|摩天(?:楼|大厦|大楼)|城市高楼|都市楼群|城市屋顶|都市屋顶/g,
  streets:/街区|街巷|街景|城市街道|都市街道|城市巷道|城区街道|城市楼顶/g,
  city:/城市夜景|都市夜景|城市灯火|都市废墟|(?:现代|近未来|未来|大型|霓虹|雨夜|写实|赛博|科幻|立体|破败|工业|荒废|废弃|异星|灾变|太空|繁华|荒漠)(?:城市|都市)(?!传说|怪谈|幻想|题材|故事|小说|生活|模拟|建设|经营)/g,
  sand:/沙漠|荒漠|大漠|(?:流动|金色|无尽)?沙丘|沙海|戈壁|漫天黄沙|沙地荒原|风蚀沙地/g,
  barren:/荒原|干旱荒地|荒芜的?旷野|干燥的?荒地/g
}
const en={
  snow:/\b(?:snow(?:y|[ -]?(?:capped|covered|clad|topped|dusted))|icy|glaciated|frozen|arctic) (?:mountains?(?: range)?|peaks?|ridges?|summits?|mountainsides?)\b/gi,
  mist:/\b(?:misty|foggy|(?:fog|mist)[ -](?:covered|shrouded|wreathed|filled)) (?:forests?|woods?|woodlands?|valleys?|mountains?|hills?)\b/gi,
  ranges:/\b(?:mountain (?:ranges?|forests?|valleys?)|(?:forested|wooded|layered|towering|majestic|distant|verdant|rugged) (?:mountains|peaks))\b/gi,
  towers:/\b(?:(?:city|urban|downtown) skyline|cityscapes?|skyscrapers)\b/gi,
  streets:/\b(?:(?:city|urban|downtown|metropolitan|neon[ -]lit|bustling|crowded|busy) (?:streets?|alleys?|districts?|boulevards?|neighbou?rhoods?|rooftops?)|streets of(?= (?!(?:[a-z]+ ){0,4}(?:village|town|hamlet|island)s?\b)[a-z]))\b/gi,
  city:/\b(?:(?:neon[ -](?:lit|soaked|drenched)|sprawling|bustling|dense|crowded|futuristic|towering) (?:cit(?:y|ies)|metropolis)|megacities|megacity)\b/gi,
  sand:/\b(?:sand dunes?|deserts?|arid sandscapes?|dunes)\b/gi,
  barren:/\b(?:arid|dusty|dry|sun[ -]baked|parched|scorched|barren|sandy) (?:wastelands?|badlands?|plains?|wastes?)\b/gi
}
// No route from a coast to mountains or from a future setting to urban buildings.
const forbid=/预告|后续加入|即将|计划加入|新作|前作|原声|仅在过场|回忆中|周边商品|不含|并非|无关|舍弃|没有|不再|未出现|并无|取代了|早已消失|不复存在|从未|无法进入|不是|仅供参考|\b(?:dlc|trailer|wishlist|soundtrack|wallpapers?|sequel|prequel|expansion pack|art book|previous game|in development|future updates?|coming soon|will be added|will not|cannot visit|disappeared|coming update|not included|no longer|without any|mentioned only|only mentioned|legends? of|tales? of|stories? of|dreams? of|heard of|rumou?rs? of|postcards? of|photos? of|pictures? of|paintings? of|books? about|book covers?|memories of|never seen|nowhere near|doesn't feature|never (?:visit|see)|rather than|instead of|reminds? (?:you|us) of|inspired by|compared (?:with|to)|collectors?['’]? edition|includes? the original|new soundtrack|character skins?|optional download|isn['’]t|aren['’]t|do(?:es)?n['’]t|expansions?|is no|do not|add[ -]ons?)\b/i
const negative=/(?:无(?!尽|垠|边|际|限)(?:任何|法看到)?|尚未|缺少|不见|不在|不能|没有|拒绝|取消|离开了|与其|不是|并非|远离|不再是|如同|像是|\b(?:no|not|never|without|unlike|outside of|as (?:tall|big|huge) as|looks? like|like a|as if)\b)[^,，、:：]{0,28}$/i
const metaphor=/沙漠(?:之鹰|主题曲|主题包|地图包|皮肤|套装)|沙海传说|沙丘小说|雪山主题曲|雪山传说|沙漠风暴行动|沙漠迷彩|雪山派|城市传说|都市传说|\b(?:desert (?:your|their|his|her|our|the|this|me|you|us|them|it|him|friends|ally|allies|team|post|eagle|camo|fox|storm|rangers?|warrior|soldier|armor|skin|bundle|dlc)|deserts? (?:you|them|him|her|his|their|the)\b|streets of (?:fear|anger|pain|rage|gold|despair|dreams|hope)|metaphor|skin pack|menu background)\b/i
const cold=/雪山|雪岭|雪峰|冰雪|雪地|冰原|寒冰|霜冻|冻土|雪覆|极寒|北极|冰封|冰冻|\b(?:icy|frozen|ice|snow|snowy|snow[ -]covered|frost|frosty|tundra|arctic|polar|snowfields?)\b/i
const atPlace=/\b(?:through|across|along|over|into|atop|beneath|around|among|beyond|under|at|on|in|within|amidst?|down|throughout|traverse|roam|cross|explore|walk|wander|race|drive|climb|scale|navigate|run|visit|travel|survive|discover|uncover|reach|enter|escape|descend|conquer|includes?|featuring|features?|build|construct|create|design|develop|from|to)\b[^.!?;:\n]{0,55}$/i
const sandNoun=/\b(?:arid|sun[ -]?(?:scorched|soaked|baked)|hot|dry|dusty|harsh|sandy|scorching|burning|endless|vast|barren|deadly|open|wind[ -]swept|parched|inhospitable|treacherous|unforgiving|golden|shifting|blistering) (?:[a-z]+ )?$/i
const land=/^\s+(?:world|planets?|terrain|wilderness|environment|zones?|sands?|plains?|region|area|oasis|landscape|roads?|wastes?|valleys?|biomes?|wasteland|locations?|city|dunes?)s?\b/i

function test(line,found,code,english){
  const hit=found[0],left=line.slice(0,found.index),right=line.slice(found.index+hit.length)
  if(forbid.test(line)||negative.test(left)||metaphor.test(line))return 'context'
  if(motifs[code]==='dusk'&&cold.test(left.split(/[,，、到与和至及]|\b(?:to|and|or|between)\b/i).pop().slice(-15)))return 'cold'
  if(!english&&/(?:电影|故事|传说|主题曲|题材|影集|纪念品|皮肤|套装|周边|徽章|壁纸|计划|地名)/.test(right.slice(0,4)))return 'context'
  if(!english&&/《[^》]*$/.test(left))return 'ambiguous'
  if(!english&&/^沙丘$/.test(hit)&&/[“”]/.test(line))return 'ambiguous'
  if(!english)return ''
  const placed=atPlace.test(left)
  if(/^\s+(?:artwork|outfits?|posters?|wallpapers?|paintings?|models?|backgrounds? for|legends?|sounds?|art book|cards?|costumes?|skins?|tales?|novels?)\b/i.test(right))return 'context'
  if(code==='sand'){
    if(/^\s+(?:islands?|mountains?|nation|alliances?|troops?|mercenaries|factions?|animals?|people|plants?|nomads?|clans?|missions?|bases?|races?|racing|birds?|monsters?|pirates?|who|that|of the mind|for|and join|ship|boots|unit|uniform|outfit|maps? pack)\b/i.test(right))return 'ambiguous'
    if(/^deserts?$/i.test(hit)){
      if(/\b(?:can|to|should|must|will|may|might|could|would|they|you|we|please|often|who|never)\s+$/i.test(left)&&!land.test(right))return 'ambiguous'
      const noun=sandNoun.test(left)||land.test(right)
      const specific=/\b(?:a|the|this|that|its|an|these|those|our)\s*$/i.test(left)
      if(!noun&&!(placed&&(specific||/^deserts$/i.test(hit))))return 'ambiguous'
    }
    if(/^dunes$/i.test(hit)&&!placed&&!sandNoun.test(left))return 'ambiguous'
  }
  if(/^streets of$/i.test(hit)&&(!placed||!/^\s+\w/.test(right)))return 'ambiguous'
  if(!placed&&!/\b(?:snow[ -](?:capped|clad|covered)|snowy|misty|foggy|cityscape|city skyline|urban streets|sand dunes|desert (?:wasteland|landscape|planet))\b/i.test(line))return 'no-place'
  return ''
}
const alternate=/\b(?:jungles?|(?:rain)?forests?|glaciers?|snowfields?|ice caps?|plains?|meadows?|savannahs?|canyons?|swamps?|volcano(?:es)?|grasslands?|beaches?|arctic|tundra|seas?|islands?|wetlands?|oceans?)\b|雨林|火山|冰原|海滩|海岛|草原|沼泽|丛林/i
const listing=/\b(?:from|ranging|between|biomes?|environments?|landscapes?|to|including)\b|\band\b|\bor\b|,|、|从|以及|与|之间|切换|不同地形/i

function leftAndRight(line,found){return line.slice(0,found.index)+' '+line.slice(found.index+found[0].length)}

export function inspectScene(record,article){
  const hits=[],ignored=[]
  function scan(value,field,offset=0,tagIndex=-1){
    if(typeof value!=='string')return
    const english=field==='store',patterns=english?en:zh
    for(const sentence of value.matchAll(/[^。！？!?.;；\n]+/gu)){
      const line=sentence[0]
      for(const [code,re] of Object.entries(patterns)){
        for(const found of line.matchAll(re)){
          const reason=test(line,found,code,english)
          const span=field==='art'?[tagIndex,value.length]:[offset+sentence.index+found.index,found[0].length]
          const hit={code,field,at:span[0],size:span[1]}
          // Prefer the specific object if a more general noun overlaps it.
          if(!reason&&code==='ranges'&&[...line.matchAll(patterns.snow),...line.matchAll(patterns.mist)]
            .some(y=>y.index<=found.index&&y.index+y[0].length>=found.index+found[0].length))continue
          if(reason||line.length>520){ignored.push({...hit,reason:reason||'length'});continue}
          const rest=leftAndRight(line,found)
          const multi=(alternate.test(rest)&&(field==='art'||listing.test(line)))||
            (motifs[code]==='dusk'&&cold.test(rest))
          hits.push({...hit,multi,body:english&&offset>0})
        }
      }
    }
  }
  if(Array.isArray(record?.art))record.art.forEach((tag,i)=>scan(tag,'art',0,i))
  scan(record?.summary,'summary')
  if(article){
    scan(article.summary,'store')
    scan(article.description,'store',(article.summary?.length??0)+1)
  }
  const types=[...new Set(hits.map(x=>motifs[x.code]))]
  const primary=hits.find(h=>!h.multi)
  const status=types.length>1?'conflict':!hits.length?'absent':!primary?'mixed':'accepted'
  return {status,choice:status==='accepted'?primary:null,hits,ignored}
}
