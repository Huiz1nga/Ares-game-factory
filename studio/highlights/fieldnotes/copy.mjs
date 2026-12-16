// 画面外的小票仅引用该时刻以前已发生的操作与计分。
import {title,chapters,locate} from './timeline.mjs'
export function caption(rows,frame){
  const cut=locate(frame),c=chapters[cut.i],row=rows[cut.i]
  const s=row.takes[cut.route].states[cut.source*2],retry=cut.route==='b'
  const common={...cut,name:c.name,number:c.id.slice(-2),still:cut.phase==='still',fraction:(frame-c.start+1)/(c.next-c.start)}
  if(cut.phase==='outro')return {...common,still:true,heading:'换你来送这封信',action:'原局接手点',receipt:'第 35 条 · 送信局',
    lines:[['想接着玩','从这个时刻接手'],['想改一版','做我的版本']],note:'改版会从头开始',footer:'造场出品',fraction:(cut.elapsed+1)/78}
  if(row.engine==='merge'){
    const delta=s.score-row.score,n=delta?s.lastPick.length:s.selection.length
    const amount=n?n+' 颗'+(delta?'    +'+delta+' 分':'    连线中'):'选中起点'
    return {...common,heading:retry?(delta?'绕远了，这手翻倍了！':'不收工，往右绕！'):title,
      action:retry?'从这步重来  ·  往右连':'第一回  ·  往左连',receipt:'蓝莓收据',
      lines:[['往左拐',retry?'4 颗    +1 分':amount],['往右绕',retry?amount:'再试一次？']],
      active:retry?1:0,n,note:retry?(delta?'这次多拿 1 分':'顺着蓝莓往上走'):(delta?'先收下 1 分':'同一颗蓝莓起手'),
      footer:retry?'两种连法都只用一步':'捡近的，还是绕个弯？',stamp:delta>0}
  }
  if(row.engine==='workshop'){
    const sold=s.shipped-row.takes.a.states[0].shipped,done=sold===2
    const amount=s.coins+' 枚'
    return {...common,heading:retry?(done?'卖得慢，钱反而多了':'不买，旧炉分两次烤'):c.question,
      action:retry?'从这步重来  ·  留旧炉':'第一回  ·  花 6 枚添炉',receipt:'两块糕的账',
      lines:[['添新炉',retry?'剩 18 枚':(done?'剩 ':'手里 ')+amount],['用旧炉',retry?(done?'剩 ':'手里 ')+amount:'再试一次？']],
      active:retry?1:0,n:sold,note:done?(retry?'慢 0.6 秒，多 2 枚':'两块一起烤，卖完了'):'这单已卖 '+sold+' / 2 块',
      footer:retry?'只算这两块，不算下笔生意':'两块糕，谁先卖完？',stamp:done}
  }
  const wrong=s.phase==='reply'&&s.verdict===false,fix=s.revisions===0
  const final=fix&&s.clues===2
  return {...common,heading:final?'油没丢，线索到手！':wrong?'等等，先别点继续！':fix?'这回敲东窗':'敲错窗，还能救吗？',
    action:fix?'同一局  ·  已用掉一次改口':wrong?'同一局  ·  选左边的改口':'这回不重开  ·  先敲西窗',receipt:'送信回执',
    lines:[['西窗预览',wrong||fix?'油 0    线索 1':'白羽'],['改敲东窗',fix?'油 '+s.oil+'    线索 '+s.clues:'金羽']],
    active:fix?1:0,note:final?'拿到第 2 条线索':wrong?'选「继续送信」就没油了':fix?'改口后，油还在':'纸条得反着读',
    footer:fix?'这次用了仅有的改口机会':'有一次改口机会',stamp:final}
}
