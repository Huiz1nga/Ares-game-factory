import * as T from 'three'
export function atmosphere(scene,tex,sun){
  const sky=new T.Mesh(new T.SphereGeometry(820,36,20),new T.ShaderMaterial({
    uniforms:{grit:{value:tex},sun:{value:sun}},
    side:T.BackSide,depthWrite:false,vertexShader:`
    varying vec3 d;
    void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}
    `,fragmentShader:`
    varying vec3 d; uniform vec3 sun;uniform sampler2D grit;
    float n(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return textureLod(grit,(i+f+.5)/512.,0.).r;
    }
    float weather(vec2 p){
      mat2 rot=mat2(1.61,1.36,-1.36,1.61);
      float value=0.,amp=.458;
      for(int i=0;i<8;i++){
        value+=amp*n(p);p=rot*p+vec2(3.1,9.2);amp*=.535;
      }
      return value;
    }
    void main(){
      vec3 r=normalize(d);
      float u=max(.0,r.y),l=length(sun-r);
      vec2 p=r.xz/(.097+u)*4.4+vec2(18.,-9.);
      float t=weather(p*1.78+vec2(2.68,-6.9));
      t=.63*t+.37*weather(p*.92);
      float rift=exp(-24.*dot(r-vec3(.244,.65,-.72),r-vec3(.244,.65,-.72)));
      float cover=t+.234*smoothstep(.12,.335,u)-.031*exp(-l*6.)-.215*rift;
      float dense=smoothstep(.457,.67,cover);
      float edge=1.-smoothstep(.0,.092,abs(cover-.491));
      float forward=exp(-l*3.3);
      vec3 cold=mix(vec3(1.,.98,.97),vec3(.046,.155,.313),smoothstep(.01,.425,u));
      vec3 blue=mix(cold,vec3(1.56,.86,.47),pow(forward,.66));
      vec3 shadow=mix(vec3(.245,.268,.304),vec3(.064,.095,.134),smoothstep(.48,.75,cover));
      shadow+=vec3(.77,.362,.166)*pow(forward,1.68)*(1.4-dense);
      vec3 col=mix(blue,shadow,smoothstep(.473,.591,cover));
      col+=vec3(1.,.493,.19)*edge*(.07+forward*forward*2.31)*(1.14-t);
      col+=vec3(2.1,.916,.319)*rift*(1.-dense+.76*edge);
      col+=vec3(1.,.425,.119)*(.0035/(.00068+l*l))*(1.-.865*dense);
      float disc=1.-smoothstep(.011,.014,l);
      col+=vec3(43.,31.,19.)*disc;
      col=mix(vec3(.71,.731,.735),col,smoothstep(.01,.146,u));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}))
  sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky)
}
