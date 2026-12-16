// One development layout only. Units are engine ticks, 60 per second.
// All drivers use scene.snapshot() and the five public buttons.
export function expand(seq) {
  return seq.trim().split(/\s+/).filter(Boolean).flatMap(t=>{
    const m=/^([lruda.]+)(\d*)$/.exec(t)
    if(!m)throw Error(t)
    return Array(Number(m[2]||1)).fill(m[1])
  })
}
export function compress(keys){
  const r=[]
  for(const k of keys)if(r.at(-1)?.[0]===k)r.at(-1)[1]++;else r.push([k,1])
  return r.map(([k,n])=>k+n).join(' ')
}
const taps=(s,delay=21)=>[...s].map(k=>k+'2 .'+(delay-2)).join(' ')
// General board navigation. No private board writes or calls to test drivers.
function cells(start,cols,ids){
  let seq=''
  for(const dest of ids){
    const dx=dest%cols-start%cols,dy=Math.floor(dest/cols)-Math.floor(start/cols)
    seq+=(dx>0?'r':'l').repeat(Math.abs(dx))+(dy>0?'d':'u').repeat(Math.abs(dy))+'a'
    start=dest
  }
  return taps(seq,13)
}
export function plan(c){
  const pick=(a,b,d)=>[a,b,d][['sweep','switch','pulse'].indexOf(c.pattern)]
  const route=(what,keys)=>({what,keys:expand(keys)})
  function lanes(label,seq,wrong,bad,alt,seq2){
    return {action:route(label,seq),idle:route('全程松手',''),wrong:route(wrong,bad),...(alt?{other:route(alt,seq2)}:{})}
  }
  switch(c.engine){
    case 'workshop':return lanes(pick('取木、锯板、交货','进粉、烤糕、低价售出','采果、榨汁、交单'),taps('arara',36),'空手试加工',taps('ra',36),
      pick('同一批木料拿去建仓','同一蛋糕改报高价','采一次只保留苹果'),taps(pick('ala','ararua','a'),36))
    case 'traverse':return lanes('左绕蓝泉后到灯边停稳',pick('ul94 u71 ur158 u22','ul94 u71 ur158 u22','ul94 u45 ur144 u17'),
      '直走撞向岔口，不绕泉','u300','右侧走近路到灯边停稳',pick('ur102 u68 ul40 u93','ur102 u68 ul40 u93','ur102 u40 ul43 u64'))
    case 'survive':return lanes('向左上拾盾','ul13 l61','往两枚之间的上方跑','u74','向右下拾双箭头','dr13 r61')
    case 'drive':return lanes('观察偏移分段修方向','', '首弯反向按左','l80')
    case 'jump':return lanes('向右跑跳后落稳',pick('r21 ra34','r21 ra34','r17 ra31 .54 l10'),'一直跑过边缘','r130')
    case 'fly':return lanes('右上修正后松手','ru53','向左下偏离','ld53')
    case 'circuit':return lanes('确认改动线路',taps(pick('adadaara','a','a'),23),'向左移三次后确认',taps('llla'))
    case 'story':return lanes('右边选择，回信后确认',taps('raa',28),'改方向后未提交',taps('rlr',28),'左边选择，回信后确认',taps('aa',28))
    case 'tactics':return lanes(pick('铺地摘花','走到预告格拦截','路边布灯'),taps(pick('a','uua','a')),'移开再确认',taps('la'))
    case 'deck':return lanes('出绿牌，接蓝和红',taps('arralara',29),'先回收再点锁定位',taps('daa',29))
    case 'collect':return lanes(pick('台灯挨扶椅','猫换回样板列','茶壶配茶壶'),taps(pick('ra','daurrrra','alla')),
      '放错位置或不匹配',taps(pick('a','ara','ara')))
    case 'duel':return lanes('踩亮台，躲过后回弹','','反向起跳',pick('l5','l5','r5'))
    case 'pulse':return lanes('按落点和尾音演奏','','抢拍后松手','.110 a3')
    case 'stealth':return lanes('绕灯走，停步盖印或投信',pick('.10 '+taps('uurrrrrrrdra',13),
      taps('ddrru',13)+' .20 '+taps('drruuuurrd',13)+' .20 '+taps('urrda',13),
      '.54 '+taps('rrrr',14)+' .35 '+taps('rrrrua',14)),'亮区直闯','r125')
    case 'quest':return lanes('接受委托、招募或学双收后出发',taps(pick('a','a','ra')),'换选项不出发',taps('rlr'))
    case 'idle':return lanes('主动升级或爆发，再建楼',taps(pick('a','a','aara')),'未达条件就试建楼',taps('rrra'))
    case 'sport':return lanes('对准再等绿区','', '力量不足或提早回击',pick('l24 a17','l26 .42 ra4','l31 a20'))
    case 'merge':return lanes(pick('交换凑三葡萄','合并同级水果','左连三枚再确认'),taps(pick('ldala','alaada','alla')),'错换或提前收线',taps(pick('aua','ara','ala')))
    case 'settle':return lanes('先放公共设施，再接邻居',taps(pick('aarada','aaradarada','aarada'),24),'只打开建筑菜单',taps('adu',24))
    case 'logic':return lanes('推箱或到目标踏板',taps(pick('rllu','dr','rdl')),'绕错方向',taps(pick('la','uda','d')))
    case 'dispatch':return lanes(pick('急单配齐两艇','分头备货后调艇装箱','本班到齐两艇'),
      pick(taps('aa'),taps('ala')+' .181 '+taps('ld'),taps('aa')),'把两艇都派去另一站',taps('raa'))
    case 'construct':return lanes('放材料并试交付',cells(15,7,pick([15,16,17,24,14],[27,34,33,26],[15,9,10,18,24,30,22,23])),'对礁石按确认',cells(15,7,[8]))
    case 'expedition':return lanes('下潜采贝，回船停稳','dl21 l41 a3 ur21 r41 .85'+pick('',' dr21 r37 a3 ul21 l37',''),'在船边空按','a3')
    case 'deduce':return lanes('按线索逐步核对',taps(pick('rarara','alala','llarara'),24),'核对不符的选项',taps(pick('a','la','a')))
    case 'aim':return lanes('追踪对准后拍摄','','未对准直接拍','a2')
    default:throw Error(c.engine)
  }
}
const h=x=>x<0?'l':'r'
export function driver(c,role,route){
  let last='.',built=false
  return function(s,t){
    if(t<route.keys.length)return route.keys[t]
    if(role!=='action'||s.status!=='playing'||s.score)return '.'
    switch(c.engine){
      case 'drive':
        if(t%8===0){
          const delta=s.offset+s.lateralSpeed*.27
          last=Math.abs(delta)>.55?h(-delta):'.'
        }
        return last
      case 'aim':
        if(s.ready)return 'a'
        if(t%4===0){
          const x=s.subject.x-s.x-s.vx*.11,y=s.subject.y-s.y-s.vy*.11
          last=((Math.abs(x)>9?h(x):'')+(Math.abs(y)>9?(y>0?'d':'u'):''))||'.'
        }
        return last
      case 'duel':
        if(s.phase==='cue'&&!s.airborne&&s.goal!==s.lane)return h(s.goal-s.lane)
        if(s.phase==='flight'&&s.requiredAim&&!s.aimReady)return h(s.requiredAim)
        if(s.canReturn&&s.ticksToBeat===1)return 'a'
        return '.'
      case 'pulse':{
        const n=s.next
        return n&&n.ticksUntil<=1&&n.releaseInTicks>=1?n.key[0]:'.'
      }
      case 'quest':
        if(s.phase!=='run')return '.'
        return s.next&&s.next.x-s.x<80&&s.grounded&&s.stars<s.mission.stars?'ra':'r'
      case 'idle':
        if(built||!s.available[3]||s.move||s.pending)return '.'
        if(s.selected===3){built=true;return 'a'}
        return t%22===0?'r':'.'
      case 'sport':
        if(s.attempt||s.shots)return '.'
        if(s.receive){
          if(s.receive.canSwing&&s.receive.inReach&&s.receive.bounced)return h(s.receive.open)+'a'
          return s.aligned?'.':h(s.receive.x-s.player)
        }
        if(s.phase==='aim')return s.aligned?'a':h(s.aimTarget-s.aim)
        if(s.phase==='charge')return s.power<(s.green[0]+s.green[1])/2?'a':'.'
        return '.'
      default:return '.'
    }
  }
}
