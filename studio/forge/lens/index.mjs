// Screen time at 60 Hz. Intervals are [press, release), never simulation ticks.
// Only the public input scheme and the beat track's difficulty affect the tape.
import {makeDemo as relayDemo} from '../../../production/forge/relay/player.mjs'
import {controlScheme as relayScheme} from '../../../production/forge/relay/author/index.mjs'
import {makeDemo as islandDemo} from '../island-controls/lens.mjs'
import {makeDemo as extraDemo} from '../extra-controls/lens.mjs'
export function makeDemo(config){
  const {engine,pattern,difficulty}=config||{}
  function clip(name,guide,frames,events,metric){
    function keys(tick){
      const input={}
      if(Number.isInteger(tick)&&tick>=0&&tick<frames){
        for(const [begin,end,key] of events)if(begin<=tick&&tick<end)input[key]=true
      }
      return input
    }
    return {name,guide,frames,keys,metric}
  }
  const metres=v=>Math.abs(v).toFixed(2)+' 米'
  const offset=v=>Math.abs(v)<.005?'居中':(v<0?'偏左 ':'偏右 ')+metres(v)
  const across=v=>(v<0?'左移 ':'右移 ')+(Math.abs(v)*100/960).toFixed(1)+'% 画宽'
  const cell=s=>'第 '+(Math.floor(s.cursor/s.cols)+1)+' 行 · 第 '+(s.cursor%s.cols+1)+' 列'
  switch(engine){
    case 'drive':
      return clip('拨方向再回正','先右后左，各短按一次，看车离路心有多远。',90,
        [[8,20,'right'],[36,46,'left']],s=>(s.offRoad?'越界 · ':'车身')+offset(s.offset))
    // 跳跃、出发、换台各自的按键保持不变，末尾松键等待两侧落地。
    case 'jump':
      return clip('原台小跳','起跳时轻点右，先松方向再松跳跃，看落点。',132,
        [[20,27,'right'],[20,41,'action']],s=>
          (s.grounded?'站稳':'腾空')+' · '+across(s.x-s.platforms[0].cx))
    case 'fly':
      return clip('斜飞后松手','先右移，再向上飞，松手看滑翔位置。',111,
        [[15,39,'right'],[22,46,'up']],s=>'横移 '+metres(s.x)+' · 高 '+metres(s.y))
    case 'traverse':
      return clip('斜走几步','向前走，再压住右键斜走，一起松开看停步距离。',111,
        [[15,48,'up'],[28,48,'right']],s=>'已走 '+metres(s.travel))
    case 'survive':
      return clip('走一个折角','先向右走，再短按上，比较横移和转弯。',90,
        [[16,42,'right'],[49,61,'up']],s=>across(s.x-480)+' · 上移 '+((275-s.y)*100/540).toFixed(1)+'% 画高')
    case 'aim':
      return clip('移动取景框','先右移再上移，松手看星标停在哪。只移动，不拍摄。',108,
        [[15,35,'right'],[42,54,'up']],s=>across(s.x-480)+' · 上移 '+((270-s.y)*100/540).toFixed(1)+'% 画高')
    case 'quest':
      return clip('出发小跳','确认当前选项，向右跑并跳一次，松手看落点。',150,
        [[12,16,'action'],[30,55,'right'],[37,53,'action']],s=>
          (s.phase!=='run'?'营地':s.grounded?'着地':'腾空')+' · '+across(s.x-149))
    case 'sport':{
      const run=pattern==='switch'
      return clip(run?'横向接步':'轻推方向','短按右再松手，比较'+(run?'球员':'瞄准方向')+'的横向偏移。',90,
        [[15,35,'right']],s=>(run?'球员':'准线')+offset(run?s.player:s.aim))
    }
    case 'duel':
      return clip('快速换台','从右开始，左右交替点五次，看实际起跳几次。',120,
        [[8,12,'right'],[19,23,'left'],[30,34,'right'],[41,45,'left'],[52,56,'right']],
        s=>'起跳 '+s.jumps+' 次 · '+(s.airborne?'腾空':'第 '+(s.lane+1)+' 台'))
    case 'stealth':
      return clip('屋顶折返','向上走，再稍久地按住下，比较走过几格。',111,
        [[10,24,'up'],[47,80,'down']],s=>'走完 '+s.steps+' 格 · 第 '+(s.y+1)+' 行')
    case 'story':
      return clip('确认后改向','先选右。第一次确认后立刻按左，第二次确认后稍晚按右。',108,
        [[12,17,'right'],[34,37,'action'],[37,41,'left'],[74,78,'action'],[81,86,'right']],s=>{
          const page=s.confirming?'待确认':s.cancelled?'已撤回':s.phase==='reply'?'看回信':'选信笺'
          return page+' · '+(s.selected?'右侧':'左侧')+' · 可改口 '+s.revisions+' 次'
        })
    case 'pulse':{
      // Fixed takes by beat speed. Always try the left lane first, even if wrong.
      // Stop after one note on hard: two misses would end the comparison.
      const [first,second,release]=difficulty==='easy'?[158,201,221]:
        difficulty==='hard'?[114,145,159]:[136,173,190]
      const hold=pattern==='sweep',left=pattern==='switch'
      const result={early:'抢拍',wrong:'错轨',short:'松早了',over:'松晚了',miss:'漏拍',hold:'按住中',wait:'尚早'}
      const single=!hold&&difficulty==='hard'
      const taps=hold?[[first+1,release,'action']]:[[first,first+4,left?'left':'action']]
      if(!hold&&!single)taps.push([second,second+4,left?'right':'action'])
      if(single)return clip('稍微抢拍',left?'提前试按一次左键，首音在右边时会错轨。':'提前试按一次，比较首拍判定。',
        first+20,taps,judgement)
      function judgement(s){
        const now=result[s.last]||(s.last==='perfect'?'精准':s.last==='good'?(s.lastDelta<0?'稍早':'稍晚'):'待拍')
        // 容错范围是配置。只对比实际发生的判定，未按下时各档都在待拍。
        return now+' · 命中 '+s.hits+' · 失误 '+s.misses
      }
      return clip('稍微抢拍',left?'略早按左，再按右。首音在右边时会错轨。':
        hold?'稍早按下，也稍早松开，比较长音判定。':'两次都稍早按下，第二下更靠近拍点。',
        (hold?release:second)+16,taps,judgement)
    }
    case 'logic':
      return clip('四向试走','依次按住右、上、左、下，碰到阻挡也不换路。',150,
        [[8,32,'right'],[38,66,'up'],[72,104,'left'],[110,130,'down']],
        s=>'尝试 '+s.presses+' 次 · '+(s.motionFrames?'移动中':'停步')+' · '+s.turn+' 步')
    case 'workshop':
    case 'idle':
    case 'deck':{
      const card=engine==='deck'
      const times=card?[[12,65,'right'],[82,102,'left']]:engine==='idle'?
        [[12,58,'right'],[72,85,'left']]:[[12,51,'right'],[72,80,'left']]
      return clip(card?'换一张牌':'切换工位','按住右键，再按一下左键。只切换，不确认。',132,
        times,s=>{
          const item=card?'第 '+(s.selected+1)+' 张牌':('第 '+(s.selected+1)+' 项 · '+s.station)
          return (s.move?'切向':'选中')+item
        })
    }
    case 'settle':
    case 'tactics':
    case 'collect':
    case 'circuit':
    case 'merge':{
      const map=engine==='settle'
      return clip(({settle:'查看地块',tactics:'战棋选位',collect:'浏览托盘',circuit:'移机关光标',merge:'移动选框'})[engine],
        '按住左键，松手后再按住右键，看光标停在哪一列。',map?145:158,
        map?[[12,44,'left'],[84,122,'right']]:[[8,108,'left'],[117,engine==='tactics'?138:140,'right']],cell)
    }
    case 'promise':return pattern==='sweep'?clip('承诺与代价','按住向右，看选框何时换边。确认才算答应。',92,[[7,39,'right']],s=>'选中'+(s.options?.[s.selected]?.label||'下一封')):null
    case 'roster':return pattern==='sweep'?clip('轮换排阵','按住右键，看同一时间轮到了谁。选中后还要确认才会上场。',92,[[7,38,'right']],s=>'选中'+(s.players?.[s.selected]?.name||'第 '+(s.selected+1)+' 位')):null
    case 'relay':{
      if(!relayScheme(config))return null
      const demo=relayDemo(config)
      // 留足松键慢放时的落地时间，两边仍在相同的屏幕帧按键。
      return pattern==='pulse'?demo:{...demo,frames:112}
    }
    case 'construct':
    case 'expedition':return islandDemo(config)
    case 'dispatch':
    case 'deduce':return extraDemo(config)
    default:return null
  }
}
