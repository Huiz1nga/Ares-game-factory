// 覆核同类动作的目标和对象。只会删去孤证，不从标签补出不存在的动作。
// 上下文仅用于排除歧义，正向动词与宾语必须已经由 extract 的独立证据命中。
export function exclusion([code,field,at,size],record,source){
  const text=field==='store'?source:field==='summary'?record.summary:record.play[at]
  const pos=field==='play'?0:at
  const clause=text.slice(Math.max(0,pos-170),pos).split(/[.!?;\n。！？；]/).at(-1)+
    text.slice(pos,pos+size+155).split(/[.!?;\n。！？；]/)[0]
  if(code==='sort'&&/\b(?:pack|unpack|move|transport|carry|ship)\b/i.test(clause)&&!/\b(?:sort|categorize|organize|correct place|match|neat)\b/i.test(clause))return 'moving-only'
  if(code==='factory'&&!/\b(?:factor(?:y|ies)|production|automation|automate|resources?|manufacture|manufacturing|industry|assembly|smelting|mining|efficiency|output|processing|quarr(?:y|ies)|mines?|ore|produce|materials?)\b|生产|采矿|矿场|工厂|产线|熔炉|产量/i.test(clause))return 'machine-domain'
  if((code==='talent'||code==='skill')&&field==='store'&&/\bskills?\b/i.test(clause)&&
    !/\b(?:adventurers?|heroes|hero|heroes[’']|characters?|companions?|ability|abilities|level(?:s|ing)?|xp|experience|class(?:es)?|combat|powers?|attributes?|skill (?:points?|trees?|systems?)|talents?|stats?|perks?|magic|spells?|passive|strength|party members?|role-playing|builds?|speciali[sz]ations?|warriors?|dungeons?|foes?|enemies|attacks?|skill slots?)\b/i.test(clause))return 'unclear-growth'
  if(['path','detour','navigate'].includes(code)&&field==='play'&&!/野外|徒步|山路|障碍|步行|山谷|森林|荒野|跋涉/.test(text))return 'route-menu'
  return null
}
