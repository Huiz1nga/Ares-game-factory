// 本地 SVG 插画。节点、货物、牌和船均由当前状态绘制，不承载暗中的判定。
function illustration(s){
  const colors={ink:'#123e45',sea:'#7fcdbf',gold:'#ffd154',paper:'#fff9e2',coral:'#f4694e',blue:'#2a7e8b'}
  const {ink,sea,gold,paper,coral,blue}=colors
  const rect=(x,y,w,h,fill,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
  const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'
  const line=(x,y,a,b,w,c,d='')=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" fill="none" stroke="'+c+'" stroke-linecap="round" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>'
  const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
  const group=(x,y,str,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+str+'</g>'
  const label=(x,y,str,n=24,c=ink)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+n+'" font-weight="800" fill="'+c+'">'+str+'</text>'
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const flower=(x,y)=>group(x,y,repeat(6,i=>circle(Math.cos(i*Math.PI/3)*17,Math.sin(i*Math.PI/3)*17,13,coral))+circle(0,0,12,gold)+circle(0,0,5,ink))
  const wood=(x,y)=>group(x,y,rect(-31,-18,54,40,'#975338',7)+rect(-28,-19,50,19,'#d18849',4)+circle(24,1,21,'#794730')+circle(24,1,16,'#f3bd6d')+circle(24,1,9,'#a7673d')+circle(24,1,6,'#efac5f'))
  const letter=(x,y,k=1)=>group(x,y,rect(-39,-25,78,50,paper,6)+path('M-39 -21 L0 10 L39 -21 L39 -25 L-39 -25Z','#ffbe63')+circle(0,6,8,coral),k)
  const flag=(x,y,red=true)=>line(x,y,x,y-35,4,ink)+path('M'+x+' '+(y-35)+'l29 10 -29 10Z',red?coral:paper)
  const sail=(x,y,size=1)=>group(x,y,path('M0 0h-29L0 -41Z',paper)+path('M6 0h23L6 -34Z',gold)+path('M-42 5h84l-12 15h-58Z',ink)+rect(-32,6,65,5,coral),size)
  const gull=(x,y,k=1)=>group(x,y,circle(0,10,38,paper)+circle(12,-18,30,paper)+path('M28 -21L59 -10L29 -5Z','#e99424')+circle(20,-24,4,ink)+rect(-14,-48,53,12,ink,7)+rect(-7,-62,37,19,blue,7)+circle(13,-53,6,gold)+path('M-20 -9Q10 11 35 -3L30 12Q7 20 -20 3Z',coral)+letter(0,24,.65)+path('M-32 -2Q-52 12 -16 34L-8 29Z','#d9e8cf'),k)
  const waves=repeat(34,i=>rect((i*119)%589,(i*43)%248,17+i%4*9,4,'#b0e4cf',2))
  const bg=rect(0,0,600,252,sea)+waves
  let v=bg
  switch(s.id){
    case 'store':{
      v+=rect(0,0,600,76,'#ffcc79')+circle(454,53,39,paper)+path('M0 29L50 49L109 27L206 76H0ZM600 33L525 48L504 76H600Z',blue)
      v+=rect(0,188,600,64,'#aa6948')+repeat(10,i=>rect(i*64-6,194,60,60,'#d9985c',4))
      v+=rect(12,17,200,43,ink,19)+label(112,47,'空位 '+(s.cap-s.bloom-s.wood)+' / '+s.cap,25,paper)
      v+=gull(72,138,1.16)
      for(let i=0;i<s.cap;i++){
        const x=211+127*i
        v+=rect(x-57,84,114,126,ink,10)+rect(x-51,90,102,114,i<s.wood+s.bloom?'#f7df96':'#438787',9)
        v+=i<s.wood?wood(x-6,139):i<s.wood+s.bloom?flower(x,142):label(x,152,'空',26,'#ade3ce')
        v+=rect(x-50,179,100,25,'#e9a85c',4)+rect(x-38,185,76,6,'#bc6a3c',3)
      }
      if(s.cap===2)v+=sail(522,114,1.2)
      v+=repeat(s.sent,i=>letter(510-i*55,219,.68))
      break
    }
    case 'map':{
      const xy=[[56,117],[197,45],[188,180],[374,45],[393,180],[540,117]]
      for(const [a,b] of edges)v+=line(...xy[a],...xy[b],6,ink,'8 11')
      for(const [i,[x,y]] of xy.entries()){
        const passed=has(s.seen,i),here=s.place===i
        if(here)v+=circle(x,y,43,coral)
        v+=circle(x,y,35,passed?ink:paper)+circle(x,y,30,passed?'#3c8880':gold)
        if(here)v+=sail(x,y+5,.69)
        else if(i===2)v+=path('M'+x+' '+(y-22)+' q-31 38 0 41 Q'+(x+30)+' '+(y+16)+' '+x+' '+(y-22),'#3ba2b7')
        else if(i===0||i===5)v+=flag(x-10,y+16)
        else if(passed)v+=label(x,y+11,'✓',34,paper)
        else v+=group(x,y,flower(0,0),.72)
        v+=rect(x-42,y+34,84,33,here?coral:paper,13)+label(x,y+59,ports[i],24,ink)
      }
      break
    }
    case 'queue':{
      const chip=(x,y,n)=>rect(x,y,70,43,[paper,gold,coral][n],7)+label(x+35,y+30,cards[n],23)
      v+=rect(15,13,570,102,ink,12)
      v+=label(69,51,'待抽',24,paper)+label(69,96,'回收',24,paper)
      for(const [i,q] of [s.draw,s.bin].entries()){
        if(!q.length)v+=label(154,50+i*45,'空',22,sea)
        v+=Array.from(q,(n,j)=>chip(119+j*81,22+i*45,n)).join('')
      }
      v+=gull(78,193,.89)
      for(let i=0;i<2;i++){
        const c=s.hand[i],x=150+216*i
        v+=rect(x,130,193,102,ink,10)+rect(x+5,135,183,92,[paper,gold,coral][c],7)
        v+=label(x+39,190,i?'右':'左',23)+label(x+120,193,cards[c],32)
      }
      break
    }
    case 'proof':{
      for(let i=0;i<6;i++){
        const x=i%3*197+8,y=7+Math.floor(i/3)*123,live=has(s.pool,i)
        let g=rect(0,0,189,115,live?paper:'#4d8d87',11)
        g+=sail(45,46,.76)+label(127,44,boats[i],26,live?ink:paper)
        const attrs=['旗','帆','铃','星']
        g+=attrs.map((ch,j)=>rect(11+43*j,68,38,37,has(flags[i],j)?gold:'#c6e1d2',6)+label(30+43*j,95,has(flags[i],j)?ch:'−',23)).join('')
        if(!live)g+=rect(0,0,189,115,'#27575aaa',11)+line(21,100,160,13,7,paper)
        v+=group(x,y,g)
      }
      break
    }
    case 'pay':{
      v+=rect(0,0,600,121,'#ffca86')+circle(93,56,39,paper)+path('M0 108L126 34L202 95L330 41L410 99L499 58L600 109V125H0Z',blue)
      v+=rect(0,188,600,64,'#1e686a')+gull(80,148,1.32)
      for(let i=0;i<2;i++){
        const x=174+207*i,hot=i<s.kilns,warm=!hot&&i<s.kilns+s.warm
        v+=rect(x+115,25,40,86,ink,4)+rect(x+108,20,54,14,ink,5)
        if(hot||warm)v+=circle(x+123,9,8,paper)+circle(x+98,4,11,paper)
        v+=rect(x,62,179,134,ink,56)+rect(x+6,68,167,121,hot?coral:warm?gold:'#609994',49)+rect(x+51,107,77,82,ink,22)
        if(hot)v+=group(x+90,139,path('M-8 -21Q-48 33 0 40Q53 33 10 -32L4 -1Z',gold))
        v+=label(x+90,233,hot?'每日 +2':warm?'明日预热':'空窑',24,paper)
      }
    }
  }
  return '<svg viewBox="0 0 600 252" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+v+'</svg>'
}
