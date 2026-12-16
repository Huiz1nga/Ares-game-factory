// 与 compare.paired 一样，输入以屏幕帧送达，累积逻辑时间；未产出逻辑步时保留短按。
import {advanceClock,clockRate,edgeBuffer} from '../../../studio/forge/runtime.mjs'
import {createScene} from '../../../production/forge/relay/index.mjs'
import {pack,unpack} from '../../../production/forge/relay/tests/replay.mjs'
export function demoRead(c,demo){
  const scene=createScene(c),buffer=edgeBuffer()
  let debt=0,award=0,last=scene.snapshot()
  for(let t=0;t<demo.frames;t++){
    const mask=pack(demo.keys(t))
    const rate=clockRate(c,!!mask,award)
    award=Math.max(0,award-1000/60)
    buffer.push(mask)
    debt=advanceClock(debt,rate/60,dt=>scene.step(dt,unpack(buffer.take())))
    const s=scene.snapshot()
    if(s.score>last.score)award=124
    last=s
  }
  return {metric:demo.metric(last),tick:last.tick,move:last.move,moves:last.moves,pending:last.pending,grade:last.lastStroke?.grade??null}
}
