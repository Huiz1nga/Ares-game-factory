import * as T from 'three'
import {V} from './geo.js'

// The full scene, including fog, spray and lights, stays linear until this pass.
export class Optics {
 constructor(sun){
   const format={type:T.HalfFloatType,depthBuffer:false}
   this.hdr=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,samples:4})
   this.bright=new T.WebGLRenderTarget(8,8,format)
   this.blur=new T.WebGLRenderTarget(8,8,format)
   this.scene=new T.Scene()
   this.eye=new T.OrthographicCamera(-1,1,1,-1,.01,3)
   this.eye.position.z=1
   this.sun=sun
   this.uv=V()
   const vertexShader=`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`
   const uniforms={raw:{value:this.hdr.texture},light:{value:this.bright.texture},halo:{value:this.blur.texture},solar:{value:this.uv},pixel:{value:new T.Vector2()},screen:{value:new T.Vector2()}}
   this.uniforms=uniforms
   const shader=body=>new T.ShaderMaterial({depthWrite:false,depthTest:false,vertexShader,uniforms,fragmentShader:`
      varying vec2 q;uniform vec2 pixel,screen;uniform vec3 solar;uniform sampler2D raw,light,halo;
      const vec3 lum=vec3(.2126,.7152,.0722);
      vec3 excess(vec3 c){float y=max(max(c.r,c.b),c.g);return min(vec3(13.),c*smoothstep(.78,2.15,y));}
      void main(){`+body+'\n}'})
   this.pick=shader(`
      vec2 h=pixel*.92;
      vec3 glow=excess(texture2D(raw,q+h).rgb)+excess(texture2D(raw,q-h).rgb)
         +excess(texture2D(raw,q+vec2(-h.x,h.y)).rgb)+excess(texture2D(raw,q+vec2(h.x,-h.y)).rgb);
      gl_FragColor=vec4(glow*.25,1.);
   `)
   this.horizontal=shader(`
      vec3 c=vec3(0.);
      for(int i=-7;i<=7;i++){
        float x=float(i);
        c+=texture2D(light,q+pixel*vec2(x*4.,0.)).rgb*exp(-.092*x*x);
      }
      gl_FragColor=vec4(c*.172,1.);
   `)
   this.final=shader(`
      vec3 color=texture2D(raw,q).rgb;
      vec3 bloom=vec3(0.);
      for(int i=-7;i<=7;i++){
        float x=float(i);
        bloom+=texture2D(halo,q+pixel*vec2(0.,x*4.)).rgb*exp(-.128*x*x);
      }
      color+=bloom*.029;
      vec2 ray=solar.xy-q;
      float l=length(ray*vec2(screen.x/screen.y,1.));
      if(solar.z>0. && l<.67){
        float strength=dot(texture2D(halo,solar.xy).rgb,lum);
        float pass=smoothstep(.52,3.5,strength);
        float streaks=0.;
        for(int i=0;i<21;i++){
          vec2 at=q+ray*(float(i)/21.);
          streaks+=min(1.,dot(texture2D(light,at).rgb,lum))*.0476;
        }
        color+=vec3(1.,.48,.165)*(0.67*streaks+.078)*exp(-l*6.25)*pass;
      }
      // Warm shoulders and cool diffuse shade with a very gentle lens falloff.
      float brightness=dot(color,lum);
      vec3 tint=mix(vec3(.96,1.008,1.08),vec3(1.035,.998,.96),smoothstep(.04,.62,brightness));
      color*=tint*(1.-.59*dot(q-.5,q-.5));
      color=max(color-vec3(.0011),vec3(0.));
      // Rational toe and shoulder, preserving narrow red tail lights.
      vec3 a=color*.981;
      vec3 graded=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);
      vec3 outp=mix(vec3(dot(graded,lum)),graded,1.017);
      gl_FragColor=vec4(max(vec3(.0016,.00189,.00236),outp),1.);
      #include <colorspace_fragment>
      float film=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      gl_FragColor.rgb+=film*.012;
   `)
   this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.pick);this.scene.add(this.quad)
 }
 resize(w,h){
   this.hdr.setSize(w,h)
   for(const rt of [this.bright,this.blur])rt.setSize(Math.max(1,w>>2),Math.max(1,h>>2))
   this.uniforms.pixel.value.set(1/w,1/h);this.uniforms.screen.value.set(w,h)
 }
 draw(r,scene,camera){
   r.setRenderTarget(this.hdr);r.render(scene,camera)
   this.uv.copy(this.sun).multiplyScalar(600).add(camera.position).project(camera)
   this.uv.x=this.uv.x*.5+.5;this.uv.y=this.uv.y*.5+.5
   this.uv.z=this.uv.z<1&&this.uv.x>0&&this.uv.x<1&&this.uv.y>0&&this.uv.y<1?1:0
   this.quad.material=this.pick;r.setRenderTarget(this.bright);r.render(this.scene,this.eye)
   this.quad.material=this.horizontal;r.setRenderTarget(this.blur);r.render(this.scene,this.eye)
   this.quad.material=this.final;r.setRenderTarget(null);r.render(this.scene,this.eye)
 }
 dispose(){for(const e of [this.hdr,this.bright,this.blur,this.pick,this.horizontal,this.final,this.quad.geometry])e.dispose()}
}
