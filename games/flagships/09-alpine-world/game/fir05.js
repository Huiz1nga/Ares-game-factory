// Procedural winter spruce branch atlas. Each patch is a single branch
// with independently supported drifts and individual aged needle sprays.
export function winterFir(T,stream,own,mobile){
  const {cos,sin,floor,PI,pow,max,min,abs,sqrt}=Math
  const tau=2*PI
  function foliage(){
    const R=stream(7451),sheet=document.createElement('canvas')
    sheet.width=sheet.height=1024
    const g=sheet.getContext('2d',{willReadFrequently:true})
    const detail=mobile?null:new Uint8Array(1024*1024*4)
    if(detail)new Uint32Array(detail.buffer).fill(0xffff8080)
    const greens=['#111e1d','#172722','#1b3029','#223929','#304031','#343e2a','#475137','#596544','#778052','#9d985e']
    const stroke=(x,y,X,Y,w,color)=>{
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y)
      g.lineWidth=w;g.strokeStyle=color;g.stroke()
    }
    g.lineCap='round'
    for(let tile=0;tile<7;tile++){
      const baseX=(tile%2)*512,baseY=floor(tile/2)*256
      const load=[.025,.064,.135,.32,.46,.61,.83][tile]
      g.save();g.translate(baseX,baseY)
      g.beginPath();g.rect(5,4,502,248);g.clip()
      const height=new Float32Array(512*256)
      // Snow depth on a thorny skeleton. Non-circular kernels and
      // feathered grains keep the arm of each deposit asymmetrical.
      function drift(x,y,r,s){
        for(let v=max(4,floor(y-s));v<=min(249,y+s);v++){
          const e=((v-y)/s)**2
          for(let u=max(4,floor(x-r));u<=min(506,x+r);u++){
            const w=1-e-((u-x)/r)**2
            if(w<=0)continue
            const k=v*512+u
            height[k]=max(height[k],w*r*s)
          }
        }
      }
      function ridge(axis,start,reach,radius){
        let tilt=0
        const parts=6+floor(reach*13)
        for(let j=0;j<=parts;j++){
          const t=j/parts,[x,y]=axis(start+reach*t)
          tilt=tilt*.68+R()-.5
          const r=radius*(.86+.28*tilt+.22*R())*sqrt(1-.76*t*t)
          drift(x+tilt*3,y,r,r*(.7+.48*R()))
          for(let b=0;b<12;b++){
            const a=R()*tau,w=(.62+.53*R())*r,c=(.07+.29*R())*r
            drift(x+cos(a)*w,y+sin(a)*w,c,c*(.72+.68*R()))
          }
        }
      }
      // New tip growth has shorter, lighter needles. Twigs turn upwards
      // at the tip though their base is deflected by snow.
      function spray(x,y,a,len,size,age){
        const u=cos(a),v=sin(a)
        stroke(x,y,x+len*u,y+len*v,2.4*size,'#3a3120')
        const count=mobile?14:24
        for(let k=0;k<count;k++){
          const t=R(),s=k%2?1:-1,d=(R()-.5)*size*3.5
          const X=x+len*u*t+d*v,Y=y+len*v*t-d*u
          const L=(6.6+R()*12.5)*size*(1-.38*t*t)
          const theta=a+s*(.34+R()*.96)*(1-.36*t*t)
          const tint=greens[floor(min(9.89,R()*4+age*.78+.54*t+(R()>.94?2.4:0)))]
          stroke(X,Y,X+L*cos(theta),Y+L*sin(theta),size*(.72+1.12*R()),tint)
        }
      }
      const rootH=33+8*R(),a0=R()*tau
      const stem=t=>[9+465*t,rootH+6*sin(t*8+a0)-10*t*t]
      const shoots=11+floor(5*R())
      let last=stem(0)
      for(let i=1;i<22;i++){
        const pt=stem(i/21)
        stroke(...last,...pt,8.8*(1-.75*i/21),'#443527');last=pt
      }
      for(let j=0;j<shoots;j++){
        const root=(j+.75*R())/(shoots+1),[x,y]=stem(root)
        let length=(.39+R()*.59)*(165+26*sin(root*4.9))*(1-.71*root*root)
        const s=R()<.32?-1:1,span=min((.27+.61*R())*length,(466-x)*.95),side=s<0?-min(.31*x,.44*span):span
        const wind=3+R()*15,sweep=R()*18
        const axis=t=>[x+side*t+sin(PI*t)*wind,y+length*t-sweep*t*t+sin(PI*t)*4]
        const age=R()*3.2
        let last=axis(0)
        for(let b=1;b<10;b++){
          const pt=axis(b/9)
          stroke(...last,...pt,5.5*(1-.68*b/9),'#312d24');last=pt
        }
        for(let b=0;b<13;b++){
          const d=b%2?1:-1,t=(b+.88*R())/13,pt=axis(t)
          const a=1.47-.47*s+d*(.19+.89*R())*(1-.41*t)
          const L=(10+R()*19)*(.91+.35*length/132)
          spray(...pt,a,L,.92+R()*.46,age)
        }
        spray(...last,1.41-.47*s+(R()-.5)*.92,13+R()*20,.86,age)
        if(R()<load+.21)ridge(axis,.01+R()*.19,.045+(.15+.62*R())*load,4+(.71+.72*R())*load*25)
      }
      for(let j=0;j<46;j++)spray(...stem((j+R())/47),R()*2.2-.15,16+R()*33,1.06,R()*4.2)
      for(let j=0;j<5;j++)spray(438+R()*25,21+R()*5,R()*.8-.06,10+R()*18,.82,R()*3)
      for(let j=0;j<8;j++){
        if(R()>.038+load*1.33)continue
        const x=(j+.2*R())/9
        ridge(stem,x,.08+.14*R(),(7+load*24)*(.6+.53*R()))
      }
      const layer=g.getImageData(baseX,baseY,512,256),pix=layer.data
      // Cast a very short sky occlusion over the tuft below each drift.
      // Derivatives resolve the snowy contours before mipmapping.
      for(let i=0;i<height.length;i++)height[i]=sqrt(height[i])
      for(let j=4;j<251;j++)for(let i=4;i<507;i++){
        const k=j*512+i,h=height[k],P=k*4
        const idx=4*((baseY+j)*1024+baseX+i)
        if(h>0){
          const ax=.26*(height[k-1]-height[k+1]),ay=.26*(height[k+512]-height[k-512])
          const gain=min(1,max(.31,.72+.213*min(h*.11,1)-.29*max(0,-ay)+.122*(R()-.5)-.065*abs(ax)))
          pix[P]=244*gain;pix[P+1]=244*gain+6;pix[P+2]=min(255,224*gain+33)
          pix[P+3]=255
          if(detail){
            const m=1/sqrt(1+ax*ax+ay*ay)
            detail[idx]=128+124*ax*m;detail[idx+1]=128+124*ay*m;detail[idx+2]=128+124*m
          }
        }else if(pix[P+3]!==0){
          const occlude=height[k-2048]>0?.54:height[k-5632]>0?.76:1
          pix[P]*=occlude;pix[P+1]*=occlude;pix[P+2]*=occlude
          if(detail){
            detail[idx]=128+105*(R()-.5);detail[idx+1]=128+104*(R()-.5)
          }
        }
      }
      g.putImageData(layer,baseX,baseY)
      g.restore()
    }
    g.save();g.translate(512,768)
    g.fillStyle='#523e30';g.fillRect(0,0,512,256)
    for(let i=0;i<3700;i++){
      const x=390*R(),y=256*R(),k=R(),L=1+R()*27
      stroke(x,y,x+R()*3-1.5,y+L,.72+4.8*R(),k>.6?'#b092754f':k>.42?'#211910ba':'#23191269')
    }
    // Separate ice-crystal surface for the volume above a bough.
    g.fillStyle='#e8f0fd';g.fillRect(398,0,114,256)
    for(let i=0;i<3000;i++){
      const x=398+114*R(),y=256*R()
      g.fillStyle=R()<.5?'#b6c4da81':'#ffffffcd';g.fillRect(x,y,.4+R()*3,.4+R()*3)
    }
    // Curved, worn snow peaks catch light from different directions.
    // Store the grain in the atlas too, so it filters out in the distance.
    if(detail){
      const n=new Float32Array(114*256)
      for(let k=0;k<590;k++){
        const X=R()*114,Y=R()*256,r=2+R()*11,s=2+.57*r+R()*7
        for(let y=max(0,floor(Y-s));y<min(256,Y+s);y++){
          const t=1-((y-Y)/s)**2
          for(let x=max(0,floor(X-r));x<min(114,X+r);x++){
            n[y*114+x]=max(n[y*114+x],r*(t-((x-X)/r)**2))
          }
        }
      }
      for(let y=1;y<255;y++)for(let x=1;x<113;x++){
        const j=x+y*114,k=4*((y+768)*1024+910+x)
        detail[k]=128+min(97,max(-97,(n[j-1]-n[j+1])*19+18*(R()-.5)))
        detail[k+1]=128+min(97,max(-97,(n[j+114]-n[j-114])*22+22*(R()-.5)))
      }
    }
    g.restore()
    const tex=own(new T.CanvasTexture(sheet))
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=mobile?2:6
    if(!detail)return {map:tex}
    const relief=own(new T.DataTexture(detail,1024,1024,T.RGBAFormat))
    relief.flipY=true;relief.generateMipmaps=true;relief.anisotropy=3
    relief.minFilter=T.LinearMipmapLinearFilter;relief.magFilter=T.LinearFilter
    relief.needsUpdate=true
    return {map:tex,normalMap:relief,normalScale:new T.Vector2(.74,.74)}
  }
  const material=own(new T.MeshLambertMaterial({
    ...foliage(),vertexColors:true,alphaTest:.23,alphaToCoverage:!mobile,side:T.DoubleSide
  }))
  material.shadowSide=T.DoubleSide
  // Fold the extra needles back into their parent before changing
  // batches. Use the same deformation in shadow space as in the view.
  // Cell changes advance in 5 m steps. Collapse before the closest
  // possible batch swap (34-5 m foreground, 69-5 m middle, 48-5 touch).
  const progress={value:0}
  function transition(shader){
    shader.uniforms.forestDistance=progress
    shader.vertexShader='uniform float forestDistance;attribute vec4 joinStem;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float ahead=-instanceMatrix[3].z-forestDistance;
      float falloff=joinStem.w<1.5
        ? max(smoothstep(21.,29.,ahead),smoothstep(3.,8.,-ahead))
        : max(smoothstep(${mobile?'33.,43.':'48.,64.'},ahead),smoothstep(8.,14.,-ahead));
      transformed+=joinStem.xyz*falloff;
    `)
  }
  const depth=own(new T.MeshDepthMaterial({side:T.DoubleSide,depthPacking:T.RGBADepthPacking,
    alphaTest:material.alphaTest,map:material.map}))
  depth.onBeforeCompile=transition
  material.onBeforeCompile=shader=>{
    transition(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float ice=smoothstep(.083,.24,diffuseColor.g);
      float skyward=clamp((normal*mat3(viewMatrix)).y*.5+.5,.0,1.);
      float golden=clamp(directionalLights[0].color.r-directionalLights[0].color.b,0.,1.);
      float exposed=clamp(vColor.g*.93,0.,1.);
      vec3 ray=directionalLights[0].direction;
      vec3 localRay=normal*mat3(viewMatrix);
      // Diffuse light reflected up from the slope. Warm translucency on
      // the sun-facing top of twigs, cool reflected light from the crust.
      float bounce=smoothstep(-.12,.89,-localRay.y);
      outgoingLight+=vec3(.012,.016,.024)*bounce*(1.-.83*ice);
      outgoingLight+=diffuseColor.rgb*vec3(.22,.19,.115)*golden*exposed*(1.-ice);
      float rim=pow(clamp(-dot(ray,normalize(vViewPosition)),0.,1.),6.);
      float needle=mix(.018,.244,skyward);
      outgoingLight+=diffuseColor.rgb*vec3(.33,.316,.22)*(1.-ice);
      vec3 under=mix(vec3(.012,.015,.018),diffuseColor.rgb*vec3(.261,.296,.362),ice);
      outgoingLight+=under*(.22+.98*exposed)*(.85+.15*golden);
      float thin=1.-smoothstep(.39,.98,sampledDiffuseColor.a);
      float catchLight=pow(max(dot(ray,normal),.0),1.4);
      outgoingLight+=golden*rim*exposed*exposed*vec3(.839,.327,.059)*(.049+.54*ice+.43*needle+.50*thin);
      outgoingLight+=golden*max(.0,exposed-.33)*vec3(.189,.114,.044)*thin*(.27+.7*catchLight);
      #include <opaque_fragment>`)
  }
  function create(variant,quality){
    const R=stream(341+variant),fine=stream(872+variant)
    const p=[],uv=[],c=[],faces=[],join=[]
    function vert(X,u,v,r,g=r,b=r){
      p.push(...X);uv.push(u,v);c.push(r,g,b);join.push(0,0,0,0);return p.length/3-1
    }
    function fold(index,point,mode){
      for(let axis=0;axis<3;axis++)join[index*4+axis]=point[axis]-p[index*3+axis]
      join[index*4+3]=mode
      return index
    }
    function quad(a,b,d,e){faces.push(a,b,d,b,e,d)}
    const high=quality===2,far=quality===0
    // Old columnar spruce (0), a tighter fir (1), a broad wind-swept
    // crown (2) and an upright open crown (3). Seed, loading and age
    // are shared across all three levels to retain the same silhouette.
    const lean=(variant===2?.146:.06)*(R()-.5),levels=[21,23,18,20][variant]
    const low=[.166,.126,.22,.115][variant],width=[.208,.199,.218,.153][variant]
    const curve=[.773,.69,.55,1.08][variant],mass=[2.96,2.63,2.46,3.24][variant]
    const strain=[.21,.163,.08,.213][variant]
    const trunk=h=>lean*h+.004*sin(5*h)
    const rings=high?9:far?2:4,sides=high?8:far?4:5
    let lower
    for(let k=0;k<=rings;k++){
      const h=1.098*k/rings-.11
      const rad=.0146*(1.045-h)+.005*pow(1-h,10)
      const ring=[]
      for(let j=0;j<=sides;j++){
        const a=j*tau/sides,t=(.57+.44*k/rings)*(.86+.14*cos(a*3))
        ring.push(vert([trunk(h)+rad*cos(a),h,rad*sin(a)],.537+j*.33/sides,.024+(k%2)*.2,t,t,t))
        if(j&&k)quad(lower[j-1],ring[j-1],lower[j],ring[j])
      }
      lower=ring
    }
    // Tiny frost-dusted leader shoots spiral around the tip. Their
    // upright habit keeps the cut end of the trunk hidden from above.
    for(let k=0;k<9;k++){
      const t=k/8,a=k*2.39996+variant,h=.928+.054*t,reach=.023*(1-.69*t)
      const shoot=(q,v)=>{
        const u=reach*q,w=(.03-.014*t)*v
        const X=[trunk(h)+cos(a)*u-sin(a)*w,h+q*(.026-.009*t)-w*.56,sin(a)*u+cos(a)*w]
        return vert(X,(k%2)*.5+.01+.474*q,.985-.25*(k%3)-.225*v,.81+.21*t+.26*q)
      }
      const A=shoot(0,0),B=shoot(1,0),C=shoot(.16,1),D=shoot(1,1)
      quad(A,B,C,D)
    }
    for(let level=0;level<levels;level++){
      const f=level/(levels-1),base=low+(.978-low)*(1-pow(1-f,1.21))+.021*(R()-.5)
      const reach=width*pow(1-f,curve)+.028
      const count=4+(level%3===0?1:0)-(level===levels-1?1:0)
      const a0=R()*tau
      for(let j=0;j<count;j++){
        const a=a0+(j+R()*.44)*tau/count,dx=cos(a),dz=sin(a)
        const len=reach*(.71+.406*R())*(variant===2?.87+.18*cos(a-.31):1)
        const h0=base+(R()-.5)*(.045-.031*f)
        const turn=(R()-.5)*.39,twist=(R()-.5)*.42
        const wing=(.261+.138*R())*len+.009
        const drop=(.196+.192*R())*len+.012
        const weight=max(0,min(6,floor(mass+R()*4.18-f*.877)))
        const light=(.77+.26*R())*(.96+f*.314)
        const sag=len*(strain+.253*R()-.33*f+.013*weight)
        const up=.096*len*(.3+R())+.009*f*f*f
        if(R()<.054&&f<.8)continue
        // The stem bends down as it gains load, but the growing tip is
        // lighter and turns upwards. Secondary shoots are not coplanar.
        function frame(t,side=0,down=0){
          const y=h0-(sag+.53*up)*t+up*t*t*t*t-down+twist*side
          const along=t*len,across=turn*t*t*len+side
          return [trunk(h0)+dx*along-dz*across,y,dz*along+dx*across]
        }
        function point(X,i,u,v,strength){
          return vert(X,((i%2)*512+8+485*u)/1024,1-(floor(i/2)*256+12+234*v)/1024,strength)
        }
        const crown=.009*len*weight
        for(let sign of [-1,1]){
          const tile=sign<0?weight:min(6,weight+1),faceDrop=drop*(sign<0?1:.81)
          const start=frame(0),end=frame(1)
          const A=point(start,tile,0,0,light*.45)
          const C=point(end,tile,1,0,light)
          const outer=frame(.55,sign*wing*1.46,faceDrop*1.29)
          if(far){
            const B=point(outer,tile,.5,1,light*.81)
            faces.push(A,B,C)
          }else{
            const B=point(frame(.49,sign*wing,faceDrop),tile,.5,1,light*.81)
            const D=point(frame(.49,0,-crown*.53),tile,.49,0,light*.84)
            const E=point(frame(.991,sign*wing*.36,faceDrop*.51),tile,1,1,light*.98)
            faces.push(A,B,D)
            quad(D,B,C,E)
            if(high){
              const F=point(frame(0,sign*wing*.32,faceDrop*.59),tile,0,1,light*.51)
              faces.push(A,F,B);fold(F,start,1)
            }else{
              fold(B,outer,2);fold(D,start.map((v,i)=>v*.51+end[i]*.49),2);fold(E,end,2)
            }
          }
        }
        // A young shoot splits off towards the light from older wood. Its
        // slope and azimuth vary per joint. Leaving the tip unsnowed lets
        // light through the crown instead of tracing its outline in white.
        if(!far&&(level+j)%4!==2){
          const side=(level+j)%2===0?1:-1,variation=.5+.5*sin(j*719+level*28.37)
          const from=.38+.17*variation,to=.79+.19*variation
          const foot=frame(from),rise=.106*len+f*.007
          const V=(t,v)=>fold(point(frame(from+t*(to-from),side*wing*(.26*t+.49*v),
             drop*.72*v-(.6+variation)*rise*t),min(2,weight),t,v,light*(.85+.31*t-.24*v)),foot,2)
          quad(V(0,0),V(0,1),V(1,0),V(1,1))
        }
        // A separate underspray steps out of the shadow of each old
        // whorl. Even on touch screens this breaks the straight fold.
        if(!far&&(level+j)%3===0){
          const s=(level+2*j)%3?1:-1,bend=.5+.5*cos(j*938+level*14.82)
          const foot=frame(.36),limb=.54+.31*bend
          const shoot=(t,v)=>fold(point(frame(.36+t*(limb-.36),
             -s*wing*(.87*t+.18*v),drop*(.21*t+.52*v+.4*bend*t)),
             max(0,weight-1),t,v,light*(.72+.18*t-.24*v)),foot,2)
          quad(shoot(0,0),shoot(0,1),shoot(1,0),shoot(1,1))
        }
        if(!high)continue
        // Lateral branchlets emerging independently from both sides. Each
        // shoots out first and bends towards the ground at the tip.
        for(let k=0;k<6;k++){
          const sign=k%2?1:-1
          const start=.043+.136*k+.113*fine(),end=start+.134+.086*fine()
          const span=wing*sign*(.63+.78*fine())*(1-.42*start)
          const hang=drop*(.19+.82*fine())
          const tile=max(0,weight-(fine()<.67?2:0))
          const base=frame(start),pitch=(fine()-.46)*.153*len
          const V=(t,v)=>fold(point(frame(start+(end-start)*t+v*pitch/len,span*(t+.22*v),hang*(t*t*.59+.08*t)+drop*v*(.54+.29*t)-.025*len*t),tile,t,v,light*(.68+.35*t-.17*v)),base,1)
          const ids=[V(0,0),V(0,1),V(1,0),V(1,1)]
          quad(...ids)
        }
        // A tapered, solid wood fork supporting the hanging needles.
        const pipe=(t,i)=>{
          const r=min(.0032,len*.029)*(1-.96*t),a=i*tau/3
          return fold(vert(frame(t,cos(a)*r,sin(a)*r+.004),.61+.15*t,.12+.04*i,.57),frame(0),1)
        }
        const apex=pipe(.81,0),ring=[0,1,2].map(i=>pipe(0,i))
        for(let i=0;i<3;i++)faces.push(ring[i],ring[(i+1)%3],apex)
        if(weight<2||len<.055)continue
        // Snow on supported horizontal spans has an irregular closed body.
        // The same geometry casts a cool lower rim onto the foliage.
        const start=.044+fine()*.217,span=.286+fine()*.35
        const width=wing*(.128+.17*weight/6)*(.68+.33*fine()),deep=width*(.33+.28*fine())
        let last
        const sections=4,sides=5
        for(let i=0;i<=sections;i++){
          const t=i/sections,l=start+span*t,base=frame(l)
          const row=[]
          if(i===0||i===sections){
            const tip=fold(vert(base,.94,.115,light*.72),base,1)
            for(let j=0;j<sides;j++)row.push(tip)
          }else{
            const shift=(fine()-.5)*.68*width,stretch=(.79+.43*fine())*sqrt(sin(t*PI))
            for(let j=0;j<sides;j++){
              const a=tau*j/sides+.31,k=.82+.36*fine(),across=cos(a)*width*k*stretch+shift
              const lift=sin(a)*deep*k-.49*abs(across)+.11*deep+crown*sin(PI*l)
              const gain=light*(.54+.48*max(0,sin(a))+.085*fine())
              const pt=frame(l,across,-lift)
              row.push(fold(vert(pt,.918+.062*t,.033+j*.036,gain,gain*1.04,gain*1.12),base,1))
            }
          }
          if(i>0)for(let j=0;j<sides;j++){
            const next=(j+1)%sides
            if(i!==1)faces.push(last[j],row[j],last[next])
            if(i!==sections)faces.push(row[j],row[next],last[next])
          }
          last=row
        }
      }
    }
    const geo=own(new T.BufferGeometry())
    for(const [name,array,size] of [['position',p,3],['color',c,3],['uv',uv,2],['joinStem',join,4]])geo.setAttribute(name,new T.Float32BufferAttribute(array,size))
    geo.userData.species=variant
    geo.setIndex(faces);geo.computeVertexNormals();geo.computeBoundingSphere()
    return geo
  }
  return {material,create,depth,progress}
}
