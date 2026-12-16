// 仅用于拒绝档案错配；不参与动作选择，也不替代正文 SHA-256 的离线校验。
export function stamp(row){
  const packed=JSON.stringify([row.id,row.steamId,row.genre,row.title,row.en,row.aliases||[],row.summary||'',row.play||[]])
  let a=0x811c9dc5,b=0x1b873593
  for(let i=0;i<packed.length;i++){
    const k=packed.charCodeAt(i)
    a=Math.imul(a^k,16777619)
    b=Math.imul(b^k,0x5bd1e995)
    b^=b>>>15
  }
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36)
}
