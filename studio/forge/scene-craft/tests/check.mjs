import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
import {stat,readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
const save=await output('checks')
const moduleURL=new URL('../index.mjs',import.meta.url)
const size={utf8:(await stat(moduleURL)).size,gzip:gzipSync(await readFile(moduleURL)).length}
await launch(async({invoke,sources,version,errors,outside})=>{
 const proof=[]
 for(const engine of ['story','quest','collect','expedition']){
  const rows=await invoke(e=>{
    const checks=[]
    const assert=(ok,reason)=>{if(!ok)throw Error(reason)}
    const surface=()=>{
      const v=document.createElement('canvas');v.width=960;v.height=540
      const g=v.getContext('2d',{willReadFrequently:true}),words=[]
      for(const name of ['fillText','strokeText']){
        const original=g[name].bind(g)
        g[name]=(...args)=>{
          const m=g.getTransform()
          words.push([name,g.font,...args,m.a,m.b,m.c,m.d,m.e,m.f])
          return original(...args)
        }
      }
      return {g,words}
    }
    const body={story:321,quest:424,collect:450,expedition:470}[e]
    const f=surface(),b=surface()
    const sample=ctx=>new Uint32Array(ctx.getImageData(0,0,960,540).data.buffer)
    for(const [i,world] of ['ink','alpine','neon','dusk'].entries())
      for(const [j,pattern] of ['sweep','switch','pulse'].entries())
       for(const [k,quality] of ['low','normal','high'].entries()){
        const look=[null,'deep','paper','mono','clean','noir'][(i*3+j+k)%6]
        const c={engine:e,world,pattern,seed:[1,881,9999][(i+k)%3],target:[3,5,7][(j+k)%3],look,
          feel:['snap','weight','flow'][j],difficulty:['easy','normal','hard'][k]}
        if(look==='noir'||look==='deep')c.grade=['#121b32','#493862','#ffd4c5',26,10,28,-8]
        let applied=0
        window.chooseArt=cfg=>{
          const layer=tools.sceneCraft(cfg,{quality})
          return {drawScene(...args){if(layer.drawScene(...args))applied++}}
        }
        const original=standard(games[e])(c),candidate=variant(games[e])(c)
        const trial={engine:e,world,pattern,quality,look,target:c.target,notes:[]}
        const initial=JSON.stringify(candidate.snapshot())
        for(const n of [0,93]){
          for(let t=0;t<n;t++){
            const input={right:t>14&&t<54,action:t===3||t===62,down:e==='expedition'&&t<27}
            original.step(1/60,input);candidate.step(1/60,input)
          }
          const state=JSON.stringify(candidate.snapshot())
          f.words.length=b.words.length=0
          original.draw(f.g);candidate.draw(b.g)
          assert(state===JSON.stringify(candidate.snapshot())&&state===JSON.stringify(original.snapshot()),'state '+e)
          assert(JSON.stringify(f.words)===JSON.stringify(b.words),'text '+JSON.stringify(c))
          const a=sample(f.g),z=sample(b.g)
          let changed=0,excess=0,low=-1
          for(let v=0;v<a.length;v++)if(a[v]!==z[v]){
            changed++;low=Math.floor(v/960);if(low>=body)excess++
          }
          assert(changed>0,'missing '+JSON.stringify(c))
          assert(excess===0,'hud '+excess+' last '+low+' '+JSON.stringify(c))
          trial.notes.push({t:n,words:b.words.length,changed,lastRow:low,excess})
        }
        candidate.reset();original.reset()
        assert(initial===JSON.stringify(candidate.snapshot()),'reset '+e)
        assert(applied===2,'background pass did not run')
        checks.push(trial)
      }
    return checks
  },engine)
  console.log(engine,rows.length,'pairs x 2 instants')
  proof.push(...rows)
 }
 assert.equal(proof.length,144)
 const summary={totalPairs:proof.length*2,textOperations:proof.flatMap(r=>r.notes).reduce((n,r)=>n+r.words,0),
   maxAffectedY:Object.fromEntries([...new Set(proof.map(v=>v.engine))].map(engine=>[engine,Math.max(...proof.filter(r=>r.engine===engine).flatMap(r=>r.notes.map(n=>n.lastRow)))]))}
 console.log(summary,size)
 await save('proof.json',{version,size,summary,proof,sources,outside,errors})
},true)
