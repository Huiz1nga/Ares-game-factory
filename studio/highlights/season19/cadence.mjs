// 固定实机输入，改变两次绘制之间经过的仿真步数，核对同一时刻的像素。
import {isolated} from './browser.mjs'
import {clips} from './manifest.mjs'
import {read,base,expand,bits,hash} from './choreography.mjs'
import {art} from './art.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const report=[]
await isolated(async({evaluate})=>{
  for(const c of clips){
    const {id,config}=c,origin=read('origins.json').find(r=>r.id===id)
    const bytes=readFileSync(base('../../../'+origin.component.path))
    assert.equal(hash(bytes),origin.component.sha256)
    const q=read('choices.json').find(r=>r.id===id)
    const data=await evaluate(async ({src,config,bits,art,keys,runs})=>{
      const {decorate}=await import(art)
      const factory=decorate((await import('data:text/javascript;base64,'+src)).createScene,true)
      let baseline
      const rows=[]
      for(const stride of [0,1,2,3,4]){
        const scene=factory(config),cv=document.createElement('canvas')
        cv.width=960;cv.height=540
        const ctx=cv.getContext('2d',{alpha:false})
        function step(mask){scene.step(1/60,Object.fromEntries(bits.map((k,j)=>[k,!!(mask&1<<j)])))}
        for(const m of keys)step(m)
        scene.draw(ctx)
        ctx.getImageData(0,0,960,540)
        for(const [mask,n] of runs){
          for(let i=0;i<n;i++){
            step(mask)
            if(stride&&((i+1)%stride===0||i+1===n))scene.draw(ctx)
          }
        }
        if(!stride)scene.draw(ctx)
        const data=ctx.getImageData(0,0,960,540).data
        baseline??=data
        let pixels=0,max=0,total=0
        for(let i=0;i<data.length;i+=4){
          let diff=0
          for(let j=i;j<i+4;j++){
            const d=Math.abs(data[j]-baseline[j]);total+=d;diff=Math.max(diff,d)
          }
          if(diff)pixels++
          max=Math.max(max,diff)
        }
        let raw=''
        for(let i=0;i<data.length;i+=16384)raw+=String.fromCharCode(...data.subarray(i,i+16384))
        rows.push({stride,pixels,max,total,bytes:btoa(raw)})
      }
      return rows
    },{src:bytes.toString('base64'),config,bits,art,keys:expand(q.beforeRuns),runs:q.afterRuns})
    const rows=data.map(({bytes,...r})=>({...r,rgba:hash(Buffer.from(bytes,'base64'))}))
    const recorded=read('pixels.json').clips.find(r=>r.id===id).rgbaSha256[c.lastTick]
    assert.equal(rows[0].rgba,recorded)
    report.push({id,recorded,rows})
    console.log(id,rows.map(r=>[r.stride,r.pixels,r.max,r.rgba.slice(0,8)]))
  }
})
if(process.argv.includes('--record'))writeFileSync(base('cadence.json'),JSON.stringify(report,null,2)+'\n')
else assert.deepEqual(report,read('cadence.json'))
