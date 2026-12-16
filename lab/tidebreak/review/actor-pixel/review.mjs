import {createPilot} from '../../play/pilot-stack.mjs';
const c=document.querySelector('canvas'),ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
const params=new URLSearchParams(location.search);
let t=performance.now();
const pilot=createPilot({lite:params.has('lite')});
const build=performance.now()-t;
function clean(){
  ctx.fillStyle='#588262';ctx.fillRect(0,0,640,360);
  for(let i=0;i<18;i++){
    const x=i%6*106+3,y=Math.floor(i/6)*120;
    ctx.fillStyle=(i+(i/6|0))%2?'#5c8e63':'#689765';ctx.fillRect(x,y,106,120);
  }
}
function pose(i,time) {
 const a=i<8?(i%8)*Math.PI/4:[0,Math.PI*.25,Math.PI*.75,Math.PI,Math.PI*.25,-.3,.28,-.65,Math.PI,Math.PI*.95][i-8];
 const scenes=[{dash:1},{guard:1},{charge:1,volley:1},{guard:1},{speed:1,forward:1},{charge:1,volley:1},{dash:1},{speed:1,strafe:1,forward:0},{charge:1},{dead:true}];
 return {time,dx:Math.sin(a),dz:-Math.cos(a),idle:i<8,...scenes[i-8]};
}
function sheet(t=0){
 clean();
 for(let i=0;i<18;i++)pilot.draw(ctx,56+i%6*106,92+Math.floor(i/6)*120,1,pose(i,t+i*.042));
}
function close(){
 ctx.fillStyle='#527958';ctx.fillRect(0,0,640,360);
 for(let i=0;i<6;i++)pilot.draw(ctx,110+i%3*210,143+Math.floor(i/3)*180,2,pose([0,3,4,1,13,11][i],.6+i*.11));
}
function report(){
 const surface=document.createElement('canvas'),p=surface.getContext('2d',{willReadFrequently:true});surface.width=160;surface.height=160;
 const dims=[];
 for(let i=0;i<8;i++){
   p.clearRect(0,0,160,160);const links=pilot.draw(p,80,110,1,pose(i,0));let x=160,y=160,u=0,v=0;
   const data=p.getImageData(0,0,160,160).data;let area=0;
   for(let k=0;k<data.length;k+=4){if(data[k+3]){const a=(k/4)%160,b=(k/4/160)|0;x=Math.min(x,a);y=Math.min(y,b);u=Math.max(u,a);v=Math.max(v,b);area++;}}
   dims.push([u-x+1,v-y+1,area]);
 }
 const times=[];
 for(let i=0;i<320;i++){
   const a=i*(2*Math.PI/64),s=performance.now();
   pilot.draw(ctx,80,110,1,{time:1+i/60,dx:Math.sin(a),dz:-Math.cos(a),speed:1,forward:1});
   times.push(performance.now()-s);
 }
 const cold=times.slice(0,64),warm=times.slice(64);
 const sample=arr=>{const mean=arr.reduce((a,b)=>a+b,0)/arr.length;arr.sort((a,b)=>a-b);return {mean,p50:arr[arr.length>>1],p95:arr[Math.floor(arr.length*.95)],max:arr.at(-1)};};
 return {build,dims,cold:sample(cold),warm:sample(warm)};
}
window.show=sheet;window.closeup=close;window.report=report;
sheet(.2);window.ready=true;
if(params.has('play')){const frame=t=>{sheet(t/1000);requestAnimationFrame(frame)};requestAnimationFrame(frame)}
window.gait=()=>{
 clean();
 const performer=createPilot();let t=0;
 for(let i=0;i<18;i++){
   const a=i<6?-.12:i<12?2.31:1.23;
   performer.draw(ctx,56+i%6*106,92+Math.floor(i/6)*120,1,{time:t,dx:Math.sin(a),dz:-Math.cos(a),forward:1,speed:1});
   t+=.0753;
 }
};
window.audit=()=>{
 const surface=document.createElement('canvas');
 surface.width=surface.height=164;
 const q=surface.getContext('2d',{willReadFrequently:true});q.imageSmoothingEnabled=false;
 const mode=params.has('lite'),r=createPilot({lite:mode});
 const modes=[{idle:true},{speed:1,forward:1},{speed:1,forward:0,strafe:-1},{guard:1},{dash:1},{charge:.96,volley:1},{dead:true}];
 let outside=0,bad=0,frozen=0,frame=0,previous;
 const bounds=[],holeCounts=[];
 for(const action of modes){
  const B=[200,0,200,0];let largeIsland=0;
  for(let i=0;i<64;i++){
   const a=i*Math.PI/32;
   q.clearRect(0,0,164,164);
   const pix=r.draw(q,82,108,1,{...action,time:frame/60,dx:Math.sin(a),dz:-Math.cos(a)});
   if(previous&&previous.left===pix.left)frozen++;previous=pix;
   for(const point of [pix.left,pix.right,pix.core,...pix.jets]){
     if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<0||point.y<0||point.x>=164||point.y>=164)bad++;
   }
   const d=q.getImageData(0,0,164,164).data;
   let x0=164,y0=164,x1=0,y1=0,alpha=0,start=-1;
   for(let u=3;u<d.length;u+=4)if(d[u]){
     const x=(u>>2)%164,y=Math.floor((u>>2)/164);
     x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);alpha++;start=u>>2;
   }
   const w=x1-x0+1,h=y1-y0+1;
   B[0]=Math.min(B[0],w);B[1]=Math.max(B[1],w);B[2]=Math.min(B[2],h);B[3]=Math.max(B[3],h);
   if(x0<=11||x1>=152||y0<=3||y1>=144)outside++;
   const group=[];let filled=0;
   for(let j=0;j<164*164;j++)if(d[j*4+3]){
     const queue=[j];d[j*4+3]=0;
     for(let k=0;k<queue.length;k++){
       for(const z of [-165,-164,-163,-1,1,163,164,165]){
         const dest=queue[k]+z;
         if(d[dest*4+3]){queue.push(dest);d[dest*4+3]=0;}
       }
     }
     group.push(queue.length);
   }
   group.sort((a,b)=>b-a);largeIsland=Math.max(largeIsland,group[1]||0);frame++;
  }
  bounds.push({action,range:B,largestDetachedPixelGroup:largeIsland});
 }
 if(outside||bad||frozen)throw Error(JSON.stringify({outside,bad,frozen}));
 return {mode:mode?'lite':'full',frame,clipped:outside,invalidSockets:bad,reusedSocketCoordinates:frozen,bounds};
};
