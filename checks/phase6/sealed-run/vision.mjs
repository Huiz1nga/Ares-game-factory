// Standalone reimplementation of the public 64×36 comparator, plus an independent J column.
// Accumulate significant primitives even on a small cache. Keep raster evidence separate.
export function vision(L){
  const marks=new WeakMap(),last=new WeakMap(),undo=[]
  const packet=()=>({old:new Set(),paths:new Map()})
  const data=canvas=>{if(!marks.has(canvas))marks.set(canvas,packet());return marks.get(canvas)}
  function old(ctx,x,y){
    const m=ctx.getTransform()
    const X=Math.round((m.a*x+m.c*y+m.e)/15),Y=Math.round((m.b*x+m.d*y+m.f)/15)
    if(X>=0&&Y>=0&&X<64&&Y<36)data(ctx.canvas).old.add(X+Y*64)
  }
  function record(ctx,x,y,w,h,type){
    const m=ctx.getTransform()
    const px=m.a*x+m.c*y+m.e,py=m.b*x+m.d*y+m.f
    const dx=m.a*w+m.c*h,dy=m.b*w+m.d*h
    const len=Math.hypot(dx,dy)
    if(!Number.isFinite(len+px+py)||len<L.longMark||px<0||py<0||px>=ctx.canvas.width||py>=ctx.canvas.height)return
    const key=[Math.floor(px/12),Math.floor(py/12),type,Math.floor((Math.atan2(dy,dx)/Math.PI+1)*4+.5)%4].join('/')
    data(ctx.canvas).paths.set(key,[px,py,dx,dy,type])
  }
  function intercept(proto,key,body){
    const orig=proto[key]
    if(!orig)return
    proto[key]=function(...args){body.call(this,...args);return orig.apply(this,args)}
    undo.push(()=>proto[key]=orig)
  }
  for(const p of [globalThis.CanvasRenderingContext2D?.prototype,globalThis.OffscreenCanvasRenderingContext2D?.prototype].filter(Boolean)){
    for(const key of ['fillText','strokeText']){
      const orig=p[key];p[key]=()=>{};undo.push(()=>p[key]=orig)
    }
    intercept(p,'beginPath',function(){last.delete(this)})
    intercept(p,'moveTo',function(x,y){last.set(this,[x,y])})
    for(const key of ['lineTo','arc','ellipse','bezierCurveTo','quadraticCurveTo','rect','fillRect','roundRect']){
      intercept(p,key,function(...a){
        const i=key==='bezierCurveTo'?4:key==='quadraticCurveTo'?2:0,x=a[i],y=a[i+1]
        if(this.canvas.width>=900&&this.canvas.height>=250)old(this,x,y)
        if(key.endsWith('To')){
          const point=last.get(this)
          if(point)record(this,(x+point[0])/2,(y+point[1])/2,x-point[0],y-point[1],0)
          last.set(this,[x,y])
        }else if(key==='arc'||key==='ellipse'){
          record(this,x,y,2*a[2],key==='arc'?2*a[2]:2*a[3],1)
          last.delete(this)
        }else{
          record(this,x+a[2]/2,y+a[3]/2,a[2],a[3],2)
          if(key!=='fillRect')last.delete(this)
        }
      })
    }
    intercept(p,'drawImage',function(img,...a){
      if(img===this.canvas||!marks.has(img)||!img.height||!img.width)return
      const ref=marks.get(img)
      const [sx,sy,sw,sh,dx,dy,w,h]=a.length===8?a:[0,0,img.width,img.height,a[0],a[1],a[2]??img.width,a[3]??img.height]
      if(a.length<=4)for(const q of ref.old)old(this,dx+q%64*15*w/img.width,dy+Math.floor(q/64)*15*h/img.height)
      for(const [x,y,u,v,t] of ref.paths.values()){
        if(x>=sx&&x<sx+sw&&y>=sy&&y<sy+sh)record(this,dx+(x-sx)*w/sw,dy+(y-sy)*h/sh,u*w/sw,v*h/sh,t)
      }
    })
  }
  function grid(rgba,size){
    const w=960/size,h=540/size
    const rgb=new Float64Array(w*h*3)
    for(let y=0;y<540;y++)for(let x=0;x<960;x++){
      const k=3*(Math.floor(y/size)*w+Math.floor(x/size)),i=(960*y+x)*4
      rgb[k]+=rgba[i];rgb[k+1]+=rgba[i+1];rgb[k+2]+=rgba[i+2]
    }
    for(let j=0;j<rgb.length;j++)rgb[j]/=size*size
    return {w,h,rgb}
  }
  function oldEdges(img){
    const {w,h,rgb}=grid(img,15),scores=[]
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      let max=0
      for(let k=0;k<3;k++){
        const a=3*(y*w+x)+k
        max=Math.max(max,Math.abs(rgb[a]-rgb[a+3]),Math.abs(rgb[a]-rgb[a+3*w]))
      }
      scores.push(max)
    }
    const cutoff=Math.max(12,scores.slice().sort((a,b)=>b-a)[Math.floor(scores.length*.10)])
    return scores.flatMap((v,i)=>v>=cutoff?[i]:[])
  }
  function ridges(img,size){
    const {w,h,rgb}=grid(img,size)
    const strength=new Float32Array(w*h),angle=new Int8Array(w*h)
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const k=y*w+x
      let best=0,dir=0
      for(let c=0;c<3;c++){
        const i=k*3+c,dx=rgb[i+3]-rgb[i-3],dy=rgb[i+3*w]-rgb[i-3*w]
        const mag=dx*dx+dy*dy
        if(mag>best){best=mag;dir=Math.round(4*Math.atan2(dy,dx)/Math.PI+4)%4}
      }
      strength[k]=Math.sqrt(best);angle[k]=dir
    }
    const pts=[]
    for(let k=0;k<strength.length;k++){
      const v=strength[k],a=angle[k]
      if(v<L.contrast)continue
      const d=[1,w+1,w,w-1][a]
      if(v>=strength[k-d]&&v>strength[k+d])pts.push(k*4+a)
    }
    return pts
  }
  const pixelTotal=960*540
  function grab(ctx,paint){
    marks.set(ctx.canvas,packet())
    paint()
    const v=data(ctx.canvas),img=ctx.getImageData(0,0,960,540).data
    if(img.length!==pixelTotal*4)throw Error('frame size')
    return {legacy:[...v.old],edges:oldEdges(img),paths:[...v.paths.keys()],fine:ridges(img,6),coarse:ridges(img,12)}
  }
  const jaccard=(a,b,min)=>{
    const y=new Set(b)
    if(Math.min(a.length,b.length)<min)return null
    const n=a.filter(k=>y.has(k)).length
    return 1-n/(a.length+b.length-n)
  }
  function visible(a,b,w,h){
    if(Math.min(a.length,b.length)<L.rasterMin)return null
    function unmatched(before,after){
      const target=new Set(after),tiles=new Set()
      let n=0
      for(const v of before){
        const k=Math.floor(v/4),x=k%w,y=Math.floor(k/w)
        let seen=false
        for(let i=-1;i<=1&&!seen;i++)for(let j=-1;j<=1&&!seen;j++){
          if(x+i<0||x+i>=w||y+j<0||y+j>=h)continue
          if(target.has(v+4*(j*w+i)))seen=true
        }
        if(!seen){n++;tiles.add(Math.floor(x*6/w)+6*Math.floor(y*4/h))}
      }
      return {share:n/before.length,tiles:tiles.size}
    }
    const u=unmatched(a,b),v=unmatched(b,a)
    return {share:Math.min(u.share,v.share),tiles:Math.min(u.tiles,v.tiles)}
  }
  function compare(a,b){
    const frames=a.map((x,i)=>{
      const y=b[i]
      const legacy=jaccard(x.legacy,y.legacy,L.oldMin),edges=jaccard(x.edges,y.edges,L.oldMin)
      const marks=jaccard(x.paths,y.paths,L.marksMin),fine=visible(x.fine,y.fine,160,90),coarse=visible(x.coarse,y.coarse,80,45)
      const verdict=marks==null||!fine||!coarse?null:
        marks>=L.markNovel&&[fine,coarse].every(p=>p.share>=L.novel&&p.tiles>=L.minTiles)
      return {legacy,edges,marks,fine,coarse,verdict,occupied:[x.legacy.length,y.legacy.length]}
    })
    function count(k,t){
      if(frames.filter(f=>f[k]!=null).length<L.pairedFrames)return null
      return frames.filter(f=>f[k]!=null&&f[k]>=t).length>=L.pairedFrames
    }
    const old=[count('legacy',L.oldDistance),count('edges',L.oldDistance)]
    return {legacy:old.includes(null)?null:old.every(Boolean),strict:count('verdict',1),frames}
  }
  return {grab,compare,close(){while(undo.length)undo.pop()()}}
}
