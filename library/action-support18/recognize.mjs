// 只认同一句内的输入、时机与对象。输出位置，不带原文、评级或作品身份。
export const version='gestures18.1'
const pairs=[
  ['jump',/(?:按住|长按)(?:跳跃?|起跳)(?:钮|键|按钮)?[^。！？\n]{0,15}(?:更高|越高|高度|延长滞空)|(?:松开|放开)跳跃?(?:键|钮)[^。！？\n]{0,12}(?:降低|缩短|提前下落)|\b(?:hold|release) (?:the )?jump(?: button| key)?\b[^.?!\n]{0,32}\b(?:height|higher|shorter|lower)\b/giu],
  ['power',/(?:长按|按住)[^。！？\n]{0,12}(?:蓄力|积攒力量|调整力度)[^。！？\n]{0,13}(?:松开|松手|松键|放开)(?:即|后|时)?(?:发出|打出|投出|击球|起跳|冲刺|释放|出手|挥杆|发球)?|\bhold (?:down )?(?:the |your )?(?:button|key|mouse|space|jump|[abxy])\b[^.?!\n]{0,30}\b(?:charge|power)\b[^.?!\n]{0,24}\brelease\b/giu],
  ['repeat',/(?:连续|反复|快速连|多次)(?:点击|按下|敲击|按)[^。！？\n]{0,6}(?:键|按钮|钮|按键|鼠标|屏幕)[^。！？\n]{0,15}(?:连[环续击段]|蓄力|能量|加速|冲刺|挣脱)|\b(?:repeatedly (?:press|tap)|mash|rapidly (?:press|tap)) (?:the |your |a )?(?:button|key|screen|[abxy])s?\b[^.?!\n]{0,42}\b(?:combo|chain|meter|charge|break free|escape|speed up|boost)\b/giu],
  ['turn',/(?:惯性|动量)[^。！？\n]{0,8}(?:转向|转弯|滑行|漂移|移动机制)|(?:松开|停止)(?:方向键|输入|加速键|油门)[^。！？\n]{0,8}(?:仍|依然|还会|继续)[^。！？\n]{0,4}(?:滑行|前进|转弯|移动)|\b(?:momentum|inertia)[- ](?:based|driven) (?:movement|platforming|steering|driving|traversal)\b|\b(?:slide|glide|drift|coast|turn)\b[^.?!\n]{0,36}\b(?:your )?(?:inertia|momentum)\b/giu],
  ['guard',/(?:看准时机|把握时机|抓准时机|找准时机|掐准时机|卡准时机|恰到好处的|时机精准的|精准的?|完美)(?:地|及时)?(?:闪避|闪身|格挡|招架|弹反)(?:[与和、](?:闪避|反击|格挡|招架|弹反)){0,2}(?:化解[^。！？\n]{0,8}攻势|反击)?|(?:在|等到)[^。！？\n]{0,8}(?:命中|击中|攻击到来|击中你|攻击落下)(?:的)?(?:前一刻|瞬间|一刹那)[^。！？\n]{0,6}(?:闪避|格挡|招架|弹反)|\b(?:well[- ]timed|perfectly[- ]timed|precisely[- ]timed|carefully[- ]timed) (?:dodges?|blocks?|parr(?:y|ies))\b|\b(?:parry|dodge|block)\b[^.?!\n]{0,26}\b(?:just before|at the (?:last|right) (?:moment|second)|with precise timing)\b|\btime your (?:blocks?|dodges?|parr(?:y|ies))\b/giu],
  ['beat',/(?:跟着|踩准|跟随|配合|按照|对准|卡准)(?:逐渐加快的|不断加速的|变化的)?(?:音乐的?|鼓点的?)?(?:拍点|节拍|鼓点|节奏|BPM)(?:（[^）]{0,8}）)?(?:，一边)?[^，。！？\n]{0,12}(?:敲击|跳跃|点击|作战|攻击|按下|出招|闪避|打击|进攻)|(?:音乐|鼓点|乐曲)[^。！？\n]{0,6}(?:拍点|节拍)(?:上|时)[^。！？\n]{0,6}(?:按下|轻点|点击)|\b(?:drum|tap|jump|dodge|attack|move|strike|punch|time your attacks|hit the notes)\b(?: (?:along|your|attacks?|bullets?|enemies|them|in time|the notes|the buttons?)){0,2} (?:to|on|with) the (?:beat|rhythm)\b/giu],
  ['response',/(?:输入|操控|按键|移动操作)(?:反馈|响应)?(?:即时响应|立即响应|瞬时响应|零延迟|反应迅速)|\b(?:tight|precise|snappy|responsive) controls?[.!,，:\s-]{1,4}(?:instant|immediate|lightning[- ]fast) (?:response|feedback)\b|\b(?:immediate|instant) (?:input|control) response\b/giu],
  ['charge',/(?:蓄力后|蓄力完成后|蓄满后)(?:即可|可以|再|会)?(?:施展|释放|打出|发起|发动|投出|发射|出手|击球)[^。！？\n]{0,10}(?:攻击|技能|招式|冲刺|球)|\bcharge up(?: your)? (?:attack|ability|power)\b[^.?!\n]{0,22}\b(?:then|before|to) (?:release|unleash|launch|strike)\b/giu],
  ['burst',/(?:进入|开启|触发|激活)[^。！？\n]{0,12}(?:几|数|[1-9])秒(?:钟)?(?:内)?连续(?:按下|点击|轻触|操作|跳跃|使用|用|施放|攻击)|(?:几|数|[1-9])秒(?:钟)?(?:内)?连续(?:按下|点击|轻触|操作|跳跃|使用|用|施放|攻击)[^。！？\n]{0,12}(?:升阶|叠加|解锁|得分|积累|蓄力)|\b(?:within |those )?(?:few|\d+) seconds?\b[^.?!\n]{0,28}\b(?:click|tap|press|jump|fire) (?:repeatedly|again and again)\b/giu]
]
const cut=/[。！？.!?\n；;]/u
const block=/无需|不用|不必|不能|无法|除非|无须|并非|无需再|不靠|不需要|禁止|切勿|不必再|找不到|没有|不用再|取消了|并不|不支持|别再|杜绝|不再|未能|避免|无需|不要求|不会|自动|被动触发|由系统|剧情中|动画里|格挡率|名字叫|名为|看上去|看似|声称|未来将|电脑控制|AI控制|机器人演示|不会要求|不须|敌(?:方|人)(?:将|可以|也会|会|能够|正在|擅长|的)|对手(?:的|会|可以|将)|队友(?:的|会|可以)|剧情跳过|跳过剧情|宣传片|预告片|购买|促销|尚未|即将推出|计划加入|未来版本|开发中|聊天|键位绑定|\b(?:no|doesn't|don['’]t|didn['’]t|isn['’]t|won['’]t|without|not|never|cannot|can't|instead of|automatically|automatic|enemies (?:can|will)|opponent['’]s|trailer|coming soon|planned|purchase|chat|bindings?|cutscene)\b/iu
const tail=/^(?:[^。！？.!?\n]{0,9})(?:并不|无法|不存在|不可用|已移除|尚未|被取消|自动结算|is not|are not|disabled|removed|not available)/iu
function acceptable(text,start,end,rule){
  const before=text.slice(Math.max(0,start-90),start).split(cut).at(-1)
  const body=text.slice(start,end)
  const after=text.slice(end,end+28).split(cut)[0]
  if(block.test(before+body)||tail.test(after))return false
  if(/(?:无|不|非|别|勿|难以|难于|反对|不建议|不靠|不是|并非|免去|instead of)\s*$/iu.test(before))return false
  if(/敌(?:人|军|方)|对手|对方|同伴|盟友|boss|enemy|enemies|opponent|allies|teammate/i.test(before.split(/[，,：:]/u).at(-1))&&!/(?:你|玩家|you)\s*[^，,]{0,9}$/iu.test(before))return false
  if(/皮肤|套装|贴纸|称号|徽章|成就|卡牌|道具|装备|过场|跳过|气氛|教程视频|排行榜|音乐专辑|(?:achievement|costume|cosmetic|soundtrack pack|card pack|skip)\b/iu.test(body+after.slice(0,9)))return false
  if(rule==='guard'&&/^(?:完美|精准)/u.test(body)&&!/(?:及时|时机|来袭|时刻|化解|反击|你需要|玩家需|瞬间)/u.test(before.slice(-14)+body+after.slice(0,15)))return false
  if(rule==='guard'&&/伤害减免|几率|概率|暴击|结算|属性|叠层|被动|加成|触发率|法术名|状态栏|chance|stat bonus|passive/iu.test(before.slice(-24)+body+after.slice(0,16)))return false
  if(rule==='turn'&&/剧情|市场|攻势|部队|经济|局势|舆论|narrative|market|army|economy/iu.test(before.slice(-20)+body))return false
  return true
}
export function recognize(text){
  if(typeof text!=='string'||!text.trim()||text.length>200000)return []
  const out=[]
  for(const [rule,rx] of pairs)for(const m of text.matchAll(rx)){
    const at=m.index,size=m[0].length
    if(!acceptable(text,at,at+size,rule))continue
    out.push({rule,at,size})
    break
  }
  return out
}
