// Integer cross sections of each original machine. At load time remove enclosed voxels.
// On rotation, project the exposed cells once and retain the resulting directional sprite.
import {cap,TAU} from './valley.mjs'
import {sheet,R} from './pixel.mjs'
const swatches=[
  0,0x172033,0x343c50,0x586077,0x818998,0xc0c9c1,0xf2edcf,0x96364b,0xd74a59,0xff7650,
  0x713e80,0xb466bd,0xefa4eb,0xea9b45,0xfed366,0x7c3035,0x292239,0x221e2b,0x0b1222,0x763727,
  0xff3752,0xffac48,0xfff2aa,0xff4fcd,0x3beaca,0x87f6f9,0x94a0ff,0xddafff,0xf4fdeb,0xbfee6a
]
export function stack(W,D,H,turns=32){
  const cells=new Uint8Array(W*D*H),slice=W*D,u0=W>>1,z0=D>>1,y0=H>>1
  function set(x,z,y,m){
    x=R(x)+u0;z=R(z)+z0;y=R(y)+y0
    if(x>=0&&x<W&&z>=0&&z<D&&y>=0&&y<H)cells[y*slice+z*W+x]=m
  }
  function box(x,z,y,w,d,h,m,b=0){
    for(let i=Math.ceil(x-w*.5);i<=Math.floor(x+w*.5);i++)
    for(let j=Math.ceil(z-d*.5);j<=Math.floor(z+d*.5);j++){
      const edge=Math.abs(i-x)+Math.abs(j-z)-(w+d)*.5
      if(edge> -b)continue
      for(let k=Math.ceil(y-h*.5);k<=Math.floor(y+h*.5);k++)set(i,j,k,m)
    }
  }
  function disk(x,z,y,w,d,h,m,hole=0){
    for(let j=-d;j<=d;j++)for(let i=-w;i<=w;i++){
      const r=Math.hypot(i/w,j/d)
      if(r<=1&&r>=hole)for(let k=0;k<h;k++)set(i+x,j+z,y+k,m)
    }
  }
  function egg(x,z,y,w,d,h,m){
    for(let j=-d;j<=d;j++)for(let i=-w;i<=w;i++){
      const f=1-(i/w)**2-(j/d)**2
      if(f<0)continue
      const r=Math.sqrt(f)*h
      for(let k=Math.ceil(-r);k<=r;k++)set(x+i,z+j,y+k,m)
    }
  }
  function plate(corners,h,m){
    const points=corners.map(([x,z,y])=>({x,z,y})),a=points[0]
    for(let q=1;q<points.length-1;q++){
      const b=points[q],d=points[q+1],den=(b.z-d.z)*(a.x-d.x)+(d.x-b.x)*(a.z-d.z)
      if(!den)continue
      for(let x=Math.floor(Math.min(a.x,b.x,d.x));x<=Math.ceil(Math.max(a.x,b.x,d.x));x++)
      for(let z=Math.floor(Math.min(a.z,b.z,d.z));z<=Math.ceil(Math.max(a.z,b.z,d.z));z++){
        const u=((b.z-d.z)*(x-d.x)+(d.x-b.x)*(z-d.z))/den
        const v=((d.z-a.z)*(x-d.x)+(a.x-d.x)*(z-d.z))/den
        if(u<-.001||v<-.001||u+v>1.001)continue
        const y=R(a.y*u+b.y*v+d.y*(1-u-v))
        for(let k=0;k<h;k++)set(x,z,y-k,m)
      }
    }
  }
  function rod(a,b,r,m){
    const du=b[0]-a[0],dv=b[1]-a[1],dw=b[2]-a[2],n=Math.max(1,Math.abs(du),Math.abs(dv),Math.abs(dw))
    for(let i=0;i<=n;i++)box(R(a[0]+du*i/n),R(a[1]+dv*i/n),R(a[2]+dw*i/n),r,r,r,m)
  }
  function build(){
    const list=[]
    for(let k=0;k<H;k++)for(let j=0;j<D;j++)for(let i=0;i<W;i++){
      const p=k*slice+j*W+i,m=cells[p]
      if(!m)continue
      const l=Number(!!cells[p-1]),r=Number(!!cells[p+1]),n=Number(!!cells[p-W]),s=Number(!!cells[p+W]),a=Number(!!cells[p+slice]),b=Number(!!cells[p-slice])
      if(a&&b&&l&&r&&n&&s)continue
      const free=4-(l+r+n+s),g=((p*13+Math.imul(p^5197,7367))&255)/255-.5
      const occ=(+!!cells[p+slice-1])+(+!!cells[p+slice+1])+(+!!cells[p+slice+W])+(+!!cells[p+slice-W])
      list.push(i-u0,j-z0,k-y0,m,(r-l),(s-n),.96-.145*a+.055*(b-a)+.18*(free>=2)-.05*occ+.15*g)
    }
    const v=Float32Array.from(list),cache=new Map(),L=Math.ceil(Math.hypot(W,D))+8,B=Math.ceil(L*.70+H*.76)+10
    const center=L>>1,h=B>>1
    const depth=new Int16Array(L*B)
    function face(dir){
      const angle=dir*TAU/turns,cs=Math.cos(angle),sn=Math.sin(angle)
      const c=sheet(L,B),im=c.createImageData(L,B),data=new Uint32Array(im.data.buffer)
      depth.fill(-32000)
      const shade=(v,light)=>Math.max(0,Math.min(255,R(v*light)))
      const hx=-cs*.27+sn*.16,hz=-sn*.27-cs*.16
      let x0=L,x1=0,y0=B,y1=0
      for(let i=0;i<v.length;i+=7){
        const x=v[i],z=v[i+1],y=v[i+2],m=v[i+3]
        const u=R(x*cs+z*sn)+center,z1=z*cs-x*sn
        const b=R(z1*.70-y*.714)+h,j=b*L+u
        const d=R((z1*.714+y*.70)*64)
        if(d<depth[j]&&d<depth[j+L]&&d<depth[j+1])continue
        const color=swatches[m],light=m>=20?1:cap(v[i+6]+v[i+4]*hx+v[i+5]*hz,.43,1.49)
        const rgb=0xff000000|(shade(color&255,light)<<16)|(shade((color>>8)&255,light)<<8)|shade((color>>16)&255,light)
        if(d>depth[j]){depth[j]=d;data[j]=rgb}
        if(d-30>depth[j+L]){depth[j+L]=d-30;data[j+L]=rgb}
        if(d-36>depth[j+1]){depth[j+1]=d-36;data[j+1]=rgb}
        x0=Math.min(u,x0);x1=Math.max(u,x1);y0=Math.min(b,y0);y1=Math.max(b,y1)
      }
      for(let y=y0-1;y<=y1+2;y++)for(let x=x0-1;x<=x1+2;x++){
        const j=y*L+x
        if(!data[j]&&(depth[j-1]>-32000||depth[j+1]>-32000||depth[j-L]>-32000||depth[j+L]>-32000))
          data[j]=0xff261421
      }
      c.putImageData(im,0,0)
      cache.set(dir,c.canvas)
      return c.canvas
    }
    return {
      count:v.length/7,layers:H,
      sprite(angle){
        const d=((R(angle*turns/TAU)%turns)+turns)%turns
        return cache.get(d)||face(d)
      },
      draw(ctx,x,y,size,angle){
        const image=this.sprite(angle)
        ctx.drawImage(image,R(x-center*size),R(y-h*size),R(L*size),R(B*size))
      }
    }
  }
  return {box,disk,egg,plate,rod,build}
}
