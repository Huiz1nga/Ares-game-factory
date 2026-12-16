import assert from 'node:assert/strict'
import {writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {bytes} from './sources.mjs'
import {program,browser} from './headless.mjs'
import {instrument} from './browser.mjs'
import {idOf,matched,yes,median,main} from './stats.mjs'

// Full-text image at the same display instant, drawn on all 61 frames, side by side.
// Then repeat the original sparse measurement without text to count shared landmarks.
// No secondary reading contributes to the original two-threshold result.
function plates(env,spec,engine,request,geometry){
  const {sampler,visualDifference}=geometry
  const {actions,config,wrap,same}=instrument(env,spec,engine)
  const {pattern,world,to,styles}=request
  const tape=actions(pattern,world).screen,other=actions(pattern,to).screen
  if(!same(tape.ticks,other.ticks)||!same(tape.actual,other.actual))throw Error('camera schedule mismatch')
  const full={},states=[[],[]]
  const worlds=[world,to]
  const surface=(w=960,h=540)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;return c
  }
  for(const style of styles){
    const side=surface(1920,540),delta=[]
    const blit=side.getContext('2d')
    for(const [j,w] of worlds.entries()){
      const c=config(pattern,w,style)
      const draw=(sparse)=>{
        const canvas=surface(),ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
        const game=wrap(c,style,tape)
        for(let i=0;i<=60;i++){
          if(i)game.step(1/60)
          if(sparse&&i%30)continue
          const pre=JSON.stringify(game.snapshot())
          if(states[j][i]===undefined)states[j][i]=pre
          if(states[j][i]!==pre||game.snapshot().status!=='playing')throw Error('state divergence')
          game.draw(ctx)
          if(pre!==JSON.stringify(game.snapshot()))throw Error('mutated')
        }
        return canvas
      }
      const live=draw(false),sparse=draw(true)
      blit.drawImage(live,960*j,0)
      const read=a=>a.getContext('2d').getImageData(0,0,960,540).data
      const a=read(live),b=read(sparse)
      let n=0
      for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>8)n++
      delta.push(n)
    }
    full[style]={pic:side.toDataURL('image/png').split(',')[1],delta}
  }
  let selected
  const take=sampler({[engine]:c=>wrap(c,selected,tape)},null,[],spec.frames)
  for(const style of styles){
    selected=style
    const [a,b]=worlds.map(w=>take(config(pattern,w,style)))
    const arr=a.points.map((v,i)=>{
      const y=new Set(b.points[i]),x=new Set(v)
      return {left:x.size,right:y.size,common:[...x].filter(p=>y.has(p)).length,union:new Set([...x,...y]).size}
    })
    Object.assign(full[style],{points:arr,edges:visualDifference(a.pics,b.pics).distance,structure:visualDifference(a.points,b.points).distance})
  }
  return {ticks:tape.actual.length,full}
}

export function picks(run){
  const used=new Set(),requests=[]
  const select=(title,pairs,accept,weight)=>{
    const ranked=pairs.filter(([x,y])=>matched(x)&&matched(y)&&accept(x,y)).sort((a,b)=>weight(...b)-weight(...a))
    const entry=ranked.find(([x])=>!used.has(x.engine))||ranked[0]
    if(!entry)return
    const [a,b]=entry
    used.add(a.engine)
    requests.push({title,engine:a.engine,pattern:a.pattern,world:a.world,to:a.to,
      panels:[a,b].map(x=>({side:x.side,style:x.style}))})
  }
  const U=run.rows.filter(r=>r.side==='I'&&r.clock==='screen')
  const compare=(list,dest)=>list.map(y=>[run.get(y,dest(y)),y])
  const level=r=>Math.min(median(r.structure)??0,median(r.edges)??0)
  const drops=(x,y)=>yes(x)&&!yes(y)
  const falling=(x,y)=>level(x)-level(y)
  const change=compare(U.filter(r=>main.includes(r.style)&&r.style!=='native'),()=>({side:'H'}))
  select('跨版本回落',change,drops,falling)
  select('跨版本改善',change,(x,y)=>!yes(x)&&yes(y),(x,y)=>-falling(x,y))
  const guards=compare(U.filter(r=>['pixel','spectrum','deep','deepGrade'].includes(r.style)),y=>({style:y.style+'Plain'}))
  select('保护前后',guards,(x,y)=>!yes(y)&&falling(x,y)>0,falling)
  select('纸纹共同落笔',compare(U.filter(r=>r.style==='paper'),()=>({style:'world'})),drops,falling)
  select('深色叠取色',compare(U.filter(r=>r.style==='deepGrade'),()=>({style:'deep'})),()=>true,(x,y)=>(median(x.edges)||0)-(median(y.edges)||0))
  select('原场景与世界层',compare(U.filter(r=>r.style==='world'),()=>({style:'native'})),(x,y)=>!yes(x)&&yes(y),(x,y)=>-falling(x,y))
  select('落笔差异偏低',compare(U.filter(r=>r.style==='world'),()=>({style:'native'})),(x,y)=>!yes(x)&&!yes(y),(x,y)=>-level(y))
  const next=compare(run.rows.filter(r=>r.side==='C'&&r.clock==='screen'&&main.includes(r.style)),()=>({side:'I'}))
  select('新候选回落',next,drops,falling)
  select('新候选改善',next,(x,y)=>!yes(x)&&yes(y),(x,y)=>-falling(x,y))
  return requests
}
export async function capture(run,refs,geometry,request,out,index){
  const {engine,pattern,world,to,title}=request
  const rows=[]
  for(const tag of new Set(request.panels.map(x=>x.side))){
    const side=refs.find(r=>r.tag===tag)
    assert.equal(side.version,run.info.versions.find(x=>x.tag===tag).version)
    const styles=[...new Set(request.panels.filter(x=>x.side===tag).map(x=>x.style))]
    const payload={engine,pattern,world,to,styles}
    const job=program(side,engine)+geometry+'\n'+instrument.toString()+'\nreturn ('+plates.toString()+')(env,'+
      JSON.stringify(run.info.spec)+','+JSON.stringify(engine)+','+JSON.stringify(payload)+',{sampler,visualDifference})'
    const res=await browser(job)
    for(const style of styles){
      const {pic,...summary}=res.full[style]
      const ref=run.get({side:tag,style,engine,pattern,clock:'screen',world},{})
      assert.deepEqual(summary.edges,ref.edges,'picture edge mismatch')
      assert.deepEqual(summary.structure,ref.structure,'picture structure mismatch')
      const filename='case-'+String(index+1).padStart(2,'0')+'-'+tag+'-'+style+'.png'
      const data=Buffer.from(pic,'base64')
      assert.ok(data.readUInt32BE(16)===1920&&data.readUInt32BE(20)===540)
      const path=join(out,filename)
      if(!existsSync(path))writeFileSync(path,data,{flag:'wx'})
      else assert.ok(bytes(path).equals(data),'picture drift')
      rows.push({filename,side:tag,style,ticks:res.ticks,reason:ref.reason,...summary})
    }
  }
  return {title,engine,pattern,world,to,rows}
}

