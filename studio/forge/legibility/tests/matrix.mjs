import assert from 'node:assert/strict'
import {launch,output} from './browser.mjs'
import {config,patterns,engines,modes} from './scenes.mjs'
const save=await output('matrix')
const worlds=['ink','alpine','dusk','neon']
await launch(async({invoke,sources,version,errors,outside})=>{
 const rows=[]
 for(const e of engines){
  const cs=[]
  for(const [w,world] of worlds.entries())for(const p of patterns)for(const look of modes)
    cs.push(config(e,p,look,world,{target:[7,5,3,7][w],seed:[1,515,9999,203][w],
      feel:['flow','weight','snap','flow'][w],difficulty:['hard','normal','easy','normal'][w]}))
  const got=await invoke(configs=>{
    const surface=h=>{
      const q=document.createElement('canvas')
      q.width=960;q.height=h
      return q.getContext('2d',{willReadFrequently:true})
    }
    const play=surface(540),strip=surface(80)
    const data=ctx=>new Uint32Array(ctx.getImageData(0,0,960,ctx.canvas.height).data.buffer)
    const shape=ctx=>[ctx.lineWidth,ctx.fillStyle,ctx.font,ctx.globalCompositeOperation,ctx.filter,ctx.globalAlpha,...Array.from(ctx.getTransform().toFloat64Array())].join()
    const log=[]
    for(const c of configs){
      const aid=tools.createSignalAid(c),game=standard(games[c.engine])(c)
      for(let t=0;t<60;t++){
        const key=c.engine==='traverse'?'up':'right'
        game.step(1/60,{[key]:t<6,action:t===9&&c.engine!=='collect'})
      }
      for(let n=0;n<120&&!aid.read(game.snapshot());n++)game.step(1/60,{})
      const s=game.snapshot(),state=JSON.stringify(s)
      game.draw(play)
      const initial=data(play)
      play.save()
      play.globalAlpha=.44;play.lineWidth=4.5
      play.translate(22,17)
      const was=shape(play)
      const cue=aid.read(s)
      if(!cue)throw Error('no cue at '+JSON.stringify(c)+' status '+s.status)
      const drew=aid.draw(play,s)
      if(drew!==aid.inline||was!==shape(play))throw Error('draw contract')
      play.restore()
      const after=data(play)
      let min=540,max=-1,total=0,center=0
      for(let i=0;i<after.length;i++)if(initial[i]!==after[i]){
        const y=Math.floor(i/960),x=i%960
        min=Math.min(min,y);max=Math.max(max,y);total++
        if(c.engine==='expedition'&&x>=340&&x<620)center++
      }
      if(cue.inline?(!total||max>=68||center):total)throw Error('protected area changed: '+JSON.stringify(c))
      if(aid.drawStrip(play,s))throw Error('strip on field')
      if(!aid.drawStrip(strip,s)||!data(strip).some(v=>v))throw Error('empty strip')
      if(aid.drawStrip(strip,{...s,mode:'paused'})||data(strip).some(v=>v))throw Error('stale strip')
      if(JSON.stringify(s)!==state||JSON.stringify(game.snapshot())!==state)throw Error('public state mutation')
      log.push({engine:c.engine,pattern:c.pattern,world:c.world,look:c.look||'original',seed:c.seed,target:c.target,
        inline:cue.inline,text:cue.text,frames:s.tick??null,pixels:total,rows:total?[min,max]:null})
    }
    return log
  },cs)
  rows.push(...got)
 }
 assert.equal(rows.length,432)
 const groups=new Map()
 for(const row of rows){
   const key=[row.engine,row.pattern,row.world].join('/')
   if(groups.has(key))assert.equal(groups.get(key),row.text,key)
   else groups.set(key,row.text)
 }
 const inline=rows.filter(v=>v.inline)
 const summary={renders:rows.length,identicalCaptions:groups.size,onField:inline.length,external:rows.length-inline.length,
   changedRows:[Math.min(...inline.map(v=>v.rows[0])),Math.max(...inline.map(v=>v.rows[1]))],
   changedPixelsOutsideBand:0,changedInBoatCenter:0,staleStrips:0,mutatedSnapshots:0}
 console.log(summary)
 await save('records.json',{version,sources,summary,errors,outside,rows})
},true)
