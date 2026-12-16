// 动作证据只决定造场可借用的输入特性。没有独立的时间要求就不改时钟。
export const rules={
  inertia:['weight',null,'掌控余势','移动时要考虑惯性或保留动量。这局让方向变化多一点过渡。'],
  braking:['weight',null,'控制制动','要自己安排加速或制动。这局保留较长的操作过渡，鼓励提前调整。'],
  fine:['flow',null,'精细移动','可以用低速移动来微调位置。这局让方向变化更平顺，不改全局速度。'],
  joint:['flow',null,'协调操控','要同时照顾两个控制对象。这局让输入过渡更平顺，不增加操控对象。'],
  force:['flow',null,'蓄力释放','按住积蓄力量，再选择松手时机。这局让输入平顺过渡。'],
  halt:['flow','think','可主动暂停','有暂停或放慢时间的操作。建议松手时放慢，便于想好再操作。'],
  turn:['flow',null,'轮到自己再操作','轮到自己才能做选择。这局给输入留一点调整余地，不推断每回合能等多久。'],
  spare:['flow','relaxed','自行控制步调','明确允许按自己的步调行动。这局放慢推进，给输入留更多余地。'],
  deadline:['snap',null,'限时完成','要在明确的时限内完成操作。这局让短按及时响应。'],
  urgent:['snap','quick','迅速应对','需要快速反应或决策。这局加快推进，缩短输入过渡。'],
  beat:['snap',null,'按拍点操作','输入要对上拍点。这局让按下动作更利落。'],
  moment:['snap',null,'择时操作','要看准落点或信号再行动。这局让按下动作更利落。'],
  shift:['snap',null,'随时切换','可以在行动中切换操控对象或方式。这局缩短切换过渡。'],
  button:['snap',null,'按键触发','按键或点选会触发对应操作。这局让短按更利落。'],
  series:['snap',null,'接续动作','可以把几个动作连接起来。这局让下一次输入更快生效。'],
  evade:['snap',null,'主动闪避','面对来势要自己做出避让动作。这局让换向或短按更利落。'],
  guide:['flow',null,'操控移动','可以控制移动或指向。建议给输入留出平顺过渡。'],
  moving:['flow',null,'调整移动','可以在行进中调整或接续移动动作。建议让操作平顺过渡。'],
  drag:['flow',null,'持续操控','需要按住或拖动来持续控制。这局采用平顺的输入过渡。'],
  read:['flow',null,'观察再操作','要先观察局面再决定下一步。这局给调整留一点余地。']
}
const limits={
  snap:'手感是本局的适配建议，未测原作延迟，不增加得分停顿。',
  weight:'只借操作提前量，不还原物理参数或模拟制动系统。',
  flow:'只借调整动作的过程，不添加新操作方式，也不推断原作速度。',
  think:'松键时减速，仍按原关卡规则推进，不自动暂停。节奏演奏保持原拍速。',
  quick:'只借反应压力，未测原作速度。节奏演奏仍按固定拍速。',
  relaxed:'只放慢已有推进，不移除失败条件或计时。节奏演奏保持原拍速。'
}
export function nameKey(s){
  if(typeof s!=='string')return ''
  const name=s.replace(/[®™©]/g,'').normalize('NFKD').toLowerCase().replace(/[\s\p{P}\p{S}\u0300-\u036f]/gu,'')
  if(!name)return ''
  let x=5381,y=0x811c9dc5
  for(let i=0;i<name.length;i++){
    x=(Math.imul(x,33)^name.charCodeAt(i))>>>0
    y=Math.imul(y^name.charCodeAt(i),0x1000193)>>>0
  }
  return x.toString(36)+'_'+y.toString(36)
}
const order=new Map(Object.keys(rules).map((code,i)=>[code,i]))
export function render(record,zh,en){
  const hits=[...zh,...en].sort((a,b)=>order.get(a.code)-order.get(b.code))
  const seen=new Set(),out=[]
  for(const hit of hits){
    const {code,store}=hit
    const [feel,tempo,cue,reason]=rules[code]
    const control=feel+'.'+(tempo||'standard')
    if(seen.has(control))continue
    seen.add(control)
    const source=store?'https://store.steampowered.com/app/'+store.appid+'/':record.url
    out.push({feel,...(tempo?{tempo}:{}),cues:[cue],origin:store?'商店介绍':'百科玩法',
      confidence:'strong',reason,rule:'pacing.'+(store?'en.':'zh.')+code,limit:limits[tempo||feel],source,
      ...(store?{store}:{archive:{...hit}})})
  }
  return out
}
