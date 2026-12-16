// 将本仓库文件交给离线 Edge。保留原版页面和接手逻辑，不启动服务器，不向外访问。
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {extname,join,resolve,sep} from 'node:path'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {dir,evidence,film,digest} from './sources.mjs'
import {stories,readPairs} from '../story-bank.mjs'
const pairs=await readPairs(path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url))))
import {chapters,duration} from './timeline.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const home='http://127.0.0.1'
const base=fileURLToPath(new URL('../../../',import.meta.url))
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2'}
const cache=new Map(),errors=[]
async function handle(route){
  const request=route.request(),u=new URL(request.url()),p=decodeURIComponent(u.pathname)
  if(u.protocol==='edge:')return route.abort()
  if(u.origin!==home||request.method()!=='GET'||!/^\/(studio|production|library|fusion)\//.test(p)){
    errors.push(p);return route.abort()
  }
  const f=resolve(base,'.'+p+(p.endsWith('/')?'index.html':'')),contentType=mime[extname(f)]
  if(!f.startsWith(resolve(base)+sep)||!contentType||!existsSync(f)){
    errors.push('未找到 '+p);return route.abort()
  }
  if(!cache.has(f))cache.set(f,readFileSync(f))
  const body=cache.get(f),range=/^bytes=(\d+)-(\d*)$/.exec(request.headers().range||'')
  if(range){
    const a=+range[1],b=Math.min(body.length-1,range[2]?+range[2]:body.length-1)
    return route.fulfill({status:206,headers:{'accept-ranges':'bytes','content-range':'bytes '+a+'-'+b+'/'+body.length},
      contentType,body:body.subarray(a,b+1)})
  }
  return route.fulfill({body,contentType})
}
const rows=(await evidence()).traces
mkdirSync(dir,{recursive:true})
const temp=mkdtempSync(join(dir,'return-'))
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  const size={width:390,height:844},context=await browser.newContext({viewport:size,hasTouch:true,isMobile:true,offline:true,serviceWorkers:'block'})
  context.setDefaultTimeout(12000)
  context.on('weberror',e=>errors.push(e.error().message))
  await context.route('**/*',handle)
  const page=await context.newPage(),results=[]
  for(const row of rows){
    const {id,href,title,handoffTick}=row,pair=pairs.find(p=>p.id===id)
    const question=stories.find(s=>s.id===id).prompt
    await page.goto(home+href)
    await page.waitForSelector('#decision:visible')
    assert.equal(await page.textContent('#decision strong'),question)
    assert.ok((await page.textContent('#decision i')).includes('换我选'))
    await page.waitForFunction(id=>document.querySelector('#media')?.currentSrc.endsWith('/'+id+'.mp4'),id)
    await page.tap('#decision')
    await page.waitForSelector('#crossroads[open] #try-path:enabled')
    assert.equal(await page.textContent('#try-path'),'从这个时刻接手')
    assert.equal(await page.textContent('#branch-title'),question)
    const c=chapters.find(c=>c.id===id)
    await page.tap('[data-path="'+c.routes[c.better]+'"]')
    await page.waitForFunction(()=>[...document.querySelectorAll('.branches video')].every(v=>v.currentTime>.12))
    await page.tap('#try-path')
    await page.waitForSelector('#stage [data-start]')
    const goal=await page.textContent('#goal')
    assert.equal(await page.textContent('#play-title'),title)
    assert.equal(Number(await page.getAttribute('#stage','data-tick')),handoffTick)
    assert.ok(goal.startsWith('已接到 '+pair.score+' / '+row.config.target+' 分'))
    assert.equal(await page.textContent('#stage [data-start]'),'接手游戏')
    await page.screenshot({path:join(dir,id+'-return.jpg'),quality:95})
    results.push({id,href,title,question,tick:handoffTick,goal})
    console.log(id,'T'+handoffTick,goal)
  }
  assert.deepEqual(errors,[])
  // 使用成片文件，在 360 宽窗口原速播到片尾。只记录浏览器实际报告的结果。
  const videoPage=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:360,height:640}})
  await videoPage.setContent('<style>*{margin:0}video{width:360px;height:640px}</style><video muted playsinline></video><input type="file" hidden>')
  await videoPage.setInputFiles('input',film)
  const watch=await videoPage.evaluate(async()=>{
    const v=document.querySelector('video'),url=URL.createObjectURL(document.querySelector('input').files[0])
    const marks=[]
    let timer
    try{
      const ended=new Promise((resolve,reject)=>{
        v.onended=()=>resolve()
        v.onerror=()=>reject(Error('视频不能解码'))
        timer=setTimeout(()=>reject(Error('播放超时')),37000)
      })
      v.src=url
      v.muted=true
      const callback=(_,x)=>{marks.push(x.mediaTime);if(!v.ended)v.requestVideoFrameCallback(callback)}
      v.requestVideoFrameCallback(callback)
      await v.play()
      await ended
      const q=v.getVideoPlaybackQuality()
      return {width:v.videoWidth,height:v.videoHeight,seconds:v.duration,ended:v.ended,
        playbackRate:v.playbackRate,presentedSamples:marks.length,first:marks[0],last:marks.at(-1),
        decoded:q.totalVideoFrames,dropped:q.droppedVideoFrames,screen:[v.clientWidth,v.clientHeight]}
    }finally{clearTimeout(timer);URL.revokeObjectURL(url)}
  })
  assert.deepEqual([watch.ended,watch.width,watch.height,watch.seconds,watch.playbackRate],[true,1080,1920,duration,1])
  assert.ok(watch.first<.25&&watch.last>duration-.25)
  console.log('Edge',watch)
  const report={screen:size,deviceTest:false,offline:true,externalRequests:0,browser:browser.version(),results,videoSha256:digest(film),watch}
  if(process.argv.includes('--save'))writeFileSync(new URL('./return.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
  console.log('PASS',results.length,'original links and exact takeover states')
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(dir,'return-')))
  rmSync(temp,{recursive:true,force:true,maxRetries:3})
}
