import * as T from '../../play/vendor/three.module.min.js';
import {createRider} from '../../play/rider.mjs';
import {strict as assert} from 'node:assert';
const poses={idle:{idle:true},forward:{speed:1,forward:1},side:{speed:1,forward:0,strafe:1},
back:{speed:1,forward:-1},guard:{guard:1},charge:{charge:1},volley:{volley:1,charge:.72},
dash:{speed:1,dash:1,forward:1},hit:{hurt:1},down:{dead:true}};
for(const lite of [false,true]){
  const r=createRider({lite}),{root,emitters,core}=r;
  const actorBounds=new T.Box3().setFromObject(root,true);
  const list=[];let triangles=0,bytes=0;
  root.traverse(o=>{if(!o.isMesh)return;
    list.push(o);triangles+=o.geometry.index.count/3;bytes+=o.geometry.index.array.byteLength;
    for(const a of Object.values(o.geometry.attributes)){
      assert.ok(a.array.every(Number.isFinite));bytes+=a.array.byteLength;
    }
  });
  const dim=actorBounds.getSize(new T.Vector3());assert.ok(dim.y>=3&&dim.y<=3.3);
  assert.ok(Math.abs(actorBounds.min.y)<.001);
  console.log({lite,triangles,calls:list.length,bytes,dimensions:dim.toArray().map(v=>v.toFixed(3))});
  const feet=['L','R'].map(tag=>root.getObjectByName(tag+' / sole'));
  const shins=['L','R'].map(tag=>root.getObjectByName(tag+' / crus'));
  const point=new T.Vector3(),v=new T.Vector3();let t=0;
  for(const [pose,state] of Object.entries(poses)){
    let floor=Infinity,stretch=0,touch=0,peak=0;
    for(let j=0;j<200;j++){
      t+=1/90;r.update(1/90,{time:t,...state});root.updateMatrixWorld(true);
      assert.ok(root.position.lengthSq()===0&&root.quaternion.w===1);
      if(j<90)continue;
      for(let k=0;k<feet.length;k++){
        const mesh=feet[k].getObjectByProperty('isMesh',true), pos=mesh.geometry.attributes.position;
        let m=Infinity;
        for(let i=0;i<pos.count;i++)m=Math.min(m,point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).y);
        floor=Math.min(m,floor);if(m<.005)touch++;peak=Math.max(m,peak);
        stretch=Math.max(stretch,shins[k].position.distanceTo(feet[k].position)-.72);
      }
      for(const obj of [...emitters,core])assert.ok(obj.getWorldPosition(v).toArray().every(Number.isFinite));
    }
    assert.ok(floor>-.001 && stretch<.001,pose);
    if(!lite)console.log(pose,'floor',floor.toFixed(4),'peak',peak.toFixed(3),'touch',touch,'stretch',stretch.toFixed(4));
  }
  root.position.set(7,.31,-1);root.rotation.y=.72;
  r.update(1/60,{speed:1,forward:1});assert.ok(root.position.x===7&&root.rotation.y===.72);
}
