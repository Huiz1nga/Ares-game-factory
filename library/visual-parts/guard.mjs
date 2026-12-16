// A last precision pass, separated to preserve the initial audit frame.
// A failure never promotes a secondary hit. It keeps only the color channel.
export function veto(r,a,h) {
  if (!h) return null
  const code=h.code, art=(r.art||[]).join('、')
  if (code==='sand'||code==='barren') {
    if (/冰原|雪地|冰封|冻土|雪域|冰雪|城市|都市|街区|天际线/.test(art)) return 'other-terrain'
  }
  if ((code==='city'||code==='streets')&&/村落|乡镇|小镇|村庄/.test(art)&&
    !/都市|城市|城区|古城/.test(art)) return 'settlement-scale'
  if (h.field==='art') {
    const term=r.art[h.at]
    if (code==='city'&&/灯火|灯光|光影/.test(term)&&!/高楼|街巷|街区|建筑/.test(art)) return 'light-only'
    if (code==='ranges'&&/山川/.test(term)&&!/重峦|层叠|远山|群[山峰]|山林|山谷|山峦|山脉/.test(art)) return 'style-only'
  }
  if (h.field!=='store') return null
  const t=a.summary+'\n'+a.description
  const before=t.slice(0,h.at).split(/[.!?;\n]/).pop()
  const after=t.slice(h.at+h.size).split(/[.!?;\n]/)[0]
  const term=t.slice(h.at,h.at+h.size)
  if (code==='sand'||code==='barren') {
    if (/^\s+(?:kings?|gods?|clans?|tribes?|tribal|captains?|forces?|arm(?:y|ies)|queens?|lords?|princes?|empires?|chiefs?|hunters?|bandits?|masters?|heroes?|knights?|pharaohs?|creatures?|animals?|horses?|beasts?|merchants?|quarr(?:y|ies)|mines?|tunnels?)\b/i.test(after)) return 'modifier'
    if (/\b(?:underground|und(?:er|erneath)|beneath|below|buried)\b[^,;]{0,50}$/i.test(before)) return 'subsurface'
    if (/\b(?:for instance|for example|such as|like [a-z]+ing|imagine)\b[^,;]{0,68}$/i.test(before)) return 'illustration'
  }
  if (code==='towers'&&/\b(?:apartment|penthouse|room inside|interior of|underwater|submerged|sunken)\b[^;]{0,80}$/i.test(before)) return 'interior'
  if ((/^[A-Z]\w+(?: [A-Z]\w+)+$/.test(term) ||
       (/^[A-Z]\w+$/.test(term)&&/^\s+[A-Z]/.test(after)))&&
      !/\b(?:landscapes?|terrain|peaks?|hiking|fog|mist|sand|dunes|sandy|snow|snowy|trees?|forests?|towers?|buildings?|roads?)\b/i.test(before+' '+after))
    return 'possible-name'
  return null
}
