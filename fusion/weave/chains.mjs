// The player's action, constraint and change must occur together in a single source.
// This is a proposed adaptation. It never constitutes proof of an exact implementation.
import {inferMechanisms} from '../../library/predicate-links/index.mjs'
const relations={
  construct:{
    route:['sweep','把跨越空隙或连接地点，改成架桥后发货。'],
    terrain:['switch','只保留改变地形的动作，改成在水面拼出岛形。']
  },
  expedition:{
    reserve:['sweep','保留回程的氧气预算，目标改成采珠。'],
    extract:['sweep','保留继续采集与提前回营的取舍，改成单人返航。'],
    resupply:['sweep','带货回营才能升级，省去后续的加工与分配。']
  },
  dispatch:{
    assign:['sweep','选择人手改成分派两艘飞艇，不涉及建造或战斗。'],
    pipeline:['switch','只保留分工和前后工序，不提供机器布局或传送带。']
  },
  deduce:{
    compare:['switch','只保留两份材料互证，改成对照图样排除错票。']
  }
}
// Whole action labels, not fragments in the name, marketing tagline or platform genre.
// A single genre like "建造" is deliberately insufficient for claiming bridge-building.
const hints=[
  ['construct','sweep',/^(连接岛屿|桥梁建造|搭桥|建造桥梁|路网规划|铺设道路|路线搭建|铺路|建桥|道路搭建)$/,'把地点间的连接改成在海岛架桥。'],
  ['construct','switch',/^(地形改造|自由造岛|地形塑造|改变地形|岛屿塑形|塑造地形|地貌编辑)$/,'把重塑地形改成在水面拼出岛形。'],
  ['construct','pulse',/^(筑堤|围池|堤坝建设|围海造地)$/,'用可拆的堤岸隔出一块水面。'],
  ['expedition','sweep',/^(搜集撤离|物资撤离|限时撤离|撤离射击|组队撤离|任务撤离|深海采集|下潜采集|撤离生存|携物撤离)$/,'只借带货离开的取舍，改为单人潜水。'],
  ['expedition','pulse',/^(潮汐采集|潮汐采珠|趁潮采集)$/,'把握开贝的时机，准备返程。'],
]
export function chainsFor(record){
  const rows=[],seen=new Set()
  function add(engine,pattern,reason,cue,span,variant){
    const key=engine+'.'+pattern
    if(seen.has(key))return
    seen.add(key)
    rows.push({engine,pattern,reason,cues:[cue],origin:span?'同段动作与条件':'玩法标签',
      rank:span?35:16,confidence:'partial',rule:'proposed.'+variant,extractor:'chains',
      witness:{field:span?'summary':'play',variant,...(span?{span}:{})},
      limit:reason+' 是否接受这个短局改编，由你决定。'})
  }
  if(typeof record?.summary==='string'&&record.summary.length<=65536){
    const src=record.summary
    for(const item of inferMechanisms(src).candidates){
      const fit=relations[item.mechanism]?.[item.variant]
      if(!fit)continue // building a shelter is not a bridge or a landform
      const {at,size}=item.proof.scope
      add(item.mechanism,...fit,src.slice(at,at+size),{at,size},item.variant)
    }
  }
  const tags=Array.isArray(record?.play)?record.play:[]
  for(const [engine,pattern,rx,reason] of hints){
    const cue=tags.find(s=>typeof s==='string'&&rx.test(s))
    if(cue)add(engine,pattern,reason,cue,null,'label')
  }
  return rows
}
