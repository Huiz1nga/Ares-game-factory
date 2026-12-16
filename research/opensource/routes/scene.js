// 纯矢量画面，由同一份局内状态驱动图与文字。
function draw(s){
 const ink='#192f45',sand='#ffefc9',melon='#fa7446',sea='#43babc',gold='#ffca53',leaf='#238471'
 const path=(v,c,b=0)=>'<path d="'+v+'" '+(b?'fill="none" stroke="'+c+'" stroke-width="'+b+'"':'fill="'+c+'"')+'/>'
 const circle=(x,y,a,b,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'"/>'
 const box=(x,y,w,h,c,r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>'
 const at=(x,y,z,stuff)=>'<g transform="translate('+x+' '+y+') scale('+z+')">'+stuff+'</g>'
 const each=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const night=s.i===1&&s.phase>=2
 const cloud=(x,y)=>at(x,y,1,circle(5,-9,22,17,'#ffffffa1')+circle(-15,0,28,11,'#ffffffba')+circle(25,0,25,10,'#ffffffbd'))
 const tree=(x,y,z=1)=>at(x,y,z,box(-4,-40,8,42,'#875233')+circle(0,-52,24,38,leaf)+circle(-6,-60,18,25,'#84bb4e')+circle(10,-43,6,6,gold))
 const cottage=(x,y,z=1)=>at(x,y,z,box(-39,-55,78,56,sand)+box(-16,-37,25,37,ink,9)+box(18,-35,15,16,gold)+path('M-49 -52L-20 -89H20L49 -52Z',melon)+path('M-49 -52L-20 -89L6 -52Z',sand)+circle(-20,-64,7,7,ink))
 const crate=(x,y,z)=>at(x,y,z,box(-19,-33,38,34,'#a3562d')+box(-17,-31,34,28,gold)+path('M-13 -28L13 -5M-13 -5L13 -28','#bc7536',5))
 const cat=(x,y,z,c)=>at(x,y,z,box(-21,-40,42,41,c,15)+circle(-14,0,11,5,ink)+circle(14,0,11,5,ink)+path('M-31 -54L-26 -94L-5 -76H9L28 -94L32 -55Z',c)+circle(0,-54,32,26,c)+circle(0,-47,25,17,sand)+circle(-12,-57,3,4,ink)+circle(12,-57,3,4,ink)+path('M-5 -51L5 -51L0 -46Z',ink)+path('M-7 -43Q-3 -40 0 -44Q4 -40 8 -43',ink,2)+box(-23,-33,46,9,ink)+circle(0,-27,6,6,gold))
 const label=(x,y,str,w=95)=>at(x,y,1,box(-w/2,-18,w,36,ink,15)+'<text x="0" y="7" fill="'+sand+'" text-anchor="middle" font-size="21" font-weight="700">'+str+'</text>')
 const sky=night?'#213565':s.i===2?'#f5b182':'#8bd7ec'
 let v=box(0,0,600,266,sky)+circle(462,45,33,33,'#fff6cf')
 v+=night?circle(473,35,27,27,sky)+each(32,j=>circle(15+(j*77)%581,12+j*41%96,2,2,sand)):cloud(80,40)+cloud(297,48)+cloud(566,62)
 v+=path('M0 120L65 66 165 126 231 75 298 112 382 65 473 122 553 71 600 101V200H0Z',night?'#394f7b':'#57a6aa')+path('M0 120Q85 81 200 135T377 123T600 111V195H0Z',night?'#143c57':'#257e81')
 if(s.i===0){
  v+=box(0,135,600,133,sea)+each(26,j=>path('M'+(j*143%586)+' '+(138+47*j%127)+'q9 5 16 0t16 0','#9ee4e3',3))
  v+=each(2,j=>at(j?525:70,164,1,box(-101,-32,202,51,'#975035',20)+box(-100,-45,200,48,'#9ec353',18)+tree(j?58:-44,-27,.93)+cottage(j?-13:26,-26,.86)))
  if(s.road)v+=box(143,128,313,17,ink)+each(16,j=>box(143+j*20,123,17,18,gold))+each(4,j=>box(146+j*100,115,10,51,ink))
  else v+=path('M146 126L202 179M455 129L416 176',sand,4)
  v+='<path d="M141 171Q292 292 455 169" fill="none" stroke="#effcef" stroke-width="4" stroke-dasharray="11 12"/>'
  const x=s.phase===3&&s.total?414:s.phase===3?285:189
  v+=at(x,219,1,circle(0,9,91,7,'#267e8e')+path('M-87 -21H87L65 6H-59Z',ink)+path('M-85 -22H85L74 -8H-74Z',melon)+cat(-51,-20,.68,gold)+each(s.cap,j=>at(-4+34*j,-20,1,j<s.load?crate(0,0,.82):box(-15,-27,29,27,'#fff5d982'))))
  v+=label(301,100,s.road?'便桥 2 格':'桥已拆',133)+label(300,245,'沿岸 4 格',125)
 }else if(s.i===1){
  v+=box(0,197,600,69,'#c28150')+each(5,j=>box(0,200+j*15,600,3,'#edb96e'))
  v+=tree(35,199,1.23)+tree(562,196)+box(95,75,410,133,'#764535')+box(104,78,392,114,night?'#f4ab59':'#fff4d3')
  v+=box(76,46,448,35,ink)+each(11,j=>box(78+40.5*j,49,41,42,j%2?sand:melon,10))
  v+=cat(168,186,.97,gold)+box(70,174,460,52,'#a05135',7)+box(65,167,470,14,'#f3c47e',7)
  for(let j=0;j<3;j++){
   const x=270+j*79
   const bottle=box(-17,-35,34,41,sand,7)+box(-11,-48,22,20,sand)+box(-12,-51,24,9,leaf)+box(-16,-25,32,15,sea)
   const bowl=path('M-31 -17H31Q21 25 -21 4Z',ink)+circle(0,-17,30,8,gold)+path('M-8 -32q5 -9 2 -15m15 11q6 -6 1 -13',sand,4)
   let item=j===0&&s.cold?box(-25,-43,50,48,'#7fdbe9',8)+path('M-15 -19H15M0 -34V-5M-11 -31L11 -9M11 -31L-11 -9',sand,3):j-Number(s.cold)<s.milk?bottle:j-Number(s.cold)<s.bought-s.loss?bowl:j-Number(s.cold)<s.bought?path('M-12 -32L12 -6M-12 -6L12 -32',melon,7):''
   v+=at(x,158,1,box(-33,-57,66,67,'#1a263f25',8)+item)
  }
  v+=label(300,213,night?'入夜出餐':'白天采购',156)
 }else{
  v+=box(0,167,600,100,'#70c2c0')+path('M60 150L489 161M100 203L464 189',ink,3)
  v+=each(3,j=>at([82,287,515][j],[195,206,177][j],1,box(-67,0,134,60,'#9e573c',8)+box(-72,-9,144,18,ink,6)+each(4,k=>box(-57+k*30,18,20,24,'#fec573'))))
  v+=cottage(520,149,1.02)+box(449,69,9,97,ink)+path('M458 70L496 84L458 101Z',melon)
  v+=crate(317,192,.86)+crate(276,192,.86)+cat(s.phase<2?76:s.t>s.bell?360:459,s.phase<2?186:168,.79,gold)
  if(s.called)v+=cat(s.phase<2?261:554,s.phase<2?198:167,.73,'#8cdacc')
  v+=label(500,35,'第 '+s.bell+' 拍关门',147)+label(106,69,s.called?'已联络':'始发台',117)
  v+=each(4,j=>circle(211+j*44,90,14,14,j<s.t?gold:ink)+circle(211+j*44,90,6,6,sand))
 }
 return '<svg viewBox="0 0 600 266" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+v+'</svg>'
}
