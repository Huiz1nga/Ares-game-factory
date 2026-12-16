// 整片 30 帧/秒，章节区间 [start,next)。frame 为站内接手位置，quiz 为出题静帧。
// 选项和揭晓始终按 A、B 排列，对照时 A 在上、B 在下。routes 映射到原分支文件名。
export const fps=30,width=1080,height=1920
export const chapters=[
  {
    id:'clip-27',frame:25,tick:156,step:163,quiz:106,ask:84,first:25,hero:89,reveal:85,hold:61,
    question:['鸟都进圈了','拍不拍？'],line:'瞄准了，还得等绿圈。',
    tips:['马上拍','晚 0.1 秒'],routes:['b','a'],better:1,
    result:['断连了','三连拍'],short:'等绿圈',detail:[800,186,204],
  },
  {
    id:'clip-41',frame:97,tick:224,step:1,quiz:97,ask:92,first:0,hero:79,reveal:64,hold:56,
    question:['多住两个人','哪种省料？'],line:'公园挨着两家，省了 3 份料。',
    tips:['建公园','盖两栋房'],routes:['a','b'],better:0,
    result:['住 4 人，余 12 份','住 4 人，余 9 份'],short:'建公园',detail:[282,236,332],
  },
  {
    id:'clip-57',frame:78,tick:482,step:53,quiz:78,ask:96,first:0,hero:62,reveal:48,hold:63,
    question:['从竹里走海线','下一站是？'],line:'茶山寄茶山，还真绕了一圈。',
    tips:['去月湾','回茶山'],routes:['b','a'],better:1,
    result:['走错，掉一颗心','交接成功'],short:'回茶山',detail:[121,174,235],
  },
]
let cursor=0
for(const c of chapters){
  c.start=c.join=cursor
  c.play=c.start+c.ask
  c.answer=c.play+c.reveal-c.first
  c.stop=c.play+c.hero-c.first
  c.next=c.stop+1+c.hold
  c.seekLabel=(Math.ceil(c.frame*100/fps)/100).toFixed(2)
  c.href='/studio/highlights/?clip='+c.id
  c.startSeconds=c.start/fps
  c.endSeconds=c.next/fps
  c.seconds=(c.next-c.start)/fps
  c.sides=c.routes.map((route,i)=>({letter:'AB'[i],position:i?'bottom':'top',route,
    title:c.tips[i],result:c.result[i],answer:i===c.better}))
  cursor=c.next
}
export const outro=cursor,end=90,total=outro+end,duration=total/fps
export function locate(frame){
  if(!Number.isInteger(frame)||frame<0||frame>=total)throw Error('帧号超出范围')
  const i=chapters.findIndex(c=>frame<c.next)
  if(i<0)return {phase:'outro',elapsed:frame-outro,
    sources:chapters.map(c=>c.hero-59+Math.min(59,frame-outro))}
  const c=chapters[i],elapsed=frame-c.start
  if(frame<c.play)return {i,phase:'vote',elapsed,source:c.quiz}
  return {i,phase:frame>c.stop?'hold':'compare',elapsed:frame-c.play,
    source:Math.min(c.hero,c.first+frame-c.play),answered:frame>=c.answer}
}
