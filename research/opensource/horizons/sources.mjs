import {readFileSync,writeFileSync} from 'node:fs'
const db=JSON.parse(readFileSync(new URL('records.json',import.meta.url),'utf8'))
const names={dispatch:'调配资源',chain:'轻量生产链',deduce:'推理与证据',music:'即时演奏',story:'剧情状态',route:'地图与路线'}
let s='# 固定证据与转译笔记\n\n'
s+='A 与 B 为游戏项目。B 有仓主与许可署名或来源需补核。R 依赖原作资源。T 为练习工具。所有项目均只核公开文本，未执行。上游参数与本地实验值分别置于“观察”和“对照”中。\n\n'
for(const [key,name] of Object.entries(names)){
  s+='## '+name+'\n\n'
  for(const p of db.candidates.filter(row=>row.loop===key)){
    const lines=p.files.flatMap((f,i)=>f.links.map((u,j)=>'['+(j===0?f.path+' ':'')+'L'+f.ranges.split(',')[j]+']('+u+')'))
    s+='### '+p.title+' · '+p.engine+' · '+p.evidenceLevel+'\n\n'
    s+='['+p.source+'](https://github.com/'+p.source+'/tree/'+p.version+') · `'+p.version.slice(0,12)+'` · [项目说明]('+p.overview.links[0]+') · ['+p.license.code+']('+p.license.evidence.links[0]+')\n\n'
    s+='- **观察**　`'+p.symbol+'` '+p.observed+'\n'
    s+='- **对照**　'+p.proposal+'\n'
    s+='- **验收**　'+p.check+'\n'
    s+='- **边界**　'+p.license.assets+'\n'
    s+='- **定位**　'+lines.join(' · ')+'\n\n'
  }
}
s+='## 开发者原帖\n\n'
for(const p of db.xPosts){
  s+='- ['+p.author+' · '+p.date+']('+p.url+') · [官方嵌入]('+p.oembed+') · [公开短链]('+p.redirect.short+') · ['+p.source+']('+p.files[0].links[0]+')。'+p.note+'\n'
}
const path=new URL('SOURCES.md',import.meta.url)
if(process.argv.includes('--check')){
  if(readFileSync(path,'utf8').replaceAll('\r\n','\n')!==s)throw Error('请刷新来源清单')
}else writeFileSync(path,s)
