// 专供 entry.mjs 在独立预演页面使用。正式环境仍从父目录的分岔库取片。
import {stories as group} from './manifest.mjs'
function stage(side){
  return {...side,video:'branches4/'+side.video.slice(2),poster:'branches4/'+side.poster.slice(2)}
}
export const stories=group.map(s=>({...s,base:'branches4',a:stage(s.a),b:stage(s.b)}))
