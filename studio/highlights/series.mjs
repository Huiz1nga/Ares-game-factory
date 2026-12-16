// One trusted manifest for URLs, creator profiles, share validators and current release order.
import * as season1 from './editorial/catalog.mjs'
import * as season2 from './season2/catalog.mjs'
import * as season3 from './season3/catalog.mjs'
import * as season4 from './season4/catalog.mjs'
import * as season5 from './season5/catalog.mjs'
import * as season6 from './season6/catalog.mjs'
import * as season7 from './season7/catalog.mjs'
import * as season8 from './season8/catalog.mjs'
import * as season9 from './season9/catalog.mjs'
import * as season10 from './season10/catalog.mjs'
import * as season11 from './season11/catalog.mjs'
import * as season12 from './season12/catalog.mjs'
import * as season13 from './season13/catalog.mjs'
import * as season14 from './season14/catalog.mjs'
import * as season15 from './season15/catalog.mjs'
import * as season16 from './season16/catalog.mjs'
import * as season17 from './season17/catalog.mjs'
import * as season18 from './season18/catalog.mjs'
import * as season19 from './season19/catalog.mjs'
import * as season20 from './season20/catalog.mjs'
import * as season21 from './season21/catalog.mjs'
export const seasons=[{...season1,base:'./'},{...season2,base:'./season2/'},{...season3,base:'./season3/'},{...season4,base:'./season4/'},{...season5,base:'./season5/'},{...season6,base:'./season6/'},{...season7,base:'./season7/'},{...season8,base:'./season8/'},{...season9,base:'./season9/'},{...season10,base:'./season10/'},{...season11,base:'./season11/'},{...season12,base:'./season12/'},{...season13,base:'./season13/'},{...season14,base:'./season14/'},{...season15,base:'./season15/'},{...season16,base:'./season16/'},{...season17,base:'./season17/',layered:true},{...season18,base:'./season18/',layered:true},{...season19,base:'./season19/',layered:true},{...season20,base:'./season20/',layered:true},{...season21,base:'./season21/',layered:true}]
// Series three predated explicit pick tokens. Its captured timeline is the authority.
// Preserve the original footage and recipes while pinning the token for all new opens and edits.
const recorded=['duel.switch','aim.switch','collect.switch','tactics.pulse','circuit.switch','duel.pulse','aim.sweep','collect.pulse','tactics.sweep','circuit.sweep']
const originals=new Map(season3.posts.map((p,i)=>[p.id,recorded[i]]))
export const creators=seasons.flatMap(s=>s.creators)
const names=new Set(creators.map(c=>c.id))
if(names.size!==creators.length)throw Error('栏目名称重复')
const clips=new Map()
for(const {posts,base,layered} of seasons)for(const p of posts){
  if(!/^clip-\d{2,4}$/.test(p.id)||clips.has(p.id)||!names.has(p.author))throw Error('片段或署名无效')
  const key=originals.get(p.id)
  const options=key?{...p.options,picks:[key,null,null]}:p.options
  clips.set(p.id,{...p,options,base,...(layered?{layered:true}:{})})
}
export const knownClip=id=>clips.has(id)
export const clipFile=id=>{
  const row=clips.get(id)
  if(!row)throw Error('没有这个片段')
  return row.base+'reels/'+id
}
// Preserve the original opening pair. Interlace the later seasons instead of burying the newest at the end.
export const posts=[]
const lists=seasons.map(season=>season.posts.slice())
function take(i){const row=lists[i]?.shift();if(row)posts.push(clips.get(row.id))}
take(0);take(0)
while(lists.some(xs=>xs.length)){
  for(let i=lists.length-1;i>=0;i--)take(i)
}
