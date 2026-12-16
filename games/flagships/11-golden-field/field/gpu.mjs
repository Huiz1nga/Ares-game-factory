import * as shader from './shaders.mjs'
import {rng} from '../play/valley.mjs'
export function renderer(canvas){
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:false})
 if(!gl)throw Error('需要开启 WebGL 2 和浏览器图形加速')
 const program=(vs,fs)=>{
  const p=gl.createProgram()
  for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
   gl.attachShader(p,sh);gl.deleteShader(sh)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  const cache={}
  return {p,u:name=>cache[name]??(cache[name]=gl.getUniformLocation(p,name))}
 }
 const field=program(shader.quad,shader.ground),grass=program(shader.blades,shader.simple),herbs=program(shader.herbs,shader.simple),mesh=program(shader.block,shader.armour)
 const noise=new Uint8Array(256*256*4),rand=rng(863)
 for(let i=0;i<noise.length;i++)noise[i]=rand()*256
 function tex(unit,n,data){
  gl.activeTexture(gl.TEXTURE0+unit)
  const a=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,a)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
  return a
 }
 tex(0,256,noise)
 const shadows=tex(1,1024,null),fb=gl.createFramebuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadows,0)
 // Shared chamfered cuboid. Each vertex stores its own bevel displacement.
 const verts=[]
 function facet(ps,n){
  const center=ps[0].map((v,i)=>v-ps[2][i])
  const b=ps[1].map((v,i)=>v-ps[0][i])
  const cross=center.slice(0,3).map((_,i)=>center[(i+1)%3]*b[(i+2)%3]-center[(i+2)%3]*b[(i+1)%3])
  if(cross.reduce((v,x,i)=>v+x*n[i],0)<0)ps.reverse()
  for(let j=1;j<ps.length-1;j++)for(let p of [ps[0],ps[j],ps[j+1]]){
   verts.push(...p.map(v=>Math.sign(v)*.5),...n,...p.map(v=>Math.abs(v)===1?-Math.sign(v):0))
  }
 }
 for(let i=0;i<3;i++)for(let s of [-1,1]){
  const u=(i+1)%3,v=(i+2)%3
  const point=(x,y,z)=>{let a=[];a[i]=x;a[u]=y;a[v]=z;return a}
  facet([point(2*s,1,1),point(2*s,-1,1),point(2*s,-1,-1),point(2*s,1,-1)],point(s,0,0))
  for(let j of [-1,1])facet([point(2*s,j,1),point(s,2*j,1),point(s,2*j,-1),point(2*s,j,-1)],point(s,j,0))
 }
 for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1])
  facet([[2*x,y,z],[x,2*y,z],[x,y,2*z]],[x,y,z])
 const count=verts.length/9
 const vao=gl.createVertexArray();gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW)
 const attr=(i,size,stride,offset,d=0)=>{
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride*4,offset*4);gl.vertexAttribDivisor(i,d)
 }
 attr(0,3,9,0);attr(1,3,9,3);attr(7,3,9,6)
 const pool=new Float32Array(16384*20)
 const buf=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,pool.byteLength,gl.DYNAMIC_DRAW)
 for(let i=0;i<5;i++)attr(i+2,i===4?4:3,20,i*3,1)
 attr(8,4,20,16,1)
 let offset=0,actors=0,tag=0,echoStart=0
 // Local X, Y, Z basis after yaw, pitch, roll.
 function box(x,y,z,w,h,d,rgb,yaw=0,tilt=0,roll=0,lit=0,bevel=0,tx=0,tz=0,sweep=0){
  if(offset>=pool.length)return
  let a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(tilt),s=Math.sin(tilt),u=Math.cos(roll),v=Math.sin(roll)
  let i=offset
  pool[i++]=x;pool[i++]=y;pool[i++]=z
  pool[i++]=(a*u+b*s*v)*w;pool[i++]=c*v*w;pool[i++]=(-b*u+a*s*v)*w
  pool[i++]=(-a*v+b*s*u)*h;pool[i++]=c*u*h;pool[i++]=(b*v+a*s*u)*h
  pool[i++]=b*c*d;pool[i++]=-s*d;pool[i++]=a*c*d
  pool[i++]=(rgb>>16)/255;pool[i++]=(rgb>>8&255)/255;pool[i++]=(rgb&255)/255;pool[i++]=lit+tag
  pool[i++]=bevel;pool[i++]=tx;pool[i++]=tz;pool[i++]=sweep;offset=i
 }
 const tracks=new Float32Array(48*4),flow=new Float32Array(28*3),scars=new Float32Array(32*4)
 function render(state,cam,lite,silhouette){
  const solids=echoStart||offset
  echoStart=tag=0
  const {x,z,k,w,h}=cam
  const ab=state.p
  let nt=0,ns=0
  for(const a of state.tracks.slice(-28)){
   flow.set([a.dx||0,a.dz||0,a.age||0],nt*3)
   tracks.set([a.x,a.z,a.power,a.r],4*nt++)
  }
  const nf=nt
  for(const a of state.imprints.slice(-15))tracks.set([a.x,a.z,a.power,a.r],4*nt++)
  for(const a of state.mobs)if(a.kind!=='drone')tracks.set([a.x,a.z,.96,a.kind==='tank'?1.76:1.17],4*nt++)
  for(const a of state.scars.slice(-32))scars.set([a.x,a.z,a.r,state.t-a.t],4*ns++)
  function use({p,u},land=false){
   gl.useProgram(p)
   gl.uniform1f(u('dim'),cam.dim||0)
   gl.uniform2f(u('cam'),x,z);gl.uniform2f(u('size'),w,h);gl.uniform1f(u('scale'),k)
   if(!land)return
   gl.uniform1f(u('time'),state.t);gl.uniform1f(u('route'),state.showcase?-1:state.route)
   gl.uniform1i(u('grain'),0);gl.uniform1i(u('shade'),1)
   gl.uniform4f(u('hero'),ab.x,ab.z,ab.gliding?.66:1,ab.dash>0||ab.rush?2.05:1.38+ab.y*.23)
   gl.uniform1i(u('nf'),nf)
   if(nf)gl.uniform3fv(u('flowField'),flow,0,nf*3)
   gl.uniform1i(u('nt'),nt);gl.uniform1i(u('ns'),ns)
   if(nt)gl.uniform4fv(u('tracks'),tracks,0,nt*4)
   if(ns)gl.uniform4fv(u('scars'),scars,0,ns*4)
  }
  gl.bindVertexArray(vao);gl.bufferSubData(gl.ARRAY_BUFFER,0,pool,0,offset)
  if(silhouette){
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h)
   gl.clearColor(.036,.031,.088,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.clearColor(0,0,0,1)
   gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);use(mesh)
   gl.uniform1i(mesh.u('casting'),2)
   gl.bufferSubData(gl.ARRAY_BUFFER,0,pool,actors,offset-actors)
   gl.drawArraysInstanced(gl.TRIANGLES,0,count,(offset-actors)/20)
   offset=0;return
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,1024,1024)
  gl.disable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.CULL_FACE)
  use(mesh);gl.uniform1i(mesh.u('casting'),1)
  gl.drawArraysInstanced(gl.TRIANGLES,0,count,solids/20)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null)
  gl.viewport(0,0,w,h);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST)
  gl.clear(gl.DEPTH_BUFFER_BIT)
  use(field,true);gl.drawArrays(gl.TRIANGLES,0,3)
  if(!state.showcase){
  use(grass,true)
  const pitch=lite?.073:.045,cols=Math.ceil(w/k/pitch)+30,rows=Math.ceil(h/k/.6/pitch)+52
  gl.uniform2f(grass.u('origin'),Math.floor(x/pitch-cols/2),Math.floor(z/pitch-rows/2)+9)
  gl.uniform1i(grass.u('cols'),cols);gl.uniform1f(grass.u('pitch'),pitch)
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,10,cols*rows)
  // Sparse broadleaf plants, verge clumps and separate flower stalks.
  use(herbs,true)
  const gap=lite?.298:.212,nx=Math.ceil(w/k/gap)+9,nz=Math.ceil(h/k/.6/gap)+16
  gl.uniform2f(herbs.u('origin'),Math.floor(x/gap-nx/2),Math.floor(z/gap-nz/2)+3)
  gl.uniform1i(herbs.u('cols'),nx);gl.uniform1f(herbs.u('pitch'),gap)
  gl.drawArraysInstanced(gl.TRIANGLES,0,36,nx*nz)
  }
  gl.bindVertexArray(vao);gl.enable(gl.CULL_FACE)
  use(mesh);gl.uniform1i(mesh.u('casting'),0)
  gl.drawArraysInstanced(gl.TRIANGLES,0,count,offset/20)
  offset=0
 }
 return {box,render,mark(){actors=offset;tag=2},markEcho(){echoStart=offset;tag=0}}
}
