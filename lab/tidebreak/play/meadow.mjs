import {squash,rng,shadowAtlas} from './valley.mjs'
import {quad,terrain,growth,flat,ink,finish} from './grass-shaders.mjs'
function compile(g,vs,fs){
  const prog=g.createProgram()
  for(const [type,src]of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
    const shader=g.createShader(type)
    g.shaderSource(shader,src);g.compileShader(shader)
    if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
    g.attachShader(prog,shader);g.deleteShader(shader)
  }
  g.linkProgram(prog)
  if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog))
  const locations={}
  for(let j=0;j<g.getProgramParameter(prog,g.ACTIVE_UNIFORMS);j++){
    const k=g.getActiveUniform(prog,j).name
    locations[k.replace('[0]','')]=g.getUniformLocation(prog,k)
  }
  return {prog,u:locations}
}
export function meadow(canvas,items,{lite=false}={}){
  const g=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,powerPreference:lite?'low-power':'high-performance'})
  if(!g)throw Error('WebGL 2 unavailable')
  const hill=compile(g,quad,terrain),blades=compile(g,growth,flat),sprites=compile(g,quad,ink),grade=compile(g,quad,finish)
  const textures=[],targets=[]
  function tex(n,smooth=false){
    const t=g.createTexture()
    textures.push(t)
    g.activeTexture(g.TEXTURE0+n);g.bindTexture(g.TEXTURE_2D,t)
    for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,smooth?g.LINEAR:g.NEAREST)
    for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,n===0?g.REPEAT:g.CLAMP_TO_EDGE)
    return t
  }
  function target(...list){
    const f=g.createFramebuffer(),buffers=[]
    targets.push(f);g.bindFramebuffer(g.FRAMEBUFFER,f)
    for(const [i,tex]of list.entries()){
      buffers.push(g.COLOR_ATTACHMENT0+i)
      g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,tex,0)
    }
    g.drawBuffers(buffers)
    return f
  }
  const dice=rng(56741),noise=Uint8Array.from({length:256*256*4},()=>Math.floor(dice()*256))
  tex(0,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,256,256,0,g.RGBA,g.UNSIGNED_BYTE,noise)
  tex(1,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,shadowAtlas(items))
  const flatFilm=tex(2),flow=tex(3),front=tex(4)
  const land=target(flatFilm,flow),over=target(flatFilm)
  let w=0,h=0
  function resize(W,H){
    if(w===W&&h===H)return
    canvas.width=w=W;canvas.height=h=H
    for(let i=2;i<=4;i++){
      g.activeTexture(g.TEXTURE0+i)
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null)
    }
    for(const f of targets){
      g.bindFramebuffer(g.FRAMEBUFFER,f)
      if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Render targets unavailable')
    }
    g.viewport(0,0,w,h)
  }
  const xy=new Float32Array(14*4),history=new Float32Array(24)
  function begin({x,z,unit,t,jetA,jetB,foilA,foilB,hero,marks=[],trail=[],power=0,ground=true,plants=true}){
    g.bindFramebuffer(g.FRAMEBUFFER,land)
    g.disable(g.BLEND)
    g.useProgram(hill.prog)
    let u=hill.u
    g.uniform2f(u.size,w,h);g.uniform2f(u.cam,x,z);g.uniform1f(u.unit,unit);g.uniform1f(u.t,t)
    g.uniform1i(u.grain,0);g.uniform1i(u.mask,1)
    g.uniform4fv(u.jetA,jetA);g.uniform4fv(u.jetB,jetB)
    g.uniform4fv(u.foilA,foilA||[0,0,0,0]);g.uniform4fv(u.foilB,foilB||[0,0,0,0])
    g.uniform3f(u.stepA,hero.x,hero.z,ground?1:.37)
    g.uniform2f(u.trail,.62,power);g.uniform2f(u.face,hero.dx,hero.dz)
    const recent=Math.min(6,trail.length)
    for(let i=0;i<recent;i++){
      const a=trail[trail.length-i-1]
      history[i*4]=a.x;history[i*4+1]=a.z;history[i*4+2]=a.age;history[i*4+3]=a.wet
    }
    g.uniform1i(u.countHistory,recent);g.uniform4fv(u.memory,history)
    const n=Math.min(marks.length,14)
    for(let i=0;i<n;i++){
      const a=marks[marks.length-1-i]
      xy[i*4]=a.x;xy[i*4+1]=a.z;xy[i*4+2]=a.size;xy[i*4+3]=a.age
    }
    g.uniform1i(u.sites,n);g.uniform4fv(u.marks,xy)
    g.drawArrays(g.TRIANGLES,0,3)
    g.bindFramebuffer(g.FRAMEBUFFER,over)
    if(!plants)return 0
    g.useProgram(blades.prog);u=blades.u
    const pitch=Math.max(lite?.105:.072,(lite?2.40:1.51)/unit)
    const nx=Math.ceil(w/unit/pitch)+12,ny=Math.ceil(h/(unit*squash*pitch))+18
    g.uniform2f(u.size,w,h);g.uniform2f(u.cam,x,z);g.uniform1f(u.unit,unit)
    g.uniform1i(u.field,3);g.uniform1i(u.grain,0);g.uniform1f(u.pitch,pitch)
    g.uniform1i(u.across,nx)
    g.uniform2f(u.begin,Math.floor(x/pitch-nx/2),Math.floor(z/pitch-ny/2))
    g.drawArraysInstanced(g.TRIANGLES,0,3,nx*ny)
    return nx*ny
  }
  function end(layer,dusk,flash=0,hit=0){
    g.activeTexture(g.TEXTURE4)
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
    g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,layer)
    g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA)
    g.useProgram(sprites.prog);g.uniform2f(sprites.u.size,w,h);g.uniform1i(sprites.u.image,4)
    g.drawArrays(g.TRIANGLES,0,3)
    g.disable(g.BLEND)
    g.bindFramebuffer(g.FRAMEBUFFER,null)
    g.useProgram(grade.prog);g.uniform2f(grade.u.size,w,h);g.uniform1i(grade.u.image,2)
    g.uniform1f(grade.u.dusk,dusk);g.uniform1f(grade.u.flash,flash);g.uniform1f(grade.u.hit,hit)
    g.drawArrays(g.TRIANGLES,0,3)
  }
  function dispose(){
    for(const t of textures)g.deleteTexture(t)
    for(const f of targets)g.deleteFramebuffer(f)
    for(const p of [hill,blades,sprites,grade])g.deleteProgram(p.prog)
  }
  return {begin,end,resize,dispose}
}
