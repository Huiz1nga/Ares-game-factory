// 按键只从公开快照、可见目标或固定墙钟脚本生成。保存后，重放不再需要驾驶器。
import {run} from '../../../production/forge/drive/tests/driver.mjs'
import {controls} from '../../../production/forge/jump/tests/replay.mjs'
import {steer} from '../../../production/forge/fly/tests/replay.mjs'
import {steer as dodge} from '../../../production/forge/survive/tests/replay.mjs'
import {route} from '../../../production/forge/traverse/tests/replay.mjs'
import {makeDriver as court} from '../../../production/forge/sport/tests/replay.mjs'
import {makeDriver as city} from '../../../production/forge/settle/tests/replay.mjs'

export function driver(kind,config,scene){
  const {engine,feel}=config
  if(kind==='feel'){
    // [同时按下的键位掩码, 持续的墙钟步数]，两边直接使用同一份。
    const track=engine==='fly'
      ?[[22,28],[18,12],[16,90],[25,32],[16,78]]
      :[[18,4],[2,40],[9,38],[1,10],[17,4],[1,82],[21,4],[4,58]]
    const keys=track.flatMap(([v,n])=>Array(n).fill(v))
    return (_,i)=>keys[i]
  }
  if(engine==='drive'){
    const {runs}=run(scene,config)
    const keys=runs.flatMap(({dir,boost,frames})=>Array(frames).fill((boost?16:0)|(dir<0?1:dir>0?2:0)))
    return (_,i)=>keys[i]
  }
  if(engine==='jump')return controls
  if(engine==='fly')return s=>steer(s,feel,true)
  if(engine==='survive')return dodge(config)
  if(engine==='traverse')return s=>route(s,'spring',true)
  if(engine==='sport')return court(config)
  if(engine==='settle')return city(config)
  throw Error('缺少按键')
}
