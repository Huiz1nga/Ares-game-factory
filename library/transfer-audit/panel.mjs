import {createHash} from 'node:crypto'
export const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const groups=[
  ['运动驾驶',/运动|体育|竞速|赛车|驾驶|球|飞行|滑雪|滑板|漂移|拉力/],
  ['推演解谜',/推理|解谜|寻物|逻辑|拼图|益智|谜题|侦探|调查|消除/],
  ['经营建造',/建造|搭建|营造|基地|经营|管理|经济|模拟|制作|资源|建设|农场|增量|放置|装修/],
  ['叙事选择',/叙事|文字|视觉小说|多结局|选择|剧情|对话|恋爱|角色关系/],
  ['策略调度',/策略|塔防|卡牌|回合|战棋|战略|卡组|4X|指挥|调度|即时战|棋盘/],
  ['多人合作',/团队|合作|多人|派对|联机|协作|组队|社交|派对/],
  ['生存探索',/探索|潜行|沙盒|开放世界|生存|恐怖|探险|逃脱|探路/],
  ['冒险成长',/角色扮演|成长|冒险|养成|收集|闯关|平台|类银河|跳跃|Rogue/],
  ['动作对抗',/射击|格斗|砍杀|枪战|对战|动作|战斗|战场|战争|竞技|对抗|肉搏|对决/]
]
export function bucket({genre='',play=[]}) {
  for (const field of [genre,...play.slice(0,2)]) {
    const found=groups.find(([,re])=>re.test(field))
    if(found)return found[0]
  }
  return '其余'
}
export function panel(records) {
  const data=records.map(({genre,play,summary},pos)=>{
    const fields={genre,play,summary:summary||''}
    const key=digest(['transfer-13-u',fields])
    return {...fields,pos,key,layer:summary?'简介':'标签',stratum:bucket(fields)}
  })
  const rows=[],cells=[]
  for (const layer of ['简介','标签']) for(const stratum of [...groups.map(x=>x[0]),'其余']) {
    const all=data.filter(x=>x.layer===layer&&x.stratum===stratum)
    all.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:a.pos-b.pos)
    const part=all.slice(0,layer==='简介'?8:4)
    rows.push(...part)
    cells.push({layer,stratum,all:all.length,selected:part.length})
  }
  return {total:data.length,full:digest(data),cells,rows}
}

