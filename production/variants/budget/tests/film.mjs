// 逐段重放离线页中两套真实按键。每帧走两步，60 Hz 逻辑以 30 fps 输出，不改速度。
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile,access} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {browser} from './host.mjs'
const file=p=>new URL('../evidence/'+p,import.meta.url)
const data=JSON.parse(await readFile(file('tapes.json'),'utf8'))
const movie=file('budget.mp4')
const manifest=file('film.json')
const hash=async path=>createHash('sha256').update(await readFile(path)).digest('hex')
const plan={fps:30,hz:60,width:1280,height:640,frames:0,chapters:[],page:await hash(file('play.html')),keys:await hash(file('tapes.json'))}
for(const [name,row] of Object.entries(data)){
  const ticks=Math.max(row.original.tick,row.save.tick)
  const frames=Math.ceil(ticks/2)+1
  plan.chapters.push({name,first:plan.frames,frames,ticks,hold:60})
  plan.frames+=frames+60
}
function prepare(){
  const $=id=>document.getElementById(id)
  document.querySelector('[data-view=replay]').click()
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=640
  const ctx=canvas.getContext('2d')
  const text=(x,y,value,size,col,align='left')=>{
    ctx.textAlign=align;ctx.fillStyle=col;ctx.font='700 '+size+'px "Microsoft YaHei",sans-serif'
    ctx.fillText(value,x,y)
  }
  window.renderMovie=(frame)=>{
    $('range').value=frame
    $('range').dispatchEvent(new Event('input'))
    ctx.fillStyle='#071b26';ctx.fillRect(0,0,1280,640)
    text(20,47,$('name').textContent+'   /   '+$('limit').textContent,32,'#ffdb91')
    text(1256,45,$('time').textContent,22,'#d3e4ed','right')
    text(22,86,$('price').textContent,21,'#eaf4fa')
    for(const i of [0,1]){
      const x=20+i*628
      text(x,136,i?'省预算走法':'普通走法',26,i?'#85f5c1':'#ffffee')
      text(x+608,136,$('stats'+i).textContent,21,'#bfdad9','right')
      ctx.drawImage($('screen'+i),x,154,612,344)
      const label=$('ledger'+i)
      text(x,540,label.textContent,25,label.dataset.state==='over'?'#ff9995':'#91efd0')
      text(x+608,540,$('cost'+i).textContent,20,'#f9e8ca','right')
    }
    ctx.fillStyle='#153445';ctx.fillRect(18,565,1244,59)
    text(30,601,$('tip').textContent,22,'#aceed9')
    return canvas.toDataURL('image/jpeg',.92).split(',')[1]
  }
}
if(process.argv.includes('--record')){
  for(const f of [movie,manifest])await assert.rejects(access(f),{code:'ENOENT'})
  await browser(async({call,js})=>{
    await call('Page.navigate',{url:file('play.html').href})
    for(let i=0;i<40&&!await js('!!document.querySelector("[data-start]")');i++)await new Promise(r=>setTimeout(r,75))
    await js('('+prepare.toString()+')()')
    const child=spawn('ffmpeg',['-hide_banner','-v','error','-nostdin','-n','-threads','1','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0',
      '-an','-vf','scale=in_range=full:out_range=tv,format=yuv420p','-filter_threads','1','-c:v','libx264','-crf','20','-preset','fast','-threads','2','-movflags','+faststart',fileURLToPath(movie)],
      {windowsHide:true,stdio:['pipe','ignore','inherit']})
    const exit=once(child,'exit')
    async function push(image){
      if(!child.stdin.write(image))await once(child.stdin,'drain')
    }
    try{
      for(const chapter of plan.chapters){
        await js('document.querySelector("[data-engine='+chapter.name+']").click()')
        let frame
        for(let i=0;i<chapter.frames;i++){
          frame=Buffer.from(await js('renderMovie('+Math.min(chapter.ticks,2*i)+')'),'base64')
          await push(frame)
        }
        for(let i=0;i<chapter.hold;i++)await push(frame)
        console.log(chapter.name,chapter.frames,'+',chapter.hold)
      }
    }finally{child.stdin.end()}
    assert.equal((await exit)[0],0)
  })
  plan.sha256=await hash(movie)
  await writeFile(manifest,JSON.stringify(plan,null,2)+'\n',{flag:'wx'})
}else{
  plan.sha256=await hash(movie)
  assert.deepEqual(JSON.parse(await readFile(manifest,'utf8')),plan)
}
console.log(plan.frames,'frames',plan.sha256)
