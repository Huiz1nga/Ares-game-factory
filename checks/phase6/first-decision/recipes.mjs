// Lab choreography, not a player solver. Calibrated to the frozen opening states.
// Tokens specify held buttons and a simulation-step duration. A dot releases all keys.
const names={l:'left',r:'right',u:'up',d:'down',a:'action'}
export function input(code){
  return Object.fromEntries(Object.entries(names).map(([k,v])=>[v,code.includes(k)]))
}
export function expand(text){
  const result=[]
  for(const token of text.trim().split(/\s+/).filter(Boolean)){
    const [,key,n]=/^([lruda.]+)(\d+)?$/.exec(token)||[]
    if(!key)throw Error('未知按键 '+token)
    result.push(...Array(n?+n:1).fill(key))
  }
  return result
}
const taps=s=>s.split('').map(x=>x+'3 .12').join(' ')
function steer(create,c){
  const g=create(c),parts=[]
  for(let i=0;i<66;i++){
    const s=g.snapshot()
    if(s.status!=='playing'||s.score)break
    const error=s.offset+s.lateralSpeed*.29
    const k=error>.59?'l':error<-.59?'r':'.'
    parts.push(k+'9')
    for(let j=0;j<9;j++)g.step(1/60,input(k))
  }
  return parts.join(' ')
}
function camera(create,c){
  const g=create(c),parts=[]
  for(let i=0;i<105;i++){
    const s=g.snapshot()
    if(s.status!=='playing'||s.ready)break
    const dx=s.subject.x-s.x-s.vx*.11,dy=s.subject.y-s.y-s.vy*.11
    const k=(dx< -10?'l':dx>10?'r':'')+(dy< -10?'u':dy>10?'d':'')||'.'
    parts.push(k+'4')
    for(let j=0;j<4;j++)g.step(1/60,input(k))
  }
  return parts.join(' ')
}
export function recipe(c,create){
  const p=c.pattern,b=p==='switch',d=p==='pulse'
  const pick=(x,y,z)=>d?z:b?y:x
  const s=create(c).snapshot()
  function pair(question,left,right,a,b='',settle=54){
    return {question,left,right,a:expand(a),b:expand(b),settle}
  }
  switch(c.engine){
    case 'drive':return pair('入弯修方向，能过第一道门吗？','分段回正','不碰方向',steer(create,c),'',55)
    case 'jump':return pair('同样向右跑，什么时候起跳？','助跑后长按跳','跑到边缘不跳','r20 ra31','r51',105)
    case 'fly':return pair('第一个圆环偏高，先往哪飞？','斜向右上','直飞','ru55','',206)
    case 'traverse':return pair('出发先绕左侧的蓝泉吗？','绕向蓝泉','贴右侧走','ul90 u62','ur90 u62',60)
    case 'survive':return pair('被追上之前，先拿护盾还是提速？','右侧护盾','左侧提速','ru17 r61','ld17 l61',50)
    case 'circuit':return pair(d?'整列下移后，哪些格变了？':b?'转一下会同时动几块？':'先转动一块会花掉几步？',d?'下移一列':'转动一次','先观察','a3')
    case 'story':return pair('两条路都能往下读，选完还剩什么？',s.options[0].label,s.options[1].label,'.15 a3 .18 a3','r3 .12 a3 .18 a3')
    case 'workshop':return pair('拿到原料，要马上拿去加工吗？','加工一批','先留原料',taps('ara'),taps('ar'))
    case 'tactics':return pair(pick('占这格会吃到花吗？','提前站到影兽下一格能拦住它吗？','灯放在这儿能照到路吗？'),pick('扩一格','走到预告格','放一盏灯'),b?'只走一格':'暂不行动',b?taps('dda'):taps('a'),b?taps('la'):'')
    case 'deck':return pair('手里同一张牌，换能量还是点灯？','回收最左的牌','打出最左的牌',taps('llda'),taps('ll')+' .15 a3')
    case 'collect':return pair(pick('灯要放在扶椅哪一侧？','第一件摆件该回哪一列？','先拿哪两个才算一对？'),pick('放相邻格','交换回原列','选两个地球仪'),pick('偏开一格','交换到错列','选不同款'),pick('.15 a3',taps('adla'),taps('arrrra')),pick('r3 .12 a3',taps('ara'),taps('ara')))
    case 'duel':{
      const prefix=pick('l4 .108 r4 .107 ','l4 .108 r4 .77 ','r4 .185 ')
      return pair(pick('连跳两次后要接住光圈吗？','跳后再对方向，亮圈时回弹吗？','准备就绪就回弹，还是一直等？'),'亮圈按回弹','错过时机',prefix+'a3',prefix,67)
    }
    case 'pulse':{
      const target=s.next,k=target.key[0]
      const press='.'+(target.start-1)+' '+k+Math.max(3,target.end-target.start)
      return pair(pick('长音要留到尾巴吗？','第一拍落在哪一边？','等到圆环再按吗？'),pick('按到尾端','按对应侧','到圈轻点'),pick('只点一下','按反方向','提早按'),press,
        pick('.143 a3','.143 '+(k==='l'?'r':'l')+'3','.128 a3'),34)
    }
    case 'stealth':return pair('第一道灯要绕开还是直接穿过去？',d?'等它熄灭':'从屋顶上沿绕','提前闯进亮区',
      d?'.56 u26 .14 r43':b?'u26 .14 r24 .18 d4':'u26 .14 r43',d?'u26 .14 r43':b?'r22':'u26 .14 r70',54)
    case 'quest':return pair('出发前换一个选择，会带走什么？',s.options[0].label,s.options[1].label,'.15 a3','r3 .12 a3')
    case 'idle':return d?
      pair('攒好两格后立即爆发吗？','放出加速','保留蓄力',taps('aara'),taps('aar')):
      pair('第一笔钱是用来挖矿还是熔炼？','升矿','升炉','.15 a3','r3 .12 a3',145)
    case 'sport':return b?
      pair('球落在左边，等它弹起还是提前挥拍？','等球到位再反打','提前反打','l35 .99 ra4','l35 .50 ra4',122):
      pair(d?'旗杆有点远，要蓄多少力？':'绕开障碍后要蓄多少力？','绿区松手','提前松手',d?'l40 a68':'l27 a65',d?'l40 a34':'l27 a32',180)
    case 'merge':return pair(pick('换哪一对能凑成三个？','并到同级还是不同级的邻格？','连两个够吗？'),pick('和右边交换','和左边合并','连三枚'),pick('和上面交换','和右边合并','连两枚'),taps(pick('ara','ala','adda')),taps(pick('aua','ara','ada')))
    case 'settle':return pair('同一块地先盖什么，钱够吗？',pick('水塔','风塔','树木'),pick('住宅','矿场','住宅'),'a3 .27 a3',taps('ada'))
    case 'logic':return pair(pick('走到箱后要再往前推吗？','沿着编号走能点亮第一格吗？','滑到墙后往哪拐？'),pick('向左推一格','连续向左','下、右、上'),pick('停在箱子旁','左后折返','下、右、左'),taps(pick('lll','ll','dru')),taps(pick('ll','lr','drl')))
    case 'dispatch':return b?pair('第一盒缺果还是缺纸？','两地各派一艇','两艇都去纸坊',taps('ala'),'a3 .27 a3',214):
      pair('西港这单要两艘艇，要一起派过去吗？','两艇都去西港','分一艇去云桥',taps('la')+' .15 a3',taps('lara'),390)
    case 'construct':return pair('这块材料现在要留下吗？','留在第一格','同格再按拆回',taps('a'),taps('aa'))
    case 'expedition':return pair('游到左边浅滩，要把贝带走吗？','靠近后采贝','只从旁边经过','dl12 l41 a3','dl12 l41',44)
    case 'deduce':return pair('根据眼前线索，第一步该核对哪张票？',s.options[s.selected].town,'向右换票再核对','.15 a3',taps('ra'))
    case 'aim':{
      const aim=camera(create,c)
      return pair('先把星标移到目标上再拍吗？','对准才拍','原地拍',aim+' a3','a3',50)
    }
    default:throw Error('未列入开发组的玩法')
  }
}

