import {createScene} from '../../../production/forge/dispatch/index.mjs'
import {stepKeys,compareTurn} from './index.mjs'
export {createScene}
export const version='5848718919bc407166791e3173acfa7841d5b10267d89e36eaea7e1527c2ef45'
export const base=Object.freeze({engine:'dispatch',world:'ink',feel:'flow',difficulty:'normal',pattern:'pulse',target:3,seed:4})
// 场景生成只读实际窗口、停泊数和旅程步数。原输入刻意仅派一艇。
export function sample(config=base,{queued=false}={}){
  const game=createScene({...config})
  const frames=[]
  let q=game.snapshot()
  function to(t,mask=0){
    if(t<=q.tick||t>14400||q.status!=='playing')throw Error('计划重叠或预算过小')
    while(q.tick<t){
      if(q.status!=='playing')throw Error('示例提前结束')
      const m=q.tick+1===t?mask:0
      frames.push(m)
      stepKeys(game,m)
      q=game.snapshot()
    }
  }
  try{
    for(let lap=0;lap<10;lap++){
      const {id,due,need}=q.window
      const enter=q.tick
      const decisive=q.score===config.target-1&&q.lives===1
      // 前一轮的艇从原航线返港。下一轮开始时选择正确方向，保留空按键帧。
      const stationed=q.lanes[q.selected].assigned
      for(let i=0;i<stationed;i++)to(enter+2+i*3,4)
      if(q.selected!==id)to(enter+12,(q.selected+1)%3===id?2:1)
      if(decisive){
        const latest=due-q.flight+1
        const at=queued?latest-q.travel+1:latest
        const first=at-10
        to(first,16)
        if(queued){
          to(at-3,1)
          to(at-1,2)
        }
        to(due)
        if(q.status==='playing'||q.closed.at(-1).count!==1)throw Error('没有构成单艇末轮')
        return {config:{...config},frames,first,queued,at,latest,id,due,need}
      }
      if(q.score<config.target-1){
        to(enter+72,16)
        if(need===2)to(enter+82,16)
      }
      to(due)
    }
    throw Error('预算不足')
  }finally{game.dispose?.()}
}
export function compare(s,at=s.at,until=s.frames.length,options={}){
  return compareTurn(createScene,s.config,s.frames,{at,until,...options})
}
export function cases(){
  const rows=[]
  for(const feel of ['snap','flow','weight'])for(const difficulty of ['easy','normal','hard'])
  for(const seed of [1,4,9999])for(const queued of [false,true]){
    const s=sample({...base,feel,difficulty,seed},{queued})
    const early=compare(s),late=compare(s,s.latest+1)
    const detail=r=>[r.end.a.status,r.end.b.status,r.end.a.last.count,r.end.b.last.count]
    const timing=r=>Object.fromEntries(Object.entries(r.delta).map(([k,v])=>[k,v?.tick??null]))
    rows.push({feel,difficulty,seed,queued,at:s.at,latest:s.latest,need:s.need,due:s.due,
      onTime:detail(early),late:detail(late),difference:timing(early),lateDifference:timing(late)})
  }
  return rows
}
export function trace(s){
  const list=[]
  for(let i=0;i<s.frames.length;i++)if(s.frames[i])list.push([i+1,s.frames[i]])
  return {config:s.config,length:s.frames.length,taps:list}
}
