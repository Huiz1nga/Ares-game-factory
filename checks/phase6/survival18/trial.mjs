// The executable recipe is fixed. Only two input times can change in a copy.
export function createTrials(createScene,config){
  const hz=60,cut=90,length=90
  const input=mask=>({left:!!(mask&1),right:!!(mask&2),up:!!(mask&4),down:false,action:!!(mask&16)})
  const prefix=[[2,cut]]
  function validate(t){
    if(!t||Object.keys(t).sort().join(',')!=='flash,up'||
      !Number.isInteger(t.up)||t.up<0||t.up>length||
      t.flash!==null&&(!Number.isInteger(t.flash)||t.flash<0||t.flash>=length))
      throw new RangeError('转弯或闪避时机超出本段范围')
    return {up:t.up,flash:t.flash}
  }
  // Times are gaps BEFORE the step that receives the input. A tap is 3 ticks.
  function command(t,i){
    return (i<t.up?4:1)|(t.flash!==null&&i>=t.flash&&i<t.flash+3?16:0)
  }
  function fresh(){
    const scene=createScene(config)
    for(let i=0;i<cut;i++)scene.step(1/hz,input(2))
    return scene
  }
  const start=fresh().snapshot()
  if(start.status!=='playing'||start.hp!==2||start.score!==1||start.cooldown!==0)throw Error('接手位置已经变化')
  function begin(){
    const game=fresh()
    let s=game.snapshot(),tick=0,mask=2
    if(JSON.stringify(s)!==JSON.stringify(start))throw Error('无法重现同一个转弯点')
    const events=[],runs=prefix.map(pair=>pair.slice())
    function step(plan){
      if(s.status!=='playing'||tick>=length)return
      mask=command(plan,tick)
      const end=runs.at(-1)
      if(end[0]===mask)end[1]++
      else runs.push([mask,1])
      game.step(1/hz,input(mask))
      tick++
      const next=game.snapshot()
      for(const [key,name] of [['dashes','dash'],['hits','hit'],['blocks','block'],['dodges','dodge'],['score','pickup']]){
        if(next[key]>s[key])events.push({tick,name,value:next[key]})
      }
      if(next.status!=='playing')events.push({tick,name:next.status})
      s=next
    }
    function report(){
      const {score,hp,shield,hits,dodges,dashes,status,wind,gold,x,y}=s
      return {tick,mask,score,hp,shield,hits,dodges,dashes,status,wind,gold,x,y,events:events.slice(),runs:runs.map(pair=>pair.slice())}
    }
    return {step,report,draw:ctx=>game.draw(ctx),get tick(){return tick},get state(){return s}}
  }
  function run(t,n=length){
    validate(t)
    if(!Number.isInteger(n)||n<0||n>length)throw new RangeError('回放步数错误')
    const track=begin()
    while(track.tick<n&&track.state.status==='playing')track.step(t)
    return track
  }
  return {hz,cut,length,start,begin,run,validate}
}
