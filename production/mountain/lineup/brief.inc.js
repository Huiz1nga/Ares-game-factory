if(draft.course==='tour'){
   const line={ski:'双板 › 摩托 › 单板 › 翼装 › 双板',board:'单板 › 双板 › 摩托 › 翼装 › 单板',bike:'摩托 › 单板 › 双板 › 翼装 › 摩托'}
   get('story').textContent=line[draft.sport]+'。过 21 道完赛。'
 }else get('story').textContent=descriptions[draft.course]