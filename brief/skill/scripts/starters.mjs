// Return a candidate for the named action only. Freeform text is not included in share URLs.
const routes=[
 ['moonlit-ferry',/推箱|推灯|推.{0,8}(?:荷灯|莲灯|花灯)|荷灯.{0,14}(?:灯座|金环)|水巷|月桥引灯|sokoban/i,/荷灯|江南|小船|推箱|灯座|水巷|月桥/],
 ['dune-meridian',/星砂|耳廓狐|观星台|格子探险|逐格.{0,9}(?:移动|探险|寻路)|钥匙.{0,8}(?:铜门|日晷)|迷宫.{0,9}钥匙/,/星砂|耳廓狐|钥匙|沙海|观星台/],
 ['whalepost',/平台跳跃|跳平台|跳上.{0,6}巨鲸|横版跳跃|云海.{0,9}(?:跳|信使|风铃)|鲸背|空岛.{0,8}跳|platformer/i,/巨鲸|云海|风铃|空岛|信使/],
 ['ember-grove',/竹林.{0,10}(?:跳|萤火|狐狸)|狐狸.{0,15}(?:跳|神社|萤火)|枝头.{0,6}跳|攀跳|向上跳|狐火归山/,/竹林|狐狸|萤火|神社|狐火/],
 ['rainloaf',/小店经营|烘焙|面包(?:房|店|坊|屋|铺)|烤面包|揉面|做面包|牛角包|雨巷烘焙屋|bakery/i,/烤|雨巷|房租|面包|烘焙/],
 ['tidepetal',/花店|花铺|搭配花束|扎花束|花束.{0,9}订单|花摊|flower shop/i,/鲜花|鲜花店|花铺|车站|花束/],
]
const families=[
 ['grid',/逐格|方格探险|推箱|推灯|格子解谜|格子移动|走迷宫|格子冒险|sokoban/i],
 ['platform',/平台跳跃|跳平台|平台动作|横版跳跃|平台闯关|攀跳|跳跃闯关|platformer/i],
 ['market',/小店经营|开店经营|接单经营|经营小店|经营.{0,6}小店|订单经营|商店经营|经营一家店|做生意/],
]
export function matchStarters(text,editions) {
 const q=text.normalize('NFKC').trim()
   .replace(/(?:不要|不想做|不想要|不想|不做|不玩|别做|别用|不用|不是|不喜欢|不需要)\s*[^，。；、,;\n]{0,22}?(?=但是|而是|改成|换成|我想|想玩|想要|[，。；、,;\n]|$)/gi,'')
 if(!q)return []
 const scores=new Map()
 for(const e of editions){
   const {slug,kit,title}=e.recipe
   const rule=routes.find(a=>a[0]===slug)
   const weight=q.includes(title)?60:rule?.[1].test(q)?(rule[2].test(q)?40:20):families.some(([id,re])=>kit===id&&re.test(q))?10:0
   if(weight)scores.set(e,weight)
 }
 return [...scores.keys()].sort((a,b)=>scores.get(b)-scores.get(a))
}
export function starterChoice(text,item,level=''){
 const q=text.normalize('NFKC').trim()
 const rule={
   'moonlit-ferry':[/三叠|[3三]盏/,/双照|[2两二]盏/],
   'whalepost':[/窄|石峰/,/宽|草甸/],
   'rainloaf':[/暴雨|急雨|42\s*秒|75\s*元/,/小雨|75\s*秒|45\s*元/],
   'dune-meridian':[/东辰|回环/,/西风庭|初探/],
   'ember-grove':[/云岭|[8八](?:只|个|枚)?萤/,/雾径|[6六](?:只|个|枚)?萤/],
   'tidepetal':[/晚高峰|[五5]单/,/海风班|[四4]单/],
 }[item.recipe.slug]
 const last=item.releases.length-1
 if(rule?.[0].test(q)&&!rule[1].test(q))return last
 if(rule?.[1].test(q)&&!rule[0].test(q))return 0
 return (level==='hard'||(!level&&/困难|地狱|硬核|挑战极限|高难度|难一点/.test(q)&&!/(?:不要|别|不想).{0,3}(?:难|地狱|硬核)/.test(q)))?last:0
}
export function starterGaps(text,kit){
 const q=text.normalize('NFKC').replace(/(?:不要|不需要|不用|别做|不是|不想要?)\s*(?:联机|联网|多人|双人|倒计时|自动提示|撤销|3d|像素|赛博朋克)/ig,'')
 const gaps=[]
 if(/联机|多人|在线对战|2人|双人|协作/.test(q))gaps.push('多人玩法')
 if(/关卡编辑器|自制地图|导入地图|地图编辑器/.test(q))gaps.push('自建地图')
 if(/(3d|像素|赛博朋克|写实|漫画描边|UE5|Unity|VR|第一人称|水墨)/i.test(q))gaps.push('画风或引擎调整')
 if(/存档|分店|自动化生产|员工|挂机|升级店铺|长期经营/.test(q))gaps.push('长期成长')
 if(/关卡随机|随机地图|每日一关|重力翻转|反转重力|攻击|战斗|首领|提示一步|自动解题|地图生成|随机生成|(?:\d{2,}|十|百|千)关/.test(q))gaps.push('额外玩法或关卡')
 if(kit==='grid'&&/只允许重新开始|禁用撤销|不能撤销|不许撤销|不要撤销/.test(text))gaps.push('关闭撤销')
 return gaps
}
