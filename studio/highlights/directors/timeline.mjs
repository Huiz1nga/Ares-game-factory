// 媒体帧从零开始。接手前保留两秒原片，两条分支均从零帧起原速播放。
export const fps=30, width=1080, height=1920
export const lead=60, split=18, end=88
export const chapters=[
  {id:'clip-21',frame:63,tick:962,step:26,hero:69,reveal:66,hold:44,
    question:['踩准了拍，','怎么还扣血？'],line:'同一拍，只换个方向',
    tips:['朝左接铃','朝右接铃'],directions:['left','right'],routes:['b','a'],
    result:['掉一颗心','接上四连'],masks:[1,2],better:1},
  {id:'clip-29',frame:104,tick:310,step:38,hero:73,reveal:59,hold:42,
    question:['红藤来了，','往哪儿拐？'],line:'同一格，只换个方向',
    tips:['向右转','继续向上'],directions:['right','up'],routes:['a','b'],
    result:['留下八格','只剩起点'],masks:[2,4],better:0},
  {id:'clip-31',frame:122,tick:611,step:51,hero:65,reveal:59,hold:42,
    question:['这球也得','打右边？'],line:'同一拍，只换个方向',
    tips:['打左边','打右边'],directions:['left','right'],routes:['a','b'],
    result:['被接住了','打进空当'],masks:[17,18],better:1},
]
let cursor=0
for(const c of chapters){
  c.start=cursor
  c.join=cursor+lead
  c.play=c.join+split
  c.answer=c.play+c.reveal
  c.stop=c.play+c.hero
  c.next=c.stop+1+c.hold
  c.seekLabel=(Math.ceil(c.frame*100/fps)/100).toFixed(2)
  cursor=c.next
}
export const outro=cursor, total=outro+end
export function locate(frame){
  if(!Number.isInteger(frame)||frame<0||frame>=total)throw Error('帧号超出范围')
  const i=chapters.findIndex(x=>frame<x.next)
  if(i===-1)return {phase:'outro',elapsed:frame-outro}
  const c=chapters[i],elapsed=frame-c.start
  if(frame<c.join)return {i,phase:'original',elapsed,source:c.frame-lead+elapsed}
  if(frame<c.play)return {i,phase:'handoff',elapsed:frame-c.join,source:c.frame}
  return {i,phase:frame>c.stop?'hold':'compare',elapsed:frame-c.play,source:Math.min(frame-c.play,c.hero)}
}
