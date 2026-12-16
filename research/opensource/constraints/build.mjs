import {readFileSync,writeFileSync} from 'node:fs'
import {designs,pairs,start,value,plan,status,replay,resume,example} from './rules.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const json=name=>JSON.parse(read(name))
const save=(name,s)=>{
  const body=typeof s==='string'?s:JSON.stringify(s,null,2)+'\n'
  if(process.argv.includes('--check')){
    if(read(name)!==body)throw Error('需重建 '+name)
  }else writeFileSync(new URL(name,import.meta.url),body)
}
const db=json('records.json'),rows=db.candidates
const references=Object.fromEntries(rows.map(r=>[r.id,r.id+' · '+r.source+'　'+r.observed]))
const html=read('shell.html').replace('<script>',"<script>\n;(function(){'use strict'")
  .replace('/*RULES*/',()=>read('rules.mjs').replaceAll('export ',''))
  .replace('/*ART*/',()=>read('islands.js'))
  .replace('/*REFERENCES*/',()=>'const references='+JSON.stringify(references).replaceAll('<','\\u003c'))
  .replace('/*UI*/',()=>read('ui.js')+'\n})()')
save('lab.html',html)
const category={game:'游戏',prototype:'原型',component:'组件',tool:'工具'}
const links=(doc,text)=>doc.links.map((url,n)=>'['+text+' L'+doc.ranges.split(',')[n]+']('+url+')').join(' · ')
save('SOURCES.md',['# 潮汐邮局 · 固定版本机制证据',db.scope,
  '以下项目按最相关的机制归组。各实验可能同时参考不同组的原理。来源归属按仓库所有者列示，完整提交号见链接和 records.json。',
  ...designs.map(d=>['## '+d.topic,...rows.filter(r=>r.axis===d.id).map(r=>[
    '### '+r.id+' · '+r.source,
    category[r.kind]+' · '+r.engine+' · `'+r.version.slice(0,12)+'`　'+links(r.overview,'说明或入口')+'　'+links(r.license.evidence,r.license.code),
    '**观察**　`'+r.symbol+'`　'+r.observed,
    r.files.map(f=>links(f,f.path)).join(' · '),
    '**反证输入**　'+r.check+'　**范围**　'+r.limit
  ].join('\n\n'))].join('\n\n'))].join('\n\n')+'\n')

const options={
  "store": {
    "key": "capacity",
    "input": "同样先拿两件原料，再拿一件辅料。切换容量后按原顺序重放。",
    "expect": "2 格在第二步受阻，3 格可继续。原路线受阻必须报告首个动作，不自动丢货。",
    "falsePositive": "库存若按品类分仓或在途另占位，先重写容量约束。"
  },
  "map": {
    "key": "flask",
    "input": "固定先访绿泉再走三岛，与先取松岛再补水比较。",
    "expect": "容量 6 时前者有三印却无法归港，后者带三印归港。容量 8 时前者也有水回港。",
    "falsePositive": "只看采集数量会把没能交付的尝试记成成功。不会重复补给的标记必须随状态回放。"
  },
  "queue": {
    "key": "recycle",
    "input": "按相同左右键走九手，两路只在第八手分开。分别测试先弃先回和后弃先回。",
    "expect": "前四手相同，首次回流时补入牌不同。两路由 3 比 2 变 2 比 3，上限保持 3 分。",
    "falsePositive": "生产组件若使用洗牌，必须锁随机流并复查各分支，不强求固定牌序。"
  },
  "proof": {
    "key": "questions",
    "input": "轮换六封来信，分别以三问、四问预算计算最坏分支。",
    "expect": "首问星徽最坏总需四问，其余三种首问都能找到三问内必定确认的策略。",
    "falsePositive": "只试一封来信会误把碰巧猜中当作唯一可解。提示不能读取答案。"
  },
  "pay": {
    "key": "horizon",
    "input": "第四日只换一次开窑或寄售，闭市从七日延至十日，两路末尾都补寄售、摆摊、寄售。",
    "expect": "双窑对单窑从 25 比 28 变为 45 比 42。投资日和预热日不得提前发放新增收入。",
    "falsePositive": "只比较机器累计收入会漏掉付出的本金和放弃的交易。"
  }
}
const templates=Object.fromEntries(designs.map(d=>[d.id,{
  ...options[d.id],label:d.topic,variants:d.settings,rule:d.rule,advice:d.author,
  sources:d.refs.map(key=>rows.find(r=>r.id===key).url)
}]))
const components=Object.fromEntries(json('bridge.json').rows.filter(r=>r.fit==='direct')
  .map(r=>[r.engine,{fit:r.fit,axes:r.axes,note:r.note,fields:r.fields,patterns:r.patterns,check:r.check,extra:r.extraChecks||{}}]))
save('author.mjs',`// 内部制作单选项。仅返回设计及验证建议，不改变游戏状态。
const options=${JSON.stringify(templates,null,2)}
const components=${JSON.stringify(components,null,2)}
export function optionsFor(config={}){
  const engine=config?.engine
  if(typeof engine!=='string'||!Object.hasOwn(components,engine))return []
  const row=components[engine]
  if(config.pattern!==undefined&&!row.patterns.includes(config.pattern))return []
  return row.axes.map(axis=>{
    const t=options[axis]
    return {
      id:'constraints-'+axis,name:t.label,fit:row.fit,variants:[...t.variants],
      observed:row.note,watch:[...row.fields],patterns:[...row.patterns],current:{...(row.extra[axis]||row.check)},proposal:t.advice,
      experiment:t.rule,input:t.input,expect:t.expect,limit:t.falsePositive,
      sources:[...t.sources]
    }
  })
}
`)
const cases=designs.map(d=>{
  const pair=pairs.find(p=>p.id===d.id)
  const trace=key=>{
    const path=Array.from(pair[key],Number)
    const {events,state}=replay(d.id,pair.variant,path,4)
    const alt=resume(d.id,1-pair.variant,path,4)
    return {path,steps:events.map(e=>[e.label,e.effect,status(e.state)]),
      end:state,score:value(state),other:{blocked:alt.blocked,state:alt.state,score:value(alt.state)}}
  }
  return {id:d.id,option:d.topic,prompt:d.author,choices:d.settings,objective:d.goal,
    controls:d.rule,dependsOn:d.refs,measure:d.id==='proof'?'保证确认的最少问题数':'上限（'+d.unit+'）',
    optima:[0,1].map(v=>plan(start(d.id,v)).result),variant:pair.variant,
    first:trace('a'),second:trace('b'),explain:pair.why,
    alternate:{variant:1-pair.variant,examples:['a','b'].map(key=>{
      const {path,blocked,state}=example(d.id,1-pair.variant,key)
      return {path,blocked,score:value(state),end:state}
    }),explain:pair.otherWhy||pair.why}}
})
save('recipes.json',cases)
console.log('核对完成',rows.length,'项公开证据，',cases.length,'条作者选项')
