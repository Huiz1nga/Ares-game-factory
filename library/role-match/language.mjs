// One field per language. Positions are UTF-16 in the original field.
const deny=/不支持|拒绝|不提供|不允许|不再支持|不能够|无权|并未|并非|没有|无法|不会|不含|不能|不需|不再|不让|不允许|不必|无需|并不|不可|禁止|尚未|只在|前作|前代|计划加入|未来版本|预告片|评论称|原声带|后续更新|敬请期待|另售|《[^》]*?(?:限定版|典藏版)|(?:敌人|敌方|对手|电脑|系统|其他玩家|自动程序)(?:会|将|可以|自行|也|负责|自动|来|可){0,3}(?:分派|安排|控制|驾驶|指挥|调度|调派|管理|选择|发出|决定|分配|派出|操控)|\b(?:no (?:option|way|means|ability|control)|prohibited|unavailable|not|never|don't|doesn't|won't|isn't|can't|cannot|no longer|unlike|instead of|without having to|no need|previous (?:games?|titles?)|coming soon|will be added|planned|trailer|dlc|season pass|wishlist|soundtrack|other games|reviews?|merchandise|expansion pack|inspired by|prequel|sequel|available separately|game of the year edition|demo only)\b/i
const outsider=/由.{0,9}(?:负责|决定|安排|指挥|带领|分派|分配)|(?:自动|自行)(?:派遣|分配|指挥|完成所有|操控|驾驶|分派)|\b(?:enemies|enemy|the opponent|an? opponent|opponents?|the ai|ai|the computer|the system|other players?|npcs?|your rival|the game)\s+(?:(?:will|may|might|can|must|to|automatically|also|always|then)\s+){0,3}(?:\w+ing\s+)?(?:assign|control|send|deploy|choose|manage|run|dispatch|build|direct|drive|fly|jump|dodge|decide|pick|move|place|take|play|create|recruit|guide|navigate|hide|steer|plan|perform|match|design|expand|arrange|select|rotate|block|avoid|automate|allocate|organize|design|produce|sell|trade|construct|cast|pilot|allocate|reassign|command)\w*\b|\bautomatically (?:dispatch|assign|reassign|deploy|move|drive|steer)\w*\b/i
export const optional=/偶尔|也可以|还能|也能|此外|附赠|小游戏|支线|顺便|闲暇|额外模式|额外活动|仅限|还可|可选活动|偶然|选修|番外|彩蛋|另有|休闲活动|\b(?:optional|mini[ -]?games?|side (?:activities|missions?|quests?)|also (?:can|choose|available|includes?|features?)|can also|in addition|bonus mode|extra mode|in your spare time)\b/i
export function lines(a,field='summary',short=a.length){
 const result=[]
 for(const m of a.matchAll(/[^。！？.!?；;\n\r]+/gu)){
  const t=m[0]
  if(t.length<3||t.length>520||deny.test(t)||outsider.test(t))continue
  result.push({t,field,at:m.index,front:m.index<short,side:optional.test(t)})
 }
 return result
}
export const tagsOf=r=>[r.genre,...(Array.isArray(r.play)?r.play:[])].filter(v=>typeof v==='string'&&v).join('、')
export const leadOf=r=>[r.genre,...(Array.isArray(r.play)?r.play.slice(0,2):[])].filter(v=>typeof v==='string'&&v).join('、')
const risks=[
 /多人|联机|玩家对战|在线合作|分屏|同屏|团队竞技|双人|小队协作|各自操作|团队对抗|(?:^|、)合作(?:、|$)|和朋友|与朋友|其他玩家|\b(?:online co-?op|co[ -]?op|multi[- ]?player|pvp|split[- ]screen|play with (?:others|friends)|cooperative play)\b/i,
 /开放(?:式)?世界|开放地图|自由漫游|无缝(?:大)?世界|无缝大地图|\b(?:open[ -]world|free[ -]roam\w*|seamless world)\b/i,
 /物理|体感|拟真碰撞|重力模拟|刚体|\b(?:physics[ -]based|realistic physics|physics simulation|vehicle physics|motion controls?|ragdoll)\b/i,
 /(?:即时|实时)(?:指挥|协作|战斗|对局|战略|操作|调度|战术|对战|对抗)|同步指挥|\b(?:real[ -]time (?:battles?|strateg\w*|combat|tactics?|command|management|decisions?)|RTS)\b/i
]
export function limits(text){return risks.reduce((v,re,i)=>v|(re.test(text)?1<<i:0),0)}
export function position(line,m){return [line.field,line.at,line.t.length,line.at+m.index,m[0].length]}
export const storeText=p=>p.summary+'\n'+p.description
