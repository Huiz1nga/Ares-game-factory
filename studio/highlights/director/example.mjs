// 生产器最小用例。只依赖实际参数、工厂和完整操作，不向导演传入首季的人工切点。
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {plan,compact} from '../../forge/extended.mjs'
import {posts as first} from '../editorial/catalog.mjs'
import {posts as second} from '../season2/catalog.mjs'
import {direct,arrangeHighlights} from './index.mjs'

export async function programme(){
  const clips=[]
  for(const [folder,posts] of [['',first],['season2/',second]]){
    const timeline=JSON.parse(readFileSync(new URL('../'+folder+'timeline.json',import.meta.url)))
    for(const {id,ids,author,options} of posts){
      const p=plan(ids,options)
      if(p.status!=='ready')throw Error(id+' 配方不可用')
      const {config}=p
      const {createScene}=await import('../../../production/forge/'+config.engine+'/index.mjs')
      const {runs}=timeline[id]
      const pick=direct({id,ids,author,config,runs,createScene})
      clips.push({post:{id,ids,author,recipe:compact(p),config},createScene,runs,pick})
    }
  }
  const picks=clips.map(c=>c.pick)
  return {clips,order:arrangeHighlights(picks),skipped:picks.filter(x=>!x.ok)}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {order,skipped}=await programme()
  console.table(order.map(({id,engine,world,cut,takeover,reasons})=>({
    id,engine,world,begin:cut.firstTick,end:cut.lastTick,seconds:cut.seconds,
    handoff:takeover.seconds.toFixed(3),score:takeover.score,beat:reasons[1],
  })))
  for(const row of skipped)console.error(row.id,row.issues)
}
