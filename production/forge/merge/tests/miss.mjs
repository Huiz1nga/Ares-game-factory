// Legal but deliberately poor moves, for a loss control on unmodified scenes.
function poor(s){
  const src=s.board
  const adj=src.map((v,i)=>[i-6,i+6,i-1,i+1].filter(j=>j>=0&&j<30&&
    (Math.abs(i-j)===6||Math.floor(i/6)===Math.floor(j/6))))
  let fallback=null
  for(const [i,v] of src.entries()){
    for(const j of adj[i]){
      if(s.pattern==='sweep'){
        if(src[j]===v)continue
        const a=src.slice()
        a[i]=src[j];a[j]=v
        const lines=a.filter((u,k)=>u===a[k+6]&&u===a[k+12]||
          k%6<4&&u===a[k+1]&&u===a[k+2])
        if(!lines.length)continue
        if(!lines.includes(s.wanted))return [i,j]
        fallback=[i,j]
      }else if(v===src[j]&&s.pattern==='switch'&&v&&v!==11){
        if(v<=5)return [i,j]
        fallback=[i,j]
      }else if(s.pattern==='pulse'&&src[j]===v){
        const k=adj[j].find(k=>k!==i&&src[k]===v)
        if(k===undefined)continue
        if(v!==s.wanted)return [i,j,k]
        fallback=[i,j,k]
      }
    }
  }
  return fallback
}
export function makeMissDriver(){
  let moves=-1,route
  return s=>{
    if(s.status!=='playing'||s.animating||s.tick%3)return {}
    if(moves!==s.moves){moves=s.moves;route=poor(s)}
    if(!route)throw Error('没有合法走法')
    const goal=route[s.selection.length]
    if(goal===undefined||goal===s.cursor)return {action:true}
    if(goal%6!==s.x)return goal%6<s.x?{left:true}:{right:true}
    return goal>s.cursor?{down:true}:{up:true}
  }
}
