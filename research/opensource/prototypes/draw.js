// 原创矢量零件和分层画面。所有坐标均在本地逻辑画布内。
function scene(s){
  const night=s.i===1, ink='#164751',gold='#ffd165',leaf='#27836d',foam='#fff8db',coral='#eb6944'
  const path=(d,c,w=0)=>'<path d="'+d+'" '+(w?'stroke="'+c+'" stroke-width="'+w+'" fill="none"':'fill="'+c+'"')+'/>'
  const oval=(x,y,r,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+c+'"/>'
  const box=(x,y,w,h,c,r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
  const at=(x,y,f,body,c='')=>'<g transform="translate('+x+' '+y+') scale('+f+')"><g class="'+c+'">'+body+'</g></g>'
  const arr=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('')
  const word=(x,y,txt,c,size=20)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-weight="800" font-size="'+size+'" fill="'+c+'">'+txt+'</text>'
  const sign=(x,y,t,bg=ink,c=foam)=>box(x-17,y-17,34,34,bg,12)+word(x,y+7,t,c,21)
  const tree=(x,y,f=1,light=false)=>at(x,y,f,oval(2,0,23,6,'#19585955')+box(-4,-41,8,42,'#92583c')+oval(0,-47,23,31,light?'#86ac43':leaf)+oval(-6,-54,17,22,light?'#c4db57':'#41aa77')+path('M-12 -62l5 -6m-9 16 3 -4','#d7eca1',3)+oval(11,-41,5,5,gold)+oval(-8,-34,4,4,coral))
  const house=(x,y,f=1)=>at(x,y,f,box(-38,-54,76,54,foam)+box(14,-43,24,43,'#e5b96c')+box(-10,-26,20,26,ink,7)+box(-29,-30,10,14,'#59b7bc')+path('M-48 -44L-23 -79H25L48 -44Z',coral)+path('M-48 -44L-23 -79L0 -44Z',foam)+path('M-48 -44H47',ink,4)+oval(-23,-56,5,5,leaf))
  const boat=(x,y,f=1)=>at(x,y,f,oval(0,0,57,7,'#13596d66')+box(-17,-43,40,29,foam,5)+box(-8,-37,20,12,ink)+path('M-5 -43V-72',ink,4)+path('M-4 -72L25 -65L-4 -56Z',gold)+path('M-53 -23H51L34 -2H-32Z',coral)+path('M-42 -12H39',foam,4)+oval(-27,-24,7,7,gold),'bob')
  const waves=(base,color)=>arr(23,j=>path('M'+(j*193%590-10)+' '+(base+j*43%(317-base))+'q8 4 19 -1t16 0',color,2))
  const pearl=(x,y,f=1)=>at(x,y,f,path('M-23 0Q0 36 23 0Z',coral)+oval(0,-3,14,14,'#ffa8a5')+oval(-3,-6,11,11,foam)+oval(-5,-9,5,5,'#fff'))
  const sky='<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#85d4df"/><stop offset="1" stop-color="#fff0bd"/></linearGradient><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#41babc"/><stop offset="1" stop-color="#155371"/></linearGradient></defs>'+box(0,0,600,320,'url(#sky)')+oval(462,63,37,37,foam)
    +arr(4,j=>at(55+j*169,34+j%3*17,.7+j%2*.35,oval(0,0,28,12,'#ffffffba')+oval(28,3,29,9,'#ffffffbf')+oval(8,-9,18,16,'#ffffffcd')))
    +path('M0 83L57 65L138 117L227 72L302 108L377 78L448 120L570 74L600 87V175H0Z','#68aeb0')
    +path('M0 118Q72 94 147 133T302 120T461 132L600 98V180H0Z','#368383')
    +path('M286 42q9 -3 12 7q4 -10 14 -10m24 16q7 -1 10 5q4 -8 11 -7',ink,3)
  let draw=sky+box(0,145,600,175,'url(#sea)',0)+waves(153,'#c7f4d9aa')
  if(s.i===0){
    draw+=path('M0 118Q160 100 300 130T600 92V200L0 201Z','#69983c')
    draw+=house(55,137,.75)+tree(104,160,.8)+house(539,137,.85)+tree(474,143,.8)+tree(583,126,.7)
    draw+=arr(5,j=>at(68+j*116,0,1,
      box(-50,136,100,67,'#92603e',12)+box(-50,131,100,57,s.roads[j]===0?'#dcb769':'#aacf5a',12)
      +arr(3,f=>path('M-40 '+(152+f*11)+'h78',s.roads[j]===0?'#be884a':'#76ae57',5))
      +(s.roads[j]===0?path('M-28 156l9 8 -9 8m36 -7l7 -13 12 7','#98623e',3):tree(0,169,.62,true))))
    draw+=path('M0 266Q130 250 260 268T600 244V320H0Z','#eec47a')+path('M0 278Q150 256 320 281T600 256V320H0Z','#a5c95a')
    draw+=arr(5,j=>at(68+j*116,0,1,
      s.roads[j]===1?box(-32,186,64,88,ink)+arr(6,k=>box(-30,187+14*k,60,12,'#edac5c'))+path('M-30 183v83m60 -83v83',foam,5)+sign(0,231,'桥')
      :s.roads[j]===0?path('M-30 185L-43 275H43L30 185Z','#ac7949')+path('M-29 185L-38 266H38L29 185Z','#e7b064')+sign(0,231,'堤')
      :j===s.roads.length?box(-35,190,70,81,'#ffffff38',13)+'<rect x="-35" y="190" width="70" height="81" rx="13" fill="none" stroke="#fff7bf" stroke-width="4" stroke-dasharray="8 7"/>'+sign(0,231,j+1,gold,ink)
      :sign(0,231,j+1,'#116474',foam)))
    draw+=arr(15,k=>oval(19+k*44,298+8*Math.sin(k),6,3,'#83af50'))
  }
  if(night){
    draw=sky+box(0,97,600,223,'url(#sea)',0)+waves(115,'#8addc566')+boat(300,100,.88)
    draw+=path('M0 288L61 251L103 277L216 256L257 296L345 282L411 300L548 242L600 269V320H0Z','#154555')
    draw+=arr(10,j=>path('M'+(j%2?j*11:595-j*12)+' 310q-30 -51 1 -'+(49+j*7),j%3?'#21856f':'#39a795',9))
    draw+=path('M300 109V257','#8cdbd6',3)
    for(const [j,t] of ['港','浅','深'].entries())draw+=sign(55,73+j*89,t)
    for(const j of [1,2])if(!s.got.includes(j))draw+=pearl(201,85+j*89,1)
    if(!s.got.includes(3))draw+=pearl(425,251,1.7)
    draw+=arr(11,j=>oval(125+j*35,110+j*47%139,3+j%3,3+j%3,'#f1fff670'))
    const y=86+86*s.d
    draw+=at(300,y,1,box(-21,-31,38,17,coral)+path('M-20 0L-50 -23V18Z',coral)+box(-35,-23,77,46,gold,23)+oval(15,0,17,17,ink)+oval(15,0,12,12,'#8cdadf')+oval(19,-5,4,4,foam)+arr(s.mass,j=>box(-24+j*15,23,13,16,coral)))
  }
  if(s.i===2){
    const dye=s.blue?'#147cbe':'#dc5940'
    draw+=tree(39,177,1.25)+tree(559,161,1.2,true)+house(485,165,.75)
    draw+=path('M0 225L600 202V320H0Z','#ab6c41')+arr(7,j=>path('M0 '+(229+j*16)+'l600 -22','#e4a85d',13))
    draw+=box(117,92,337,143,foam)+box(388,37,35,58,coral)+box(383,34,45,14,ink)+path('M84 106L154 43H407L471 106Z','#17676c')
    draw+=arr(7,j=>path('M'+(159+j*39)+' 54l-24 42','#33827f',9))+box(174,102,198,27,ink)
    draw+=arr(5,j=>box(185+j*36,125,33,42+Math.sin(j*2)*9,dye,5))
    draw+=box(168,183,225,84,'#754f3e',12)+arr(8,j=>box(172+j*27,185,24,79,'#ce8248'))+oval(281,184,112,21,ink)+oval(281,185,104,16,dye)+oval(251,181,37,4,foam)
    draw+=arr(s.hot?6:2,j=>oval(202+j*34,166-j%3*10,5+j%3,5+j%3,foam))
    draw+=arr(s.raw,j=>at(56+(j%3)*37,260-32*Math.floor(j/3),1,box(-19,-30,36,30,leaf)+path('M-12 -26L10 -5M12 -26L-10 -5',gold,4)))
    draw+=at(482,229,1,box(-52,-55,104,87,ink,10)+word(0,-23,s.blue?'蓝染':'红染',foam,22)+word(0,12,price(s)+' 币',gold,27))
    draw+=box(181,219,199,30,ink,13)+word(280,242,s.hot?'过热':s.half?'半批':'待开工',foam,21)
  }
  if(s.i===3){
    draw+=house(83,166,.9)+tree(32,170,.8)+tree(505,164,1.25)+tree(553,169,.86,true)+boat(94,246,.72)
    draw+=arr(9,p=>{const r=Math.floor(p/3),x=300+(p%3-r)*74,y=106+(p%3+r)*42
      return at(x,y,1,path('M-72 0L0 41L72 0V13L0 55L-72 13Z','#865434')+path('M-72 0L0 -40L72 0L0 40Z',s.trees[p]?'#9dc951':'#dca566')+path('M-38 3L-5 23M-14 -7L22 14M-1 -22L36 -2','#f4d785',4)+(s.trees[p]===2?tree(0,9,.94):s.trees[p]?tree(0,7,.47,true):''))})
  }
  if(s.i===4){
    const {wet}=water(s)
    draw+=house(63,154,.97)+tree(119,164,.88,true)+boat(511,229,.78)
    draw+=arr(25,p=>at(300+(p%5-2)*54,46+55*Math.floor(p/5),1,box(-26,-23,52,54,'#11586e',8)+box(-26,-26,52,50,wet.includes(p)?'#5dd5db':'#e7bf73',8)
      +(rocks.includes(p)||s.gates.includes(p)?path('M-24 12L-17 -17L-5 -24L12 -18L23 9L12 20H-13Z',rocks.includes(p)?'#61777a':'#9f4e39')+path('M-15 -16L-5 -22L11 -16L2 -8Z',foam):wet.includes(p)?path('M-15 1q5 6 12 0t15 0',foam,3):'')
      +(gates.includes(p)?sign(0,-2,['北','内','外'][gates.indexOf(p)],s.gates.includes(p)?coral:gold,ink):p===12?sign(0,-3,'泉'):'')
    ))
  }
  return '<svg aria-hidden="true" viewBox="0 0 600 320" stroke-linejoin="round" stroke-linecap="round">'+draw+'</svg>'
}
