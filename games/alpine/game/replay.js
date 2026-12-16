import {direct} from './src/reel.js'
import {mix,clamp,terrain,smooth} from './src/course.js'
const {sin,cos,PI,max,min,abs}=Math
export function cinemaCamera(o){
 const {camera,x,y,d,s,portrait,cut,look,reduced}=o
 const {phase:p,shot}=cut,k=smooth(p),side=s.x>1?-1:1
 const a=shot.view,car=s.gear==='bike'
 let angle=.1,r=3.74,raise=1.75,point=.86,bias=0,tilt=0
 switch(a){
  case 'carve':
    angle=cut.side*(.84+.49*k);r=3.19+.55*(1-k);raise=1.52+.74*(1-p)
    point=.75;bias=.39;tilt=.114*cut.side;break
  case 'spin':
    // Pull above a board flip, presenting the painted underside over snow.
    // Keep the orbit continuous and leave the landing in view on exit.
    {
      const span=sin(PI*p),deck=s.gear==='board',top=deck?span**2:0
      angle=cut.side*(.61+1.36*k)
      r=3.21+(car?.99:deck?-.56:.58)*span
      raise=1.61-1.49*span+.48*k+top*4.75
      point=.88;tilt=cut.side*(deck?.148:.09)*span;bias=.29
    }break
  case 'start':
    angle=cut.side*(.53-.47*k);r=4.3+1.82*k;raise=2.25+2.47*k;bias=.86;break
  case 'wing':
    angle=cut.side*(.14+.69*sin(PI*k));r=5.71-1.82*k;raise=3.26-1.44*k
    tilt=-.19*s.load;bias=.36;break
  case 'land':
    angle=-cut.side*(1.32-.74*k);r=5-.9*k;raise=2.39-.88*k;bias=.34;tilt=-.029;break
  case 'finish':
    angle=cut.side*(.185+.31*k);r=4.36+2.45*k;raise=2.73+1.24*k;point=1.28;bias=.52;break
 }
 if(car&&!s.wing){r+=.72;point+=.045;raise+=.085}
 if(reduced){angle*=.31;tilt=0}
 if(portrait){r+=.99;angle*=.69;bias*=.46}
 const posX=x+r*sin(angle),posD=d-r*cos(angle)
 const safe=max(y+raise,terrain(posX,posD)+.61)
 camera.position.set(posX,safe,-posD)
 camera.fov=portrait?63.8:45.4+4*sin(p*PI)+(s.wing?5.7:0)
 camera.lookAt(look.set(x,y+point,-d-bias));camera.rotateZ(tilt)
}
function supports(){
 if(window.ALPINE_EMBED&&parent!==window&&!window.ALPINE_ALLOW_DOWNLOADS)return ''
 if(typeof MediaRecorder==='undefined'||!HTMLCanvasElement.prototype.captureStream)return ''
 return ['video/mp4;codecs=avc1.420028,mp4a.40.2','video/mp4;codecs=avc1.420028','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(type=>MediaRecorder.isTypeSupported(type))||''
}
function record(canvas,source,type,ready,problem){
 const stream=canvas.captureStream(30),sink=source.copy()
 if(sink?.track)stream.addTrack(sink.track)
 let recorder
 try{
   recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:canvas.width>1600?12500000:8550000,audioBitsPerSecond:128000})
 }catch(e){sink?.close();stream.getTracks().forEach(t=>t.stop());throw e}
 const chunks=[]
 let ignore=false,stopped=false
 const cleanup=()=>{sink?.close();stream.getTracks().forEach(t=>t.stop())}
 recorder.ondataavailable=e=>{if(!ignore&&e.data.size)chunks.push(e.data)}
 recorder.onerror=()=>{if(!ignore)problem();ignore=true;cleanup()}
 recorder.onstop=()=>{
  cleanup()
  if(ignore)return
  if(chunks.length)ready(new Blob(chunks,{type:recorder.mimeType||type}))
  else problem()
 }
 try{recorder.start(1000)}catch(e){cleanup();throw e}
 return {stop(skip=false){
   ignore||=skip
   if(!stopped&&recorder.state!=='inactive'){stopped=true;recorder.stop()}
 }}
}
export function createReel({on,render,exit,sound,notify}){
 const el=id=>document.getElementById(id)
 const type=supports(),canvas=el('world')
 let edit=null,capture=null,h=0,prior=-1,cut=-1,side=0,ended=false,recording=false,stamp=0
 function clearFile(){
   const a=el('save')
   if(a.href.startsWith('blob:'))URL.revokeObjectURL(a.href)
   a.removeAttribute('href');a.hidden=true
 }
 let shown=null,displayed=0
 function stop(){
   shown=null;displayed=0
   stamp++;capture?.stop(true);capture=null;clearFile()
   sound.play(false);edit=null;recording=false
   el('cinema').hidden=true
 }
 function rewind(){
   ended=false;h=0;prior=cut=-1
   displayed=0;el('again').hidden=true
   el('movieMeter').style.width='0%'
   sound.init();sound.play(true)
 }
 function open(s){
   const timeline=direct(s)
   stop();edit=timeline;rewind();el('cinema').hidden=false
   el('rec').hidden=!type;el('rec').disabled=false
   el('rec').textContent='录制高光'
   el('movieName').textContent=s.c.name
   el('movieCaption').textContent='本局回放'
 }
 function collect(){
   if(!edit||recording||!type)return
   clearFile()
   rewind();recording=true
   const id=stamp
   el('rec').disabled=true;el('rec').textContent='正在录制'
   const problem=()=>{
    if(id!==stamp)return
    recording=false;el('rec').hidden=true
    notify('浏览器没有完成录制，可继续回看本局',3)
   }
   try{
    capture=record(canvas,sound,type,blob=>{
      if(id!==stamp)return
      recording=false
      const ext=/mp4/.test(blob.type)?'mp4':'webm'
      const a=el('save')
      a.href=URL.createObjectURL(blob);a.download='燃雪山脊-'+el('movieName').textContent+'-'+Date.now()+'.'+ext
      a.textContent='保存 '+ext.toUpperCase();a.hidden=false
      el('rec').hidden=true
    },problem)
   }catch{problem()}
 }
 function frame(dt){
   if(!edit||ended)return
   const take=edit.at(h)
   if(cut!==take.part){
     cut=take.part
     const mid=edit.at(Math.min(edit.duration,h+take.shot.duration*.51)).s
     side=mid.x>0?-1:1
     el('movieCaption').textContent=('0'+(cut+1))+'  /  '+take.shot.label
   }
   if(prior!==take.index){
    for(const e of take.s.events)sound.event(e,take.s)
    sound.update(take.s);prior=take.index
   }
   displayed=take.index+1;shown=take.s
   render(take.s,dt,'reel',{...take,side})
   el('movieMeter').style.width=100*clamp(h/edit.duration)+'%'
   if(h>=edit.duration){
     ended=true;el('again').hidden=false;sound.play(false)
     if(recording){el('rec').textContent='正在封装';capture?.stop()}
     return
   }
   h=min(edit.duration,h+min(dt,.075))
 }
 on(el('rec'),'click',collect)
 on(el('again'),'click',()=>{if(!recording)rewind()})
 on(el('exitFilm'),'click',exit)
 return {frame,open,stop,tick:()=>displayed,shown:()=>shown,recording:()=>recording}
}
