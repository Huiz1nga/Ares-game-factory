// Kestrel-4 / 隼式回收机 — original indexed horizontal sprite stack.
// Local axes: +X starboard, +Z aft. Heights are in projected logical pixels.
// Parts are authored as consecutive XZ paint layers, not flat views of a mesh.
const {abs,cos,sin,round,floor,ceil,min,max,sqrt,PI}=Math;
const TAU=PI*2, Z=.70, RISE=.88, W=144, H=144, CX=72, CY=106, SIZE=W*H, INK=0xff1b1212;
const clamp=(n,a,b)=>max(a,min(b,n));
const ink=1,seal=2,frame=3,titan=4,ceramic=5,coral=6,brass=7,amber=8,pool=9,cyan=10,white=11,navy=12,ochre=13,pearl=14,red=15;
const palette=[
 '0e101a 10121a 11131b 15141c 15141c 15141c 15141c 15141c',
 '090d16 0e1019 111521 181d29 222535 303344 424657 61616b',
 '0f101b 151826 1b2230 242c3c 303949 404d58 53606b 707879',
 '161722 1f2130 2d3340 394451 4b5861 647077 879095 b0b3a6',
 '21202c 2e2f3d 3e4756 59646f 7a8990 a1abaa c8cabb f1e5c4',
 '332d37 524c51 726e6a 979387 bbb7a5 d9d5bb efe8ca fff7dc',
 '300f1b 531724 7d2526 a73828 cd4629 ea6234 ff8a48 ffc77c',
 '351f20 502e22 754329 9c5b2f c7803b dfa04a f6c568 ffe0a3',
 '6b2920 b14222 dc622a f18a2f ffb33e ffd661 fff08c fffcc2',
 '0a1221 0e1c30 102c44 11445a 156174 268798 56adb5 88d2cb',
 '044761 006883 008faa 09b7cb 29dce3 62f3f2 9dfffa e4fff8',
 '5a8797 7faeb6 a1d3cf badfda ceebe2 dcfff4 f0fff6 fffff2',
 '161523 1e202e 272b3b 323d4c 425669 586d7c 727f85 a2aba4',
 '302125 493433 644536 806044 9c784d bd9763 d3b47c e7d39c',
 '302c36 423f48 605d5f 777773 94988d b9b9a8 d4d4bc ece5c8',
 '24121d 361623 55202a 73242a 96322d b34031 d2623e f8904c'
];
const colours=new Uint32Array(128),hurtColours=new Uint32Array(128);
for(let i=0;i<palette.length;i++)palette[i].split(' ').forEach((s,j)=>{
  const rgb=parseInt(s,16),r=rgb>>16,g=rgb>>8&255,b=rgb&255;
  colours[i*8+j]=0xff000000|b<<16|g<<8|r;
  hurtColours[i*8+j]=0xff000000|min(255,round(b*.59+66))<<16|min(255,round(g*.59+69))<<8|min(255,r+130);
});

// A small authoring surface. A cell stores a material index, not pre-lit RGB.
// The working grid is cropped to a separate, tightly packed bitmap at each height.
function stack(name,mirror=1){
  const layers=[];
  function line(c,h,z,x0,x1){
    if(!Number.isInteger(h)||h<0||h>56)throw new Error(name+' invalid layer '+h);
    if(mirror<0){const t=x0;x0=-x1;x1=-t;}
    x0=ceil(x0);x1=floor(x1);z=round(z);if(x1<x0)return;
    let l=layers[h];if(!l)layers[h]=l={minX:99,maxX:-99,minZ:99,maxZ:-99,rows:[]};
    l.minX=min(l.minX,x0);l.maxX=max(l.maxX,x1);l.minZ=min(l.minZ,z);l.maxZ=max(l.maxZ,z);
    l.rows.push([z,x0,x1,c]);
  }
  function slab(c,a,b,x,z,rx,rz,cut=0){
    for(let h=a;h<=b;h++)for(let j=ceil(z-rz);j<=floor(z+rz);j++){
      const trim=max(0,abs(j-z)-rz+cut);
      line(c,h,j,x-rx+trim,x+rx-trim);
    }
  }
  // Stations are [height, x, z, half-width, half-depth, chamfer].
  function shell(c,...stations){
    for(let i=1;i<stations.length;i++){
      const lo=stations[i-1],hi=stations[i];
      for(let h=lo[0]+(i===1?0:1);h<=hi[0];h++){
        const q=(h-lo[0])/(hi[0]-lo[0]);
        const f=n=>lo[n]+(hi[n]-lo[n])*q;
        slab(Array.isArray(c)?c[i-1]:c,h,h,f(1),f(2),f(3),f(4),f(5));
      }
    }
  }
  function disk(c,a,b,x,z,r,rz=r){
    for(let h=a;h<=b;h++)for(let j=ceil(z-rz);j<=floor(z+rz);j++){
      const w=r*sqrt(max(0,1-((j-z)/rz)**2));
      line(c,h,j,x-w,x+w);
    }
  }
  function dial(c,x,h,z,r,d=0,side=false){
    for(let i=-r;i<=r;i++){
      const w=floor(sqrt(r*r-i*i)+.15);
      if(side)slab(c,h+i,h+i,x,z,d,w);
      else slab(c,h+i,h+i,x,z,w,d);
    }
  }
  function blade(c,a,b,poly,shiftX=0,shiftZ=0){
    for(let h=a;h<=b;h++){
      const q=(h-a)/max(1,b-a),offX=round(q*shiftX),offZ=round(q*shiftZ);
      const lo=min(...poly.map(p=>p[1])),hi=max(...poly.map(p=>p[1]));
      for(let z=lo;z<hi;z++){
        const hit=[];
        for(let i=0;i<poly.length;i++){
          const [u,v]=poly[i],[x,y]=poly[(i+1)%poly.length];
          if((v>z+.5)!==(y>z+.5))hit.push(u+(z+.5-v)*(x-u)/(y-v));
        }
        hit.sort((a,b)=>a-b);
        for(let i=0;i<hit.length;i+=2)line(c,h,z+offZ,hit[i]+offX,hit[i+1]+offX);
      }
    }
  }
  function finish(){
    const planes=[];
    for(let h=0;h<layers.length;h++){
      const r=layers[h];if(!r)continue;
      const {minX:x,maxX:u,minZ:z,maxZ:v}=r,w=u-x+1,d=v-z+1;
      const cells=new Uint8Array(w*d);
      for(const [j,a,b,m] of r.rows)cells.fill(m,(j-z)*w+a-x,(j-z)*w+b-x+1);
      planes[h]={x,z,u,v,w,d,h,cells};
    }
    const solid=(x,h,z)=>{
      const p=planes[h];
      return p&&x>=p.x&&z>=p.z&&x<=p.u&&z<=p.v&&p.cells[(z-p.z)*p.w+x-p.x]?1:0;
    };
    // Precompute small gradients through neighbouring painted planes. This gives
    // the bevels fixed light in world space, even when a limb turns on its own.
    for(const p of planes){
      if(!p)continue;
      const {h,cells}=p; const normals=p.normals=new Int8Array(cells.length*4);
      for(let z=p.z;z<=p.v;z++)for(let x=p.x;x<=p.u;x++){
        const i=(z-p.z)*p.w+x-p.x,m=cells[i];if(!m)continue;
        const nx=2*(solid(x-1,h,z)-solid(x+1,h,z))+solid(x-2,h,z)-solid(x+2,h,z);
        const ny=2*(solid(x,h-1,z)-solid(x,h+1,z))+solid(x,h-2,z)-solid(x,h+2,z);
        const nz=2*(solid(x,h,z-1)-solid(x,h,z+1))+solid(x,h,z-2)-solid(x,h,z+2);
        const r=26/(sqrt(nx*nx+ny*ny+nz*nz)||1);
        normals[i*4]=round(nx*r);normals[i*4+1]=round(ny*r);normals[i*4+2]=round(nz*r);
        const seed=Math.imul(x+31,1038839)^Math.imul(z+46,974351)^Math.imul(h+93,124781);
        const wear=((seed^(seed>>>6))>>>0)%97;
        const nick=m===ceramic||m===pearl||m===coral;
        normals[i*4+3]=(wear<4?-1:wear>94?1:0)+(nick&&wear===16?-2:0);
      }
    }
    return {name,planes:planes.filter(Boolean),turns:new Map()};
  }
  return {slab,shell,disk,dial,blade,finish};
}

function bake(part,angle,steps,incline=0){
  const id=((round(angle*steps/TAU)%steps)+steps)%steps;
  const key=id*(64/steps)+64*incline;
  const hit=part.turns.get(key);if(hit)return hit;
  const a=id*TAU/steps,c=cos(a),s=sin(a),tilt=incline*.06;
  const spotX=-.54*c-.44*s,spotZ=.54*s-.44*c;
  const base=stampWork;
  let x0=99,x1=-99,y0=99,y1=-99;
  for(const l of part.planes){
    const {x,z,u,v,w,h,cells,normals}=l;
    const ax=(x+u)*.5,az=(z+v)*.5,ex=(u-x+1)*.5,ez=(v-z+1)*.5;
    const px=ax*c-az*s,py=(ax*s+az*c)*Z-h*RISE+ax*tilt;
    const rx=abs(c)*ex+abs(s)*ez,ry=abs(s*Z+tilt)*ex+abs(c)*ez*Z;
    const xl=ceil(px-rx),xr=floor(px+rx),yt=ceil(py-ry),yb=floor(py+ry);
    x0=min(x0,xl);x1=max(x1,xr);y0=min(y0,yt);y1=max(y1,yb);
    for(let j=yt;j<=yb;j++){
      const row=j+h*RISE;
      let t=(j+66)*96+48+xl;
      for(let i=xl;i<=xr;i++,t++){
        const depth=(row-i*c*tilt)/(Z+s*tilt);
        const lx=round(i*c+depth*s),lz=round(depth*c-i*s);
        if(lx<x||lx>u||lz<z||lz>v)continue;
        const k=(lz-z)*w+lx-x,m=cells[k];if(!m)continue;
        const q=k*4,light=spotX*normals[q]+.77*normals[q+1]+spotZ*normals[q+2];
        let value=round(3.5+light*.116)+normals[q+3];
        if(m===cyan||m===white||m===amber)value=max(value,4);
        base[t]=((h+12-round(lx*tilt/RISE))<<8)|(m<<3)|clamp(value,1,7);
      }
    }
  }
  // Thin tips that land between texels must not shed isolated one-pixel sparks.
  const out=new Int16Array((x1-x0+1)*(y1-y0+1)*2);let used=0;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const at=(y+66)*96+x+48,val=base[at];if(!val)continue;
    if(!(base[at-1]||base[at+1]||base[at-96]||base[at+96]||
        base[at-97]||base[at-95]||base[at+95]||base[at+97]))continue;
    out[used++]=y*W+x;out[used++]=val;
  }
  base.fill(0,(y0+66)*96,(y1+67)*96);
  const sprite=out.slice(0,used);part.turns.set(key,sprite);return sprite;
}
// Extra rows below the hinge for the longer, down-canted Kite pinions.
const stampWork=new Uint16Array(96*112);

function buildModel(){
  const body={};
  {
    // Floating waist ring, lumbar blackout, split forward skirt plates.
    const {slab:b,shell:f,disk:d,finish}=stack('pelvis');
    f([frame,navy,seal],[0,0,0,8,5,2],[3,0,0,12,6,2],[7,0,0,12,7,3],[9,0,0,8,5,2]);
    d(titan,9,10,0,0,8,6);d(ink,11,12,0,0,7,5);
    for(const s of [-1,1]){
      f([navy,pearl],[0,s*10,0,3,5,1],[3,s*11,0,4,6,2],[8,s*10,0,3,5,1]);
      b(coral,6,7,s*12,0,1,5);b(titan,1,2,s*11,-5,2,1);
      b(seal,3,8,s*4,-6,3,2,1);b(pearl,4,7,s*4,-8,2,1,1);
      b(brass,4,4,s*4,-9,2,0);b(seal,4,6,s*6,7,2,1);b(amber,5,5,s*6,8,1,0);
    }
    b(ink,1,7,0,-7,1,1);b(titan,4,6,0,-8,1,1);
    body.waist=finish();
  }
  {
    const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('pressure hull');
    f([seal,frame,navy,frame],[0,0,0,8,6,2],[5,0,0,11,8,3],[12,0,-1,15,10,4],[18,0,0,15,9,3],[21,0,0,10,7,2]);
    for(const s of [-1,1]){
      // Alternating pale flanges and the inset radiator below the chest.
      b(ink,1,7,s*7,-5,2,3,1);
      for(let i=0;i<3;i++)b(titan,2+i*2,2+i*2,s*7,-8,2,1);
      f([frame,pearl,ceramic],[4,s*8,-5,3,3,2],[8,s*9,-6,5,4,2],[15,s*10,-6,5,5,2],[19,s*10,-5,4,4,2]);
      b(navy,10,12,s*10,-10,3,1,1);b(coral,13,15,s*10,-10,3,1,1);
      b(ink,16,18,s*11,-8,2,2,1);b(amber,17,17,s*11,-10,1,0);
      b(titan,8,16,s*15,0,2,3,1);b(ink,10,13,s*16,-1,2,3,1);
      b(seal,4,19,s*10,6,3,3,1);b(brass,5,15,s*10,9,1,0);
      for(let i=0;i<4;i++)b(titan,8+3*i,8+3*i,s*11,8,2,1);
      b(pearl,19,20,s*10,1,3,4,2);b(ink,20,20,s*9,1,1,2);b(titan,20,20,s*9,0,0,1);
    }
    // The sternum is inset between two pale cheek plates. Its bright cut-out is
    // deliberately a different shape from the circular power cell on the back.
    f([navy,seal,frame],[3,0,-7,3,2,1],[9,0,-9,6,3,2],[15,0,-9,6,4,2],[19,0,-6,5,3,1]);
    b(titan,8,16,0,-12,4,1,1);b(pool,9,15,0,-13,3,1,1);
    b(cyan,11,14,0,-14,2,0);b(white,12,13,-1,-14,1,0);
    b(coral,6,8,0,-11,2,0);b(amber,7,7,0,-12,1,0);
    p(ceramic,17,18,[[-7,-10],[-5,-13],[5,-13],[7,-10],[4,-8],[-4,-8]]);
    b(navy,18,18,0,-11,1,1);
    d(ink,20,21,0,-2,8,7);d(titan,22,22,0,-2,7,6);d(seal,23,24,0,-2,5,5);
    o(ink,0,12,8,9,2);o(frame,0,12,10,8,1);o(titan,0,12,11,7,1);
    o(ink,0,12,12,6,1);o(pool,0,12,13,5,1);o(cyan,0,12,14,4,0);
    o(navy,0,12,14,3,0);o(cyan,0,12,15,2);o(white,-1,13,15,1);
    for(const s of [-1,1]){b(coral,10,14,s*7,12,1,1);b(amber,12,12,s*7,13,0,0);}
    b(ink,20,20,0,10,3,2,1);b(amber,20,20,0,11,2,0);
    // Tilt the induction face towards the sky. Each concentric inlay is
    // painted into its own depth row, so it foreshortens behind the pylons.
    for(let k=-5;k<=5;k++){
      const z=round(15.7-k*.56);
      for(let x=-7;x<=7;x++){
        const r=sqrt(x*x+1.6*k*k);if(r>7.15)continue;
        const metal=r>6.4?ink:r>5.22?(k<.2?frame:titan):
          r>3.95?(abs(x)===3&&k<0?pool:cyan):
          r>2.35?seal:r>1.2?cyan:white;
        b(metal,12+k,12+k,x,z,0,1);
      }
    }
    body.hull=finish();
  }
  {
    const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('search helmet');
    f([seal,navy,frame],[0,0,0,4,5,2],[3,0,-1,6,7,2],[7,0,-1,7,7,3],[10,0,0,6,6,3]);
    f([pool,seal],[2,0,-6,4,2,1],[4,0,-7,6,3,2],[8,0,-6,6,3,2]);
    b(pool,4,6,0,-9,5,1,1);b(cyan,5,6,0,-10,4,1);b(white,6,6,-2,-11,2,0);
    b(white,5,5,-4,-9,0,0);b(ink,3,3,0,-9,3,1);
    b(titan,1,2,0,-8,2,1);b(seal,1,1,0,-9,1,0);
    f([frame,ceramic,pearl],[7,0,-1,7,8,3],[8,0,-1,7,8,3],[11,0,0,6,7,3],[12,0,0,4,5,2]);
    b(coral,8,12,0,-1,1,6);b(red,8,10,0,-8,1,1);b(amber,12,12,0,-4,1,1);
    b(frame,7,9,0,6,4,1);b(seal,7,8,0,7,3,1);b(cyan,7,8,0,8,2,1);b(white,8,8,-1,9,0,0);
    for(const s of [-1,1]){
      o(ink,s*6,5,0,3,1,true);o(titan,s*7,5,0,2,1,true);o(coral,s*8,5,0,1,0,true);
      b(seal,10,12,s*4,2,0,2);b(titan,11,11,s*4,3,0,0);
      b(navy,6,s===1?15:11,s*7,3,0,0);b(amber,s===1?15:11,s===1?15:11,s*7,3,0,0);
    }
    body.head=finish();
  }
  const sides=[];
  for(const s of [-1,1]){
    const m={side:s};sides.push(m);
    {
      const {slab:b,shell:f,disk:d,dial:o,finish}=stack('sole',s);
      f([ink,frame,navy],[0,0,-2,6,10,2],[1,0,-2,6,10,2],[3,0,-2,6,10,3],[5,0,0,5,6,2]);
      b(ink,0,3,0,-10,0,3);
      for(const j of [-1,1]){
        f([titan,pearl],[2,j*3,-7,2,4,1],[4,j*3,-7,2,4,1],[6,j*3,-5,2,3,1]);
        b(frame,4,4,j*3,-10,2,0);b(ochre,3,3,j*3,-11,1,0);
      }
      b(ink,1,4,0,6,4,2,1);b(titan,2,4,0,7,3,1);b(amber,3,3,0,8,2,0);
      d(seal,5,7,0,0,4);o(titan,5,5,0,2,0,true);
      m.foot=finish();
    }
    {
      const {slab:b,shell:f,disk:d,dial:o,finish}=stack('tibial brace',s);
      d(ink,0,15,0,0,4);d(titan,1,4,0,0,4);
      b(frame,2,16,0,3,4,3,2);b(ink,5,14,0,5,2,1);
      b(titan,4,13,2,5,0,1);b(titan,4,13,-2,5,0,1);
      f([frame,pearl,ceramic],[3,0,-1,4,4,1],[5,1,-1,5,5,2],[13,1,-1,6,6,2],[16,0,-1,4,5,2]);
      b(coral,9,11,1,-1,6,5,2);b(red,9,10,1,-6,4,1);
      b(seal,5,15,1,4,3,2,1);b(titan,7,7,1,6,2,0);b(titan,9,9,1,6,2,0);b(amber,12,12,1,6,2,0);
      o(ink,1,16,0,5,4,true);o(titan,5,16,0,4,1,true);o(navy,6,16,0,3,1,true);o(brass,7,16,0,1,0,true);
      f([navy,ceramic],[11,0,-5,3,2,1],[15,0,-6,5,3,1],[19,0,-5,3,2,1]);
      b(seal,15,16,0,-8,3,1);b(amber,16,16,0,-9,1,0);
      m.shin=finish();
    }
    {
      const {slab:b,shell:f,disk:d,finish}=stack('drive femur',s);
      d(seal,0,14,0,0,4,5);
      f([frame,navy,titan],[1,0,0,4,4,1],[3,1,0,5,5,2],[10,1,0,5,6,2],[12,0,0,4,5,1]);
      b(pearl,5,10,2,-4,3,2,1);b(brass,4,6,3,-5,1,1);
      b(ink,2,12,1,5,2,1);b(titan,2,10,1,6,0,0);
      b(seal,7,8,4,1,1,3);m.thigh=finish();
    }
    {
      const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('shoulder cowling',s);
      d(ink,0,17,0,0,5,5);b(frame,1,9,1,0,5,5,2);
      o(seal,0,11,0,6,7,true);o(titan,6,11,0,5,1,true);
      f([seal,pearl,ceramic],[7,0,0,7,8,3],[10,1,0,8,10,3],[15,0,0,8,9,3],[18,-1,0,6,7,2]);
      b(frame,9,11,1,-9,5,1,1);b(amber,10,10,0,-10,3,0);
      b(navy,12,15,1,8,5,1);b(coral,14,15,1,9,4,0);
      b(seal,11,15,8,0,1,5,1);b(titan,12,14,9,0,0,3);b(brass,13,13,9,-1,0,1);
      p(coral,16,18,[[0,-8],[4,-8],[6,6],[2,7]]);
      p(red,17,18,[[4,-6],[5,-6],[6,4],[5,4]]);
      b(frame,17,18,-3,3,2,3,1);b(ink,18,18,-3,3,1,2);
      for(let i=0;i<3;i++)b(titan,18,18,-3,1+2*i,1,0);
      b(ochre,18,18,-3,-4,1,0);b(seal,17,17,0,-7,1,0);
      m.shoulder=finish();
    }
    {
      const {slab:b,shell:f,disk:d,dial:o,finish}=stack('articulated field rail',s);
      o(ink,0,12,3,5,4,true);o(titan,4,12,3,4,1,true);o(navy,5,12,3,3,1,true);o(coral,6,12,3,2,0,true);
      b(seal,2,11,0,-2,5,10,3);b(frame,5,13,0,-2,6,8,2);
      f([titan,navy,pearl],[1,0,-3,4,8,2],[4,0,-3,6,9,3],[10,0,-3,6,9,2],[14,0,-4,4,7,2]);
      b(ink,8,13,0,-4,3,6,1);b(frame,11,14,0,-4,2,5,1);
      b(cyan,14,14,0,-6,0,3);b(white,14,14,0,-8,0,1);
      b(coral,4,12,5,-4,1,5,1);b(brass,7,8,6,-4,0,3);
      b(seal,2,10,0,-12,4,2,1);o(titan,0,6,-14,4);o(ink,0,6,-15,3);o(pool,0,6,-16,2);o(cyan,0,6,-17,1);
      // Open-ended magnetic fingers bracket a narrow strip of field glass.
      for(const sign of [-1,1]){
        b(frame,4,9,sign*3,-16,1,3,1);
        b(titan,6,10,sign*3,-17,1,2,1);
        b(pearl,7,9,sign*3,-20,1,2,1);
        b(ochre,7,9,sign*3,-19,1,0);
        b(seal,6,8,sign*3,-22,1,1,1);
      }
      b(pool,5,8,0,-17,1,3,1);
      b(cyan,7,9,0,-18,1,2,1);b(white,7,8,0,-20,0,1);
      b(ink,4,9,0,6,4,2,1);b(amber,6,7,0,8,2,0);
      m.arm=finish();
    }
    {
      const {slab:b,shell:f,disk:d,dial:o,finish}=stack('dual compressor',s);
      f([seal,frame,navy],[0,0,0,4,4,2],[2,0,0,5,5,2],[15,0,0,5,5,2],[19,0,-1,4,4,2]);
      d(titan,1,2,0,1,5,5);d(ink,3,4,0,1,5,5);
      d(ochre,5,6,0,1,5,5);b(pearl,9,16,0,0,5,5,3);
      b(coral,11,13,0,0,5,5,2);b(ink,8,16,0,5,2,1);b(titan,9,14,0,6,0,0);
      d(seal,17,19,0,0,4);d(titan,20,20,0,0,4);d(ink,20,20,0,0,3);
      b(frame,20,20,0,0,0,3);b(frame,20,20,0,0,3,0);d(amber,20,20,0,0,1);
      o(ink,0,4,5,4,1);o(titan,0,4,6,3,0);o(pool,0,4,7,2,0);o(cyan,0,4,8,1);
      m.jet=finish();
    }
    {
      // Swept vanes are real offset strata. Folding rotates the whole stack
      // around the compressor hinge, separately from the shoulder beneath it.
      const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('primary foil',s);
      p(ink,0,2,[[-3,-3],[5,-5],[25,3],[29,8],[17,9],[6,7],[-3,4]],2,0);
      p(navy,2,4,[[-2,-4],[5,-5],[26,3],[30,8],[16,8],[3,5],[-2,3]],1,0);
      p(titan,4,5,[[4,-5],[11,-3],[27,3],[30,7],[24,6],[9,1]]);
      p(pearl,5,6,[[5,-4],[11,-3],[25,3],[28,6],[22,5],[10,1]]);
      p(coral,5,6,[[16,-1],[21,1],[29,4],[31,8],[25,7]]);
      p(ink,5,5,[[6,1],[17,4],[21,7],[12,6],[6,4]]);
      p(brass,6,6,[[9,3],[17,5],[18,6],[11,5]]);
      p(ceramic,6,6,[[8,-3],[16,0],[17,2],[11,0]]);
      b(amber,6,7,28,6,1,1);d(seal,1,6,0,0,5);d(titan,7,7,0,0,4);d(ink,7,7,0,0,3);d(brass,7,7,0,0,1);
      m.wing=finish();
    }
    {
      const {slab:b,blade:p,finish}=stack('split flap',s);
      p(ink,0,2,[[-2,-2],[9,-3],[21,4],[24,8],[11,7],[0,4]]);
      p(frame,2,3,[[0,-2],[9,-2],[21,4],[24,7],[11,6],[2,4]]);
      p(coral,3,4,[[7,-2],[13,0],[22,4],[24,7],[15,5]]);
      p(pearl,4,4,[[1,-1],[7,-1],[12,3],[5,2]]);
      b(amber,4,4,19,4,1,0);
      m.flap=finish();
    }
  }
  return {body,sides};
}
// 绯鸢 / Red Kite. Independent sections on the Kestrel rig. The three-point
// crown, forked mantles and swept pinions stay readable in the shadow mask.
const kitePalette=[
 '0f0b14 19121f 241a27 332032 402f42 594157 725d68 978184',
 '0a0713 110c1b 1a1021 20192a 31263a 413048 543e57 73596e',
 '130b1b 1d1123 28172c 362338 462e42 5c4151 765b67 9a7780',
 '170e1e 21172a 302239 413048 57425b 71596d 8d7981 bba398',
 '251326 362039 51334b 795461 9e786f c99e84 e2bd90 f5d1a0',
 '380b23 5e0e26 86102b ab1831 ce2135 e43540 f85346 ff8765',
 '480c18 690e1b 8f171e b11f20 d83520 f75025 ff7942 ffb575',
 '411c1c 672d21 985023 bf772e dc9b40 f6c95c ffe38d fff0b4',
 '862423 c93722 f45a22 ff8528 ffa73e ffd660 ffea92 fff8ca',
 '240c27 43112b 651236 8d1141 b81954 dc245f f35e7f ffa4a9',
 '810e32 be1031 e7154e ff2067 ff4082 ff6898 ffa0aa ffd1bc',
 'd4371d e84b22 ff6c24 ff9036 ffb656 ffe68c fff5bc ffffe0',
 '100a1c 160e23 24122e 331e3d 48304f 614767 836277 a58283',
 '2f1020 551e29 7d3329 9f502e b8703a d69452 f7b771 f4d290',
 '230d21 3b0e26 55102b 70132d 8b1330 ab1933 cc273c ec4550',
 '1a0b1f 301021 461127 581427 761429 97192c b31f30 d3353a'
];
const kiteColours=new Uint32Array(128),kiteHurt=new Uint32Array(128);
for(let i=0;i<kitePalette.length;i++)kitePalette[i].split(' ').forEach((hex,j)=>{
  const value=parseInt(hex,16),r=value>>16,g=value>>8&255,b=value&255,k=i*8+j;
  kiteColours[k]=0xff000000|b<<16|g<<8|r;
  kiteHurt[k]=0xff000000|min(255,round(b*.72+74))<<16|min(255,round(g*.65+108))<<8|min(255,r+150);
});

function buildKite(){
  const body={},sides=[];
  {
    const {slab:b,shell:f,disk:d,finish}=stack('kite / skirt');
    f([seal,frame,ink],[0,0,-1,8,5,3],[4,0,0,12,6,3],[8,0,0,11,6,4],[11,0,1,7,5,2]);
    d(ochre,8,9,0,0,9,6);d(ink,10,12,0,0,8,6);
    for(const s of [-1,1]){
      f([ink,navy,pearl],[0,15*s,4,3,5,2],[3,13*s,3,5,9,3],[8,11*s,1,5,8,3],[11,10*s,1,3,5,2]);
      b(seal,5,6,14*s,2,3,7,2);b(brass,6,6,16*s,1,1,6);
      f([red,ceramic],[0,6*s,-8,2,2,1],[5,6*s,-8,5,3,2],[8,5*s,-7,4,3,1]);
      b(ink,4,5,6*s,-10,3,1);b(amber,5,5,6*s,-11,1,0);
      b(frame,3,7,7*s,7,3,1,1);b(coral,6,7,7*s,8,2,1);
    }
    b(brass,5,8,0,-8,2,1,1);b(red,6,7,0,-9,1,1);
    body.waist=finish();
  }
  {
    const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('kite / furnace');
    f([seal,navy,red,frame],[0,0,0,7,5,2],[5,0,0,11,8,3],[11,0,0,17,10,4],[17,0,1,18,10,4],[22,0,1,12,8,4]);
    for(const s of [-1,1]){
      const panel=(c,h,j,poly)=>p(c,h,j,poly.map(([x,z])=>[s*x,z]));
      b(ink,3,15,7*s,-7,4,4,2);
      for(let j=0;j<4;j++)b(j===3?ochre:frame,4+2*j,4+2*j,7*s,-10,3,1);
      f([red,pearl,ceramic],[7,8*s,-8,3,3,2],[12,10*s,-8,6,5,3],[17,11*s,-7,6,5,3],[20,11*s,-5,4,4,2]);
      panel(ink,18,20,[[2,-9],[9,-13],[15,-11],[9,-7],[4,-6]]);
      panel(brass,20,21,[[2,-10],[9,-14],[15,-11],[10,-11],[4,-8]]);
      panel(ceramic,20,22,[[8,-9],[14,-10],[17,-7],[15,-3],[9,-3]]);
      b(seal,15,17,11*s,-12,3,1);b(cyan,16,16,11*s,-13,2,0);
      b(ink,7,19,11*s,7,4,4,2);b(brass,11,18,9*s,10,0,1);
      for(let j=0;j<4;j++)b(frame,9+3*j,9+3*j,12*s,10,2,1);
      b(titan,19,21,12*s,5,3,2,1);b(ink,21,21,12*s,6,2,1);
    }
    f([ink,frame,seal],[3,0,-8,2,2,1],[8,0,-10,4,3,1],[15,0,-10,7,4,2],[19,0,-8,3,3,1]);
    // A faceted ruby is sunk between the armour slopes on both faces.
    for(let k=-6;k<=6;k++){
      const z=round(14.8-k*.39),n=7-abs(k);
      b(ink,12+k,12+k,0,z-3,n+2,4,1);
      b(k>0?brass:ochre,12+k,12+k,0,z,n+1,2,1);
      b(seal,12+k,12+k,0,z+1,n,2,1);
      if(n>1)b(k>=2?cyan:pool,12+k,12+k,0,z+2,n-1,2);
      if(n>3)b(k<0?cyan:white,12+k,12+k,0,z+3,n-3,2);
      const width=max(0,4-abs(k)*.65),top=round(-14+k*.25);
      b(k>0?brass:ochre,12+k,12+k,0,top,width+1,1);
      b(ink,12+k,12+k,0,top-1,width,1);
      if(width>1)b(cyan,12+k,12+k,0,top-2,width-1,1);
      if(width>2)b(white,12+k,12+k,0,top-3,1,1);
    }
    d(ink,21,23,0,-1,9,7);d(brass,23,23,0,-1,8,6);d(seal,23,25,0,-1,6,6);
    body.hull=finish();
  }
  {
    const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('kite / three-point crown');
    f([seal,frame,navy,pearl],[0,0,-1,5,6,2],[3,0,-2,7,7,3],[7,0,-2,8,8,3],[11,0,0,7,7,3],[14,0,1,4,6,2]);
    f([ink,seal],[1,0,-8,2,3,1],[5,0,-8,6,4,2],[9,0,-7,7,4,2]);
    for(const s of [-1,1]){
      for(let x=1;x<=5;x++){
        const y=4+floor((x-1)*.55);
        b(pool,y,y+2,x*s,-11,0,1);b(cyan,y+1,y+2,x*s,-12,0,1);b(white,y+1,y+1,x*s,-13,0,1);
        b(brass,y+3,y+3,x*s,-11,0,1);
      }
      o(ink,7*s,6,1,4,1,true);o(brass,8*s,6,1,3,1,true);o(red,9*s,6,1,2,0,true);
      f([ink,pearl,ceramic,brass],[5,6*s,2,2,4,1],[9,8*s,2,3,4,1],[13,9*s,3,2,4,1],[17,11*s,5,1,2,1],[20,12*s,8,.55,1,0]);
      b(ochre,12,15,9*s,1,1,1);b(ink,3,7,5*s,6,2,1);
      b(cyan,6,7,4*s,7,1,1);
    }
    // Narrow swept central comb, with a black slit and hot gold cutting edge.
    f([brass,ceramic,coral],[7,0,-8,1,4,1],[10,0,-5,2,7,1],[14,0,-2,2,7,2],[18,0,2,1,4,1]);
    b(ochre,13,16,0,-3,0,3);b(ink,8,11,0,6,3,2,1);
    b(pool,9,11,0,7,2,2);b(white,10,11,0,8,1,1);
    b(ink,3,7,0,-11,1,2);
    b(brass,5,6,0,-13,0,1);
    b(ink,2,6,0,-11,0,1);b(amber,3,3,0,-12,0,0);
    body.head=finish();
  }
  for(const s of [-1,1]){
    const m={side:s};sides.push(m);
    {
      const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('kite / talon sole',s);
      f([ink,seal,navy],[0,0,-2,6,10,2],[1,0,-2,7,10,3],[4,0,-1,7,9,3],[6,0,0,5,6,2]);
      for(const sign of [-1,1]){
        f([frame,navy],[1,sign*4,-9,2,5,2],[3,sign*4,-8,3,6,2],[6,sign*3,-5,2,4,1]);
        b(ochre,1,2,sign*4,-13,1,1);b(coral,4,4,sign*4,-10,2,1);
      }
      b(ink,0,4,0,-10,0,4);b(ink,2,6,0,7,5,2,1);b(amber,4,4,0,9,2,0);
      b(frame,4,6,6,0,1,4);d(ink,5,8,0,0,4);o(brass,6,5,0,2,0,true);
      m.foot=finish();
    }
    {
      const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('kite / split greave',s);
      d(ink,0,16,0,0,4);d(ochre,3,4,0,0,5);
      f([navy,seal,red],[4,0,0,5,5,2],[8,1,0,6,7,2],[13,1,1,7,8,3],[17,0,0,5,6,3]);
      b(seal,4,14,0,5,3,3,2);
      for(let i=0;i<3;i++)b(i===2?coral:frame,7+2*i,7+2*i,0,8,2,1);
      b(brass,5,16,3,5,0,2);
      f([seal,frame,pearl],[6,4,1,2,5,1],[11,6,2,3,6,2],[16,7,5,2,6,1],[19,8,10,1,2,1]);
      o(ink,4,16,0,5,2,true);o(ochre,6,16,0,4,1,true);o(seal,7,16,0,3,1,true);o(cyan,8,16,0,1,0,true);
      f([frame,pearl,ceramic],[9,0,-6,2,2,1],[14,0,-7,5,3,2],[18,0,-6,5,3,2],[21,1,-5,2,2,1]);
      b(ink,14,15,0,-9,3,1);b(amber,15,15,0,-10,2,0);
      m.shin=finish();
    }
    {
      const {slab:b,shell:f,disk:d,finish}=stack('kite / actuator',s);
      d(ink,0,14,0,0,5,5);
      f([frame,navy,seal],[1,0,0,5,5,1],[5,1,0,6,6,2],[10,1,0,6,7,3],[13,0,0,5,5,1]);
      b(pearl,5,10,3,-5,3,2,1);b(ochre,4,5,2,-5,2,1);
      b(ink,2,12,0,5,3,1);b(titan,3,11,1,6,0,1);b(red,5,9,5,0,1,4);
      m.thigh=finish();
    }
    {
      const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('kite / high mantle',s);
      d(seal,0,17,0,0,6,6);
      o(frame,0,10,0,7,8,true);o(ink,8,10,0,5,1,true);
      f([ink,seal,navy,ceramic],[5,2,-1,8,8,3],[8,3,-1,10,11,4],[12,3,0,11,12,5],[17,2,1,10,11,4],[20,1,2,7,8,3]);
      b(seal,8,10,3,-11,7,2,1);b(ochre,10,10,4,-12,5,1);
      b(cyan,9,9,3,-13,3,0);b(coral,12,14,8,-9,3,2,2);
      b(ink,10,15,13,0,2,7,2);b(frame,12,15,14,0,1,4,1);
      b(brass,13,13,15,0,0,3);b(ink,8,13,2,10,6,2,2);b(coral,12,13,2,11,4,1);
      // Scalloped upward rail, chipped on the port side.
      f([ink,ceramic,frame,brass],[13,7,1,5,9,3],[17,10,3,5,8,3],[21,12,6,4,7,3],[24,14,9,2,5,2],[s===1?27:25,16,13,1,2,1]);
      p(ink,18,19,[[1,-10],[6,-10],[11,-6],[12,-2],[10,2],[4,-2]]);
      p(ochre,19,19,[[5,-9],[10,-6],[11,-4],[7,-6]]);
      p(ink,20,21,[[-6,-4],[-1,-8],[6,-8],[8,-5],[5,2],[1,4],[-4,1]]);
      p(pearl,21,22,[[-5,-4],[0,-8],[6,-7],[3,0],[-2,2]]);
      p(brass,22,22,[[-4,-4],[1,-8],[4,-7],[0,-5],[-3,-1]]);
      b(ink,20,21,0,6,3,3,1);
      for(let j=0;j<3;j++)b(j===0?coral:frame,21,21,0,4+2*j,2,0);
      if(s<0){b(seal,17,21,5,-6,1,2);b(titan,18,20,6,-5,0,1);}
      m.shoulder=finish();
    }
    {
      const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('kite / induction claw',s);
      o(ink,0,12,3,6,5,true);o(ochre,5,12,3,4,1,true);o(seal,6,12,3,3,1,true);o(cyan,7,12,3,1,1,true);
      f([seal,red,frame,pearl],[1,0,-4,5,11,3],[4,1,-4,7,13,4],[9,1,-4,8,13,4],[13,1,-4,7,11,4],[16,0,-2,4,7,2]);
      b(ink,6,12,7,-4,2,7,2);b(ochre,8,11,9,-4,1,4);b(coral,10,10,10,-4,0,3);
      p(ink,14,16,[[-4,-14],[0,-17],[6,-11],[7,-4],[3,4],[-2,1]]);
      p(ceramic,16,17,[[-3,-13],[0,-15],[5,-10],[5,-5],[3,1],[0,-4]]);
      p(brass,17,17,[[-2,-11],[0,-14],[4,-10],[2,-10],[0,-11],[-2,-8]]);
      b(ink,17,17,2,-6,1,3);b(cyan,17,17,2,-6,0,2);
      b(frame,3,10,0,-15,5,3,2);b(red,5,9,0,-16,4,3,1);
      for(const j of [-1,1]){
        b(seal,3,11,4*j,-16,2,5,2);
        b(ochre,7,10,4*j,-19,1,3,1);
        b(ceramic,8,12,4*j,-16,1,4,1);
        b(frame,5,8,4*j,-22,1,1,1);
      }
      b(ink,4,9,0,-18,2,3,1);b(cyan,6,8,0,-19,1,3,1);b(white,7,8,0,-21,0,1);
      b(ink,4,10,1,8,4,2,1);b(coral,6,8,1,9,2,1);
      m.arm=finish();
    }
    {
      const {slab:b,shell:f,disk:d,dial:o,blade:p,finish}=stack('kite / vector furnace',s);
      f([seal,frame,pearl,red],[0,0,1,5,5,2],[3,0,1,6,6,2],[12,0,0,6,7,3],[19,1,1,5,6,2],[24,2,2,4,5,2]);
      d(ink,1,4,0,2,6,6);d(ochre,4,5,0,2,6,6);d(seal,6,7,0,2,6,6);
      b(frame,8,16,0,6,4,2,1);b(ink,10,15,0,7,3,2,1);
      for(let j=0;j<3;j++)b(j===2?coral:ochre,10+j*2,10+j*2,0,9,2,0);
      b(ink,22,24,2,3,3,4,1);b(coral,24,24,2,3,1,3);
      o(ink,0,4,6,4,1);o(ochre,0,4,7,3,1);o(cyan,0,4,8,2,1);o(white,0,4,9,1,0);
      m.jet=finish();
    }
    {
      // Three overlapping curved pinions, notched on the inner trailing edge.
      const {slab:b,shell:f,disk:d,blade:p,finish}=stack('kite / curled pinion',s);
      p(ink,1,4,[[-4,-3],[7,-6],[19,-4],[30,3],[36,11],[22,7],[18,9],[8,7],[-3,4]],0,1);
      p(red,4,6,[[-2,-2],[6,-5],[18,-4],[29,3],[35,11],[23,6],[18,7],[5,4]],0,1);
      p(ceramic,6,7,[[4,-3],[12,-4],[19,-2],[29,4],[32,8],[24,4],[15,3],[12,5],[6,3]]);
      p(brass,7,7,[[14,-2],[20,0],[28,4],[31,7],[26,5],[19,2],[15,1]]);
      p(ink,7,8,[[2,-2],[7,-3],[16,1],[12,4],[7,4],[4,2]]);
      p(coral,8,8,[[5,0],[10,0],[15,2],[10,2]]);
      f([seal,frame,navy,ceramic],[3,8,3,7,6,3],[6,13,5,9,6,3],[10,17,8,8,5,3],[14,22,12,6,4,2],[17,27,17,3,2,1]);
      b(ink,12,14,21,12,2,4,1);
      b(brass,13,14,22,13,1,3,1);
      b(ochre,13,15,24,13,2,1);b(coral,16,17,28,17,1,1);
      d(ink,0,7,0,0,5);d(brass,8,8,0,0,4);d(seal,8,9,0,0,3);d(cyan,9,9,0,0,1);
      m.wing=finish();
    }
    {
      const {slab:b,shell:f,blade:p,finish}=stack('kite / trailing fan',s);
      p(ink,0,2,[[-3,-3],[10,-5],[22,2],[30,9],[15,7],[9,8],[2,6]]);
      p(pearl,2,4,[[-1,-2],[9,-3],[21,3],[28,8],[13,5],[6,6]]);
      p(brass,4,4,[[8,-2],[15,1],[21,4],[12,2],[7,1]]);
      f([seal,frame,pearl],[2,5,4,5,4,2],[6,9,7,8,4,2],[10,14,11,7,4,2],[13,21,17,2,2,1]);
      b(coral,12,13,21,17,1,1);m.flap=finish();
    }
  }
  return {body,sides};
}

let source,kiteSource;

export function createPilot({lite=false,rival=false}={}){
  const {body,sides}=rival?(kiteSource??=buildKite()):(source??=buildModel());
  const colourTable=rival?kiteColours:colours,damageTable=rival?kiteHurt:hurtColours;
  const steps=lite?32:64;
  const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const paint=canvas.getContext('2d',{alpha:true}),image=paint.createImageData(W,H);
  const out=new Uint32Array(image.data.buffer),depth=new Uint8Array(SIZE),pixels=new Uint8Array(SIZE),parts=new Uint8Array(SIZE);
  // The workshop may point to a visible part. Preserve depth and the original
  // palette in play. Occluded pixels never appear through the hull.
  let inspected='',tinted=0;
  let count=0,clock=-1,lastAngle=0,pace=0;
  let ca=1,sa=0,turn=0;
  function stamp(part,x,h,z,yaw=0,incline=0){
    const tex=bake(part,turn+yaw,steps,incline);
    const ox=round(x*ca-z*sa),oy=round((x*sa+z*ca)*Z)-round(h*RISE);
    const a=(CY+oy)*W+CX+ox,b=round(h)-10;
    const tag=++count;
    if(inspected&&(part===body[inspected]||part===sides[1][inspected]))tinted|=1<<tag;
    for(let i=0;i<tex.length;i+=2){
      const dest=a+tex[i],v=tex[i+1],dh=(v>>8)+b;
      if(dh>=depth[dest]){depth[dest]=dh;pixels[dest]=v&255;parts[dest]=tag;}
    }
  }
  function draw(ctx,x,y,scale=1,pose={}){
    const {time=0,dx=0,dz=-1,speed=0,strafe=0,forward=1,dash=0,guard=0,charge=0,volley=0,recoil=0,hurt=0,dead=false,idle=false}=pose;
    const sockets={left:{},right:{},core:{},jets:[{},{}]};
    const dt=clock<0||time<clock?1/60:clamp(time-clock,0,.12);clock=time;
    if(abs(dx)+abs(dz)>.0001)lastAngle=Math.atan2(dx,-dz);
    turn=round(lastAngle*steps/TAU)*TAU/steps;ca=cos(turn);sa=sin(turn);
    const drive=speed*(1-.91*dash)*(dead?0:1);
    pace=(pace+dt*(6.7+speed*7.2)*min(1,drive*4))%TAU;
    const phase=sin(pace),breath=sin(time*2.64),launch=max(dash,volley,charge*.72);
    const drop=dead?1:0;
    const sway=round(-1.7*phase*drive+1.8*strafe*speed);
    const base=round(28+breath*.55+drive*(-1.1-1.36*cos(2*pace))-guard*3-charge*1.7-hurt*2-12*drop);
    const chestZ=round(1.7*recoil+hurt*2-forward*drive*2-4*dash-3*drop);
    const shift=sway+round(-1.8*phase*drive);
    const yaw=-phase*.122*drive-strafe*.16;
    function pin(to,u,h,v){
      to.x=round(x+scale*(u*ca-v*sa));to.y=round(y+scale*((u*sa+v*ca)*Z-h*RISE));
    }
    inspected=pose.inspect||'';tinted=0;
    count=0;depth.fill(0);out.fill(0);
    for(const m of sides){
      const s=m.side,flight=.5+.17*drive;
      const leg=(pace/TAU+(s>0?0:.5)+flight*.5)%1;
      const swing=leg<flight?-cos(PI*leg/flight):1-2*(leg-flight)/(1-flight);
      const lift=leg<flight?sin(PI*leg/flight):0;
      // A 23.5-pixel stance in .149 s keeps the sole planted at 7.15 m/s.
      const step=drive*swing,px=s*(10+guard*2)+strafe*step*7;
      const fz=round(s*1.4-step*forward*11.75+dash*(8+s*2)+drop*6);
      const fh=round(drive*lift*lift*5+dash*(5+2*s));
      stamp(m.foot,px,fh,fz,s*.115+strafe*.14);
      stamp(m.shin,px*.84+sway*.28,fh+4-round(2*drop),fz*.71-1.7-guard*2,s*.045);
      stamp(m.thigh,s*8+sway*.7,base-11+fh*.46,fz*.35-1-guard*2,yaw*.42);
    }
    stamp(body.waist,sway,base-2,0,yaw*-.45);
    stamp(body.hull,shift,base+5,chestZ,yaw);
    stamp(body.head,shift,base+27.5-drop*3,chestZ-4+recoil*2,-yaw*.4+(idle?.082*sin(time*1.15):0));
    // Transfer the sparkle from the aft induction disk to the visible breast
    // window as the rig turns. The light must not shine through its helmet.
    const facing=clamp(cos(turn+yaw)*2.25,-1,1);
    const focus=1+15*facing*(1.5-.5*facing*facing);
    pin(sockets.core,shift-focus*sin(yaw),base+17,chestZ+focus*cos(yaw));
    for(const m of sides){
      const s=m.side,k=s<0?0:1;
      const back=chestZ+9+s*yaw*11;
      const jetX=shift+12*s,jetH=base+5+round(launch*2);
      stamp(m.jet,jetX,jetH,back,yaw);
      pin(sockets.jets[k],jetX,jetH+3,back+8);
      const shoulderX=shift+19*s,shoulderZ=chestZ+s*yaw*18;
      const armZ=shoulderZ-7+phase*s*drive*5+recoil*4-guard*6-charge*3;
      const armX=shift+s*(21+launch*5-guard*2),armH=base-1+round(6*charge+5*guard+2*volley-recoil*2+drive*2*s*cos(pace));
      const armYaw=s*(-.32+.28*launch-.215*guard)+yaw*.5;
      stamp(m.arm,armX,armH,armZ,armYaw);
      pin(k?sockets.right:sockets.left,armX+21*sin(armYaw),armH+7,armZ-21*cos(armYaw));
      stamp(m.shoulder,shoulderX,base+8+round(1.1*s*drive*cos(pace)+guard*2),shoulderZ,yaw);
      const fold=.365+.79*guard-.47*launch+.026*breath+.24*drop;
      const wingH=base+13+round(launch*8+sin(time*2.8+s*.31)*.58);
      const tilt=round(4*(1-launch))*s;
      stamp(m.flap,shift+12*s,wingH-3,back+3,s*(fold+.35+.22*launch),tilt);
      stamp(m.wing,shift+11*s,wingH,back+2,s*fold,tilt);
    }
    // Depth-aware cel edge. Material edges keep their own hue. Only an actual
    // step or a gap between parts receives the dark, one-pixel occlusion seam.
    const set=hurt>.43?damageTable:colourTable;
    for(let i=W+1;i<SIZE-W-1;i++){
      const h=depth[i];
      if(!h){if(depth[i-1]||depth[i+1]||depth[i-W]||depth[i+W])out[i]=INK;continue;}
      const a=depth[i-W],b=depth[i-1],c=depth[i+1],d=depth[i+W];
      const src=pixels[i],m=src>>3;
      let shade=src&7;
      if(m===cyan||m===white||m===amber){
        shade+=round(launch*2+.62*sin(time*6+i%5));if(dead)shade=0;
      }else{
        const rise=max(a,b)-h,other=max(c,d)-h;
        if(rise>=5||other>9)shade-=3;
        else if(rise>=2||other>=4)shade-=1;
        if((a===0||b===0||h-a>5||h-b>6)&&shade>=3)shade++;
        if((!c||!d)&&shade<=4)shade--;
        if((parts[i]!==parts[i-W]&&a>h+2)||(parts[i]!==parts[i-1]&&b>h+2))shade--;
        if(dead)shade-=2;
      }
      out[i]=set[(m<<3)+clamp(shade,0,7)];
    }
    if(tinted){
      const visible=j=>depth[j]&&(tinted&(1<<parts[j]));
      for(let i=W+1;i<SIZE-W-1;i++){
        if(!visible(i))continue;
        const edge=!visible(i-1)||!visible(i+1)||!visible(i-W)||!visible(i+W);
        const color=out[i],r=color&255,g=(color>>>8)&255,b=(color>>>16)&255;
        out[i]=edge?0xffe5ffae:(0xff000000|((b*5+663>>3)<<16)|((g*5+765>>3)<<8)|(r*5+156>>3));
      }
    }
    paint.putImageData(image,0,0);
    const scalePixels=round(scale*W);
    ctx.drawImage(canvas,round(x-CX*scale),round(y-CY*scale),scalePixels,scalePixels);
    return sockets;
  }
  return {draw};
}
