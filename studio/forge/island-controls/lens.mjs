import {source} from './source.mjs'

// Preserve both original keys(tick) and metric(snapshot), changing only
// what the viewer should look at. No playback, state or scoring overrides.
export function makeDemo(c){
  const clip=source(c)?.makeDemo(c)
  if(!clip)return null
  return c.engine==='construct'?{...clip,name:'光标停在哪一列',
    guide:'1.6 秒内按住右键约半秒，看最后停在哪一列。'}:
    {...clip,name:'起步和松手滑行',
      guide:'1.5 秒内向右游再松手。看滑行，数字看总位移。'}
}
