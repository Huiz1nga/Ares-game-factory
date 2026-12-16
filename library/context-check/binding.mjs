// Cheap stale-data guard. This hash is never used for scoring or for sampling.
export function binding(r){
  const data=JSON.stringify([r.genre,r.play,r.art,r.summary])
  let h=2166136261
  for(let i=0;i<data.length;i++)h=Math.imul(h^data.charCodeAt(i),16777619)
  return (h>>>0).toString(36)
}
