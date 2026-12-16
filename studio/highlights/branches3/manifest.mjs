// 路径相对于本模块。每对同一接手帧、同一播放时长，两张海报也来自同一片内时刻。
function pair(id,prompt,at,ao,bt,bo){
  function side(letter,title,outcome){
    const path='./reels/'+id+'-'+letter
    return {title,outcome,video:path+'.mp4',poster:path+'.jpg'}
  }
  return {id,prompt,a:side('a',at,ao),b:side('b',bt,bo)}
}

export const stories=[
  pair('clip-54','双果单再调一艘艇，会更快吗？',
    '留一艘造纸','礼盒送到了，还攒下一张纸。','两艘一起装','冷箱只容一艘，第二单堵住了。'),
  pair('clip-57','到了竹里，海线下一站是哪儿？',
    '绕回茶山','包裹绕了一圈，真送回起点了。','再去月湾','那是山线，走岔了掉一颗心。'),
]
