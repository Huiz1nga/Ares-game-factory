import {createPilot} from '../../../play/pilot-stack.mjs';
const stage=document.querySelector('canvas'),ctx=stage.getContext('2d',{willReadFrequently:true});
ctx.imageSmoothingEnabled=false;
const moves=[{idle:true},{speed:1,forward:1},{speed:.95,strafe:-1,forward:0},{guard:1},{dash:.97,speed:1,forward:1},{charge:.91,volley:.92},{hurt:.69,recoil:.71},{dead:true}];
function motion(i){
  const a=(i%64)*Math.PI/32;
  return {time:i/60,dx:Math.sin(a),dz:-Math.cos(a),...moves[Math.floor(i/64)]};
}
function exposure(i){
  const a=i<8?i*Math.PI/4:[-.3,2.63,-.23,2.6,.33,2.7,1.65,0,2.1,2.75][i-8];
  const pattern=[4,5,5,3,3,2,1,6,1,7];
  return {time:.35+i*.076,dx:Math.sin(a),dz:-Math.cos(a),...moves[i<8?0:pattern[i-8]]};
}
function sheet(rival,lite){
  const actor=createPilot({rival,lite});
  ctx.fillStyle='#456c58';ctx.fillRect(0,0,640,360);
  for(let i=0;i<18;i++){
    const x=i%6*106+3,y=Math.floor(i/6)*120;
    ctx.fillStyle=(i+(i/6|0))%2?'#5c8e63':'#689765';ctx.fillRect(x,y,106,120);
    actor.draw(ctx,x+53,y+94,1,exposure(i));
  }
}
async function digest(data){
 const buffer=await crypto.subtle.digest('SHA-256',data);
 return [...new Uint8Array(buffer)].map(a=>a.toString(16).padStart(2,'0')).join('');
}
async function verify(rival,lite){
 const now=performance.now(),actor=createPilot({rival,lite}),build=performance.now()-now;
 const c=document.createElement('canvas');c.width=c.height=166;
 const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
 const hashes=[],pins=[],settled=[],fresh=[],sizes=[];let clipped=0,floating=0,invalid=0;
 for(let i=0;i<512;i++){
   const pose=motion(i);g.clearRect(0,0,166,166);
   const t=performance.now(),anchors=actor.draw(g,83,112,1,pose);fresh.push(performance.now()-t);pins.push(anchors);
   for(const a of [anchors.left,anchors.right,anchors.core,...anchors.jets])if(!Number.isFinite(a.x+a.y))invalid++;
   const d=g.getImageData(0,0,166,166).data;
   hashes.push(await digest(d));
   if(rival){
    let x=166,y=166,u=0,v=0;
    for(let k=3;k<d.length;k+=4)if(d[k]){const a=(k>>2)%166,b=(k/4/166)|0;x=Math.min(x,a);y=Math.min(y,b);u=Math.max(u,a);v=Math.max(v,b);}
    if(x<=12||u>=154||y<=7||v>=148)clipped++;
    if(i<64)sizes.push([u-x+1,v-y+1]);
    let islands=0;
    for(let j=0;j<166*166;j++)if(d[j*4+3]){
      islands++;
      const queue=[j];d[j*4+3]=0;
      for(let k=0;k<queue.length;k++){
       const at=queue[k];
       for(const z of [-167,-166,-165,-1,1,165,166,167]){
         const dest=at+z;
         if(d[dest*4+3]){queue.push(dest);d[dest*4+3]=0;}
       }
      }
    }
    if(islands>1)floating++;
   }
 }
 for(let i=0;i<512;i++){
   const pose=motion(i),start=performance.now();actor.draw(ctx,320,210,1,pose);settled.push(performance.now()-start);
 }
 const stat=a=>{a.sort((x,y)=>x-y);return {p50:a[256],p95:a[486],mean:a.reduce((r,j)=>r+j,0)/a.length,max:a.at(-1)};};
 return {rival,lite,build,frames:hashes.length,pixels:await digest(new TextEncoder().encode(hashes.join(''))),sockets:await digest(new TextEncoder().encode(JSON.stringify(pins))),clipped,floating,invalid,sizes:sizes.filter((_,i)=>i%8===0),firstPass:stat(fresh),warm:stat(settled)};
}
async function compare(lite=false){
 sheet(false,lite);
 const bytes=ctx.getImageData(0,0,640,360).data;
 const img=new Image();img.src=lite?'./pilot-lite-before.png':'./pilot-before.png';await img.decode();
 ctx.drawImage(img,0,0,640,360);
 const after=ctx.getImageData(0,0,640,360).data;
 let delta=0;for(let i=0;i<bytes.length;i+=4){if(bytes[i]!==after[i]||bytes[i+1]!==after[i+1]||bytes[i+2]!==after[i+2]||bytes[i+3]!==after[i+3])delta++;}
 return {delta,pixels:640*360};
}
window.qa={sheet,verify,compare};
sheet(false,false);
window.qa.pairTiming=lite=>{
 const a=createPilot({lite}),b=createPilot({lite,rival:true}),times=[];
 for(let i=0;i<1024;i++){
   const p=motion(i%512),r={...p,dx:-p.dx,dz:-p.dz};
   p.time=r.time=i/60;
   const start=performance.now();
   a.draw(ctx,204,235,1.1,p);b.draw(ctx,427,179,1.1,r);
   if(i>=512)times.push(performance.now()-start);
 }
 times.sort((a,b)=>a-b);
 return {lite,frames:times.length,scope:'Two animated actors only, local desktop Edge, 640 x 360 Canvas2D, after a 512-frame warm-up; no world, effects, AI or presentation.',p50:times[256],p95:times[486],max:times.at(-1),mean:times.reduce((v,t)=>v+t,0)/times.length};
};
