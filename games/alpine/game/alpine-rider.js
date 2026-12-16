/**
 * ALPINE / 07 • four-discipline expedition rig, metre scale.  Local -Z is downhill.
 * One indexed, vertex-coloured surface per articulated part, plus a visor.
 * Root motion belongs to the course. Nothing here owns the render loop.
 */
export function createSkier(T) {
  const {sin,cos,abs,sqrt,max,min,PI,pow} = Math
  const TAU=2*PI, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
  const clamp=(x,a=0,b=1)=>max(a,min(b,x))
  const root=new T.Group(), meshes=[], materials=[], swatches=new Map()
  root.name='ALPINE / 07'
  const c=(hex)=>{
    if(!swatches.has(hex))swatches.set(hex,new T.Color(hex))
    return swatches.get(hex)
  }
  const coal=0x111d2c, night=0x142a3c, dark=0x081421, blue=0x254359, denim=0x325269
  const shell=0xff551d, fire=0xd83412, rust=0x861c21, sun=0xffb429, lime=0x75f2dd
  const cream=0xfff3d4, white=0xf4f8ed, tin=0xb7c6c9, gun=0x526070, teal=0x67ddd4, acid=0xdbff35
  // A continuous fine-grain weave, shared by all garments and their roughness.
  let seed=613
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const data=new Uint8Array(256*256*4)
  for(let y=0;y<256;y++) for(let x=0;x<256;x++){
    const k=(y*256+x)*4, grain=231+15*rand()+6*sin((x+y)*PI*.5)+3*cos((x-y)*PI)
    data[k]=data[k+1]=data[k+2]=grain;data[k+3]=255
  }
  const fabric=new T.DataTexture(data,256,256,T.RGBAFormat)
  fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.colorSpace=T.SRGBColorSpace
  fabric.generateMipmaps=true;fabric.minFilter=T.LinearMipmapLinearFilter
  fabric.magFilter=T.LinearFilter;fabric.anisotropy=4;fabric.needsUpdate=true
  const material=(opts)=>{
    const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,...opts})
    materials.push(m);return m
  }
  const cloth=material({map:fabric,roughness:.91,roughnessMap:fabric,bumpMap:fabric,bumpScale:.00065})
  // Grazing skylight on the woven shell, separate from hard helmet reflections.
  cloth.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float fibre=1.-max(0.,dot(normal,normalize(vViewPosition)));
      vec3 skylight=mix(vec3(.24,.46,.82),vec3(1.,.65,.31),smoothstep(.1,.9,-normal.x));
      outgoingLight+=skylight*fibre*fibre*(.105+.26*max(0.,normal.y));
      // Snow bounce opens the shadow under the shell and between the boots.
      outgoingLight+=vec3(.009,.018,.031)*(.55-.43*normal.y);
      #include <opaque_fragment>`)
  }
  const gear=material({roughness:.42,metalness:.12,map:fabric,roughnessMap:fabric,bumpMap:fabric,bumpScale:.00016})
  const rubber=material({roughness:.96,map:fabric,roughnessMap:fabric,bumpMap:fabric,bumpScale:.0008})
  const lens=material({metalness:.26,roughness:.13,emissive:0x072648})
  const rod=material({metalness:.31,roughness:.37})
  // Parametric sections. Weld each ring across the seam and keep normals
  // continuous along the loft. Orthogonal construction creases use close rings.
  function part(name,parent=root,mat=cloth){
    const positions=[],indices=[],colors=[],uv=[]
    function vert(p,color,shade=1){
      positions.push(p.x,p.y,p.z)
      const rgb=c(color);colors.push(rgb.r*shade,rgb.g*shade,rgb.b*shade)
      uv.push((p.x+.47*p.z)*5,(p.y+.34*p.z)*5)
    }
    function surface(n,h,point,color,wrap=true,reverse=false){
      const stride=n+(wrap?0:1),base=positions.length/3
      for(let j=0;j<h;j++)for(let i=0;i<stride;i++){
        const u=i/n, a=TAU*u, p=point(u,j,a)
        const col=typeof color==='function'?color(u,j,a,p):color
        vert(p,col,p.shade??1)
        if(j>0&&i<n){
          const lo=base+(j-1)*stride, k=lo+i,l=lo+(i+1)%stride
          if(reverse)indices.push(k,l+stride,l,k,k+stride,l+stride)
          else indices.push(k,l,l+stride,k,l+stride,k+stride)
        }
      }
    }
    function loft(rings,col,facets=16,shape=1,crinkle=0,phase=0){
      surface(facets,rings.length,(u,j,a)=>{
        const [y,rx,rz,x=0,z=0,fold=0]=rings[j]
        const sp=v=>Math.sign(v)*pow(abs(v),shape)
        const wave=sin(3*a+phase+13*y)*.65+sin(5*a-phase-35*y)*.35
        const pinch=sin(2*a+phase+67*y+1.31*sin(a-phase))
        const offset=fold*(wave+.57*pinch)+crinkle*(sin(5*a+29*y)+.6*cos(4*a-41*y))
        const p=V(x+(rx+offset)*sp(sin(a)),y+fold*sin(2*a+phase),z+(rz+offset)*sp(cos(a)))
        p.shade=clamp(1+wave*crinkle*17+offset*5+fold*pinch*14,.68,1.18)
        return p
      },col)
    }
    function egg(x,y,z,w,h,d,col,n=12,m=8,shape=1){
      const rings=[]
      for(let i=0;i<=m;i++){
        const q=PI*(i/m-.5),r=pow(max(0,cos(q)),shape)
        rings.push([y+h*Math.sign(q)*pow(abs(sin(q)),shape),w*r,d*r,x,z])
      }
      loft(rings,col,n,shape)
    }
    function tube(a,b,rad,col,rb=rad,n=7){
      const axis=b.clone().sub(a).normalize()
      const x=V().crossVectors(axis,abs(axis.z)>.95?V(1,0,0):V(0,0,1)).normalize()
      const z=V().crossVectors(x,axis)
      surface(n,4,(u,j,t)=>{
        const r=j===1?rad:j===2?rb:0
        return (j<2?a:b).clone().addScaledVector(x,sin(t)*r).addScaledVector(z,cos(t)*r)
      },col)
    }
    function line(points,r,col,n=6){
      for(let i=1;i<points.length;i++){
        const a=V(...points[i-1]),b=V(...points[i]),d=b.clone().sub(a).normalize()
        // The rims of neighbouring tubes overlap at mitered bends.
        if(i>1)a.addScaledVector(d,-r*.48)
        if(i+1<points.length)b.addScaledVector(d,r*.48)
        tube(a,b,r,col,r,n)
      }
    }
    // A stamped rectangular lug. Axes are half extents, expressed in local space.
    function lug(o,x,y,z,col){
      const a=[1,1,-1,-1],b=[1,-1,-1,1]
      surface(4,4,(u,j)=>{
        const i=Math.round(4*u),v=j===0||j===3?.001:1
        return o.clone().addScaledVector(x,v*a[i]).addScaledVector(z,v*b[i]).addScaledVector(y,j<2?-1:1)
      },col)
    }
    function hull(rows,col,smooth=.52,segments=12){
      surface(segments,rows.length,(u,j,a)=>{
        const [z,w,y,h,x=0]=rows[j],p=v=>Math.sign(v)*pow(abs(v),smooth)
        return V(x+w*p(sin(a)),y+h*p(cos(a)),z)
      },col,true,true)
    }
    function finish(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices)
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
      const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.castShadow=true
      mesh.receiveShadow=false;parent.add(mesh);meshes.push(mesh)
      return mesh
    }
    return {loft,egg,tube,line,surface,lug,hull,finish}
  }
  const group=(parent=root)=>{const n=new T.Group();parent.add(n);return n}
  const rider=group(), trunk=group(rider), head=group(trunk)
  // Original stitched ALPINE lettering. Kept as geometry so it also works offline.
  const glyphs={
    A:[[[0,0],[.45,1],[.9,0]],[[.19,.4],[.72,.4]]],
    L:[[[.05,1],[.05,0],[.83,0]]],P:[[[.05,0],[.05,1],[.7,1],[.86,.86],[.86,.62],[.71,.48],[.05,.48]]],
    I:[[[.43,0],[.43,1]]],N:[[[.06,0],[.06,1],[.85,0],[.85,1]]],
    E:[[[.87,1],[.05,1],[.05,0],[.87,0]],[[.05,.5],[.7,.5]]]
  }
  function alpine(b,o,x,y,col){
    for(let i=0;i<6;i++)for(const path of glyphs['ALPINE'[i]])
      b.line(path.map(([u,v])=>o.clone().addScaledVector(x,i*1.22+u).addScaledVector(y,v).toArray()),y.length()*.073,col,5)
  }
  head.position.set(0,.635,-.049)
  // Shell: articulated waist, offset hood, high-vis yoke, cut-and-sew panels.
  {
    const b=part('Storm shell',trunk)
    b.loft([[-.073,.144,.11,0,.022],[-.068,.213,.156,0,.022],[-.045,.219,.154,0,.022],
      [-.039,.217,.151,0,.021],[-.019,.221,.154,0,.02,.006],[.01,.205,.139,0,.018,.006],
      [.041,.208,.149,0,.012,.012],[.063,.201,.138,0,.008,.006],[.09,.213,.15,0,.01,.006],
      [.142,.193,.142,0,.002,.007],[.188,.199,.135,0,-.008,.009],[.222,.199,.143,0,-.009,.007],
      [.277,.211,.138,0,-.012],[.334,.224,.145,0,-.017],[.373,.232,.149,0,-.014],
      [.424,.235,.147,0,-.011],[.448,.232,.139,0,-.006],[.455,.232,.139,0,-.006],
      [.47,.229,.132],[.49,.228,.129],[.525,.212,.116],[.55,.172,.105,0,-.013],
      [.565,.105,.084,0,-.025],[.575,0,0]],(u,j,a)=>{
      if(j<4)return j===2?tin:night
      if(j>=18)return j===18?sun:cream
      if(j===16)return cream
      if(abs(sin(a))>.88&&j<14)return j<9?night:rust
      return j<10?fire:shell
    },28,.88,.0024,.35)
    b.loft([[.435,.121,.092,0,.061],[.467,.177,.142,0,.059],[.514,.186,.148,0,.046,.005],
      [.539,.172,.148,0,.052,.004],[.556,.163,.142,0,.045],[.586,.15,.127,0,.018],
      [.594,.151,.125,0,.012],[.602,.139,.122,0,.008],[.61,.109,.101,0,-.011],
      [.603,.09,.08,0,-.02]],(u,j)=>j===6?sun:j>6?rust:fire,24,.94,.003)
    b.loft([[.529,.124,.118,0,-.05],[.571,.138,.128,0,-.048],
      [.629,.124,.13,0,-.052],[.65,.109,.114,0,-.062],[.656,.1,.109,0,-.06]],night,20)
    // Back protector & hydration vest: two perimeter seams, webbing, cams,
    // embroidered peaks, a reflective rescue stripe and a small pull tab.
    b.egg(0,.29,.147,.162,.231,.067,night,20,14,.75)
    b.egg(0,.285,.174,.142,.211,.062,blue,22,14,.79)
    b.egg(0,.31,.198,.127,.168,.042,0x047789,20,12,.7)
    b.egg(0,.245,.227,.109,.128,.019,0x145065,16,10,.76)
    b.egg(0,.198,.246,.076,.011,.005,shell,10,6,.5)
    // Stitched number plaque, hydration pack piping and compression straps.
    b.egg(0,.272,.244,.088,.082,.006,0x0c293f,16,8,.42)
    b.line([[-.059,.228,.252],[-.071,.241,.252],[-.071,.302,.252],[-.058,.317,.252],[-.032,.317,.252],[-.019,.302,.252],[-.019,.241,.252],[-.032,.228,.252],[-.059,.228,.252]],.008,cream)
    b.line([[-.006,.323,.251],[.062,.323,.251],[.018,.222,.251]],.009,cream)
    b.line([[-.061,.208,.248],[.063,.208,.248]],.004,acid)
    b.egg(0,.366,.238,.096,.022,.009,night,14,6,.48)
    alpine(b,V(-.078,.354,.248),V(.022,0,0),V(0,.024,0),cream)
    for(const d of [-1,1]){
      b.line([[d*.123,.153,.208],[d*.112,.278,.232],[d*.116,.387,.219],[d*.092,.438,.213]],.006,teal)
      b.line([[d*.108,.134,.219],[d*.048,.11,.213]],.009,cream)
      b.egg(d*.134,.327,.212,.014,.051,.012,coal,10,6,.6)
    }
    b.egg(0,.417,.211,.116,.036,.031,0x1595a0,16,7,.75)
    for(const d of [-1,1])b.egg(d*.065,.419,.213,.014,.037,.033,night,10,6,.75)
    for(const side of [-1,1]){
      b.line([[side*.13,.401,.19],[side*.154,.507,.111],[side*.144,.534,.024],[side*.146,.515,-.101],
        [side*.147,.453,-.136],[side*.134,.334,-.144],[side*.141,.263,-.135],[side*.16,.206,-.099],[side*.194,.147,-.017]],.028,coal,9)
      b.line([[side*.128,.387,.182],[side*.133,.25,.197],[side*.127,.155,.184]],.013,dark)
      b.line([[side*.133,.38,.194],[side*.136,.248,.208],[side*.129,.151,.193]],.005,sun)
      b.egg(side*.128,.225,.211,.021,.026,.013,gun,10,6,.6)
      b.line([[side*.101,.135,.187],[side*.163,.115,.103],[side*.2,.116,.016],[side*.194,.147,-.017]],.021,night)
      b.egg(side*.197,.149,-.017,.014,.029,.027,gun,8,5,.64)
      b.egg(side*.205,.149,-.017,.009,.016,.016,night,8,5,.61)
      b.line([[side*.106,.384,-.163],[side*.088,.356,-.165]],.006,cream)
      b.egg(side*.136,.085,.13,.021,.01,.012,lime,8,5)
    }
    b.line([[0,-.032,-.14],[0,.078,-.15],[0,.182,-.158],[0,.329,-.17],[0,.416,-.166],[0,.513,-.138],[0,.573,-.154]],.006,coal)
    b.line([[-.135,.342,-.146],[0,.343,-.172],[.136,.348,-.146]],.011,night)
    b.egg(0,.342,-.185,.026,.016,.009,tin,10,6,.45)
    b.finish()
  }
  // Helmet and tinted cylindrical goggle lens.
  {
    const b=part('Helmet + snow goggles',head,gear)
    b.egg(0,.052,-.014,.113,.149,.123,dark,18,12,.82)
    b.loft([[-.026,.107,.123,0,-.018],[-.014,.134,.135,0,-.014],[.028,.143,.149,0,-.014],
      [.046,.148,.158,0,-.014],[.066,.151,.163,0,-.015],[.092,.151,.164,0,-.017],
      [.102,.153,.166,0,-.017],[.114,.151,.165,0,-.016],[.14,.147,.158,0,-.014],
      [.167,.138,.149,0,-.01],[.198,.118,.125,0,-.008],[.22,.086,.099,0,-.007],
      [.232,.056,.062],[.239,.011,.012],[.239,0,0]],(u,j,a)=>{
      if(j<=1)return night
      if(j>3&&j<7)return j===4?blue:coal
      if(j>7&&abs(sin(a))<.16)return teal
      if(j>=7&&abs(sin(a))<.39)return night
      return j<=3?sun:cream
    },28,.97)
    b.egg(0,.068,-.117,.15,.075,.082,coal,24,12,.76)
    // The rubber gasket and visor share the same wrap. The former lens
    // intersected the flatter goggle body at the temples.
    function visor(u,j,bezel){
      const a=(u-.5)*(bezel?2.66:2.52),k=(j-5)/5
      const v=1-.193*abs(sin(a))
      const ridge=.0045*(.8*sin(a*8)+.34*cos(a*14)+.46*sin(a*22))*max(0,1-abs(j-4)*.47)
      return V((bezel?.158:.155)*sin(a),.064+(bezel?.063:.054)*k*v+.012*(1-clamp(j/3))*Math.exp(-a*a*35)+ridge,
        -(bezel?.12:.124)-.106*pow(max(.01,cos(a)),.84)+.006*k*k)
    }
    b.surface(40,11,(u,j)=>visor(u,j,true),coal,false,true)
    for(const s of [-1,1]){
      // Seal the rolled gasket back to the helmet at the crown and temples.
      b.surface(40,4,(u,j)=>{
        const p=visor(u,s>0?10:0,true)
        p.z+=.023*j;p.y-=s*.003*j;return p
      },(u,j)=>j===0?gun:coal,false,s>0)
      b.surface(10,4,(u,j)=>{
        const p=visor(s>0?1:0,u*10,true)
        p.z+=.023*j;p.x*=1-.014*j;return p
      },(u,j)=>j===2?blue:coal,false,s<0)
      b.egg(s*.149,.064,-.106,.009,.029,.034,night,10,6,.68)
      b.line([[s*.158,.074,-.131],[s*.159,.056,-.117],[s*.156,.074,-.105]],.003,cream)
    }
    b.egg(0,.114,-.111,.151,.019,.106,cream,18,8,.76)
    b.egg(0,.066,.154,.045,.018,.005,cream,12,6,.58)
    b.egg(0,.068,.159,.021,.017,.004,shell,8,6,.54)
    for(const s of [-1,1]){
      b.egg(s*.129,.026,-.011,.028,.068,.055,night,12,8,.81)
      b.egg(s*.147,.01,.003,.012,.046,.031,gun,12,8,.78)
      b.egg(s*.151,.059,-.044,.009,.026,.032,shell,12,8,.75)
      b.egg(s*.15,.067,.01,.008,.016,.013,cream,10,6,.62)
      b.line([[s*.055,.223,.039],[s*.076,.208,.075],[s*.078,.197,.093]],.006,night)
      b.line([[s*.114,.144,.086],[s*.132,.139,.041]],.007,coal)
    }
    b.finish()
    const l=part('Prismatic lens',head,lens)
    l.surface(40,11,(u,j)=>visor(u,j,false),(u,j)=>{
      if(u<.036||u>.964)return 0x19465f
      if(j===4)return u>.66&&u<.8?0xe4fcff:0x5895ad
      return [0x163357,0x116182,0x219bcc,0x52d4ee,0x5092b2,0xc7f2fb,0x80e0fe,0x2ba7dd,0x266497,0x143661,0x11243d][j]
    },false,true)
    l.finish()
  }
  const pelvis=part('Stretch seat',rider)
  // Shaped back yoke and reinforced, folded panels continue into the thighs.
  // The hem overlaps the upper section even with maximum hip angulation.
  const seatRings=[[-.153,0,0],[-.141,.107,.069],[-.119,.151,.108],
    [-.102,.181,.129],[-.088,.184,.121],[-.079,.19,.136],[-.048,.201,.145],
    [-.03,.205,.142],[-.024,.204,.145],[.009,.199,.144],[.04,.193,.132],
    [.071,.168,.113],[.093,.112,.08],[.099,0,0]]
  pelvis.surface(24,seatRings.length,(u,j,a)=>{
    const [y,w,d]=seatRings[j],rear=w?max(0,cos(a)):0,side=w?abs(sin(a)):0
    const seam=rear*(1-side)**9
    const fold=j>1&&j<7?.007*sin(4*a+72*y):0
    const p=V(w*sin(a),y-.021*rear*rear+.007*side, .006+(d+fold)*cos(a)-.014*seam)
    p.shade=1-.28*seam+fold*13
    return p
  },(u,j,a)=>j===7?coal:j>7?blue:abs(sin(a))>.82?denim:j===4?night:0x21394d)
  const seat=pelvis.finish(),limbs=[]
  for(const s of [-1,1]){
    const label=s===1?'R':'L'
    const skiPart=part('Carbon freeride twin tip '+label,root,gear)
    // Local camber, sidecut, edge, rocker, and reverse side graphics.
    const sections=[[-1.038,.002,.126],[-1.032,.035,.119],[-1.013,.059,.1],
      [-.973,.07,.074],[-.925,.074,.044],[-.86,.075,.018],[-.812,.075,.01],
      [-.75,.073,.009],[-.735,.073,.009],[-.679,.07,.009],[-.673,.07,.009],
      [-.595,.068,.009],[-.579,.068,.009],[-.37,.062,.011],[-.266,.06,.014],
      [-.26,.06,.014],[0,.055,.017],[.249,.058,.015],[.289,.06,.014],
      [.33,.061,.011],[.334,.061,.011],[.386,.062,.01],[.394,.062,.01],
      [.468,.064,.009],[.474,.064,.009],[.682,.068,.009],[.692,.068,.009],
      [.752,.069,.011],[.808,.067,.026],[.85,.061,.051],[.864,.047,.064],[.869,.002,.069]]
    skiPart.surface(12,sections.length,(u,j,a)=>{
      const [z,w,h]=sections[j],edge=t=>Math.sign(t)*pow(abs(t),.42)
      return V(edge(sin(a))*w,h+edge(cos(a))*.0089,z)
    },(u,j,a)=>{
      if(abs(cos(a))<.18)return tin
      if(cos(a)<0)return j<6||j>25?fire:j>18&&j<22?cream:coal
      if((j>=8&&j<=9)||(j>=12&&j<=14)||(j>=20&&j<=21)||(j>=24&&j<=25))return coal
      if(j===10||j===11||j===22||j===23)return cream
      return j<7||j>25?lime:shell
    },true,true)
    // Interlocking toe, boot, cuff and heel assembly.
    const b=skiPart
    b.egg(0,.046,-.043,.059,.023,.214,night,14,7,.47)
    b.egg(0,.063,-.03,.062,.023,.171,tin,14,7,.51)
    b.egg(0,.097,-.058,.067,.044,.146,dark,16,8,.61)
    b.egg(0,.118,-.105,.061,.042,.095,denim,14,7,.73)
    b.loft([[.069,.054,.065,0,.003],[.097,.067,.087,0,.004],
      [.125,.069,.095,0,-.014],[.16,.069,.081,0,-.003],
      [.187,.07,.082,0,-.009],[.202,.074,.081,0,-.016],
      [.212,.076,.083,0,-.02],[.25,.077,.08,0,-.031],[.269,.071,.077,0,-.037]],
      (u,j)=>j>6?night:j===6?shell:j<3?blue:coal,14,.76)
    b.egg(0,.079,.113,.059,.051,.054,gun,12,6,.63)
    b.egg(0,.103,.136,.05,.027,.029,shell,12,6,.62)
    b.egg(0,.076,-.218,.056,.034,.036,gun,10,6,.58)
    b.egg(0,.098,-.228,.05,.014,.03,lime,10,5,.55)
    b.egg(s*.069,.149,.004,.011,.023,.025,tin,10,5)
    for(let k=0;k<3;k++){
      const y=.149+k*.043,z=-.13+k*.014
      b.tube(V(-.05,y,z+.019),V(.05,y,z+.019),.008,k===1?cream:sun,.008,6)
      b.egg(.062*s,y,z+.043,.013,.011,.024,tin,8,5,.61)
    }
    const ski=b.finish()
    const leg=part('Articulated softshell knee '+label,rider)
    leg.loft([[.025,.068,.08],[.04,.094,.099],[.055,.095,.099],
      [.068,.093,.097],[.086,.092,.096,0,.002,.008],[.106,.087,.091,0,.006,.009],
      [.123,.093,.092,0,.011,.009],[.153,.081,.084,0,.015,.008],
      [.181,.088,.096,0,.021,.005],[.237,.082,.091,0,.02],
      [.326,.074,.087,0,.008,.005],[.349,.077,.084,0,.005,.009],
      [.374,.084,.09,0,.004,.008],[.382,.084,.09,0,.003,.005],
      [.413,.086,.091,0,0,.006],[.446,.086,.092],[.483,.074,.08],[.514,.042,.044],[.52,0,0]],
      (u,j,a)=>j<=2?dark:j===3?denim:j===4?blue:j===13?gun:
        (j>10&&cos(a)<-.15)?coal:(s*sin(a)>.79?blue:night),16,.88,.0019,s)
    leg.egg(0,.438,-.064,.073,.081,.047,coal,14,9,.82)
    leg.egg(0,.444,-.096,.051,.048,.017,blue,12,7,.78)
    const shin=leg.finish()
    const t=part('Stretch thigh '+label,rider)
    t.loft([[-.056,0,0],[-.047,.065,.067],[-.012,.084,.091],[.022,.086,.091],
      [.042,.084,.083,0,0,.01],[.062,.089,.09,0,0,.007],[.094,.084,.09,0,0,.007],
      [.131,.092,.098,0,0,.004],[.192,.103,.109],[.263,.107,.114,0,.003],
      [.315,.109,.114,0,.004,.005],[.357,.111,.112,0,.008,.006],
      [.402,.111,.119,0,.013,.007],[.46,.107,.117,0,.016],[.483,.071,.074],[.503,0,0]],
      (u,j,a)=>j<4?coal:j===4?blue:j<6?night:sin(a)*s>.89?blue:night,18,.88,.0025,s)
    t.egg(.095*s,.262,-.009,.02,.096,.071,blue,12,7,.53)
    t.line([[.115*s,.307,.05],[.117*s,.312,-.05]],.004,dark)
    t.line([[.116*s,.307,.035],[.117*s,.276,.032]],.004,sun)
    const thigh=t.finish()
    const up=part('Storm sleeve '+label,rider)
    up.loft([[-.074,0,0],[-.059,.051,.051],[-.03,.074,.078],
      [0,.079,.082],[.028,.081,.084,0,0,.009],[.042,.075,.077,0,0,.008],
      [.064,.086,.085,0,0,.009],[.08,.085,.088],[.091,.085,.088],
      [.127,.087,.09],[.137,.087,.091],[.164,.092,.091],[.183,.093,.094],
      [.221,.096,.097,0,0,.005],[.261,.099,.102],[.311,.097,.099],
      [.349,.085,.083],[.376,.059,.058],[.392,0,0]],
      (u,j,a)=>j<4&&cos(a)>.48?rust:j<8?fire:j<10?sun:j<12?coal:j>14?cream:shell,16,.9,.0028,s)
    up.egg(.092*s,.226,0,.011,.048,.041,coal,10,6,.59)
    up.line([[.104*s,.22,.02],[.104*s,.242,.003],[.104*s,.22,-.02]],.004,cream)
    const sleeve=up.finish()
    const fore=part('Gauntlet '+label,rider)
    fore.loft([[-.015,.065,.064],[0,.069,.067],[.039,.07,.07],[.045,.075,.074],
      [.054,.075,.074],[.059,.079,.08],[.076,.078,.079,0,0,.006],
      [.109,.079,.08,0,0,.01],[.132,.075,.077,0,0,.008],
      [.151,.082,.083,0,0,.008],[.193,.081,.083],[.225,.087,.085,0,0,.01],
      [.249,.083,.084,0,0,.008],[.268,.081,.083],[.293,.079,.081],[.33,.057,.06],[.346,0,0]],
      (u,j,a)=>j<3?night:j===3?cream:j===4?dark:j>10&&cos(a)>.38?rust:j>11?fire:shell,16,.9,.0027,s)
    fore.egg(0,-.046,0,.061,.083,.072,coal,14,8,.73)
    fore.egg(s*.044,-.056,0,.024,.05,.057,blue,12,6,.69)
    fore.egg(-s*.045,-.044,-.034,.031,.048,.026,dark,10,6,.85)
    for(let k=0;k<3;k++){
      const z=-.038+k*.032
      fore.egg(.063*s,-.074,z,.011,.024,.013,k===1?gun:night,8,4,.72)
    }
    fore.line([[.066*s,-.023,.029],[.066*s,-.041,.018],[.066*s,-.023,-.004]],.004,cream)
    const glove=fore.finish()
    const p=part('Carbon pole '+label,root,rod)
    p.loft([[-.092,0,0],[-.089,.028,.028],[-.077,.028,.028],[-.071,.024,.024],
      [.076,.019,.019],[.097,.019,.019],[.104,.012,.012],
      [.236,.012,.012],[.24,.012,.012],[.327,.011,.011],[.331,.011,.011],[.411,.011,.011],
      [.416,.011,.011],[1.042,.0075,.0075],[1.063,.012,.012],
      [1.075,.012,.012],[1.143,.005,.005],[1.16,0,0]],
      (u,j)=>j<3?sun:j<6?coal:j<8?sun:j<10?cream:j<12?fire:j>14?tin:night,8)
    p.egg(0,1.066,0,.056,.008,.056,coal,10,4,.65)
    p.egg(0,1.069,0,.031,.015,.031,sun,10,5)
    const pole=p.finish()
    limbs.push({s,ski,shin,thigh,sleeve,glove,pole})
  }
  // Shared winter boot last. Variable cuffs and a separate highback keep
  // the snowboard, flight and enduro footwear distinct in the chase camera.
  function boot(parent,s,kind){
    const b=part(kind+' boot '+(s<0?'L':'R'),parent,gear)
    const moto=kind==='bike',flight=kind==='wing',shellCol=moto?cream:blue
    b.hull([[-.22,.003,.036,.006],[-.211,.046,.042,.026],[-.17,.065,.045,.041],
      [-.116,.067,.052,.045],[-.045,.07,.061,.054],[.045,.067,.072,.063],[.082,.054,.068,.058],[.091,.006,.065,.005]],
      (u,j,a)=>cos(a)<-.34?dark:j<3?night:shellCol,.5)
    b.egg(0,.017,-.056,.069,.016,.153,dark,14,6,.42)
    b.loft([[.047,.06,.064],[.084,.071,.083],[.13,.073,.084,0,-.007],[.175,.075,.079,0,-.012],
      [.213,.078,.079,0,-.015],[moto?.28:.229,.073,.076,0,-.014],[moto?.3:.245,.066,.068,0,-.017]],
      (u,j,a)=>j>4?dark:j===4?shell:cos(a)<-.6?coal:shellCol,14,.72)
    for(let k=0;k<3;k++){
      const z=-.147+.029*k,y=.087+.029*k
      b.tube(V(-.051,y,z),V(.054,y,z-.004),.007,k===1?shell:tin,.007,6)
    }
    b.egg(.069*s,.124,0,.009,.028,.029,dark,10,6)
    b.egg(.076*s,.124,0,.006,.014,.015,tin,8,5)
    if(flight){
      // Segmented heel, toe and two traction rails read from the chase view.
      for(let j=0;j<6;j++){
        const z=-.175+.044*j
        b.line([[-.046,.002,z],[0,-.002,z+.016],[.046,.002,z]],.007,j===4?fire:gun,5)
      }
      b.egg(0,.054,.09,.044,.012,.008,cream,10,5,.59)
    }
    if(!moto&&!flight){
      b.egg(0,-.005,-.043,.079,.014,.158,night,12,6,.41)
      b.hull([[.051,.065,.047,.02],[.065,.079,.082,.053],[.093,.077,.147,.093],[.119,.059,.219,.043],[.122,.041,.234,.027]],
        (u,j,a)=>j>3?shell:j===2&&cos(a)<-.56?blue:coal,.61)
      b.line([[-.049,.207,.126],[0,.219,.132],[.05,.207,.126]],.007,cream)
      for(const [y,z,r] of [[.085,-.157,.017],[.154,-.075,.023]]){
        b.line([[-.069,.025,z+.04],[-.069,y-.018,z],[-.042,y,z-.012],[.042,y,z-.012],[.07,y-.018,z],[.07,.025,z+.04]],r,coal,7)
        b.egg(.061*s,y-.011,z-.008,.022,.027,.019,tin,8,5,.53)
        b.egg(.075*s,y-.007,z-.009,.015,.018,.015,shell,8,5,.59)
      }
    }
    return b.finish()
  }
  const deck=group(),boardShoes=[],wingShoes=[]
  deck.name='Twin rocker / 156'
  {
    const b=part('Twin rocker · ash core, steel sidewalls',deck,gear)
    const rows=[[-.813,.005,.086],[-.81,.057,.083],[-.798,.102,.076],[-.775,.131,.063],
      [-.741,.149,.045],[-.694,.155,.024],[-.63,.155,.012],[-.60,.154,.01],[-.594,.154,.01],
      [-.528,.151,.01],[-.522,.151,.01],[-.495,.149,.01],[-.49,.149,.01],[-.412,.144,.012],
      [-.364,.142,.013],[-.356,.141,.013],[-.185,.132,.017],[-.12,.13,.019],[-.068,.129,.021],
      [.031,.128,.022],[.058,.128,.022],[.195,.132,.018],[.33,.139,.014],[.364,.141,.013],
      [.38,.141,.012],[.45,.146,.011],[.454,.146,.01],[.495,.149,.01],[.51,.15,.01],[.56,.153,.01],
      [.612,.154,.01],[.65,.154,.016],[.703,.15,.033],[.737,.14,.052],[.758,.118,.064],
      [.776,.079,.073],[.781,.042,.077],[.782,.002,.078]]
    b.hull(rows.map(([z,w,y])=>[z,w,y,.0095]),(u,j,a)=>{
      if(abs(cos(a))<.05)return tin
      // High-visibility asymmetric base with a bright centre and dark cuts.
      if(cos(a)<0){
        if(j<6||j>30)return shell
        if(j===9||j===10||j===26||j===27)return night
        if(j<12||j>24)return acid
        if(j===17||j===18||j===19||j===20)return white
        return j<17?teal:shell
      }
      if(j===8||j===9||j===26||j===27||j===12||j===25)return cream
      if(j===7||j===10||j===11||j===23||j===24||j===28)return dark
      if(j>15&&j<22)return j===18||j===19?teal:night
      return j<7||j>29?shell:blue
    },.285,16)
    // Graphic chevrons follow the shovel and tail rise.
    for(const s of [-1,1]){
      const k=s<0?-.011:0
      b.line([[-.105,.024,s*.607+k],[0,.036,s*.677+k],[.105,.024,s*.607+k]],.009,night)
      b.line([[-.103,.026,s*.575+k],[0,.026,s*.63+k],[.103,.026,s*.575+k]],.005,cream)
    }
    alpine(b,V(-.097,.024,.436),V(.028,0,0),V(0,0,-.036),cream)
    b.finish()
    for(const s of [-1,1]){
      const shoe=boot(deck,s,'board')
      shoe.position.set(-.044,.043,s*.288)
      shoe.rotation.y=-PI/2-s*(s<0?.31:.21)
      boardShoes.push(shoe)
      wingShoes.push(boot(root,s,'wing'))
    }
  }
  // One body and two rotating wheel assemblies. The suspension and tapered
  // stanchions run to the axles each frame and the grips drive the wrist IK.
  const bike=group(),chassis=group(bike),wheels=[],forks=[],grips=[],pegs=[]
  bike.name='ALPINE / 07 · snow enduro'
  const steering=group(chassis),pivot=V(0,1.043,-.445),barAxis=V(0,.91,.41).normalize()
  steering.name='Enduro · steering'
  const frontZ=-.73,rearZ=.71
  let shock
  function wheel(front){
    const radius=front?.363:.348, width=front?.055:.069
    const hub=group(bike),spin=group(hub)
    const b=part(front?'Front · ice tyre':'Rear · drive tyre',spin,rubber)
    const profile=[[-.72,-.094],[-.94,-.077],[-1,-.044],[-.95,-.031],[-.7,-.019],
      [-.38,-.015],[.38,-.015],[.7,-.019],[.95,-.031],[1,-.044],[.94,-.077],[.72,-.094],[-.72,-.094]]
    b.surface(40,profile.length,(u,j,a)=>{
      const [x,o]=profile[j]
      return V(width*x,(radius+o)*cos(a),(radius+o)*sin(a))
    },(u,j)=>j===2||j===9?0x222d38:0x121a24)
    for(let i=0;i<36;i++){
      const a=TAU*i/36
      for(let j=-1;j<=1;j++){
        const t=a+(j!==0?.078:0),r=V(0,cos(t),sin(t)),z=V(0,-sin(t),cos(t))
        const x=V(1,0,0),l=j===0?.37:.29
        const o=r.clone().multiplyScalar(radius-(j===0?.009:.02)).addScaledVector(x,j*width*.69)
        b.lug(o,x.clone().multiplyScalar(width*l).addScaledVector(z,.005*(j||1)),
          r.clone().multiplyScalar(.011).addScaledVector(x,j*.005),z.multiplyScalar(j===0?.017:.015),i%5===0?0x28323e:0x1d2733)
      }
    }
    b.finish()
    const m=part(front?'Forged rim · front':'Forged rim · rear',spin,rod)
    function hoop(x,r,w,h,col){
      const profile=[[-w,-h],[-w,h],[w,h],[w,-h],[-w,-h]]
      m.surface(40,5,(u,j,a)=>V(x+profile[j][0],(r+profile[j][1])*cos(a),(r+profile[j][1])*sin(a)),col)
    }
    hoop(0,radius-.097,.041,.013,gun)
    for(const s of [-1,1]){
      hoop(s*.041,radius-.091,.003,.006,shell)
      hoop(s*.043,radius-.104,.002,.002,cream)
      for(let i=0;i<14;i++){
        const a=TAU*(i+s*.25)/14,b=a+s*(i%2?.48:-.48)
        m.tube(V(s*.036,.04*cos(a),.04*sin(a)),V(s*.017,(radius-.1)*cos(b),(radius-.1)*sin(b)),.0036,tin,.0025,4)
      }
    }
    const side=front?1:-1
    m.tube(V(-.058,0,0),V(.058,0,0),.047,coal,.047,14)
    m.tube(V(-.084,0,0),V(.084,0,0),.023,tin,.023,12)
    hoop(side*.054,.108,.004,.014,tin)
    hoop(side*.054,.091,.004,.005,gun)
    for(let i=0;i<7;i++){
      const t=i*TAU/7
      m.tube(V(side*.054,.036*cos(t),.036*sin(t)),V(side*.054,.102*cos(t+.24),.102*sin(t+.24)),.011,gun,.008,5)
    }
    if(!front){
      // The drive is opposite the rear rotor. The carrier and its cut-outs
      // turn with the wheel, while the tension runs ride on the swingarm.
      hoop(.068,.116,.005,.009,0xa28556)
      hoop(.068,.125,.006,.005,night)
      for(let i=0;i<8;i++){
        const t=i*TAU/8
        m.tube(V(.067,.036*cos(t),.036*sin(t)),V(.067,.116*cos(t+.29),.116*sin(t+.29)),.01,gun,.007,5)
      }
    }
    m.finish()
    wheels.push({hub,spin,front,radius,width,support:radius,footX:0})
  }
  wheel(false);wheel(true)
  {
    const b=part('Enduro · monocoque, tail, mudguards and cockpit',chassis,gear)
    const metal=part('Enduro · cradle and pegs',chassis,rod)
    const bars=part('Enduro · bars, fork crown, fairing',steering,gear)
    // Curved foam saddle and raised tail. The rear wheel has room to travel
    // under the fender, including at maximum compression.
    b.hull([[-.47,.013,.9,.009],[-.39,.102,.911,.065],[-.22,.127,.91,.085],[-.1,.126,.888,.065],
      [.12,.12,.866,.054],[.28,.108,.884,.056],[.42,.096,.914,.052],[.53,.076,.942,.041],[.56,.024,.943,.022]],
      (u,j,a)=>cos(a)>.2?j<3?night:dark:blue,.6)
    b.hull([[.16,.1,.817,.022],[.34,.134,.853,.042],[.49,.141,.89,.047],[.68,.116,.93,.028],
      [.87,.089,.985,.017],[.95,.068,1.001,.011],[.965,.049,1.002,.007]],
      (u,j,a)=>cos(a)<-.39?night:j>4?cream:shell,.47)
    bars.hull([[-1.036,.041,.808,.009],[-1.012,.079,.816,.017],[-.926,.094,.819,.022],
      [-.791,.096,.816,.025],[-.684,.095,.797,.029],[-.548,.088,.756,.028],[-.413,.063,.686,.014]],
      (u,j,a)=>cos(a)<-.48?coal:j<=1?cream:shell,.5)
    b.hull([[-.551,.045,.822,.062],[-.48,.093,.809,.123],[-.359,.152,.774,.171],[-.233,.166,.755,.162],
      [-.123,.158,.719,.147],[.033,.111,.687,.101],[.192,.117,.743,.076],[.377,.085,.81,.038]],
      (u,j,a)=>j<2?night:j===2?shell:cos(a)<-.34?coal:j<5?fire:blue,.55)
    // Number board, ice LED dash and long fork guards.
    bars.egg(0,.969,-.553,.131,.122,.044,cream,16,9,.53)
    bars.egg(0,.969,-.582,.098,.087,.029,night,14,8,.41)
    bars.egg(0,.965,-.607,.086,.034,.012,0xaef2ff,12,6,.41)
    bars.egg(0,1.022,-.603,.07,.007,.009,shell,10,5,.65)
    bars.egg(0,1.028,-.423,.074,.036,.042,dark,12,7,.57)
    bars.egg(0,1.052,-.4,.058,.018,.021,teal,12,5,.48)
    b.egg(0,.952,.853,.094,.022,.044,coal,12,7,.49)
    const lamp=part('Enduro · rear marker',chassis,material({roughness:.23,emissive:0xfc240b,emissiveIntensity:1.1}))
    lamp.egg(0,.958,.893,.082,.013,.016,0xff2e12,14,6,.44)
    lamp.finish()
    // Exposed power unit with cooling fins, protective cradle and pipe.
    metal.egg(0,.528,-.091,.156,.172,.177,coal,14,9,.49)
    metal.egg(0,.391,-.095,.141,.057,.21,gun,12,7,.52)
    metal.tube(V(-.177,.524,-.046),V(.177,.524,-.046),.111,gun,.111,16)
    for(let k=0;k<6;k++)metal.egg(0,.542+k*.024,-.211-.006*k,.15,.01,.099,k===5?tin:gun,12,4,.45)
    for(const s of [-1,1]){
      metal.tube(V(s*.177,.524,-.046),V(s*.19,.524,-.046),.083,night,.081,14)
      metal.tube(V(s*.19,.524,-.046),V(s*.195,.524,-.046),.034,tin,.034,10)
      metal.line([[s*.074,.896,-.442],[s*.113,.693,-.352],[s*.135,.402,-.271],[s*.125,.358,-.168],
        [s*.119,.366,.081],[s*.144,.499,.168],[s*.121,.755,.004],[s*.078,.89,-.436]],.024,shell,8)
      metal.line([[s*.137,.493,.161],[s*.113,.851,.357],[s*.111,.8,-.06]],.018,tin,7)
      metal.line([[s*.139,.492,.159],[s*.119,.783,.421],[s*.09,.85,.465]],.014,gun,7)
      metal.tube(V(s*.136,.355,.06),V(s*.275,.355,.06),.017,gun,.017,8)
      b.lug(V(s*.211,.363,.063),V(.062,0,0),V(0,.012,0),V(0,0,.033),dark)
      const foot=V(s*.205,.381,.063)
      const shoe=boot(chassis,s,'bike')
      shoe.position.copy(foot);shoe.rotation.y=-s*.071
      pegs.push(foot.clone().add(V(0,.131,0)))
      b.hull([[-.408,.018,.798,.046,s*.138],[-.319,.021,.807,.113,s*.155],[-.21,.02,.805,.09,s*.16],
        [-.098,.011,.783,.053,s*.145]],(u,j,a)=>j<2?cream:shell,.39,10)
      b.line([[s*.182,.758,-.323],[s*.184,.84,-.263],[s*.184,.817,-.217]],.008,coal)
      b.hull([[.112,.012,.782,.057,s*.112],[.267,.015,.793,.088,s*.126],[.419,.011,.831,.06,s*.131],
        [.602,.006,.896,.025,s*.119]],(u,j,a)=>j<2?cream:blue,.44,10)
      b.line([[s*.144,.801,.261],[s*.148,.834,.39],[s*.144,.848,.431]],.008,night)
      bars.line([[s*.046,1.045,-.433],[s*.111,1.076,-.442],[s*.184,1.121,-.425],
        [s*.29,1.139,-.389],[s*.408,1.135,-.365]],.014,tin,8)
      bars.tube(V(s*.277,1.14,-.394),V(s*.416,1.135,-.363),.022,coal,.023,8)
      bars.tube(V(s*.413,1.135,-.364),V(s*.425,1.135,-.361),.024,shell,.023,8)
      bars.line([[s*.24,1.129,-.414],[s*.28,1.111,-.468],[s*.397,1.105,-.447]],.007,tin)
      bars.hull([[-.496,.056,1.128,.039,s*.312],[-.473,.115,1.125,.05,s*.338],[-.447,.103,1.122,.038,s*.352],
        [-.403,.021,1.123,.022,s*.423]],(u,j,a)=>cos(a)<-.6?coal:j===1?cream:fire,.62,10)
      bars.line([[s*.178,1.122,-.428],[s*.142,1.09,-.476],[s*.098,1.012,-.51],[s*.071,.965,-.495]],.004,dark)
      bars.egg(.077*s,1.045,-.444,.031,.018,.034,gun,8,5,.69)
      bars.egg(.077*s,1.058,-.444,.018,.009,.018,tin,8,4)
      grips.push(V(s*.344,1.14,-.376))
      const tube=part('Enduro · fork '+s,bike,rod)
      tube.loft([[0,.026,.026],[.054,.028,.028],[.079,.022,.022],[.274,.019,.019],
        [.291,.031,.031],[.309,.032,.032],[.339,.029,.029],[.701,.026,.026],[.73,.026,.026]],
        (u,j)=>j<2?gun:j<4?tin:j<6?night:0xc89849,10)
      const guard=part('Enduro · swingarm '+s,bike,gear)
      guard.loft([[0,.024,.024],[.044,.027,.029],[.32,.025,.039],[.52,.039,.046],[.58,.032,.034]],
        (u,j)=>j===1?night:gun,8,.57)
      if(s>0)for(const k of [-1,1]){
        guard.line([[-.011,0,k*.123],[-.014,.142,k*.105],[-.02,.57,k*.05]],.009,dark)
        guard.line([[-.006,0,k*.123],[-.009,.142,k*.105],[-.015,.57,k*.05]],.004,0xb49a72,5)
      }
      forks.push({s,tube:tube.finish(),arm:guard.finish()})
    }
    metal.tube(V(.148,.77,.331),V(.148,.894,.707),.057,tin,.064,12)
    metal.tube(V(.148,.895,.706),V(.148,.905,.741),.051,coal,.041,12)
    metal.tube(V(.148,.905,.741),V(.148,.906,.742),.031,dark,.031,12)
    metal.line([[.166,.572,-.211],[.183,.492,-.184],[.182,.466,.038],[.161,.643,.241],[.148,.77,.331]],.022,gun,8)
    const damper=part('Enduro · rear coil spring',bike,rod)
    damper.tube(V(0,0,0),V(0,.36,0),.02,tin,.021,10)
    damper.tube(V(0,.182,0),V(0,.332,0),.029,gun,.035,10)
    for(const y of [.032,.323])damper.tube(V(0,y-.009,0),V(0,y+.009,0),.054,night,.054,12)
    damper.surface(6,89,(u,j,a)=>{
      const az=TAU*j/11,r=.043+.008*cos(a)
      return V(r*sin(az),.047+.262*j/88+.008*sin(a),r*cos(az))
    },sun,true,true)
    shock=damper.finish()
    bars.tube(V(-.12,1.032,-.447),V(.12,1.032,-.447),.027,gun,.027,8)
    bars.tube(V(-.115,.892,-.507),V(.115,.892,-.507),.022,coal,.022,8)
    bars.egg(0,.816,-.775,.049,.009,.076,night,12,5,.52)
    bars.line([[-.032,.835,-.818],[0,.844,-.855],[.032,.835,-.818]],.006,cream)
    bars.finish()
    metal.finish();b.finish()
  }
  // Ripstop panels share a single dynamic surface. Air enters each stitched
  // cell along the shoulder. The two outer edges anchor at wrists and boots.
  const wingMat=material({map:fabric,roughnessMap:fabric,bumpMap:fabric,bumpScale:.00043,roughness:.89,side:T.DoubleSide})
  wingMat.onBeforeCompile=cloth.onBeforeCompile
  const canopy=part('ALPINE / 07 · ram-air suit',root,wingMat)
  const span=24,chord=16
  for(const side of [-1,0,1]){
    canopy.surface(span,chord+1,(u,j)=>V(u-.5,.8,j/chord),(u,j)=>{
      const i=Math.round(u*span)
      if(side===0){
        if(i<3||i>21||j<4)return night
        if(j>14)return shell
        if(abs(i-12)===5||abs(i-12)===6)return cream
        return abs(i-12)<5?fire:blue
      }
      const band=j
      if(i>=23||j===16||i<2)return dark
      if(i===22)return cream
      if(band===10||band===11)return cream
      if(band>=12||band===9||j<2)return night
      if(band===8)return fire
      if(band===3&&i>18)return acid
      return i%4===0?0xe94012:shell
    },false,side!==-1)
  }
  const membrane=canopy.finish()
  membrane.frustumCulled=false
  const wingPositions=membrane.geometry.getAttribute('position')
  wingPositions.setUsage(T.DynamicDrawUsage)
  const makeV=()=>V(), sail=Array.from({length:2},()=>Array.from({length:5},makeV))
  function billow(fill,time,dive,open=1){
    let index=0
    for(const side of [-1,0,1]){
      for(let j=0;j<=chord;j++)for(let i=0;i<=span;i++){
        const u=side===0?.5+(i/span-.5)*open:i/span*open,along=j/chord*(side===0?open:1),t=along+(side===0?0:.245*(1-u)*sin(PI*along)),k=side===1?1:0
        const [shoulder,elbow,hand,hip,ankle]=sail[k]
        const low=u<.5,from=low?shoulder:elbow,to=low?elbow:hand,w=low?u*2:u*2-1
        let x,y,z
        if(side===0){
          const right=sail[1]
          x=(1-u)*(hip.x+(ankle.x-hip.x)*t)+u*(right[3].x+(right[4].x-right[3].x)*t)
          y=(1-u)*(hip.y+(ankle.y-hip.y)*t)+u*(right[3].y+(right[4].y-right[3].y)*t)
          z=(1-u)*(hip.z+(ankle.z-hip.z)*t)+u*(right[3].z+(right[4].z-right[3].z)*t)
          z-=.054*sin(PI*u)*t*t
        }else{
          const leadX=from.x+(to.x-from.x)*w,leadY=from.y+(to.y-from.y)*w,leadZ=from.z+(to.z-from.z)*w
          const rearX=hip.x+(ankle.x-hip.x)*u,rearY=hip.y+(ankle.y-hip.y)*u,rearZ=hip.z+(ankle.z-hip.z)*u
          x=leadX+(rearX-leadX)*t-side*.057*sin(PI*t)*u*fill
          y=leadY+(rearY-leadY)*t
          z=leadZ+(rearZ-leadZ)*t
        }
        const inflation=sin(PI*t)*sin(PI*u)
        y+=(.042+.03*fill-.016*dive+.007*cos(u*PI*12))*inflation+.006*sin(13*time+u*17)*t*t*fill
        wingPositions.setXYZ(index++,x,y,z)
      }
    }
    wingPositions.needsUpdate=true;membrane.geometry.computeVertexNormals()
  }
  // Two-link IK. The pole vector is projected onto the plane at the joint
  // so the knee or elbow still bends in the chosen direction at maximum load.
  const up=V(0,1,0)
  function joint(lo,hi,a,b,pole){
    const axis=hi.clone().sub(lo),d=clamp(axis.length(),.03,a+b-.0005)
    axis.normalize()
    const along=(d*d+a*a-b*b)/(2*d)
    const perp=pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    return lo.clone().addScaledVector(axis,along).addScaledVector(perp,sqrt(max(0,a*a-along*along)))
  }
  function fit(mesh,lo,hi,length){
    const y=hi.clone().sub(lo)
    mesh.scale.y=y.length()/length
    y.normalize()
    mesh.position.copy(lo)
    // Minimal twist keeps the pocket and knee pad on the same side when a
    // deep tuck brings the thigh through horizontal.
    mesh.quaternion.setFromUnitVectors(up,y)
  }
  let active=''
  function equip(sport){
    if(active===sport)return
    active=sport
    for(const {ski,pole} of limbs)ski.visible=pole.visible=sport==='ski'
    for(const foot of wingShoes)foot.visible=sport==='wing'
    deck.visible=sport==='board';bike.visible=sport==='bike';membrane.visible=sport==='wing'
    rider.position.set(0,0,0);rider.quaternion.identity()
  }
  function contacts(out,edge=0){
    for(let i=0;i<2;i++){
      const v=out[i],s=i===0?-1:1
      if(active==='board'){
        v.set(clamp(edge*14,-1,1)*.15,.002,.561+s*.037)
        deck.localToWorld(v)
      }else if(active==='bike'){
        const w=wheels[i]
        v.copy(w.hub.position);v.x+=w.footX;v.y-=w.support
        bike.localToWorld(v)
      }else if(active==='wing'){
        v.set(0,.06,.056)
        wingShoes[i].localToWorld(v)
      }else{
        v.set(edge*.055,-.001,.51)
        limbs[i].ski.localToWorld(v)
      }
    }
    return out
  }
  // All contact targets are in the active sport's local frame. The hand is
  // the centre of the grip. The cuff sits 46 mm back along the forearm.
  function arm(l,shoulder,hand,pole){
    const elbow=joint(hand,shoulder,.33,.315,pole)
    fit(l.sleeve,elbow,shoulder,.315)
    fit(l.glove,hand.clone().lerp(elbow,.137),elbow,.285)
    return elbow
  }
  function leg(l,ankle,hip,pole,yaw=0){
    const knee=joint(ankle,hip,.445,.46,pole)
    fit(l.shin,ankle,knee,.445);fit(l.thigh,knee,hip,.46)
    if(yaw){l.shin.rotateY(yaw);l.thigh.rotateY(yaw)}
    return knee
  }
  const point=(node,x,y,z)=>V(x,y,z).applyQuaternion(node.quaternion).add(node.position)
  function rideBoard({time,run,cut,bank,air,load,grab,flip,cross,shift,pulse,turn,snow,hold}){
    const roll=-cut*(.67+.16*bank)+grab*.28-cross*.19
    deck.rotation.set(.11*air+.26*grab-.21*cross+.32*flip,-.043*cut+.19*grab-.29*cross,roll,'YXZ')
    deck.position.set(.022*cut,.002+.149*abs(sin(roll))+.095*air+.177*grab+.133*flip+.084*cross,
      -.08*air+.033*grab-.033*cross)
    if(snow)deck.position.y+=snow(deck.position.x,deck.position.z)
    const center=V(-.086+cut*(.32+.073*bank)+.04*shift+.045*grab,
      .902-.104*run-.137*bank-.066*bank*bank-load*(.216-.103*bank)+pulse+.018*air-.177*grab-.057*grab*(1-run)-.156*cross-.144*flip,
      -.026-.06*run+.017*turn+.113*grab+.024*shift)
    seat.position.copy(center)
    seat.rotation.set(-.095,-1.388+.115*turn+.074*shift,-.22*cut,'ZXY')
    trunk.position.copy(center)
    trunk.rotation.set(-.308-.128*run-.092*bank-.28*load-.727*grab-.57*flip-.273*cross,
      -.995+.115*turn+.17*cut-.32*grab-.34*cross+.14*shift,
      -.364*cut-.062*shift-.168*grab+.08*cross,'ZXY')
    head.rotation.set(.21+.13*run+.27*load+.44*grab+.53*flip,.921-.24*turn-.16*cut-.52*grab+.18*cross,
      .21*cut-.06*shift,'YXZ')
    const toe=point(deck,.145,.042,-.082),heel=point(deck,-.143,.038,-.129)
    const weight=grab||cross
    if(weight){
      // The last few centimetres come from hip flexion, never an elastic
      // arm. This also holds the binding gap at low jump-entry speeds.
      const shoulder=point(trunk,grab?.217:-.217,.46,-.02)
      const delta=(grab?toe:heel).clone().sub(shoulder)
      const correction=clamp(delta.length()-.625,0,.215)*weight*weight
      center.addScaledVector(delta.normalize(),correction)
      seat.position.copy(center);trunk.position.copy(center)
    }
    for(let i=0;i<2;i++){
      const l=limbs[i],s=l.s,shoe=boardShoes[i],inside=max(0,s*cut)
      const ankle=point(shoe,0,.127,0).applyQuaternion(deck.quaternion).add(deck.position)
      const hip=point(seat,s*.108,-.026,.012)
      leg(l,ankle,hip,V(.93+.32*cut,.07,s*(.27+.09*load)+.07*turn),shoe.rotation.y)
      const shoulder=point(trunk,s*.217,.46,-.02)
      const reach=V(.058+.173*cut-.132*s+.13*shift+.11*air,
        -.338+.061*run+.139*bank+.167*load+.241*air-.187*inside+.034*sin(time*4.2+1.7*s),
        s*(.387+.081*bank+.129*air-.076*load)-.066*turn-.035*run)
      reach.clampLength(.22,.634)
      const hand=shoulder.clone().add(reach)
      if(s>0&&grab)hand.lerp(toe,grab)
      if(s<0&&cross)hand.lerp(heel,cross)
      if(flip)hand.lerp(point(seat,.16*s,-.012,-.194),flip*.73)
      if(s<0&&cut>.42){
        const skim=ease((cut-.42)/.58)
        hand.lerp(V(shoulder.x+.34,.076+(snow?snow(shoulder.x+.34,shoulder.z-.11):0),shoulder.z-.11),skim)
      }
      if(s>0&&cut<-.44){
        const skim=ease((-cut-.44)/.56)
        hand.lerp(V(shoulder.x-.43,.084+(snow?snow(shoulder.x-.43,shoulder.z+.11):0),shoulder.z+.11),skim)
      }
      hand.sub(shoulder).clampLength(.17,.647).add(shoulder)
      arm(l,shoulder,hand,V(-.96+.6*grab,-.27+.45*air,s*.65))
    }
  }
  function rideBike({time,run,cut,bank,load,air,turn,throttle,distance,snow,shift,flip,cross,rib}){
    const drive=clamp(throttle),heave=(.004*sin(13*time)+.003*sin(time*23)+.004*rib)*run*(1-air)
    const squeeze=.073*load+.024*bank-.049*air+heave
    const pitch=.042*drive*(.4+.6*run)+.083*air-.031*load+.025*flip
    const roll=-.506*cut+.077*air*turn
    const frontSnow=snow?snow(0,frontZ):0,rearSnow=snow?snow(0,rearZ):0
    chassis.rotation.set(pitch+(frontSnow-rearSnow)/1.44,0,roll,'ZXY')
    chassis.position.set(0,-squeeze+.019*abs(roll)+rearSnow+rearZ*sin(chassis.rotation.x),0)
    rider.position.copy(chassis.position);rider.quaternion.copy(chassis.quaternion)
    const steeringAngle=-.149*turn*(1-.39*air)
    steering.quaternion.setFromAxisAngle(barAxis,steeringAngle)
    steering.position.copy(pivot).applyQuaternion(steering.quaternion).negate().add(pivot)
    for(let i=0;i<2;i++){
      const w=wheels[i],z=w.front?frontZ:rearZ
      w.hub.position.copy(point(chassis,0,w.radius+squeeze+(w.front?.022*load:0),z))
      const steer=w.front?steeringAngle:0
      w.hub.rotation.set(0,steer,roll,'ZYX')
      // Project the two shoulder lugs and the centre tread into the snow
      // normal. Suspension travel deforms the frame, not the contact patch.
      const lateral=abs(sin(roll)*cos(steer)),radial=sqrt(1-lateral*lateral)
      const crown=radial*(w.radius+.0027)+lateral*.37*w.width
      const shoulder=radial*(w.radius-.0084)+lateral*(.98*w.width+.005)
      w.support=max(crown,shoulder)
      w.footX=-Math.sign(roll)*min(1,lateral*16)*(crown>shoulder?.37*w.width:.98*w.width+.005)
      const lift=w.front?1.44*(.042*drive*(.4+.6*run)+.083*air+.025*flip):0
      w.hub.position.y=w.support+(w.front?frontSnow:rearSnow)+lift
      w.spin.rotation.x=-distance/w.radius
    }
    const lowerEye=wheels[0].hub.position.clone().lerp(point(chassis,0,.492,.151),.73)
    fit(shock,lowerEye,point(chassis,0,.806,.067),.36)
    for(const {s,tube,arm:beam} of forks){
      const front=point(wheels[1].hub,.081*s,0,0),rear=point(wheels[0].hub,.079*s,0,0)
      const upper=point(steering,.079*s,1.04,-.445).applyQuaternion(chassis.quaternion).add(chassis.position)
      fit(tube,front,upper,.73)
      fit(beam,rear,point(chassis,.132*s,.492,.151),.58)
    }
    const center=V(.093*cut+.026*shift,1.04+.085*run+.071*air-.08*load-.041*bank+heave,
      .122-.072*drive-.05*run+.06*load+.09*air)
    seat.position.copy(center);seat.rotation.set(-.16,-.079*turn,-.094*cut)
    trunk.position.copy(center)
    trunk.rotation.set(-.485-.165*run-.088*drive-.19*load-.135*air-.081*flip,
      -.119*turn+.057*cut,-.12*cut+.064*shift,'ZXY')
    head.rotation.set(-trunk.rotation.x*.84,-.25*turn-.068*cut,.31*cut,'YXZ')
    for(let i=0;i<2;i++){
      const l=limbs[i],s=l.s
      leg(l,pegs[i],point(seat,s*.112,-.014,.007),V(.249*s,.21,-1),-.083*s)
      const handle=grips[i].clone().applyQuaternion(steering.quaternion).add(steering.position)
      arm(l,point(trunk,s*.213,.463,-.014),handle,V(.8*s,.19+.137*load,1))
    }
  }
  function flySuit({time,dive,wing,turn,edge,run,shift,defer=false}){
    const fill=clamp(wing),plunge=clamp(dive),bank=clamp(edge,-1,1)
    const center=V(.016*bank,.856+.009*sin(2.36*time),.172)
    seat.position.copy(center);seat.rotation.set(-1.501-.065*plunge,-.069*bank,.037*bank,'ZXY')
    trunk.position.copy(center)
    trunk.rotation.set(-1.47-.156*plunge+.025*sin(time*1.9),-.045*turn,-.076*bank,'ZXY')
    head.rotation.set(1.159-.263*plunge,-.217*turn,.074*bank,'YXZ')
    for(let i=0;i<2;i++){
      const l=limbs[i],s=l.s,shoe=wingShoes[i],p=sail[i]
      const hip=point(seat,s*.108,-.015,.004)
      const ankle=V(s*(.166+.206*fill),.838+.092*plunge+.047*s*bank+.014*sin(3*time+s),0)
      // Preserve a straight aerodynamic leg as the ankles spread. A fixed
      // fore-aft target made the knee hang below the inflated suit.
      const reach=.894+.006*fill-.007*s*turn
      ankle.z=hip.z+sqrt(max(.56,reach*reach-(ankle.x-hip.x)**2-(ankle.y-hip.y)**2))
      leg(l,ankle,hip,V(.116*s,-1,.1))
      shoe.rotation.set(-1.912-.32*plunge,-.088*s,-.057*s,'ZXY')
      shoe.position.copy(ankle).sub(V(0,.118,0).applyQuaternion(shoe.quaternion))
      const shoulder=point(trunk,s*.211,.458,-.009)
      const hand=V(s*(.344+.442*fill),.862-.071*plunge-.131*s*bank+.027*sin(2.64*time+s),
        .328-.402*fill+.065*s*turn+.072*plunge)
      hand.sub(shoulder).clampLength(.36,.643).add(shoulder)
      const elbow=arm(l,shoulder,hand,V(.67*s,.48,-1))
      p[0].copy(shoulder);p[1].copy(elbow);p[2].copy(hand);p[3].copy(hip);p[4].copy(ankle)
    }
    if(!defer)billow(fill,time,plunge)
  }
  const ease=t=>{const x=clamp(t);return x*x*(3-2*x)}
  function poseFrame({time=0,speed=0,turn=0,edge=0,preload=0,flight=0,impact=0,trick=0,transfer=0,flutter=0,snow=null,
    sport='ski',throttle=0,dive=0,wing=1,distance=0}={}){
    equip(sport==='board'||sport==='bike'||sport==='wing'?sport:'ski')
    // Air is an envelope over one flight. Zero at both ends avoids a pose pop.
    const air=sin(PI*clamp(flight)), carve=abs(edge), q=air*air
    // Feet fold first, hand closes on the edge, then releases for the landing.
    const hold=ease((flight-.085)/.265)*ease((.878-flight)/.252)
    const grab=trick===1?hold:0,flip=trick===2?hold:0,cross=trick===3?hold:0
    const extension=ease((flight-.63)/.22)*ease((1-flight)/.15)
    // Soften before contact, then let the knees compress after the skis hit.
    const brace=.46*ease((flight-.88)/.12)
    const compression=impact*(.46+1.05*(1-ease((impact-.61)/.39)))
    const load=clamp(preload+brace+compression)*(1-air),run=clamp(speed/26)
    const cut=edge*(1-air),bank=abs(cut),pulse=sin(time*4.8)*.011*(1-air)
    // Knees lead the edge change, shoulders and baskets follow it. Suppress
    // the counter-rotation as the boots come up into the air for the grab.
    const shift=transfer*(1-air),rib=flutter*(1-air)*(1-load)
    if(active==='board')return rideBoard({time,run,cut,bank,air,load,grab,flip,cross,shift,pulse,turn,snow,hold})
    if(active==='bike')return rideBike({time,run,cut,bank,load,air,turn,throttle,distance,snow,shift,flip,cross,rib})
    if(active==='wing')return flySuit({time,dive,wing,turn,edge,run,shift})
    const tuck=clamp(run*.86+load*.46)*(1-air)*(1-.91*bank)
    const drive=bank*bank
    const center=V(cut*(.483+.073*drive)+turn*.033*(1-air)+grab*.094+shift*.047,
      .949-run*.049-bank*.25-drive*.082-load*(.226-.13*bank)-tuck*.098+air*.033-grab*.131-flip*.16-cross*.059+pulse+.017*rib+.024*abs(shift),
      .149+run*.036+load*.097-bank*.018-air*.028)
    seat.position.copy(center)
    seat.rotation.set(-.12,-turn*.115+shift*.052,-cut*.27-shift*.045)
    trunk.position.copy(center)
    trunk.rotation.set(-.385-run*.173-load*.25-bank*.219-tuck*.265+air*.138-grab*.53-flip*.79-cross*.238,
      -.145*turn+.414*cut-grab*.297+cross*.38-shift*.16,-cut*(.49+.214*drive)-grab*.524+cross*.234+shift*.114,'ZXY')
    head.rotation.set(-trunk.rotation.x*.72-.03,-.25*turn-.247*cut-grab*.36+shift*.167+.26*extension,
      -trunk.rotation.z*.29,'YXZ')
    for(const {s,ski,shin,thigh,sleeve,glove,pole} of limbs){
      const inside=max(0,s*cut),outside=max(0,-s*cut)
      const lead=(s===1?grab:0),trail=(s===-1?grab:0)
      const cadence=sin(4.2*time+1.3*s)*(1-carve)*(1-air)
      const roll=-cut*(.71+.155*inside)+cross*s*.46+lead*.31-shift*.074
      ski.rotation.set(air*.084+lead*.445-trail*.285+flip*(.411+.08*s)+cross*(.16+s*.168)-extension*.124,
        -s*.017+cut*.036+cross*s*.74+grab*(s===1?.32:-.38)+extension*s*.04,roll,'YXZ')
      ski.position.set(s*(.177+bank*.105+load*.039+air*.051+trail*.18-cross*.085+extension*.088),
        .001+abs(sin(roll))*.071+air*.076+lead*.316+trail*.012+flip*.315+cross*(.199+s*.112),
        -.227*inside+.147*outside+cadence*.028-.114*air-.163*lead+.292*trail-.178*flip-.073*s*cross)
      // Each binding follows the surface under that specific foot before
      // solving the hip and knee. Do not lengthen the leg to hide a gap.
      if(snow)ski.position.y+=snow(ski.position.x,ski.position.z)
      const ankle=V(0,.147,0).applyQuaternion(ski.quaternion).add(ski.position)
      const hip=center.clone().add(V(s*.103,-s*.048*cut,.012+s*.036*turn))
      const knee=joint(ankle,hip,.445,.46,V(.138*s+cut*.61+.192*cross*s+shift*.093,.114,-1))
      fit(shin,ankle,knee,.445);fit(thigh,knee,hip,.46)
      const shoulder=V(.217*s,.465,-.018).applyQuaternion(trunk.quaternion).add(center)
      let reach=V(s*(.211+.154*inside+.041*outside+.334*air-.26*flip-.154*tuck),
        -.294-.204*inside+.124*outside+load*.12+air*.267+.163*tuck-.176*flip+.08*cross*s+cadence*.035+rib*.022-s*shift*.058,
        -.357+.31*inside-.113*outside-.087*tuck+.13*air-.159*flip+cadence*.06-.07*load+s*shift*.114)
      if(inside>.39){
        // The inside glove skims the snow. The other arm stays counterbalanced.
        const weight=ease((inside-.39)/.61)
        const dust=snow?snow(shoulder.x+s*.21,shoulder.z-.047):0
        reach.lerp(V(s*.21,.058+dust-shoulder.y,-.047),weight)
      }
      if(flip)reach.lerp(V(s*.08,-.34,-.018),flip*.69)
      if(trail)reach.lerp(V(-.53,.24,.17),trail*.76)
      if(lead){
        const target=V(.072,.057,-.206).applyQuaternion(ski.quaternion).add(ski.position).sub(shoulder)
        reach.lerp(target,lead)
      }
      reach.clampLength(.15,.637)
      const hand=shoulder.clone().add(reach)
      const elbow=joint(hand,shoulder,.33,.315,V(.688*s,-.23+air*.38+.55*inside,1-.65*inside))
      fit(sleeve,elbow,shoulder,.315)
      const wrist=hand.clone().lerp(elbow,.137)
      fit(glove,wrist,elbow,.285)
      pole.position.copy(hand)
      // Keep snow baskets behind the boots, with the inside pole reaching
      // the surface on a carve. In flight they sweep out behind the wrists.
      const clearance=.012+(1-inside)*(.044+run*.065+outside*.087+cadence*.036)
      const dy=clamp((hand.y-clearance)/1.16,.015,.955)*(1-.65*air-.29*tuck)
      const horizontal=sqrt(1-dy*dy)
      const sweep=s*(.265+inside*.08+air*.263+.083*cadence-.15*tuck+.21*lead+.17*inside)+cut*.066
      pole.quaternion.setFromUnitVectors(up,V(horizontal*sin(sweep),-dy,horizontal*cos(sweep)))
    }
  }
  // Keep the start and end poses deterministic. A replay can seek straight
  // into any frame, with no spring state from the previous camera cut.
  const fadeBetween=(t,a,b)=>ease((t-a)/(b-a)),Q=()=>new T.Quaternion()
  const gearFade={value:1},bootFade={value:1}
  function coverage(mat,fade,boot=false){
    // Identical coverage in the colour and depth passes. The wind strips
    // the equipment out in small flecks without changing transparency order.
    const base=mat.onBeforeCompile
    mat.onBeforeCompile=(shader,renderer)=>{
      base.call(mat,shader,renderer)
      shader.uniforms.equipmentCoverage=fade
      shader.fragmentShader='uniform float equipmentCoverage;\n'+shader.fragmentShader.replace(
        '#include <alphatest_fragment>',`#include <alphatest_fragment>
        if(equipmentCoverage<.9999){
          float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(${boot?'1.-grain':'grain'}>=equipmentCoverage)discard;
        }`)
    }
    mat.customProgramCacheKey=()=>boot?'alpine-flight-boot':'alpine-snow-kit'
    materials.push(mat)
    return mat
  }
  const equipment=new Map(),snowDepth=coverage(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),gearFade)
  for(const assembly of [deck,bike,...limbs.flatMap(l=>[l.ski,l.pole])])assembly.traverse(node=>{
    if(!node.isMesh)return
    const mat=node.material
    if(!equipment.has(mat))equipment.set(mat,coverage(mat.clone(),gearFade))
    node.material=equipment.get(mat);node.customDepthMaterial=snowDepth
  })
  const flightBoot=coverage(gear.clone(),bootFade,true)
  const flightDepth=coverage(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),bootFade,true)
  for(const shoe of wingShoes){shoe.material=flightBoot;shoe.customDepthMaterial=flightDepth}
  function supportFrame(ground){
    // RideBike solves in chassis space, while snow and flight solve in rig
    // space. Convert the anchors before interpolating their arcs.
    const inRig=p=>p.applyQuaternion(rider.quaternion).add(rider.position)
    const orient=node=>rider.quaternion.clone().multiply(node.quaternion)
    const torso=orient(trunk),pelvis=orient(seat)
    const center=inRig(seat.position.clone())
    const local=(pt,rot)=>pt.clone().sub(center).applyQuaternion(rot.clone().invert())
    const frame=limbs.map((l,i)=>{
      const end=(mesh,length)=>inRig(point(mesh,0,length*mesh.scale.y,0))
      const hip=end(l.thigh,.46),shoulder=end(l.sleeve,.315)
      const ankle=inRig(l.shin.position.clone()),knee=inRig(l.thigh.position.clone())
      const hand=end(l.glove,-.285*.137/.863),elbow=inRig(l.sleeve.position.clone())
      let boot
      if(ground==='board')boot=deck.quaternion.clone().multiply(boardShoes[i].quaternion)
      else if(ground==='bike')boot=chassis.quaternion.clone().multiply(Q().setFromAxisAngle(up,-l.s*.071))
      else boot=(ground==='ski'?l.ski:wingShoes[i]).quaternion.clone()
      return {hip:local(hip,pelvis),shoulder:local(shoulder,torso),boot,
        leg:chain(hip,knee,ankle,l.thigh,l.shin),arm:chain(shoulder,elbow,hand,l.sleeve,l.glove)}
    })
    return {center,torso,pelvis,head:head.quaternion.clone(),frame}
  }
  function chain(anchor,hinge,tip,upper,lower){
    const axis=tip.clone().sub(anchor),length=axis.length()
    axis.normalize()
    const bend=hinge.clone().sub(anchor)
    bend.addScaledVector(axis,-bend.dot(axis)).normalize()
    // Preserve axial rotation of the side-on snowboard boots and knee pads.
    const twist=(mesh,dir)=>{
      const q=Q().setFromUnitVectors(up,dir.normalize()).invert().multiply(rider.quaternion).multiply(mesh.quaternion)
      return 2*Math.atan2(q.y*Math.sign(q.w||1),abs(q.w))
    }
    return {axis,length,bend,upper:twist(upper,anchor.clone().sub(hinge)),lower:twist(lower,hinge.clone().sub(tip))}
  }
  function arc(start,via,end,t){
    const v=1-t
    return start.clone().multiplyScalar(v*v).addScaledVector(via,2*v*t).addScaledVector(end,t*t).normalize()
  }
  function reach(anchor,a,b,t,via,bend,extension,limit){
    const axis=arc(a.axis,via,b.axis,t)
    const length=clamp(a.length+(b.length-a.length)*t+extension*sin(PI*t),.16,limit+max(0,a.length-limit)*(1-t))
    // Transport each elbow or knee onto one common bend plane. Interpolating
    // its direction in Cartesian space can turn a snowboard elbow inside out
    // when the hand sweeps from behind the hip to the leading edge.
    via.normalize()
    const pole=bend.addScaledVector(via,-bend.dot(via)).normalize()
    const twist=chain=>{
      const normal=chain.bend.clone().applyQuaternion(Q().setFromUnitVectors(chain.axis,via))
      return Math.atan2(via.dot(V().crossVectors(pole,normal)),pole.dot(normal))
    }
    const t0=twist(a),t1=twist(b)
    pole.applyAxisAngle(via,t0+(t1-t0)*t).applyQuaternion(Q().setFromUnitVectors(via,axis))
    return [anchor.clone().addScaledVector(axis,length),pole]
  }
  let changing=false
  function resetTransfer(){
    changing=false;active=''
    bike.position.set(0,0,0);bike.quaternion.identity()
    for(const l of limbs)l.pole.scale.setScalar(1)
    gearFade.value=bootFade.value=1
  }
  function transition(o,ground,u){
    const {time=0,dive=0,wing=1,turn=0,edge=0,exit=false}=o
    const motor=ground==='bike',board=ground==='board'
    // First sample the original pose on this very rig. The hands are still
    // on the bars or poles, and each foot starts on its own binding.
    const push=fadeBetween(u,.025,.51)
    poseFrame({...o,sport:ground,flight:0,trick:0,impact:0,
      throttle:exit?0:o.throttle,preload:exit?.46*(1-push):clamp(o.preload??.48)*(1-push)})
    const source=supportFrame(ground)
    equip('wing')
    flySuit({time,dive,wing,turn,edge,defer:true})
    const target=supportFrame('wing')
    const hips=fadeBetween(u,.047,.85),chest=fadeBetween(u,.031,.784)
    const stride=fadeBetween(u,motor?.12:.081,.91)
    const spread=fadeBetween(u,motor?.062:.025,.858)
    const tension=fadeBetween(u,exit?.19:.207,.807)
    const impulse=sin(PI*fadeBetween(u,.014,.84))
    const center=source.center.lerp(target.center,hips)
    center.y+=impulse*(motor?.073:exit?.105:.149)
    center.z-=impulse*(motor?.099:.125)
    trunk.position.copy(center);seat.position.copy(center)
    seat.quaternion.copy(source.pelvis).slerp(target.pelvis,hips)
    trunk.quaternion.copy(source.torso).slerp(target.torso,chest)
    head.quaternion.copy(source.head).slerp(target.head,fadeBetween(u,.045,.774))
    const release=fadeBetween(u,exit?.066:.098,motor?.456:.381)
    gearFade.value=motor&&o.approach?1:1-release
    bootFade.value=fadeBetween(u,.051,.202)
    const show=gearFade.value>.0001
    deck.visible=board&&show;bike.visible=motor&&show
    const fall=fadeBetween(u,.079,motor?.482:.41)
    if(board){
      deck.position.y-=fall*.25;deck.position.z+=fall*.31
      deck.rotateX(-.24*fall)
    }else if(motor){
      if(o.approach){
        bike.position.copy(o.approach.position).multiplyScalar(o.approach.blend)
        bike.quaternion.identity().slerp(o.approach.rotation,o.approach.blend)
      }else{
        bike.position.set(0,-.61*fall,.36*fall)
        bike.rotation.set(-.18*fall,0,0)
      }
    }
    for(let i=0;i<2;i++){
      const l=limbs[i],s=l.s,a=source.frame[i],b=target.frame[i]
      const hip=a.hip.lerp(b.hip,hips).applyQuaternion(seat.quaternion).add(center)
      const shoulder=a.shoulder.lerp(b.shoulder,chest).applyQuaternion(trunk.quaternion).add(center)
      const [ankle,kneePlane]=reach(hip,a.leg,b.leg,stride,V(.18*s,-.75,.616),
        V(.144*s,-.58,-.853),exit?-.023:.044,.9045)
      leg(l,ankle,hip,kneePlane)
      l.shin.rotateY(a.leg.lower*(1-stride));l.thigh.rotateY(a.leg.upper*(1-stride))
      const shoe=wingShoes[i]
      shoe.visible=bootFade.value>.0001
      shoe.quaternion.copy(a.boot).slerp(b.boot,stride)
      shoe.position.copy(ankle).sub(V(0,.118,0).applyQuaternion(shoe.quaternion))
      const [hand,elbowPlane]=reach(shoulder,a.arm,b.arm,spread,
        V(s*.954,-.195,-.316),V(.811*s,.394,.242),exit?-.035:.024,.6445)
      const elbow=arm(l,shoulder,hand,elbowPlane)
      l.sleeve.rotateY(a.arm.upper*(1-spread));l.glove.rotateY(a.arm.lower*(1-spread))
      l.ski.visible=l.pole.visible=ground==='ski'&&show
      if(l.ski.visible){
        l.ski.position.y-=fall*.22;l.ski.position.z+=fall*.36
        l.ski.rotateX(-fall*.206);l.ski.rotateY(fall*s*.089)
        l.pole.position.copy(hand)
        l.pole.scale.y=1-.86*fadeBetween(u,.026,.369)
        const back=Q().setFromUnitVectors(up,V(.11*s,-.23,.965).normalize())
        l.pole.quaternion.slerp(back,fadeBetween(u,0,.38))
      }
      const sailSide=sail[i]
      sailSide[0].copy(shoulder);sailSide[1].copy(elbow);sailSide[2].copy(hand)
      sailSide[3].copy(hip);sailSide[4].copy(ankle)
    }
    membrane.visible=tension>.001
    if(membrane.visible)billow(clamp(wing),time,clamp(dive),tension)
    changing=true
  }
  function pose(o={}){
    if(changing)resetTransfer()
    if(o.sport==='wing'&&Number.isFinite(o.unfold)&&o.unfold<1){
      const ground=o.gear==='bike'||o.gear==='board'?o.gear:'ski'
      transition(o,ground,clamp(o.unfold))
    }else poseFrame(o)
  }
  pose()
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    for(const mesh of meshes)mesh.geometry.dispose()
    for(const mat of materials)mat.dispose()
    fabric.dispose();root.removeFromParent()
  }
  return {root,pose,contacts,dispose}
}
