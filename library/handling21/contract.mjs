// 两档只作为作者的试按对照。strong 指明示的输入关系，无原作数值或通过标记。
const data={
  meter:['pulse',true,'按键有声音回应，还能核对演奏偏差','只试按早、合拍及判定音，不含逐音符采样、精度调节或多轨统计。'],
  keyTone:['pulse',false,'按键演奏时，音符会发出对应的声音','只借按键有声音回应。启用声音后按判定播放原创提示音，没有逐音符采样或延迟测量。'],
  beat:['pulse',true,'跟着指定拍点按下，动作要和音乐对上','只取按拍输入。本局有早晚宽限，未复现原曲和原判定。'],
  move:['pulse',false,'动作必须配合乐曲的拍点','这里只把动作换成点按，缺少原来的移动或其他动作。'],
  rising:['pulse',false,'要跟上逐步加快的音乐节拍','关键要求是中途提速，本局整段速度固定，不能提供这项手感。'],
  answer:['duel',true,'把握时机避让或防住，接着反击','只试先换位再回应。朝向、预告次数和输入宽限由本局设定。'],
  evade:['duel',false,'躲开一次回击后接另一个动作','只比较前后两次操作。本局会亮出落点，没有原作技能与状态。'],
  state:['duel',false,'可做的回应随对方状态和时机而变','这里只在提示后开回弹窗口，不能重现招式切换和状态组合。'],
  cue:['duel',false,'看到动画时按键，合时会有额外效果','本局改成看圈按回弹，多了前置换位，没有原作奖励。']
}
export function spec(key){
  if(!Object.hasOwn(data,key))return null
  const [engine,direct,cue,limit]=data[key]
  const action=engine==='pulse'?'看落点点按一次，比较略微抢拍时能否接上':'换到亮台，再比较提前按回弹会不会接住'
  return {engine,confidence:direct?'strong':'partial',cue,limit,action,tempo:'steady',feel:engine==='pulse'?'snap':'flow'}
}
export function matchesScene(key,config){
  const s=spec(key)
  return !!s&&key!=='rising'&&!!config&&!config.challenge&&!config.composition&&s.engine===config.engine&&
    (s.engine==='pulse'?config.pattern==='pulse':['switch','sweep','pulse'].includes(config.pattern))
}
