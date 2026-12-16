// Assets remain in the season that recorded them. A single broken timeline must
// not prevent a user from taking over another branch.
import {stories as first} from './stories/manifest.mjs'
import {stories as second} from './branches2/manifest.mjs'
import {stories as third} from './branches3/manifest.mjs'
import {stories as fourth} from './branches4/manifest.mjs'
const editions={stories:first,branches2:second,branches3:third,branches4:fourth}
export const volumes=Object.keys(editions)
export const stories=Object.entries(editions).flatMap(([base,items])=>items.map(item=>{
  const rooted=({video,poster,...details})=>({...details,video:base+'/'+video.slice(2),poster:base+'/'+poster.slice(2)})
  return {...item,base,a:rooted(item.a),b:rooted(item.b)}
}))
const ids=new Set(stories.map(s=>s.id))
if(ids.size!==stories.length)throw Error('同一条实机片段不能绑定两组分岔')
export async function readPairs(read){
  const groups=await Promise.all(volumes.map(async base=>{
    const {pairs}=await read(base+'/replays.json')
    if(!Array.isArray(pairs)||pairs.length!==editions[base].length||new Set(pairs.map(p=>p.id)).size!==pairs.length||
      pairs.some(p=>!editions[base].some(item=>item.id===p.id)))throw Error('分岔与录制清单不对应')
    return pairs
  }))
  return groups.flat()
}
