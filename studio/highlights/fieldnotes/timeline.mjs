// 0 基帧，区间左闭右开。每组都是从原片同一帧接手。
export const title='重来一次，值多少？',author='造场出品'
export const fps=30,width=1080,height=1920
export const pane={x:60,y:404,w:960,h:540}
export const chapters=[
  {id:'clip-40',name:'蓝莓铺',question:'这一拐，能多拿几分？',frame:41,tick:94,
   takes:[['a',107],['b',107]],hold:26,conclusion:'绕个弯，这一手多拿 1 分。'},
  {id:'clip-32',name:'糕点摊',question:'添个炉，钱就更多？',frame:76,tick:173,
   takes:[['a',109],['b',109]],hold:34,conclusion:'晚 0.6 秒，手里多 2 枚。'},
  {id:'clip-35',name:'送信局',question:'敲错窗，还能反悔吗？',frame:5,tick:116,
   takes:[['revise',217]],hold:23,conclusion:'油保住了，线索也拿到了。'}
]
let cursor=0
for(const c of chapters){
  c.href='/studio/highlights/?clip='+c.id+'&fork=1'
  c.start=cursor
  c.startSeconds=cursor/fps
  c.spans=c.takes.map(([route,count])=>{
    const start=cursor
    cursor+=count
    return {route,start,until:cursor,count}
  })
  c.freeze=cursor
  cursor+=c.hold
  c.next=cursor
  c.endSeconds=c.next/fps
}
export const outro=cursor,total=outro+78,duration=total/fps
// 片尾仍指向最后一局的起始接手点，应用可按秒选择回流链接。
for(const [i,c] of chapters.entries())c.returnUntil=chapters[i+1]?.startSeconds??duration
export function returnAt(seconds){
  if(!Number.isFinite(seconds)||seconds<0||seconds>duration)throw Error('时间越界')
  return chapters.find(c=>seconds<c.returnUntil)||chapters.at(-1)
}
export function locate(f){
  if(!Number.isInteger(f)||f<0||f>=total)throw Error('越界')
  const i=chapters.findIndex(c=>f<c.next)
  if(i<0)return {i:chapters.length-1,route:'revise',source:0,phase:'outro',elapsed:f-outro}
  const c=chapters[i],span=c.spans.find(t=>f<t.until)||c.spans.at(-1)
  const source=Math.min(f-span.start,span.count-1)
  return {i,route:span.route,source,phase:f>=c.freeze?'still':'play',elapsed:f-c.start}
}
