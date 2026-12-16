import {createGrove} from '../../play/grove.mjs';
const args=new URL(location).searchParams, lite=args.has('lite');
const canv=document.querySelector('canvas'),ctx=canv.getContext('2d');
const size=(w,h,s=1)=>{canv.width=w;canv.height=h;canv.style.width=w*s+'px';canv.style.height=h*s+'px';ctx.imageSmoothingEnabled=false;};
let seed=16881;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const samples=['pine','cherry','stone','shrub'];
const grove=createGrove({lite});
const blank=document.createElement('canvas');blank.width=160;blank.height=150;
const bare=blank.getContext('2d',{willReadFrequently:true});bare.imageSmoothingEnabled=false;
const bounds={};
const before=performance.now();
size(640,360);
for(let i=0;i<10;i++)for(const kind of samples)grove.draw(ctx,kind,i,i*55+37,129+samples.indexOf(kind)*69,1,4,.51);
const coldMs=performance.now()-before;
for(const name of samples){
  bounds[name]=[];
  for(let v=0;v<10;v++){
    bare.clearRect(0,0,160,150);grove.draw(bare,name,v,80,140,1,4,0);
    const data=bare.getImageData(0,0,160,150).data;
    let lo=160,hi=0,top=150,bottom=0,pixels=0;
    for(let k=0;k<data.length;k+=4)if(data[k+3]){
      const x=k/4%160,y=Math.floor(k/640);lo=Math.min(lo,x);hi=Math.max(hi,x);top=Math.min(top,y);bottom=Math.max(bottom,y);pixels++;
    }
    bounds[name].push([hi-lo+1,bottom-top+1,bottom-140,pixels]);
  }
}
const validationMs=performance.now()-before-coldMs;
function windTest(){
  const stamp=(kind,v,wind)=>{
    bare.clearRect(0,0,160,150);grove.draw(bare,kind,v,80,140,1,1.34,wind);
    return new Uint32Array(bare.getImageData(0,0,160,150).data.buffer);
  };
  const test={checked:0,fixedRoots:true,transparent:true,exactRepeats:true,windMovesFoliage:true,stoneStable:true};
  for(const kind of samples)for(let v=0;v<10;v++){
    const a=stamp(kind,v,1),b=stamp(kind,v,-1),repeat=stamp(kind,v+10,1);
    let changes=0;
    for(let k=0;k<a.length;k++){
      if(a[k]!==b[k]){changes++;if(k>=160*137)test.fixedRoots=false;}
      if(a[k]!==repeat[k])test.exactRepeats=false;
      if((k%160===0||k%160===159||k<160||k>=160*149)&&a[k])test.transparent=false;
    }
    if(kind==='stone'&&changes!==0)test.stoneStable=false;
    if(kind!=='stone'&&!changes)test.windMovesFoliage=false;
    test.checked++;
  }
  if(Object.values(test).some(v=>!v))throw new Error(JSON.stringify(test));
  return test;
}
const qa=windTest();
const meadow=document.createElement('canvas');meadow.width=640;meadow.height=360;
const grass=meadow.getContext('2d');
for(let y=0;y<360;y++){
  for(let x=0;x<640;x++){
    const n=.53+.13*Math.sin(x*.035+y*.01)+.11*Math.cos(y*.061-x*.027)+.08*Math.cos(y*.04+x*.044)+rand()*.18;
    grass.fillStyle='rgb('+Math.floor(12+72*n)+' '+Math.floor(63+121*n)+' '+Math.floor(48+34*n)+')';grass.fillRect(x,y,1,1);
  }
}
for(let i=0;i<23000;i++){
  const x=rand()*640,y=rand()*360;
  grass.fillStyle=['#fcff8d36','#30503745','#0e453650','#bdee712f'][i%4];grass.fillRect(x,y,1,1+rand()*3);
}
const trees=[];
for(let j=0;j<2;j++)for(let i=0;i<18;i++){
  const x=i*41-32+rand()*25;
  const kind=(i*3+j*7)%8<3?'cherry':'pine';
  trees.push([kind,(i*7+j*3)%10,x,34+rand()*28+j*50,.7+rand()*.38]);
}
for(const [kind,n,x,y,s] of [
  ['cherry',0,64,156,.86],['pine',2,116,157,.8],['pine',7,6,213,1.07],['shrub',3,141,148,1],['stone',0,154,136,.9],
  ['cherry',2,256,128,.81],['pine',5,360,119,.7],['stone',6,333,121,.7],['shrub',6,377,135,.72],['pine',3,497,161,1.19],
  ['cherry',7,552,172,1],['pine',6,617,163,1.17],['pine',3,604,234,1],['stone',4,473,187,.77],['shrub',1,565,221,1.2],
  ['pine',9,91,304,1.13],['cherry',3,19,338,1.17],['shrub',9,131,302,.86],['stone',7,157,310,.86],['stone',5,537,286,.91],
  ['pine',1,601,372,1],['cherry',4,518,363,.98],['pine',0,436,382,.86],['shrub',9,486,336,1],['stone',5,405,352,1],
])trees.push([kind,n,x,y,s]);
trees.sort((a,b)=>a[3]-b[3]);
function group(t){
  ctx.drawImage(meadow,0,0);
  for(const [kind,v,x,y,s] of trees){
    const r=(kind==='pine'?23:kind==='cherry'?30:12)*s;
    ctx.fillStyle='#0a3c339c';ctx.beginPath();ctx.ellipse(x+r*.28,y-r*.19,r,r*.44,-.16,0,Math.PI*2);ctx.fill();
  }
  for(const [kind,v,x,y,s] of trees)grove.draw(ctx,kind,v,x,y,s,t,Math.sin(t*1.1+x*.015)*.73);
}
window.shot=(mode,t=4)=>{
 if(mode==='catalog'){
  size(1190,368);ctx.fillStyle='#5d9958';ctx.fillRect(0,0,1190,368);
  for(let v=0;v<10;v++)for(let j=0;j<4;j++)grove.draw(ctx,samples[j],v,60+v*119,[132,242,298,342][j],1,t,.2);
 }else if(mode==='details'){
  size(450,222,3);ctx.fillStyle='#608b53';ctx.fillRect(0,0,450,222);
  for(let i=0;i<4;i++)grove.draw(ctx,'pine',i+2,45+i*83,118,1,t,.2);
  for(let i=0;i<4;i++)grove.draw(ctx,'cherry',i+2,54+i*112,215,1,t,.2);
  grove.draw(ctx,'stone',0,390,57,1,t,.2);grove.draw(ctx,'shrub',3,392,93,1,t,.2);
 }else if(mode==='native'){size(640,360);group(t);}
 else {size(640,360,2);group(t);}
 return {w:canv.clientWidth,h:canv.clientHeight};
};
window.metrics=()=>{
  size(640,360);const times=[],submit=[];
  for(let j=0;j<44;j++){
    const s=performance.now();
    for(const [kind,v,x,y,k] of trees)grove.draw(ctx,kind,v,x,y,k,j*.07,Math.sin(j*.12+x*.01));
    submit.push(performance.now()-s);ctx.getImageData(2,2,1,1);times.push(performance.now()-s);
  }
  times.sort((a,b)=>a-b);submit.sort((a,b)=>a-b);return {lite,coldMs,validationMs,qa,instances:trees.length,submitMedianMs:submit[22],submit95Ms:submit[41],readbackMedianMs:times[22],readback95Ms:times[41],bounds};
};
window.shot(args.get('view')||'scene');window.done=true;
if(!args.has('still')&&!args.has('view')){
  const animate=t=>{group(t*.001);requestAnimationFrame(animate)};requestAnimationFrame(animate);
}



