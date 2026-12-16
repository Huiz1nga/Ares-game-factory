// 语义规则只见原说明。下游场景对应与失效检查独立，不得据此改选、替换或通过。
export function binding(r){
  if(!r||!Number.isSafeInteger(r.steamId)||r.steamId<=0||
    r.url!=='https://store.steampowered.com/app/'+r.steamId+'/'||
    typeof r.id!=='string'||typeof r.title!=='string'||!Array.isArray(r.aliases)||
    r.aliases.some(s=>typeof s!=='string')||(r.summary!=null&&typeof r.summary!=='string')||
    !Array.isArray(r.play)||r.play.some(s=>typeof s!=='string')||
    (r.en!=null&&typeof r.en!=='string'))return ''
  // 目录输入的轻量变更标记。资料完整性另用离线 SHA-256，不用此值代替。
  const s=JSON.stringify([r.id,r.steamId,r.url,r.title,r.en,r.aliases,r.summary,r.play])
  let a=0x811c9dc5,b=0x9e3779b9
  for(let i=0;i<s.length;i++){
    const n=s.charCodeAt(i)
    a=Math.imul(a^n,16777619)
    b=Math.imul(b^n,0x85ebca6b)
  }
  return [a,b].map(v=>(v>>>0).toString(16).padStart(8,'0')).join('')
}
// 仅用于说明证据能借到哪一步。校验过的演练不自动成为手感来源。
const options={
  guard:['duel.pulse','择时格挡或回避','flow/snap','同一时刻提前按，比较能否留到回弹窗口。','只有临近拍点的回应，不复刻招式。原作容错帧数未知。'],
  beat:['pulse.pulse','跟拍操作','flow/snap','同一拍略早按，比较是否仍算命中。','只试落点宽容度。原作曲速、轨数和变速规则不沿用。'],
  turn:['drive.sweep','转向惯性','weight/snap','转向后松手，比较方向回正要多久。','只借方向变化，不能推断车型、速度或真实阻力。'],
  carry:['jump.sweep','移动动量','weight/snap','向右走后松手，比较还能滑出多远。','只试松手后移动，来源未说明跳跃或方向键。'],
  power:['sport.pulse','按住蓄力再松开','flow/snap','同样按住再松手，比较出手时的力度。','只借蓄力次序，本地落点和蓄力速度都要另选。'],
  response:['drive.sweep','操控即时响应的文字描述','flow/snap','刚按方向时，比较转向起步幅度。','文字描述没有延迟测量。不能推断原作有驾驶。'],
  jump:['jump.sweep','按住时长影响跳跃','','短按和长按能跳到不同高度。','多种响应都能高低跳，不能据此选手感。'],
  repeat:['idle.pulse','连按产生连续效果','','对比持续按住与反复按下的蓄力次数。','不同响应下的单次蓄力相同。不能证明连按更快。'],
  burst:['idle.pulse','短时间内多次操作','','可试连点积攒，保留按下的次数。','没有原作的局部计时窗口，不能改成全局加速。'],
  charge:['sport.pulse','蓄力后发动','','先问是否接受按住蓄力、松开出手。','出处只说明先后，无法推出松手触发。']
}
export function family(rule,fragment){
  if(rule==='turn'&&!/转弯|转向|漂移|steer|driv|turn|drift/i.test(fragment))return 'carry'
  return rule
}
export function describe(f){
  const o=Object.hasOwn(options,f)?options[f]:null
  if(!o)return null
  const [scene,action,pair,compare,limit]=o
  return {scene,action,pair:pair?pair.split('/'):[],compare,limit}
}
