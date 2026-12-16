import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,existsSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {choices,forClip,guideUrl} from './component.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {isolated,dir} from './browser.mjs'
const save=process.argv.includes('--record')
const base=name=>new URL(name,import.meta.url)
const hash=x=>createHash('sha256').update(x).digest('hex')
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const proof=JSON.parse(readFileSync(base('./proof.json')))
const desktop={width:1344,height:960,mobile:false},phone={width:390,height:844,mobile:true}
mkdirSync(dir,{recursive:true})
const work=mkdtempSync(join(dir,'guide-')),downloads=join(work,'first'),friends=join(work,'second')
for(const path of [downloads,friends])mkdirSync(path)
const results=[],rounds=[],shortlist=[choices[0].variants[0],choices[2].variants[1],choices[4].variants[0],choices[5].variants[1]]
const view=async(api,screen)=>api.request('Emulation.setDeviceMetricsOverride',{...screen,deviceScaleFactor:1})
async function wait(api,fn,arg){
  for(let n=0;n<120;n++){
    const x=await api.evaluate(fn,arg)
    if(x)return x
    await pause(45)
  }
  throw Error('等待失败 '+JSON.stringify(arg?.key||arg)+' '+await api.evaluate(()=>{const v=document.querySelector('video');return JSON.stringify([v?.currentTime,v?.seeking,v?.readyState,document.querySelector('canvas')?.dataset,location.hash,document.body.innerText.slice(0,140)])}))
}
async function waitFile(path){
  for(let i=0;i<160;i++){
    if(existsSync(path)&&statSync(path).size)return readFileSync(path)
    await pause(45)
  }
  throw Error('下载未到达 '+path)
}
async function click(api,selector,mobile){
  const point=await api.evaluate(selector=>{
    const b=document.querySelector(selector)
    b.scrollIntoView({block:'center',behavior:'instant'})
    const r=b.getBoundingClientRect()
    if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('按钮不可点击 '+selector)
    return {x:r.x+r.width/2,y:r.y+r.height/2}
  },selector)
  if(mobile){
    await api.request('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    await api.request('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }else for(const type of ['mousePressed','mouseReleased'])await api.request('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1})
}
const downloadsTo=(api,downloadPath)=>api.request('Browser.setDownloadBehavior',{behavior:'allow',downloadPath},null)
async function screenshot(api,name){
  if(!save)return
  await api.evaluate(()=>window.scrollTo(0,0))
  const capture=await api.request('Page.captureScreenshot',{format:'jpeg',quality:89})
  writeFileSync(base(name),Buffer.from(capture.data,'base64'))
}
assert.equal(forClip('missing').length,0)
assert.equal(guideUrl('missing'),null)
await isolated(async api=>{
  await downloadsTo(api,downloads)
  await api.open()
  await wait(api,()=>document.querySelectorAll('nav button').length===6)
  for(const screen of [desktop,phone]){
    await view(api,screen)
    await api.request('Emulation.setTouchEmulationEnabled',{enabled:screen.mobile})
    for(const row of choices){
      await click(api,'nav [data-id="'+row.id+'"]',screen.mobile)
      for(const v of row.variants){
        await click(api,'#picks [data-key="'+v.key+'"]',screen.mobile)
        await wait(api,({key,seek})=>{
          const video=document.querySelector('video')
          return video.readyState>=2&&!video.seeking&&Math.floor(video.currentTime*30+.0001)===Math.floor(seek*30)&&document.querySelector('canvas').dataset.key===key
        },v)
        const record=await api.evaluate(({id,tick,config})=>{
          const c=document.querySelector('canvas'),video=document.querySelector('video'),original=rescueClips.find(r=>r.clip.id===id)
          const inputs=original.timeline.runs.flatMap(([m,t])=>Array(t).fill(m))
          const pixels=cfg=>{
            const el=document.createElement('canvas')
            el.width=960;el.height=540
            const ctx=el.getContext('2d'),game=rescueGames[cfg.engine](cfg)
            for(let i=0;i<tick;i++){
              const m=inputs[i]
              game.step(1/60,{left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
            }
            game.draw(ctx)
            return {image:ctx.getImageData(0,0,960,540).data,frame:game.snapshot()}
          }
          const a=pixels(original.clip.config),b=pixels(config),seen=c.getContext('2d').getImageData(0,0,960,540).data
          let changed=0,same=true
          for(let i=0;i<seen.length;i+=4){
            if(Math.abs(a.image[i]-b.image[i])+Math.abs(a.image[i+1]-b.image[i+1])+Math.abs(a.image[i+2]-b.image[i+2])>=36)changed++
            if(seen[i]!==b.image[i]||seen[i+1]!==b.image[i+1]||seen[i+2]!==b.image[i+2])same=false
          }
          return {same,changed,a:a.frame,b:b.frame,overflow:document.documentElement.scrollWidth>innerWidth+1,
            originalFile:video.currentSrc.endsWith('/season10/reels/'+id+'.mp4'),active:location.hash,tick:+c.dataset.tick}
        },{id:row.id,tick:v.tick,config:v.config})
        const q=proof.receipts.find(p=>p.key===v.key)
        assert.equal(hash(JSON.stringify(record.a)),q.rawFrame)
        assert.equal(hash(JSON.stringify(record.b)),q.variantFrame)
        assert.deepEqual([record.same,record.overflow,record.originalFile,record.active,record.tick],[true,false,true,'#'+v.key,v.tick])
        assert.ok(record.changed>100,v.key+' 差异不明显')
        if(v===shortlist[1])await screenshot(api,screen.mobile?'phone.jpg':'desktop.jpg')
        if(screen.mobile===shortlist.includes(v)){
          await click(api,'#save',screen.mobile)
          const html=await waitFile(join(downloads,v.filename))
          assert.equal(hash(html),v.sha256)
          await click(api,'#recipe',screen.mobile)
          const recipe=JSON.parse(await waitFile(join(downloads,v.key+'.json')))
          assert.deepEqual(recipe,v.recipe)
          assert.deepEqual(readRecipe(recipe).config,v.config)
        }
        results.push({key:v.key,width:screen.width,tick:v.tick,changedPixels:record.changed,sceneMatched:record.same,overflow:record.overflow,downloaded:screen.mobile===shortlist.includes(v)})
      }
      await click(api,'#play',screen.mobile)
      await wait(api,()=>{let v=document.querySelector('video');return !v.paused&&v.currentTime>.05})
      await click(api,'#seek',screen.mobile)
      console.log(screen.width,row.id,'两版均已对照')
    }
  }
})
async function visit(api,file,cfg,mobile){
  const url=pathToFileURL(file).href
  await api.request('Page.navigate',{url})
  await wait(api,url=>location.href===url&&document.querySelector('#game .zcplay[data-state=ready]'),url)
  const p=await api.evaluate(()=>({cfg:JSON.parse(document.querySelector('#zc-config').textContent),
    count:document.querySelectorAll('#game canvas').length,overflow:document.documentElement.scrollWidth>innerWidth+1}))
  assert.deepEqual(p,{cfg,count:1,overflow:false})
  await click(api,'[data-start]',mobile)
  await wait(api,()=>!!document.querySelector('.zcplay[data-state=playing]'))
  await click(api,'[data-pause]',mobile)
  await wait(api,()=>!!document.querySelector('.zcplay[data-state=paused]'))
}
await isolated(async api=>{
  await downloadsTo(api,friends)
  for(const [i,v] of shortlist.entries()){
    const screen=i%2?phone:desktop
    await view(api,screen)
    await api.request('Emulation.setTouchEmulationEnabled',{enabled:screen.mobile})
    await visit(api,join(downloads,v.filename),v.config,screen.mobile)
    const {key,value}=await api.evaluate(()=>{const b=document.querySelector('[data-change=feel]')
      const value=b.value==='weight'?'snap':'weight'
      b.value=value;b.dispatchEvent(new Event('change',{bubbles:true}))
      return {key:b.dataset.change,value:b.value}
    })
    assert.notEqual(v.config[key],value)
    const revised={...v.config,[key]:value}
    await click(api,'#download',screen.mobile)
    const {revisionTag}=await import('../portable/editor.mjs')
    const file=join(friends,'zaochang-remix-'+revised.engine+'-'+revisionTag(revised)+'.html')
    const body=await waitFile(file)
    assert.notEqual(hash(body),v.sha256)
    rounds.push({key:v.key,first:v.sha256,next:hash(body),original:v.config,revised,width:screen.width,name:file.split(/[\\/]/).at(-1)})
    console.log('已在空白浏览器改手感并下载',v.key)
  }
})
await isolated(async api=>{
  for(const r of rounds){
    const screen=r.width===phone.width?desktop:phone
    await view(api,screen)
    await api.request('Emulation.setTouchEmulationEnabled',{enabled:screen.mobile})
    await visit(api,join(friends,r.name),r.revised,screen.mobile)
    r.openedWidth=screen.width
    r.reopened=true
    console.log('再改版跨尺寸重开通过',r.key)
  }
})
const report={synthetic:true,humanEvidence:false,results,rounds}
if(save)writeFileSync(base('ui.json'),JSON.stringify(report,null,2)+'\n')
else assert.deepEqual(report,JSON.parse(readFileSync(base('ui.json'))))
