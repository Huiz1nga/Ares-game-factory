// 验收端入口。只从公开快照选键，每次在新场景中走一遍，不给作者正在玩的场景发输入。
import {createScene} from '../../../production/forge/relay/index.mjs'
import {makeDriver} from '../../../production/forge/relay/adapter.mjs'
export {makeDriver}

// 一项就是一次 step(1/60,input)，未按的键也显式写为 false。无 DOM、时钟、磁盘或历史依赖。
export function winScript(config){
  if(config?.engine!=='relay'||config.challenge)throw new TypeError('只支持同屏接力的基础玩法')
  const game=createScene(config),choose=makeDriver(config),tape=[]
  let s=game.snapshot()
  while(s.status==='playing'&&tape.length<3600){
    const k=choose(s,tape.length)
    const input={left:!!k.left,right:!!k.right,up:!!k.up,down:!!k.down,action:!!k.action}
    tape.push(input)
    game.step(1/60,input)
    s=game.snapshot()
  }
  if(s.status!=='won'||s.score!==config.target)
    throw Error('接力未完成 '+config.pattern+' / '+config.seed+' / '+s.tick+' 步 / '+s.score+' 分 / '+s.hint)
  return tape
}
