import {sources} from './sources.mjs'

// 单独的审阅提示，永不写入原选项、评级或历史方案。
const mechanisms={
  'story.sweep':{
    chain:['选择与人相处的方式','人物关系','后续故事'],
    question:'你想保留的是帮不同的人，后来得到不同回应吗？',
    fork:'先照亮信还是地图？之后做相同选择，看信任、信物和结局如何变化。',
    cost:'帮一人可能消耗灯油，也可能冷落另一人。'
  },
  'settle.sweep':{
    chain:['安排城镇配套','居住环境','吸引居民'],
    question:'你想保留的是建什么配套才有人搬来吗？',
    fork:'住宅紧靠水塔还是隔一格？材料相同，比较有几人入住。',
    cost:'远处的住宅照样花材料，却暂时无人居住。'
  },
  'deck.switch':{
    chain:['局中挑牌','牌组构成','后续出牌配合'],
    question:'你想保留的是根据已有牌，决定下一张补什么吗？',
    fork:'拿回能牌还是高亮度牌？下一手看能量够不够，能点亮多少。',
    cost:'能量够时可多得亮度，能量不够时强牌会被回收。'
  }
}
export function reviewFor(row,choice,scope,enabled=false){
  if(enabled!==true||scope?.kind!=='part'||choice?.proof?.decision!=='pass'||
     choice.mode!=='rule'||!row?.available?.[0]?.includes(choice)||
     choice.key!==choice.engine+'.'+choice.pattern)return null
  const note=sources.find(n=>n.key===choice.key&&n.source===row.source&&
    n.source===choice.source&&n.en===row.en&&(!choice.store||choice.store.appid===n.appid))
  if(!note)return null
  const m=mechanisms[choice.key]
  const [action,object,effect]=m.chain.map((relation,i)=>relation===note.chain[i])
  // 仅对象相同时先追问。分支、建造、组合等大词不能单独推出本局的选择。
  const status=!object?'withhold':action&&effect?'review':'ask'
  return {key:note.key,status,source:note.source,section:note.section,original:note.original,
    gap:note.gap,question:object?m.question:null,
    fork:status==='review'?m.fork:null,cost:status==='review'?m.cost:null}
}
