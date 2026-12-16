// 帧号从零起。end 不包含在内。hold 后的重复帧均有显式定格提示。
export const title='只换一个参考，能差多远？'
export const author='造场出品'
export const fps=30, width=1080, height=1920, posterFrame=40
export const panes=[{x:60,y:310,w:960,h:540},{x:60,y:978,w:960,h:540}]
export const chapters=[
  {id:'taste-05',start:0,end:240,role:'画面',labels:['霓虹城','雪山'],unit:'灯',
   spans:[[0,200,0,1],[200,240,199,0]],
   cues:[[0,title,'同一串按键，谁先点灯？'],[78,'雪地里会慢点吗？','盯住前面那盏金灯'],[183,'居然同时亮了！','第 6.1 秒，两边一起点亮']],
   outcomes:['6.1 秒点灯','6.1 秒点灯']},
  {id:'taste-09',start:240,end:450,role:'手感',labels:['转身干脆','惯性更大'],unit:'分',
   spans:[[0,53,0,1],[53,98,52,0],[98,166,53,1],[166,210,120,0]],
   cues:[[0,'再闪一次，谁冲得出去？','游戏同速，同时按闪避'],[53,'B 想冲，没冲成','按下那刻，B 还差 0.24 秒'],[98,'左边的加速，谁能吃到？','盯住青色箭头'],[166,'B 就差那么几步','A 吃到了，比分变成 2 比 1']],
   outcomes:['掉头，第二次闪避成功，2 分','续滑，第二次闪避尚未恢复，1 分']},
  {id:'taste-08',start:450,end:630,role:'手感',labels:['灵敏快飞','舒缓滑行'],unit:'圈',
   spans:[[0,121,0,1],[121,180,120,0]],
   cues:[[0,'同样飞四秒，差几圈？','这次手感连节奏一起换了'],[86,'哎，B 飞偏了！','A 过了，B 漏了'],[121,'同一串按键，差俩圈！','慢的那架，得换个按法了']],
   outcomes:['4 秒穿过两圈','4 秒漏掉第一圈，未得分']}
].map(c=>({...c,startSec:c.start/fps,endSec:c.end/fps,theatre:'/studio/highlights/tasting/#'+c.id,
  links:['a','b'].map(s=>'/studio/forge/?sample=t'+c.id.slice(-2)+s)}))
export const outro={start:630,end:708,startSec:21,endSec:23.6,id:'taste-08',lane:'b',
  source:86,heading:'换你飞 B，能穿过去吗？',lines:['发现页 · 对照放映室','08 飞行节奏','B  舒缓滑行','用这版创作'],href:chapters[2].links[1]}
export const frames=outro.end,duration=frames/fps
export function at(frame){
  if(!Number.isInteger(frame)||frame<0||frame>=frames)throw Error('越界帧')
  if(frame>=outro.start)return {outro:true,local:frame-outro.start}
  const chapter=chapters.find(c=>c.start<=frame&&frame<c.end),local=frame-chapter.start
  const [from,,offset,stride]=chapter.spans.find(([a,b])=>a<=local&&local<b)
  const [,heading,note]=chapter.cues.filter(([start])=>local>=start).at(-1)
  return {chapter,local,source:offset+stride*(local-from),still:!stride,heading,note}
}
