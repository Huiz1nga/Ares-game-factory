import * as T from '../../game/three.module.min.js'
import {festival} from '../../game/festival.js'
import {centre,baseY,terrain,courseFor,baseConfig} from '../../game/src/course.js'
import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const report={moduleSHA256:createHash('sha256').update(readFileSync(new URL('../../game/festival.js',import.meta.url))).digest('hex')}
const {min,max,abs}=Math
function audit(low){
 const scene=new T.Scene(),f=festival(scene,low)
 const root=scene.children[0],stats={meshes:root.children.length,totalTris:0,peakCalls:0,peakTris:0,invalid:0,flightViolations:0,edgeViolations:0,terrainBound:true}
 const closest={building:Infinity,markers:Infinity,bridgeDeck:Infinity}
 const terrainAudit={}
 for(const mesh of root.children){
   const name=mesh.name,p=mesh.geometry.attributes.position.array,sleeve=mesh.geometry.attributes.sleeve?.array
   const cross=name.startsWith('Icefall'),marker=name.includes('perimeter')||name.includes('windsock')
   const key=marker?'markers':'building'
   stats.totalTris+=p.length/9
   let minBed=Infinity,minL=Infinity,which=null
   for(let j=0;j<p.length;j+=9){
     let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,lo=Infinity,hi=-Infinity,edgeL=Infinity,edgeR=-Infinity
     for(let i=j;i<j+9;i+=3){
       const x=p[i],y=p[i+1],d=-p[i+2],u=sleeve?.[i/3]||0
       if(!Number.isFinite(x+y+d+u))stats.invalid++
       minBed=min(minBed,y-terrain(x,d))
       edgeL=min(edgeL,x-centre(d)-.303*u*.45);edgeR=max(edgeR,x-centre(d)+.303*u*.45)
       xmin=min(xmin,x);xmax=max(xmax,x);lo=min(lo,d-u*.45);hi=max(hi,d+u*.45)
       ymin=min(ymin,y-u*.27);ymax=max(ymax,y+u*.27)
     }
     // This is a conservative bound over the entire triangle, not a sample.
     // |centre'| <= .3022 m/m, and baseY decreases throughout the descent.
     const c=centre((lo+hi)*.5),dx=.303*(hi-lo)*.5
     // A second bound follows from |centre''| <= .00521 and Popoviciu's inequality.
     // Its interpolation error over a triangle is at most .00521 * span² / 8.
     const residual=.00521*(hi-lo)**2/8
     const lateral=max(0,xmin-c-dx,c-dx-xmax,edgeL-residual,-edgeR-residual)
     if(lateral<minL){minL=lateral;which=[(hi+lo)/2,(xmin+xmax)/2]}
     if(!cross){
       closest[key]=min(lateral,closest[key])
       if(lateral<(marker?12:16))stats.edgeViolations++
     }
     if(lo<1496&&hi>1100&&lateral<=14){
       const above=ymin-baseY(lo),below=ymax-baseY(hi)
       if(above<=42&&below>=-18)stats.flightViolations++
       if(above>42)closest.bridgeDeck=min(closest.bridgeDeck,above)
     }
   }
   if(!name.endsWith(' · lamps')){
     terrainAudit[name]={minAboveTerrain:+minBed.toFixed(3),minLateral:+minL.toFixed(3)}
     if(!low&&minL<16&&!marker&&!cross)console.log(name,minL,which)
     if(minBed>0)stats.terrainBound=false
   }
 }
 const routes={}
 for(const course of ['summit','dash','skyline','glide','free']){
   const cfg={...baseConfig,course},c=courseFor(cfg),s={cfg,c}
   const entry=routes[course]={peakCalls:0,peakTris:0}
   for(let d=c.start;d<=c.end;d++){
     f.update(d,d/24,s,d%2)
     const active=root.children.filter(m=>m.visible),tris=active.reduce((v,m)=>v+m.geometry.attributes.position.count/3,0)
     if(active.length>stats.peakCalls){stats.peakCalls=active.length;stats.peakCallD=d}
     if(tris>stats.peakTris){stats.peakTris=tris;stats.peakTrisD=d}
     entry.peakCalls=max(entry.peakCalls,active.length);entry.peakTris=max(entry.peakTris,tris)
   }
 }
 f.dispose();f.dispose()
 stats.remainingAfterDispose=scene.children.length
 for(const k in closest)closest[k]=+closest[k].toFixed(3)
 return {stats,minClearanceMetres:closest,routes,minVertexRelativeToTerrain:terrainAudit}
}
for(const low of [false,true]){
 const out=audit(low),key=low?'mobile':'desktop',s=out.stats
 report[key]=out
 console.log(key,JSON.stringify(s),JSON.stringify(out.minClearanceMetres))
 if(s.invalid||s.flightViolations||s.edgeViolations||!s.terrainBound||s.peakTris>12000||s.peakCalls>=16||s.remainingAfterDispose)process.exitCode=1
}
writeFileSync(new URL('clearance.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
