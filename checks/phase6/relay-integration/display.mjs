// 仅用于每个显示帧取一次按键、严格以 60 Hz 显示的验收器。
// 已经在逻辑步内取键的工具直接使用 winScript，不应再套此时钟。
import {createScene} from '../../../production/forge/relay/index.mjs'
import {makeDriver} from '../../../production/forge/relay/adapter.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../../studio/forge/runtime.mjs'

function display(c,input,frames){
  const g=createScene(c),q=edgeBuffer()
  let s=g.snapshot(),debt=0,award=0
  for(let i=0;i<frames&&s.status==='playing';i++){
    const k=input(s,i)||{}
    const mask=+!!k.left|+!!k.right<<1|+!!k.up<<2|+!!k.down<<3|+!!k.action<<4
    const rate=clockRate(c,!!mask,award)
    q.push(mask)
    debt=advanceClock(debt,rate/60,dt=>{
      const m=q.take()
      g.step(dt,{left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
    })
    const before=s.score
    s=g.snapshot()
    award=s.score>before?124:Math.max(0,award-1000/60)
  }
  return s
}
export function screenScript(config){
  if(config?.engine!=='relay'||config.challenge)throw new TypeError('只支持同屏接力的基础玩法')
  const drive=makeDriver(config),tape=[]
  const end=display(config,(s,t)=>{
    const key=drive(s,t)
    tape.push(key)
    return key
  },9600)
  if(end.status!=='won'||end.score!==config.target)throw Error('屏幕时间复播未完成 '+end.tick+' / '+end.score)
  return tape
}
export function replayScreen(c,tape,releaseFrames=0){
  return display(c,(_,t)=>tape[t],tape.length+releaseFrames)
}
