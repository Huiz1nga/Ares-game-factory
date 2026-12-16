// 只描述玩家可执行的分支。相同配置的公开输入对照见 tests/branches.mjs。
export function decisionFor(config){
  const {engine,pattern,feel,target,difficulty='normal'}=config||{}
  if(!['dispatch','deduce'].includes(engine)||!['sweep','switch','pulse'].includes(pattern)||
    target!=null&&![3,5,7].includes(target)||!['easy','normal','hard'].includes(difficulty)||
    feel!=null&&!['snap','flow','weight'].includes(feel))return null
  const choices={
    'dispatch.sweep':['先保急件，还是先分头送两单？','双艇港先派两艘，回来后分开送轻件。','合抬占用两艘艇，轻件得等返航。','还有两颗心时可先分送轻件，重件超时会掉一心。'],
    'dispatch.switch':['出第一盒前，要多囤果吗？','两艇先采果，攒到三份就调一艘去造纸。','果仓满了会停产，第一盒也得等纸。','开头各派一艘，料齐调去装箱，留下另一艘继续备料。'],
    'dispatch.pulse':['这一班只要一艘，闲艇去哪？','看下轮岛名，先把空艇派过去。','提前占用第二艘，派错岛要花时间改派。','先留一艘在港，开窗后再派到下一岛，记得调来前一艘。'],
    'deduce.sweep':['先校钟，还是先核对到站时间？','先算准站钟，排除早开或要等超过五分钟的车。','能赶上的车仍可能到错时间，别急着交件。','先点第二行，'+(difficulty==='easy'?'看票上的到站时间':'把车程加到发车时间上')+'，排除一张，再回头校钟。'],
    'deduce.switch':['先看扣子，还是先数纹？','按口供划掉扣子不符的票，再按照片查纹数。','前两步点的是不符的票，划掉吻合的票会少一份印泥。','点笔记第二行先排除纹数不符的票，再按扣子核对。'],
    'deduce.pulse':['想回头核对一段，从哪步改？','点笔记第二行，再点第二步标过的票，保留第一步。','要重新标第二步，才能交件。','回到第一行撤第一步，两步都会清掉，'+(difficulty==='hard'?'从终点重新倒查。':'从起点重新走。')]
  }
  const [prompt,move,cost,alternative]=choices[engine+'.'+pattern]
  return {prompt,move,cost,alternative}
}
