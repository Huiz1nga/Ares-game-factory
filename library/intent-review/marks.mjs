// Semantic judgments in stratum order, not catalogue exceptions. See RESULT.md.
// Remaining digit denotes a potentially better candidate, counted from one.
export const digestDraw='71e1db39c6fc02c88a202277e9bfeec912e2916c7cccb1523aa198a18f77baa7'
export const catalogueDigest='9dfd9c22b0db2e226378754f7c7cbfcad6bd2bf843fb97891929e171fa18aa26'
export const marks={
  "drive": "v v v v v v v",
  "jump": "v v v v s2 v v",
  "fly": "s v v s b3 v v",
  "traverse": "v g m x m3 s2 g",
  "survive": "v m v g z s2 v",
  "circuit": "g g m2 g2 s m v",
  "story": "v v v v v v v",
  "workshop": "s v v x m v v",
  "tactics": "g v m v m v v",
  "deck": "x v s v g v v",
  "collect": "z2 m3 v x m v s2",
  "duel": "z g g g g x2 g",
  "pulse": "v s v m2 v v v",
  "aim": "v v v v s m3 v",
  "pixel": "v v v v",
  "paper": "a a a a",
  "manga": "v a v v",
  "anime": "a a x a",
  "candy": "a z z z",
  "duskfilm": "a a a a",
  "gallery": "a a a v",
  "deep": "a a a a",
  "aurora": "v v v v",
  "ocean": "f v v a",
  "field": "a a v a",
  "mystic": "a a a a",
  "cosmos": "v v x a",
  "tech": "a v a a",
  "ember": "v a a a",
  "mono": "v a v x",
  "clean": "v v v v",
  "pastel": "v a a x",
  "vintage": "a a a a",
  "noir": "z a a z",
  "violet": "x a a a",
  "alpine": "s a2 v",
  "dusk": "v a2 z2",
  "ink": "a2 v v",
  "neon": "v a a",
  "think": "v r v f3 v r2 v v",
  "relaxed": "v v v v v v r z",
  "quick": "r r r v r r3 v v",
  "steady": "v x2 v r v r v v",
  "watch": "s2 s v v r x v v",
  "strike": "v r2 v x2 r r v s",
  "flow": "v v v",
  "snap": "r2 v v",
  "weight": "r v v"
}
export const categories={
  v:'有效',s:'偏弱',g:'偏弱',a:'偏弱',m:'偏弱',r:'偏弱',
  x:'错误',z:'错误',f:'错误',b:'错误'
}
export const causes={
  v:'核心动作或明确表现',
  s:'支线或非主导环节',g:'类别过宽',a:'画面联想缺少具体依据',
  m:'操作或目标仅部分对应',r:'节奏缺少直接依据',
  x:'核心关系或目标冲突',z:'缺少对应依据',f:'字面命中但词义不符',b:'行动主体错误'
}
