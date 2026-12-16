// Copy-only suggestions for code owners. Deliberately no scene imports, mutation or global replacement.
// null means keep the original text. Apply before the existing touch-button substitution.
const variants=['sweep','switch','pulse']
export function openingCopy(c){
  const {engine,pattern,difficulty}=c||{}
  if(!variants.includes(pattern))return null
  const p=pattern==='pulse',v=pattern==='switch'
  switch(engine){
    case 'deck':return (p?'看牌角加分标记接牌。':v?'点亮一盏就选新牌。':'满能出耗能牌多得3灯光。')+
      '左右选牌，空格确认。出牌时↓回收、↑出牌，选新牌时↓加牌、↑替换'
    case 'tactics':return (difficulty==='hard'?'漏防一次就结束。':'')+'方向键选带点的格，空格确认。'+
      (p?'路边放灯守芽':v?'站到靶圈拦住影兽':'连地摘花，抢圈挡藤')
    case 'sport':return v?'先左右跑进接球圈。看提示松开或按住方向，再按空格回击':
      '左右瞄准，按住空格蓄力，提示「现在松开」就放手'
    case 'logic':return (p?'滑到尽头才停，停在目标圈内':v?'按编号踩踏板，过打开的桥':'把箱子推进目标圈')+
      '。方向键移动，轻按空格撤销一步，长按会重开'
    case 'pulse':return p?'音符进圈按一下空格，接到3个音符得1分':
      v?'箭头进圈按对应的←或→，接到3个音符得1分':'光带头到圈按住空格，尾到圈松开，接到2个长音得1分'
    case 'aim':return (p?'按编号追星':v?'等小精灵露出':'跟住飞鸟')+'，方向键移动星标，看到勾号按空格拍摄'
    case 'traverse':return '方向键移动，空格冲刺。看路牌，水滴补油，闪电指近路，靠近营灯停步'
    case 'story':return '左右选信笺，空格看后果。有次数时选左改口，选右并确认继续'
    case 'quest':return '左右选'+(p?'训练或野炊':v?'旅伴':'委托')+'，空格确认。出发后向右走，'+
      (p?'跳起后有双收术可再按一次':'空格跳起摘星，走低路吃果')
    case 'circuit':return p?'左右选列，空格下移一格，星和月两路都要接通':null
    case 'merge':return p?'空格选起点，方向键连同种果，再按空格收果。目标果至少连3枚才得分':null
    case 'stealth':return v?'方向键走屋顶，分别在两枚爪印上停稳盖印，到信箱按空格投信':null
    case 'expedition':return '点贝采集，点船返航，停稳等圆环合拢。方向键游动，空格采贝'
    default:return null
  }
}

// Middle line of the card scene, using snapshot.hand[].preview (NOT the visual frame's current hue).
export function cardCaption(c,s){
  if(c?.engine!=='deck'||s?.status!=='playing'||s.phase!=='play'||c.pattern!==s.pattern)return null
  const card=s.hand?.[s.selected]
  if(!card?.preview||s.recycle||card.preview.recycle)return null
  if(!card.playable)return '此牌锁定，先出另一张'
  const bonus=card.preview.bonus
  if(bonus>0)return '本牌灯光已含 +'+bonus
  if(c.pattern==='sweep'&&s.energy===s.cap)return '换耗能牌才有 +3'
  if(c.pattern!=='pulse')return null
  const chain=s.chain
  if(!chain)return '先出苔鹿、露芽或森冠'
  const next=s.hand.find(k=>k.playable&&k.preview?.bonus>0)
  return next?'换到'+next.name+'可多得'+next.preview.bonus:'手中暂无可接的牌'
}

// These strings can be used at the point of rendering. Do not hide result, error or warning states.
export function nextHint(c,s){
  if(!s||s.status!=='playing')return null
  if(c?.engine==='aim'&&s.ready)return '勾号出现，按一下拍摄'
  if(c?.engine==='deduce'&&s.hint==='左右选 · 上下换步 · 确认')return '左右选票，↑↓换步，按核对'
  if(c?.engine==='quest'&&s.phase!=='run'&&/^左右选，确认/.test(s.hint))
    return s.hint.replace('确认','按行动')
  if(c?.engine==='deck'&&s.phase==='play'&&s.hint?.startsWith('接')&&s.chain)
    return cardCaption(c,s)
  return null
}
export function decisionEdit(c){
  if(c?.engine==='tactics'&&c.difficulty==='hard'){
    const replacement={
      sweep:'先看藤的下一格，能截住就抢格，再把地接向花。',
      switch:'先看影兽下一格，走不到就提前向它靠拢。',
      pulse:'影兽一次走两步，提前照亮它要走的路。'
    }[c.pattern]
    if(replacement)return {cost:'只有一颗心，漏防一次就结束。',alternative:replacement}
  }
  if(c?.engine==='deck'&&c.pattern==='pulse')return {
    prompt:'下一张能连上吗？',
    move:'苔鹿、露芽或森冠起手，接潮鲸、月贝或白鲲，再接日隼、星焰或金羽。',
    cost:'接第二张多1灯光，接第三张多3。回收会断连。',
    alternative:'看牌角的加分标记，能量不够可先回收再起手。'
  }
  if(c?.engine==='sport'&&c.pattern==='switch')return {
    move:'先跑进圈。提示方向就和回击一起按，提示松方向就只按回击。',
    cost:'方向错了会被接住，少一颗心。'
  }
  return null
}
// Direct descriptions of actions for the wish panel. Keep the current variant elsewhere.
export function verbCopy(c){
  const key=c?.engine+'.'+c?.pattern
  return ({
    'deck.pulse':'看牌角加分标记，按花色连出三张',
    'traverse.sweep':'循水滴补油，在营灯旁停步',
    'traverse.switch':'看路牌左右换路，找水滴补油',
    'traverse.pulse':'看路程选冲刺或绕路补油',
    'aim.sweep':'跟住飞鸟，出现勾号时拍摄',
    'aim.switch':'等小精灵露出并出现勾号再拍',
    'aim.pulse':'按编号逐个拍摄，连出星图',
    'circuit.pulse':'整列下移，接通星灯和月灯',
    'sport.switch':'跑进圈，按提示配合方向回击',
    'pulse.switch':'按左右箭头接拍，3个音符得1分',
    'pulse.sweep':'按住再松开，2个长音得1分',
    'pulse.pulse':'音符进圈轻点，3个音符得1分'
  })[key]??null
}
export function clockNote(c){
  if(!['story','construct','deduce','dispatch','logic','deck','tactics','workshop','merge','circuit','collect','settle','idle'].includes(c?.engine)||!['quick','relaxed','strike','think','watch'].includes(c.tempo))return null
  return '毫秒按局内时间计算，变速时实际等待时长会变化。'
}
// The caller supplies a confirmed request. Never infer it from a title or raw negative clause.
export function lookNote(c,requestedLook){
  if(!c||requestedLook!=='mono'||c.look==='mono')return null
  return '你要的黑白剪影尚未选中。可在画面里另选黑白剪影。'
}

// For authored, engine-owned phrases only. Keep live numbers, predicates, direction and action order.
// Never use on titles, player text, or the whole document.
const terms={
  aim:[['绿环亮了','勾号出现'],['绿环亮起','勾号出现'],['绿环亮时','有勾号时'],['亮绿环','出现勾号'],['金色星点','编号星点'],['对准金色 ','对准 '],['对准金光','对准目标'],['金鸟','飞鸟']],
  traverse:[['左蓝泉','左侧水滴'],['右蓝泉','右侧水滴'],['蓝泉','补给泉'],['金灯','营灯']],
  tactics:[['青点','圆点'],['青地','己方地块'],['红圈','靶圈'],['红藤','藤蔓']],
  circuit:[['金蓝两路','星月两路'],['金光接星，蓝光接月','星接星，月接月'],['红叉','叉号'],['金星蓝月','星月分路']],
  duel:[['金圈亮时','圈合拢亮起时']],
  stealth:[['青色爪印','爪印'],['青爪印','爪印'],['金色信箱','信箱'],['黄格即将亮起','脚下格子即将亮起']],
  logic:[['蓝箱','箱子'],['金圈','目标圈']],
  expedition:[['金环','卸货环']],
  fly:[['进入金环','进入圆环'],['移进金环','移进圆环']],
  merge:[['连同色','连同种果子'],['指定颜色的请求','指定果子的请求']]
}
export function cueCopy(config,phrase){
  if(typeof phrase!=='string'||!Object.hasOwn(terms,config?.engine))return phrase
  return terms[config.engine].reduce((s,[from,to])=>s.replaceAll(from,to),phrase)
}
