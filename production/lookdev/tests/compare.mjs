import {browser} from './chromium.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import * as baseline from '../../scenery.mjs'
import * as next from '../scenery.mjs'

const record=process.argv.includes('--record')
const screenshots=new Map()
const evidence=new URL('../evidence/',import.meta.url)
await mkdir(evidence,{recursive:true})
const save=(file,data)=>writeFile(new URL(file,evidence),data)
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const versions={}
for(const [id,path] of [['original','../../scenery.mjs'],['candidate','../scenery.mjs'],['renderer','../../renderer.mjs']]) {
  versions[id]=digest(await readFile(new URL(path,import.meta.url)))
}
assert.deepEqual(Object.keys(next),Object.keys(baseline))
assert.deepEqual(next.palettes,baseline.palettes)
const engines=['route','garden','grid']
const screens=[['desktop',1080,600,false],['mobile',390,608,true]]
const params={palette:'ink',pace:'calm',forgiving:true,target:5}
const samplesBefore=new Map()
const report={type:'internal synthetic',versions,params,runs:{}}
for(const mode of ['original','candidate']) {
  await browser(mode,async({read,wait,send,size,touch,key,delay,hits})=>{
    const run=report.runs[mode]={browser:(await send('Browser.getVersion')).product,intercepts:hits,samples:{}}
    for(const [name,w,h,mobile] of screens) {
      await size(w,h,mobile)
      for(const engine of engines) {
        const id=engine+'-'+name
        const plan={engine,params}
        const sample=run.samples[id]={host:[w,h]}
        await read('start('+JSON.stringify(plan)+','+w+','+h+');true')
        await wait('!!document.querySelector(".zcp-style").sheet && document.querySelector(".zcp-art").width>300')
        await delay(130)
        const png=Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64')
        sample.frame=digest(png)
        if(record)screenshots.set(id+'-'+mode+'.png',png)
        console.log(mode,id,png.length)
        const evaluate=(fn,...args)=>read('('+fn.toString()+')(...'+JSON.stringify(args)+')')
        const motion=async value=>send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]})
        const state=await read('preview.getState()')
        assert.equal(state.engine,engine)
        assert.deepEqual(state.params,params)
        assert.equal(state.moves,0)
        Object.assign(sample,await evaluate(checkScene,plan))
        assert.equal(sample.fits,true,id+' viewport')
        assert.ok(sample.minKey>=44,id+' keys')
        assert.ok(Math.min(...Object.values(sample.ui))>=4.5,id+' UI')
        assert.equal(Object.keys(sample.labels).length,{route:1,garden:3,grid:0}[engine])
        assert.ok(Math.min(...Object.values(sample.labels))>=4.5,id+' labels')
        if(engine==='grid') {
          const channels=Buffer.concat(sample.tiles.map(bytes=>Buffer.from(bytes,'base64')))
          delete sample.tiles
          sample.tileHash=digest(channels)
          if(mode==='original')samplesBefore.set(id,channels)
          else {
            const previous=samplesBefore.get(id)
            assert.equal(previous.length,channels.length)
            let max=0,differences=0
            for(let i=0;i<channels.length;i++) {
              const d=Math.abs(channels[i]-previous[i])
              if(d)differences++
              max=Math.max(max,d)
            }
            sample.tileComparison={max,differences,channels:channels.length}
            console.log('  grid samples',sample.tileComparison)
            // 报告原始差异，允许读回舍入至多 1 级。色板对照仍按整幅像素严格相等。
            assert.ok(max<=1 && differences/channels.length<.001,id+' tile interiors')
          }
        }
        if(mode==='candidate') {
          const before=report.runs.original.samples[id]
          assert.notEqual(sample.hashes.ink,before.hashes.ink)
          for(const palette of ['mint','neon','dusk'])assert.equal(sample.hashes[palette],before.hashes[palette],id+' '+palette)
          assert.deepEqual(sample.ui,before.ui)
        }
        await motion('no-preference')
        const actions={route:['left'],garden:['berry','pear','ship'],grid:['up','up']}[engine]
        if(!mobile)await read('document.querySelector(".zcp-play").focus()')
        for(const action of actions) {
          if(mobile) {
            if(engine==='route')await touch('.zcp-art',.2,.65)
            else await touch('[data-zc-action="'+action+'"]')
          } else await key(({left:'ArrowLeft',berry:'1',pear:'2',ship:' ',up:'ArrowUp'})[action])
        }
        await wait('preview.getState().score===1',7500)
        const {moves,score,mistakes}=await read('preview.getState()')
        sample.interaction={via:mobile?'touch':'keyboard',actions,moves,score,mistakes}
        assert.equal(mistakes,0)
        assert.equal(moves,actions.length)
        await read('preview.reset()')
        await wait('preview.getState().score===0 && preview.getState().round===2')
        await read('preview.destroy()')
        sample.timings=await evaluate(measure,plan,sample.scene)
        await motion('reduce')
        console.log('  rebuild / cached (ms)',sample.timings.rebuildMs.median,sample.timings.cachedMs.median)
      }
    }
  })
}

if(record) {
  for(const [file,png] of screenshots)await save(file,png)
  await save('result.json',JSON.stringify(report,null,2)+'\n')
}
console.log('PASS · 6 ink pairs · 18 non-ink comparisons · 12 input and reset checks')

// 函数在独立合成页执行。只对测试画布读像素，不向实际挂载的渲染器注入代码。
async function checkScene(plan) {
  const src=document.querySelector('.zcp-art')
  const w=src.clientWidth,h=src.clientHeight,dpr=devicePixelRatio
  const canvas=document.createElement('canvas')
  canvas.style.cssText='position:fixed;left:-3000px;top:0;width:'+w+'px;height:'+h+'px;'
  document.body.append(canvas)
  const ctx=canvas.getContext('2d',{alpha:false})
  const ui={},labels={}
  const rgb=color=>color.startsWith('#')?color.slice(1).match(/../g).map(v=>parseInt(v,16)):color.match(/\d+/g).slice(0,3).map(Number)
  const lum=channels=>channels.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
  const contrast=(a,b)=>+((.05+Math.max(lum(a),lum(b)))/(.05+Math.min(lum(a),lum(b)))).toFixed(2)
  const visible=el=>el.getBoundingClientRect().width>0
  const keys=[...document.querySelectorAll('.zcp-key')]
  const fits=[...document.querySelectorAll('.zcp-objective,.zcp-pad,.zcp-bar,.zcp-hint,.zcp-key')].filter(visible).every(el=>{
    const r=el.getBoundingClientRect()
    return r.x>=0 && r.y>=0 && r.right<=innerWidth+.1 && r.bottom<=innerHeight+.1 &&
      el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1
  })
  const minKey=Math.min(...keys.map(el=>Math.min(el.offsetWidth,el.offsetHeight)))
  for(const el of document.querySelectorAll('.zcp-goal,.zcp-score,.zcp-timer,.zcp-key:enabled,.zcp-hint,.zcp-retries,.zcp-extra')) {
    if(!visible(el)) continue
    let ancestor=el
    while(ancestor && getComputedStyle(ancestor).backgroundColor==='rgba(0, 0, 0, 0)')ancestor=ancestor.parentElement
    ui[el.dataset.zcAction||el.classList[0]]=contrast(rgb(getComputedStyle(el).color),rgb(getComputedStyle(ancestor).backgroundColor))
  }
  const hash=async rgba=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',rgba))].map(v=>v.toString(16).padStart(2,'0')).join('')
  const hashes={}
  let tiles
  for(const palette of Object.keys(lib.scenery.palettes)) {
    const engine=lib.renderer(canvas,lib.createGame({...plan,params:{...plan.params,palette}}))
    if(palette==='ink') {
      const native=ctx.fillText
      ctx.fillText=function(text,x,y,...rest) {
        const pt=new DOMPoint(x,y).matrixTransform(this.getTransform())
        const bg=[...this.getImageData(pt.x,pt.y,1,1).data]
        labels[text]=contrast(rgb(this.fillStyle),bg)
        return native.call(this,text,x,y,...rest)
      }
    }
    engine.size()
    hashes[palette]=await hash(ctx.getImageData(0,0,canvas.width,canvas.height).data)
    if(palette==='ink' && plan.engine==='grid') {
      const data=[]
      const step=Math.min((w-16)/5,(h-18)/5,94)
      // 逐格取内部 40 CSS 像素见方，排除透底的格间缝隙。
      for(let i=0;i<25;i++) {
        const x=(w/2+(i%5-2)*step-20)*dpr,y=(h/2-2+(Math.floor(i/5)-2)*step-20)*dpr
        data.push(btoa(String.fromCharCode(...ctx.getImageData(x,y,40*dpr,40*dpr).data)))
      }
      tiles=data
    }
    delete ctx.fillText
    engine.dispose()
  }
  canvas.remove()
  return {scene:[w,h,dpr],fits,minKey,ui,labels,hashes,tiles}
}

// 执行原生 renderer.size 与 draw，包含真实原有前景。分别度量重建和使用缓存。
// 使用 1px 读回作为每轮的同步点，不把这些耗时解释为实机帧率。
function measure(plan,scene) {
  const [w,h]=scene
  const canvas=document.createElement('canvas')
  canvas.style.cssText='position:fixed;left:-3000px;top:0;width:'+w+'px;height:'+h+'px;'
  document.body.append(canvas)
  const ctx=canvas.getContext('2d',{alpha:false})
  const stats=values=>{
    values.sort((a,b)=>a-b)
    const q=v=>+values[Math.ceil(values.length*v)-1].toFixed(3)
    return {n:values.length,median:q(.5),p95:q(.95),max:q(1)}
  }
  const rebuild=[],cached=[]
  let renderer
  for(let i=-2;i<15;i++) {
    renderer?.dispose()
    renderer=lib.renderer(canvas,lib.createGame(plan))
    const start=performance.now()
    renderer.size()
    ctx.getImageData(w>>1,h>>1,1,1)
    if(i>=0)rebuild.push(performance.now()-start)
  }
  for(let i=-2;i<25;i++) {
    const start=performance.now()
    for(let j=0;j<6;j++) {
      renderer.draw(1000/60)
      ctx.getImageData(w>>1,h>>1,1,1)
    }
    if(i>=0)cached.push((performance.now()-start)/6)
  }
  renderer.dispose()
  canvas.remove()
  return {rebuildMs:stats(rebuild),cachedMs:stats(cached)}
}
