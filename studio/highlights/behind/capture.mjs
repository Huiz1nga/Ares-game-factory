// 从放映室的实际链接载入工作台。每次只运行一个播放器，采集 #player 原画布。
import {chapters,at,frames,outro} from './timeline.mjs'

const post=async(path,body,headers={})=>{
  // Chromium 偶尔回收长时采集中的 keep-alive 连接，重送同一份帧数据。
  for(let attempt=0;attempt<3;attempt++){
    try{
      const r=await fetch('/'+path,{method:'POST',headers:{'x-cut':location.pathname.slice(1),...headers},body})
      if(!r.ok)throw Error('写入失败 '+path)
      await r.arrayBuffer()
      return
    }catch(e){
      if(attempt===2||!(e instanceof TypeError))throw Error(path+' '+(headers['x-frame']||'')+' '+e)
      await new Promise(r=>setTimeout(r,300))
    }
  }
}
const check=(test,note)=>{if(!test)throw Error(note)}
const log=s=>post('log',s)
async function wait(predicate,why){
  for(let k=0;k<600;k++){
    if(predicate())return
    await new Promise(r=>setTimeout(r,25))
  }
  throw Error('等待超时 '+why)
}
const hash=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('')
const png=c=>new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('空画面')),'image/png'))
async function open(path){
  const page=document.createElement('iframe')
  page.width=430;page.height=890
  page.src=path
  document.body.append(page)
  await wait(()=>page.contentWindow.location.pathname===new URL(path,location.href).pathname&&page.contentDocument?.readyState!=='loading','打开 '+path)
  return page
}
async function gallery(c){
  const page=await open(c.theatre),d=page.contentDocument
  await wait(()=>d.querySelectorAll('.create').length===2,'放映室')
  const links=[...d.querySelectorAll('.create')].map(a=>{
    check(a.textContent.includes('用这版创作')&&a.offsetWidth>0,'创作按钮')
    return a.getAttribute('href')
  })
  check(links.join()===c.links.join(),'放映室链接不符 '+links)
  const nav=d.querySelector('nav button[aria-pressed=true]').textContent
  page.remove()
  return {nav,links}
}
async function take(job,i,path){
  const lane=job.lanes[i],slug=job.id+'-'+(i?'b':'a')
  await log('载入 '+path)
  const page=await open(path),w=page.contentWindow,d=w.document,$=s=>d.querySelector(s)
  const ready=()=>wait(()=>$('#player .zcplay[data-state=ready]')&&$('#route:enabled')&&$('#json:enabled'),'可玩 '+path+' '+$('#notice')?.textContent)
  await ready()
  check($('#sample-panel:not([hidden])')&&w.history.state?.zaochangSample,'不是独立样例')
  const {readRecipe}=await import('/studio/forge/all.mjs')
  const current=()=>{
    const store=JSON.parse(w.sessionStorage.getItem('zaochang.studio.v1.'+w.history.state.zaochangSample))
    return store.entries[store.cursor]
  }
  const start=current(),applied=readRecipe(start).config
  const original=await hash(await png($('#player canvas')))
  $('#route').click()
  await ready()
  const edit=current(),changed=readRecipe(edit).config,afterEdit=await hash(await png($('#player canvas')))
  check($('#undo:enabled')&&$('#undo').offsetWidth,'无法撤销')
  $('#undo').click()
  await ready()
  const undo=current(),canvas=$('#player canvas')
  check(w.localStorage.getItem('zaochang.studio.v1.forge')===null,'样例写入主草稿')
  check(canvas.width===960&&canvas.height===540,'画面尺寸变更')
  const keyCodes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  const masks=job.runs.flatMap(([m,n])=>Array(n).fill(m))
  const archive=[],hashes=[],scores=[],luma=new Uint8Array(job.frames*160*90)
  const ctx=canvas.getContext('2d')
  let last=0,score=0,token=0,t=0
  const queue=new Map()
  // 提供严格的 60 Hz 墙钟。原键盘监听、冷却、节奏、计分、绘制均由工作台执行。
  w.requestAnimationFrame=fn=>{queue.set(++token,fn);return token}
  w.cancelAnimationFrame=k=>queue.delete(k)
  Object.defineProperty(w.performance,'now',{value:()=>t})
  $('#player [data-start]').click()
  for(let step=0;step<=masks.length;step++){
    if(step){
      const m=masks[step-1]
      keyCodes.forEach((code,bit)=>{
        if((m^last)&1<<bit)w.dispatchEvent(new w.KeyboardEvent(m&1<<bit?'keydown':'keyup',{bubbles:true,cancelable:true,code}))
      })
      last=m
      t=step*1000/60
      const batch=[...queue.values()]
      queue.clear()
      for(const fn of batch)fn(t)
      check($('#player .zcplay').dataset.state==='playing','意外暂停 '+step)
      const value=Number($('#player [data-score]').textContent.split('/')[0])
      if(value!==score){scores.push([step,value]);score=value}
    }
    if(step%2)continue
    const f=step/2,blob=await png(canvas)
    archive.push(blob)
    hashes.push(await hash(blob))
    if(!f)check(hashes[0]===original,'撤销未还原首帧')
    const data=ctx.getImageData(0,0,960,540).data
    for(let y=0,k=f*14400;y<540;y+=6)for(let x=0;x<960;x+=6){
      let sum=0
      for(let yy=y;yy<y+6;yy++)for(let p=(yy*960+x)*4,end=p+24;p<end;p+=4)sum+=54*data[p]+183*data[p+1]+19*data[p+2]
      luma[k++]=Math.round(sum/(36*256))
    }
    if([0,job.frames-1,...lane.checkpoints.map(p=>Math.ceil(p.step/2))].includes(f))
      await post(slug+'-'+f+'.png',blob)
  }
  await post(slug+'-luma.bin',luma)
  page.remove()
  return {archive,evidence:{start,applied,edit,changed,undo,original,afterEdit,scores,hashes}}
}
async function main(){
  const {jobs,mode}=await (await fetch('/job')).json()
  const ui=[]
  for(const [j,c] of chapters.entries()){
    const meta=await gallery(c),job=jobs[j],archive=[]
    const row={id:c.id,...meta,ui:[]}
    for(const [i,path] of meta.links.entries()){
      const {evidence,archive:run}=await take(job,i,path)
      row.ui.push(evidence);archive.push(run)
      await log(path+' 得分变化 '+JSON.stringify(evidence.scores))
    }
    ui.push(row)
    if(['--film','--preview'].includes(mode)){
      const {paint}=await import('./paint.mjs')
      const masks=job.runs.flatMap(([m,n])=>Array(n).fill(m))
      const dest=document.createElement('canvas')
      dest.width=1080;dest.height=1920
      const g=dest.getContext('2d',{alpha:false,willReadFrequently:true})
      let last=-1,images=[]
      for(let f=c.start;f<(j===chapters.length-1?frames:c.end);f++){
        if(mode==='--preview'&&![0,40,145,195,240,304,346,420,450,541,590,661].includes(f))continue
        const info=at(f),src=info.outro?outro.source:info.source
        if(last!==src){
          for(const b of images)b.close()
          images=[]
          for(const run of archive)images.push(await createImageBitmap(run[src]))
          last=src
        }
        const score=row.ui.map(s=>s.scores.filter(([k])=>k<=2*src).at(-1)?.[1]??0)
        paint(g,f,images,score,masks[Math.max(0,src*2-1)])
        if(mode==='--film'){
          // 输出直接送入编码器，不让浏览器长时间持有数百个超大 Blob。
          const jpeg=dest.toDataURL('image/jpeg',.982)
          const bytes=Uint8Array.fromBase64(jpeg.slice(jpeg.indexOf(',')+1))
          await post('frame',bytes,{'x-frame':String(f)})
          if(f%120===0)await log('编码 '+f+' / '+frames)
        }else await post('proof-'+f+'.jpg',await new Promise(r=>dest.toBlob(r,'image/jpeg',.91)))
      }
      for(const b of images)b.close()
    }
    archive.length=0
  }
  await post('done',JSON.stringify(ui))
}
main().catch(e=>post('fail',String(e)+'\n'+e.stack))
