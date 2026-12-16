const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../../../play/pilot-stack.mjs'),'utf8');
 const code=source+'\n export { buildModel, buildKite, stampWork };';
 const asm=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
 const stats={};
 for(const [name,parts] of [['pilot',asm.buildModel()],['kite',asm.buildKite()]]){
  const rig=[...Object.values(parts.body),...parts.sides.flatMap(s=>Object.values(s).filter(p=>p.planes))];
  const extents=[999,-999,999,-999];
  let layers=0,cells=0;
  for(const part of rig)for(const p of part.planes){
   layers++;
   for(let i=0;i<p.cells.length;i++){
    if(!p.cells[i])continue;
    cells++;
    const x=p.x+i%p.w,z=p.z+Math.floor(i/p.w);
    // The screen envelope of a turning horizontal unit cell is bounded by
    // the radial distance to its furthest corner. Includes tip deflection.
    const r=Math.hypot(Math.abs(x)+.5,Math.abs(z)+.5);
    const dy=(part.name.match(/pinion|fan|foil|flap/)?(Math.abs(x)+.5)*.24:0);
    extents[0]=Math.min(extents[0],48-r);
    extents[1]=Math.max(extents[1],48+r);
    extents[2]=Math.min(extents[2],66-.70*r-.88*p.h-dy);
    extents[3]=Math.max(extents[3],66+.70*r-.88*p.h+dy);
   }
  }
  const [l,r,t,b]=extents;
  const guarded=l>=1&&r<95&&t>=1&&b<asm.stampWork.length/96-1;
  stats[name]={parts:rig.length,layers,cells,workBuffer:[96,asm.stampWork.length/96],fullRotationEnvelope:extents,guarded};
  if(!guarded)throw Error('insufficient raster buffer');
 }
 fs.writeFileSync(path.join(__dirname,'envelope.json'),JSON.stringify(stats,null,2));console.log(stats);
})().catch(e=>{console.error(e);process.exitCode=1});
