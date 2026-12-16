// A follow-up can narrow the user's request. It cannot approve a draft.
// Do not infer an action from an analogy, a retired idea, or a book title.
const visible=value=>value.replace(/[《「【][^》」】]*[》」】]/gu,' ')
export function correctionText(speech){
  let s=speech.current
  // History was removed by parseActions. Attach an explicit replacement to
  // that field only if the author is correcting an earlier response choice.
  if(speech.context.ignored.some(v=>v.kind==='history'&&/手感|响应|操控/.test(v.text))){
    s=s.replace(/(?:算了|改主意了|不对)[，,。；;\s]+(?:还是)?(?:改成|换成|改为)(?=(?:平滑|平顺|柔和|灵敏|轻快|厚重|惯性)(?:过渡|一些|一点|点)?(?:[，,。；;]|$))/gu,'手感改成')
  }
  // A soft qualifier followed by an explicit response word stays one field.
  return s.replace(/(?:按键|操作|手感)别太急[，,\s]+(?=(?:平滑|平顺|柔和)(?:一点|点|些)?(?:[。；;，,]|$))/gu,'手感')
}
export function clarifyingQuestion(value){
  const s=visible(value)
  if(/(?:不能|不允许|绝不|不要)跳/.test(s)&&/(?:必须|一定要|坚持要).{0,12}跳/.test(s))
    return '你同时要求全程不能跳、又必须跳到另一处。想保留哪一项？'
  if(!/(?:先问|问我|拿不准|还没想好|选哪个|别替我|不要替我|给我.{0,4}挑|给我两个方向|不确定)/.test(s))return ''
  const pair=s.match(/(?:要改成|想换成|是|到底先|想先|先)([^，,。；;！？?]{2,24})[，,]?还是(?:先)?([^，,。；;！？?]{2,24})/)
  if(pair&&!/不[用要]|不要|(?<!特)别|禁止|排除/.test(pair[0]))return '你想先保留「'+pair[1]+'」还是「'+pair[2]+'」？选一个方向写回原话，其余设置先不动。'
  if(/卡牌|牌组|打牌/.test(s)&&!/不(?:要|玩|想玩).{0,2}(?:卡牌|牌组|打牌)/.test(s)&&
     !/不(?:想|要|用).{0,7}(?:回收|换能|替换|加牌|换牌)/.test(s))
    return '你想回收手牌换能量，还是过关后加牌或换牌？把选中的玩法写进原话即可。'
  if(/互动故事|剧情选择|文字冒险/.test(s)&&!/不(?:要|玩|想玩).{0,2}(?:互动故事|剧情选择|文字冒险)/.test(s)&&
     !/不(?:想|要|用).{0,7}(?:同伴|去处|选路|帮谁|对话|好感)/.test(s))
    return '想决定帮哪位同伴，还是读对话线索选路？把想做的动作写进原话即可。'
  return ''
}
// An either/or decision inside one rule is different from choosing a genre.
// Keep it as a single optional offer. Never skip the confirmation step.
export function playableDecision(text){
  const s=visible(text)
  // Only a binary in-game decision. Do not absorb a second game or
  // authorize a switch when the author has not decided what they want.
  if(/还没想|没想好|问我|不确定|不知道|要不要|再做|也想|也要|还想|还要|并且|同时|或者再/.test(s))return null
  if(/(?:或者|还是|要么)/.test(s)&&
    /矿石|矿井|晶石|矿场/.test(s)&&/卖|出售|卖掉|行情/.test(s)&&/留.{0,5}(?:扩建|建楼|升级|建设)/.test(s)&&
    /自己(?:来)?选|自己(?:来)?决定|亲自决定|决定卖/.test(s))
    return {code:'idle.switch',reason:'让矿炉产出晶石，决定何时卖、何时留着建楼'}
  if(/对话|口信|说的话/.test(s)&&/提示|线索/.test(s)&&/(?:决定|选择|判断|我要选).{0,6}(?:去|走)/.test(s)&&
    /(?:左|东).{0,6}(?:还是|或).{0,4}(?:右|西)/.test(s))
    return {code:'story.switch',reason:'看对话找线索，决定下一步去哪里'}
  return null
}
