// 与 lens.mjs 的演示时长一致。动作阈值以游戏内部的 60 Hz 计。
export function explainFeel(config){
  const {engine,pattern,feel,difficulty='normal',tempo='standard'}=config||{}
  const i=['snap','flow','weight'].indexOf(feel)
  const tempos={
    standard:['',''],steady:['连贯','连贯按原速运行。'],
    quick:['紧凑','整局按 1.12 倍速运行。'],relaxed:['舒缓','整局按 0.82 倍速运行。'],
    watch:['观察','松键且直点指令走完后降至 64% 速度。'],
    think:['留白','松键且直点指令走完后降至 38% 速度。'],
    strike:['顿挫','得分后才短暂放慢，这段演示不加分。']
  }
  if(i<0||!['dispatch','deduce'].includes(engine)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||!Object.hasOwn(tempos,tempo))
    return {label:'暂无对照',how:'请先选择可试玩的玩法和手感。',limit:'参数不完整时无法比较。'}
  const [pace,clock]=tempos[tempo],boats=engine==='dispatch'
  const label=[['灵敏','平顺','惯性'][i],pace,boats?'派艇到站':'连续翻票'].filter(Boolean).join(' · ')
  if(boats)return {
    label,
    how:'约 1.47 秒里，先选右岛再派一艇。出发到靠岸需约 '+[0.68,0.93,1.2][i]+' 秒，留意横移距离。',
    limit:'航程按局内时间计。到站后仍需等待结算。'+clock
  }
  return {
    label,
    how:'这 1.6 秒先按住右键，再轻点左键。按住约 '+[183,300,417][i]+' 毫秒后开始连翻。',
    limit:'等待按局内时间计。只翻票，不核对，也不扣印泥。'+clock
  }
}

// 返回值与 runtime.controlScheme 对齐。第三项打开上下键。
export function controlScheme(config){
  const {engine,pattern}=config||{}
  if(!['sweep','switch','pulse'].includes(pattern))return null
  if(engine==='dispatch')return ['派艇','点岛派艇，没闲艇时点选中岛改派，点驻艇撤一艘。左右选岛，空格派艇，↑ 召回，↓ 改派',true]
  if(engine==='deduce')return ['核对','点票核对当前一步，点笔记换步。左右选票，上下换步，空格核对',true]
  return null
}

// 可放在玩法说明或首次引导中。只交代操作，不给出当前题目的正确票号。
export function firstStep(config){
  if(!controlScheme(config))return null
  const {engine,pattern,difficulty='normal'}=config
  if(!['easy','normal','hard'].includes(difficulty))return null
  if(engine==='dispatch'){
    return ({
      sweep:'先看哪单最急。双艇岛等第一艘起飞再点一次，单艇岛只留一艘。拥堵了就点岛下的艇撤一艘。',
      switch:'各派一艇去果园和纸坊。牌上左边是库存，右边是需求。料齐后点选装箱，再点一次调艇。',
      pulse:'开窗时只数已到站的艇。看清要一艘还是两艘，多了也扣心。下轮可提前派。'
    })[pattern]
  }
  if(pattern==='pulse')return difficulty==='hard'?
    '从终点倒查。按笔记的线名，找箭头指向当前站的那张票。每次只查一站。':
    '从起点那张票看指定线路，点箭头指向的站。接着从新站出发，一共走三段。'
  if(pattern==='switch')return difficulty==='easy'?
    '先看「非」后面的扣子，划掉带这种扣子的票。纹数也照此排除，最后点剩下的站。':
    '口供里的两种扣子都可能符合。先划掉另一种，再按照片排除纹数不符的票，最后点剩下的站。'
  return '钟快就减，慢就加。先划掉赶不上或要等超过五分钟的车。再看最早或最晚到站时间，排除一张再送件。'
}
