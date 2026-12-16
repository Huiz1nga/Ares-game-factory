// Hand-composed silhouettes, rendered once into small indexed-colour sprites.
// The study is drawn from the root upward, using screen-space light from the upper left.
const {min,max,abs,sqrt,cos,sin,round,floor,ceil}=Math, TAU=Math.PI*2;
const W=138,H=140,CX=69,CY=134,SIZE=W*H;
const PINE=0,BLOSSOM=1,GRANITE=2,LEAF=3,BARK=4,LICHEN=5;
const palettes=[
  '0b1d2c 102733 123038 153a41 194749 21554e 2d6553 427955 5e8c57 789e54 9eb85e c1d56e d4e387',
  '2b203d 4e2a4e 67375e 833f67 a04b74 b85983 d16c92 e78aa5 f1a4b8 fbc1ce ffdbe0 ffede7 fff9ed',
  '202742 2d334b 3b4259 4a5166 5b6173 717681 868c90 9c9f9b b1b1a5 c8c6b4 d9d6c2 e8e2c9 f5f0d1',
  '102937 14383c 18463e 215442 316745 417d47 599345 73a447 91ba4f b4cc5c cedf6a e3e879 fcf3a1',
  '1b1a30 2c2036 392637 462937 52343a 663d3d 784947 8c5650 9b695a b37e65 cb9a73 e3b781 f6d191',
  '212f38 283b3a 374938 4b5b3c 606e3e 768840 8fa14a a2b64f b8c961 c9d979 dce886 eaeaa2 f7f5bb'
].map(row=>row.split(' ').map(hex=>parseInt(hex,16)));
function stream(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
const jitter=Float32Array.from({length:SIZE},stream(6627));
const clamp=(v,a,b)=>min(b,max(a,v));
function canvas(w,h){
  const c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
  c.width=w;c.height=h;return c;
}
function colorTable(kind,v){
  const warm=kind==='cherry'?[0,.066,-.09,.024,-.051,.044,-.141,.01,.055,-.079][v%10]:0;
  return palettes.map((p,m)=>p.map((color,n)=>{
    let r=color>>>16,g=color>>8&255,b=color&255;
    if(m===BLOSSOM){
      const mid=1-abs(n-7)/9;
      r+=warm*153*mid;g+=warm*68*mid;b-=warm*101*mid;
      if(v%4===2){g+=6*mid;b+=14*mid;}
    }
    if(m===PINE){
      const tint=[1,-3,5,-6,2,4,-2,0,-4,6][v%10];
      r+=tint;g+=tint*.72;b-=tint*.47;
    }
    return (255<<24)|(clamp(round(b),0,255)<<16)|(clamp(round(g),0,255)<<8)|clamp(round(r),0,255);
  }));
}

// A pocket relief map. Petals, needle sprays and large boughs all contribute to
// the same silhouette, so the upper boughs can occlude and shade the lower ones.
class Relief {
  constructor(seed){
    this.rand=stream(seed);this.depth=new Float32Array(SIZE).fill(-999);
    this.family=new Uint8Array(SIZE);this.tint=new Float32Array(SIZE);
    this.low=W;this.high=0;this.top=H;this.bottom=0;
  }
  range(lo,hi){return lo+(hi-lo)*this.rand();}
  dot(x,y,z,m,tint){
    const i=x+y*W;
    if(z>this.depth[i]){this.depth[i]=z;this.family[i]=m;this.tint[i]=tint;}
  }
  bound(x0,y0,x1,y1){
    this.low=min(this.low,x0);this.high=max(this.high,x1);this.top=min(this.top,y0);this.bottom=max(this.bottom,y1);
  }
  tuft(x,y,rx,ry,z,rz,m,tint=0,skew=0,rough=.08) {
    x+=CX;y+=CY;
    const ex=rx+abs(skew)*ry+1;
    const x0=max(1,floor(x-ex)),x1=min(W-2,ceil(x+ex)),
      y0=max(1,floor(y-ry-1)),y1=min(H-2,ceil(y+ry+1));
    this.bound(x0,y0,x1,y1);
    for(let j=y0;j<=y1;j++){
      const delta=j-y,v=delta/ry,sx=x+skew*delta;
      for(let i=x0;i<=x1;i++){
        const u=(i-sx)/rx,k=i+j*W,inside=1-v*v-u*u+(jitter[k]-.5)*rough;
        if(inside<=0)continue;
        const d=z+rz*sqrt(inside);
        if(d>this.depth[k]){this.depth[k]=d;this.family[k]=m;this.tint[k]=tint;}
      }
    }
  }
  branch(x,y,X,Y,r,R,z,m=BARK,tint=0){
    const steps=max(1,ceil(max(abs(X-x),abs(Y-y))));
    for(let i=0;i<=steps;i++){
      const f=i/steps,w=max(.68,r+(R-r)*f);
      this.tuft(x+(X-x)*f,y+(Y-y)*f,w,w*.94,z,w*.89,m,tint);
    }
  }
}
function bark(a,s,bloom){
  const lean=s*(bloom?5:1.5);
  for(const f of [-1,1]){
    a.branch(0,-5,s*2+f*(bloom?7:5),-.4,3.3,.94,0,BARK,-1.1);
    a.branch(0,-6,f*3.5,-1.2,1.6,.72,2,BARK,.5);
  }
  a.branch(0,-1,lean,-13,bloom?4:3,bloom?3.2:2.5,.22);
  a.branch(lean,-13,lean*.32,-31,bloom?3.1:2.5,1.8,.38);
  if(bloom) {
    for(const f of [-1,1]){
      a.branch(lean,-12,lean+f*12,-20,2.4,1.8,.62);
      a.branch(lean+f*12,-20,lean+f*22,-32,1.8,.8,.53);
      a.branch(lean+f*11,-19,lean+f*24,-24,1.8,.7,.41);
    }
  } else a.branch(lean*.35,-29,0,-67,2,.63,0);
}

function underwood(a,v,isPine){
  const rng=stream(91231+v*1977+(isPine?43:0));
  const breadth=isPine?8:10;
  // Ferns grow out of a shaded side of the root, never a ground-plane ellipse.
  for(let i=0;i<3;i++){
    const sign=(v+i)%2===0?1:-1;
    const x=sign*(2.5+rng()*breadth*.47),y=-.9-rng()*2.21;
    const size=.66+rng()*.71;
    const count=3+floor(rng()*4.8);
    for(let k=0;k<count;k++){
      const u=2*k/(count-1)-1,len=size*(1.8+rng()*1.69);
      const xx=x+u*len*.94,yy=y-len*(1.07-.51*abs(u));
      const tone=-1+rng()*1.92-u*.51;
      a.tuft(xx*.6+x*.4,yy*.56+y*.44,.89,1.14+len*.34,4.7,.86,LEAF,tone-.58,-u*.66,.15);
      a.tuft(xx,yy,.77,1.17,5.02,.66,LEAF,tone,-u*.53,.12);
    }
  }
  for(let i=0;i<5;i++) {
    const x=-2.89+rng()*4.6,y=-2-rng()*4.83;
    a.tuft(x,y,1.16,.88,3.17,.68,LICHEN,-2.46+rng()*.76,.18,.34);
  }
}


// Crown plans are in root-relative pixels. The last coordinate is each limb's
// front-to-back order, independent of height, to retain gaps under its neighbours.
const cherryPlans=[
  [[-23,-43,17,1],[21,-49,18,1],[-6,-60,19,3],[7,-48,19,5],[-25,-30,14,6],[25,-30,15,6],[-7,-32,19,9],[7,-21,13,10]],
  [[-22,-56,16,2],[-2,-67,16,3],[17,-58,17,2],[-26,-40,15,4],[-4,-49,20,5],[26,-41,15,6],[11,-32,17,8],[-14,-28,16,9],[0,-23,12,12]],
  [[-32,-36,14,2],[-15,-51,17,1],[10,-57,18,3],[30,-47,13,3],[22,-34,18,6],[-6,-40,17,7],[-21,-23,13,7],[1,-26,14,9]],
  [[-22,-54,15,2],[0,-69,19,4],[20,-56,14,3],[-28,-34,15,4],[19,-37,16,6],[-10,-47,19,7],[-6,-25,15,8],[10,-26,13,9]],
  [[-27,-39,16,1],[2,-53,22,1],[28,-41,17,3],[-16,-47,17,4],[1,-35,20,6],[-22,-25,14,8],[18,-24,14,8]]
];
function cherry(a,v){
  const sign=v%2?-1:1,rx=a.range(1.02,1.11),ry=a.range(.965,1.074);
  const sprinkle=stream(v*581+3924);
  bark(a,sign,true);
  const plan=cherryPlans[v%cherryPlans.length];
  for(const [px,py,raw,layer] of plan) {
    const x=px*sign*rx+a.range(-2,2), y=py*ry+a.range(-2,2), r=raw*a.range(.94,1.06),h=r*a.range(.67,.82),z=5+layer*.86;
    const value=a.range(-.53,.54)+(-y-42)*.032-x*.019;
    a.tuft(x,y,r*.92,h*.93,z,r*.47,BLOSSOM,value-.9,.15,.105);
    const petals=9+floor(r*.35);
    for(let j=0;j<petals;j++){
      const f=j<8?a.range(.61,.87):a.range(.08,.57), angle=j*2.4+a.range(-.42,.42);
      const u=cos(angle)*f,w=sin(angle)*f;
      const xx=x+r*u,yy=y+h*w,wid=r*a.range(.256,.468),ht=wid*a.range(.63,.92);
      const base=z+r*.43*sqrt(1-f*f)+a.range(-.3,.97);
      const tone=value-w*2.37-u*.78+a.range(-.72,.55);
      a.tuft(xx,yy,wid,ht,base,wid*.57,BLOSSOM,tone,a.range(-.4,.44),.23);
      // Small sprays are placed in families, with one glint across several adjoining petals.
      for(let k=0;k<10;k++){
        const theta=k*2.4+a.range(-.64,.64),s=a.range(.15,1.10);
        const dx=cos(theta)*s,dy=sin(theta)*s;
        const q=xx+wid*dx,p=yy+ht*dy;
        const seed=base+wid*.50*sqrt(max(0,1-s*s));
        const size=a.range(1.37,2.63);
        const tint=tone-.96*dy-.46*dx+a.range(-.65,.82);
        a.tuft(q,p,size*1.22,size*.9,seed,size*.65,BLOSSOM,tint,a.range(-.4,.52),.32);
        if(k===1||k===6){
          // Detached side petals break up the soft edge of the outer clusters.
          const dir=xx>x?1:-1;
          const leafX=q+dir*sprinkle()*3.62, leafY=p+sprinkle()*4.1-2.3;
          a.tuft(leafX,leafY,1.15+sprinkle()*.75,.91+sprinkle()*.71,seed+.61,.61,BLOSSOM,tint+.2,dir*.31,.34);
          a.tuft(leafX+.75,leafY-1.25,.74,.84,seed+.75,.57,BLOSSOM,tint+1.21,.03,.12);
        }
        if(k%3===0){
          a.tuft(q-.8,p-1.26,size*.7,size*.56,seed+.52,size*.51,BLOSSOM,tint+.72,-.42,.42);
        }
      }
    }
  }
}
function pine(a,v){
  const dir=v%2?-1:1,H=[100,112,91,104,114,95,108,100,113,92][v],width=[28,27,25,31,30,26,26,29,31,27][v];
  const lean=dir*a.range(.75,5.1),tiers=H>105?8:7,branchRand=stream(6179+v*479);
  bark(a,dir,false);
  function fan(x,y,dx,dy,w,z,tone){
    const sign=dx<0?-1:1;
    const length=max(4,Math.hypot(dx,dy));
    const phase=branchRand()*TAU,curve=.36+branchRand()*.51;
    const lift=branchRand()-.48;
    for(let j=0;j<=5;j++) {
      const t=j*.20,sx=x+dx*t+sin(t*4+phase)*w*.19,sy=y+dy*(t*curve+t*t*(1-curve))+sin(t*6+phase)*w*.31+lift*w*t;
      const size=max(1.4,w*(1.04-.71*t+.13*sin(t*Math.PI)));
      const depth=z+sin(t*Math.PI)*2.18+t*.61+cos(t*6+phase)*1.47;
      const hue=tone+a.range(-.59,.49)-t*.2+cos(t*6+phase)*.41;
      a.tuft(sx,sy,size*.79,size,depth,size*.82,PINE,hue,.23*sign,.18);
      // Wedge-shaped sprays hang below each overlapping side branch.
      const sprays=j===5?2:3;
      for(let k=0;k<sprays;k++){
        const u=(k-1)*.79+a.range(-.17,.17);
        const xx=sx+u*size*.76,yy=sy+size*a.range(-.36,.39);
        const reach=size*a.range(.5,.93),d=depth+size*(.71-.3*abs(u));
        const tint=hue+a.range(-.58,.66)-u*.41;
        a.tuft(xx,yy,size*.43,reach,d,reach*.58,PINE,tint,sign*.27+u*.21,.29);
        if(j%2===0||k%2===1) {
          const delta=sign*.32+u*.58,base=yy+reach*.35;
          a.tuft(xx+delta*reach*.49,base,max(.8,size*.225),max(1.3,reach*.80),d+.21,.75,PINE,tint-.7,delta,.42);
        }
      }
    }
    if(length>8) {
      for(let k=0;k<5;k++) {
        const u=k-2,base=x+dx+sign*u*1.29;
        const ty=y+dy+w*lift+.8+branchRand()*1.6-abs(u)*.37;
        a.tuft(base,ty,.89+branchRand()*.53,1.71+branchRand()*1.63,z+.77,1.25,PINE,tone-.68+branchRand(),.23*sign-u*.1,.32);
      }
    }
  }
  for(let tier=0;tier<tiers;tier++){
    const p=tier/(tiers-1),y=-24-(H-30)*p,x=lean*p*p+sin(tier*1.53+v)*2.11;
    const crown=[1.26,1.86,1.41,1.13,1.25,1.52,1.68,1.19,1.4,1.32][v];
    const reach=width*(1-.78*p**crown)*(tier===0?.91:1)*(.91+branchRand()*.16);
    const depth=4+tier*1.52;
    const tone=-.78+p*1.24;
    const d=a.range(-.8,.8);
    a.tuft(x,y,reach*.68,8+reach*.28,depth,reach*.27,PINE,tone-.75,.03,.12);
    for(let i=0;i<3;i++){
      const side=(i===0?-1:i===1?1:0);
      const len=reach*a.range(.83,1.05)*(side===dir&&v%3===0&&tier===2?.73:1);
      const dx=side?side*len:a.range(-.37,.37)*len;
      const dy=(side?.41:.55)*len+(side?d*side:1.62)+a.range(-1.17,2.51);
      fan(x+side*len*.18,y+(i===2?2:0),dx-(side*len*.18),dy,min(8.35,3.86+len*.21),depth+(i===2?4.07:.11),tone-(side*.48)+a.range(-.31,.38));
    }
  }
  const x=lean+sin((tiers-1)*1.53+v)*1.49;
  a.tuft(x,-H+6,4.6,7.8,18,3.73,PINE,1.38,dir*.11,.16);
  for(let i=0;i<8;i++)a.tuft(x+a.range(-3.1,3.1),-H+a.range(1.4,8),1.51,a.range(2.12,4.34),20,1.83,PINE,a.range(.06,1.94),a.range(-.3,.24),.23);
}
function shrub(a,v){
  const w=a.range(10.5,14.6),h=a.range(13.8,18.7);
  a.tuft(0,-8,w*.94,7.41,0,4.1,LEAF,-1.37);
  for(let i=0;i<9;i++){
    const x=w*((i%5)-2)*.42+a.range(-1.5,1.5);
    const y=-h+(x/w)**2*h*.47+(i>=5?h*.44:0)+a.range(-1.97,1.72);
    const size=a.range(3.65,6.76),z=i*.63,light=-x*.045-(i>=5?.77:0);
    a.tuft(x,y,size,size*.86,z,size*.63,LEAF,light-.47,.21,.21);
    for(let j=0;j<20;j++){
      const t=j*2.4,span=a.range(.15,1.06),u=cos(t)*span,p=sin(t)*span;
      const r=a.range(.78,1.56),l=a.range(1.29,2.67);
      a.tuft(x+size*u,y+size*p*.81,r,l,z+size*.58*sqrt(max(0,1-span*span)),1.36,LEAF,light-p*.82-u*.63+a.range(-.62,.94),-u*.71,.33);
    }
  }
}


function stone(a,v){
  const rock=(x,y,w,h,z)=>{
    const slope=a.range(-.25,.21),sx=a.range(-.41,.13),sy=a.range(-.23,.13);
    const x0=max(1,floor(CX+x-w-2)),x1=min(W-2,ceil(CX+x+w+2)),
      y0=max(1,floor(CY+y-h-1)),y1=min(H-2,ceil(CY+y+h+1));
    a.bound(x0,y0,x1,y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const q=(j-CY-y)/h,p=(i-CX-x)/w-q*slope,k=i+W*j;
      const bevel=min(1.01-p,.96+p,.88-q,.94+q,1.46-p*.89-q,1.37+p+q*.92,1.25+p-.81*q,1.32-p*.85+q);
      if(bevel+(jitter[k]-.5)*.07<=0)continue;
      const face=min(.55+p*sx+q*sy,(1.04-p)*.93,(1+p)*1.41,(1.18-q)*.75,(.96+q)*1.64);
      const seam=abs(p-.27*q+.26+.078*sin(q*8.2));
      const cut=abs(p*.53+q-.12+sin(p*8.1)*.082);
      const value=(q>.17-.32*p?-2.11:.14)+(p>.37+q*.18?-.71:0)-(seam<.045&&q>-.78&&q<.5?2.23:0)-(cut<.041&&p>-.42?2.3:0)+(cut<.114&&cut>.066&&p>.2?.67:0);
      a.dot(i,j,z+face*h+(jitter[k]-.5)*.51,GRANITE,value);
    }
    for(let j=0;j<7;j++){
      const u=a.range(-.69,.55),p=a.range(-.72,-.25);
      if(u>.11&&j%3===1)continue;
      const size=a.range(1.24,3.57),xx=x+u*w,yy=y+p*h;
      for(let k=0;k<5;k++){
        const i=round(xx+a.range(-size,size))+CX,t=round(yy+a.range(-size*.61,size*.78))+CY;
        const d=a.depth[i+t*W];if(d<z||a.family[i+t*W]!==GRANITE)continue;
        a.tuft(i-CX,t-CY,size*.78,size*.54,d+.14,.94,LICHEN,a.range(-.48,1.12),.22,.47);
      }
    }
  };
  const width=a.range(11.66,17.78),height=a.range(.57,.91)*width;
  rock(-1,-height+.15,width,height,1);
  if(v%3!==2) rock(width*.82,-height*.46,width*.45,height*.51,5.23);
  if(v%2===0) rock(-width*.9,-2.24,width*.36,height*.29,6);
}

function bake(kind,v){
  const id={pine:1,cherry:2,stone:3,shrub:4}[kind],a=new Relief(14687+v*8203+id*31313);
  ({pine,cherry,stone,shrub})[kind](a,v);
  if(kind==='pine'||kind==='cherry')underwood(a,v,kind==='pine');
  const pal=colorTable(kind,v),d=a.depth;
  const x0=max(0,a.low-1),x1=min(W-1,a.high+1),y0=max(0,a.top-1),y1=min(H-1,a.bottom+1);
  const width=x1-x0+5,height=y1-y0+1,n=kind==='stone'?1:3;
  // Immutable CPU-backed sheets avoid a GPU synchronisation when a new sprite is touched.
  const sheet=canvas(width*n,height),c=sheet.getContext('2d',{willReadFrequently:true});
  const img=c.createImageData(width*n,height);
  const rgba=new Uint32Array(img.data.buffer);
  const origin=CY-y0;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const k=y*W+x,z=d[k];
    let color;
    if(z< -100) {
      const i=d[k-W]>-100?k-W:d[k-1]>-100?k-1:d[k+1]>-100?k+1:d[k+W]>-100?k+W:0;
      if(!i||!Number.isFinite(d[i]))continue;
      const m=a.family[i],lit=i>k;
      if(lit&&jitter[k]>.79&&m!==GRANITE)continue;
      color=pal[m][lit?(m===BLOSSOM?3:1):0];
    }else{
      const m=a.family[k];
      const left=clamp(z-d[k-1],-2.34,1.67),right=clamp(d[k+1]-z,-1.67,2.34);
      const up=clamp(z-d[k-W],-2.7,2.22),down=clamp(d[k+W]-z,-2.15,2.44);
      const dx=(left+right)*.5,dy=(up+down)*.5;
      const light=(dx*.66+dy*.94+.25)/sqrt(dx*dx+dy*dy+1);
      const raised=max(d[k-W-1]-z-.86,d[k-W*3-2]-z-2.62,d[k-W*5-3]-z-4.33);
      const shadow=clamp(raised*.66,0,2.65);
      const ambient=m===PINE?3.97:m===BLOSSOM?6.11:m===GRANITE?6.29:m===LEAF?4.36:m===BARK?3.22:5.48;
      let tint=ambient+a.tint[k]+light*(m===PINE?2.34:3.01)-shadow+(jitter[k]-.5)*1.25;
      if(m===PINE&&y<y0+height*.29)tint+=2.29*(1-(y-y0)/(height*.29));
      if(m===BLOSSOM||m===PINE){
        const gap=max(0,d[k-W*2]-z-1.24,d[k-W*3-1]-z-1.95);
        tint-=min(m===BLOSSOM?2.09:1.45,gap*.74);
        if(m===BLOSSOM&&dy<-.26)tint-=.61;
        if(m===PINE&&dy>.37)tint+=.36;
      }
      if(d[k+W]<-100&&m!==LICHEN)tint-=1.28;
      if(m===BLOSSOM&&jitter[k]>.881&&light>-.12)tint+=2.42;
      if(m===PINE&&jitter[k]>.938&&light>.38)tint+=1.88;
      color=pal[m][clamp(round(tint),0,12)];
    }
    const row=y-y0,p=row*width*n+x-x0+2;
    rgba[p]=color;
    if(n===3){
      const drift=row<origin*(kind==='pine'?.53:kind==='cherry'?.74:.60)?1:0;
      rgba[p+width-drift]=color;rgba[p+width*2+drift]=color;
    }
  }
  c.putImageData(img,0,0);
  return {sheet,width,height,ox:CX-x0+2,oy:origin};
}

// Fixed-size, immutable sheets can be shared across matches, including lite mode.
const cache={pine:[],cherry:[],stone:[],shrub:[]};
export function createGrove({lite=false}={}){
  function draw(ctx,kind,variant,x,y,scale=1,t=0,wind=0){
    const pool=cache[kind];if(!pool||scale<=0)return;
    const v=(variant>>>0)%10;
    const sprite=pool[v]||(pool[v]=bake(kind,v));
    const {sheet,width:w,height:h,ox,oy}=sprite;
    let frame=0;
    if(kind!=='stone'&&scale>.46){
      const phase=v*2.37+kind.length;
      const bend=wind*.79+sin(t*1.43+phase)*.36+sin(t*2.22+phase*1.7)*.15;
      const gate=lite?.56:.44;
      frame=bend>gate?2:bend< -gate?1:0;
    }
    ctx.drawImage(sheet,w*frame,0,w,h,round(x-ox*scale),round(y-oy*scale),max(1,round(w*scale)),max(1,round(h*scale)));
  }
  return {draw};
}



