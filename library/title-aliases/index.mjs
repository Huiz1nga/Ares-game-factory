// Search-only additions. Never change the record, series, support status or stored identity.
import {traditional,simplified} from './han.mjs'
import {extension} from './extension/index.mjs'
import {curation} from './curation/index.mjs'
import {forExplicitSearch} from './curation/helpers.mjs'
const conversions = new Map([...traditional].map((ch,i)=>[ch,simplified[i]]))
conversions.set('奮','奋')
export const foldHan = text => String(text??'').replace(/[\u3400-\u9fff]/gu,ch=>conversions.get(ch)??ch)

const known = new Map([
  ...extension,
  ...curation,
  ['steam-588650',['Dead Cells','死亡细胞','重生细胞']],
  ['steam-1627720',['Lies of P','匹诺曹的谎言']],
  ['steam-1384160',['GUILTY GEAR -STRIVE-','罪恶装备：Strive','罪恶装备：奋战']],
  ['steam-787480',['Phoenix Wright: Ace Attorney Trilogy','逆转裁判123成步堂精选集','逆转裁判123']],
  ['steam-2187220',['Apollo Justice: Ace Attorney Trilogy','逆转裁判456']],
  ['steam-881020',['Granblue Fantasy: Relink','碧蓝幻想：Relink']],
  ['steam-2627260',['NINJA GAIDEN 4','忍者龙剑传4']],
  ['steam-208650',['Batman: Arkham Knight','蝙蝠侠：阿卡姆骑士','蝙蝠侠：阿卡汉骑士']]
])
const roman = ['','','II','III','IV','V','VI','VII','VIII','IX']
const digits = '零一二三四五六七八九'
const strip = s => foldHan(s).replace(/[™®©]/gu,'').normalize('NFKC').trim()
const number = word => roman.indexOf(word.toUpperCase())
// Only numeral suffixes. X may be a literal letter. Never drop a number, year or subtitle.
export function titleKey(value) {
  return strip(value)
    .replace(/(?<![a-z0-9])(?:ii|iii|iv|v|vi|vii|viii|ix)(?=$|[》】」)])/iu,s=>String(number(s)))
    .replace(/(?<=[\p{Script=Han}])[二三四五六七八九](?=$|[》】」)])/u,s=>String(digits.indexOf(s)))
    .toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
}

// Add only a complete, separable Chinese name when the English tail repeats the same title.
// For distinct numbered releases, the numbers have to survive on the Chinese side as well.
function bilingual(row) {
  const name=strip(row.title), en=strip(row.en)
  if(!en || en.length<3 || !/^[A-Za-z]/.test(en) || name===en) return ''
  for(const ending of [' '+en,'('+en+')']) {
    if(!name.toLowerCase().endsWith(ending.toLowerCase())) continue
    const left=name.slice(0,-ending.length).trim()
    if(!/^[\p{Script=Han}][\p{Script=Han}\d·: ]+$/u.test(left) || /[:·]$/.test(left)) continue
    if((titleKey(left).match(/\d+/g)||[]).join('-') !== (titleKey(en).match(/\d+/g)||[]).join('-'))continue
    return left
  }
  return ''
}

// Only explicit catalogue searches include everyday words such as 师父 or 飞向月球.
// Speech must not infer an identity from these words, even in a role description.
export function titleAliases(row) {
  return spokenAliases(forExplicitSearch(row))
}
export function spokenAliases(row) {
  const names=new Set(Array.isArray(row?.aliases)?row.aliases.filter(x=>typeof x==='string'&&x.trim()):[])
  if(!row)return []
  const existing=new Set(names)
  const pair=known.get(row.id)
  if(pair && row.en===pair[0])for(const n of pair.slice(1))names.add(n)
  const cn=bilingual(row)
  if(cn)names.add(cn)
  for(const name of [row.title,row.en,...names]){
    if(!name)continue
    const plain=strip(name)
    if(plain!==name && foldHan(name)!==name)names.add(plain)
    // Prevent 23 becoming 2III and forbid short/ambiguous single-letter stems.
    const match=/^(\p{Script=Han}{2}|.{2,}?[^\d\s])\s*([2-9]|II|III|IV|VI|VII|VIII|IX)$/u.exec(plain)
    if(!match)continue
    const [,stem,n]=match
    if(!/^\d$/.test(n)&&/[A-Za-z]$/.test(stem)&&!plain.endsWith(' '+n))continue
    const k=Number(n)||number(n)
    const han=/\p{Script=Han}$/u.test(stem)
    if(han)names.add(stem+digits[k])
    names.add(stem+(han?'':' ')+roman[k])
    names.add(stem+(han?'':' ')+k)
  }
  return [...names].filter(n=>existing.has(n)||n!==row.title&&n!==row.en)
}

// Run against the remainder of an unquoted mention, AFTER trying longer names.
// A bare short title cannot stand in for an unknown numbered release.
export function versionTail(suffix) {
  const s = foldHan(suffix).normalize('NFKC').trimStart()
  return /^(?:续作|续集|前传|重制版|复刻版|终极版|dlc|[0-9]+(?![0-9]|毫?秒|分(?:钟)?|局|关|次|回合|步|人|个|条|米|张|D(?:的|画|风))|第?[一二三四五六七八九十]+(?=代|部|作|篇|版|的|玩法|画面|画风|手感|操控|$)|(?:ii|iii|iv|v|vi|vii|viii|ix)(?![a-z]))/iu.exec(s)?.[0]||''
}
export function hasVersionTail(suffix){
  return Boolean(versionTail(suffix))
}
export function titleTerms(row) {
  return [...new Set([row?.title,row?.en,...titleAliases(row)].map(titleKey).filter(Boolean))]
}
