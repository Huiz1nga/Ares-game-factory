// Internal exercises only. One public row at a time in the gameplay role.
// No selection of rows based on the effect of the menu change.
import {profiles,offer} from '../../../studio/forge/all.mjs'
import {actionMenu} from '../../../studio/forge/action-menu.mjs'
import {arrangements} from '../../../studio/forge/arrange.mjs'

const n=profiles.length
const pool=k=>profiles.filter(p=>offer(p,k)?.proof?.decision==='pass')
const art=pool(1),feel=pool(2)
function next(list,i,skip){
 for(let j=0;j<list.length;j++){
   const value=list[(i+j)%list.length]
   if(!skip.includes(value))return value
 }
 throw Error('缺少可用搭档')
}
export function trio(i,mode='ready'){
 const a=profiles[i]
 const b=mode==='ring'?profiles[(i+Math.floor(n/3))%n]:next(art,i,[a])
 const c=mode==='ring'?profiles[(i+Math.floor(2*n/3))%n]:next(feel,i,[a,b])
 return [a.id,b.id,c.id]
}
export function open(ids,{base=null,pinned=[false,false,false],edits=new Map(),best=false}={}){
 const versions=arrangements(ids,{base,pinned})
 const index=best?0:versions.findIndex(v=>v.changes===0)
 const context={versions,index,edits,pinned,base}
 return {groups:actionMenu(versions,index,edits),context,plan:versions[index].plan}
}

