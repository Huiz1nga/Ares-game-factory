// 索引专用线稿和海湾插图，不依赖实验页的画布或图像。
const symbols={
 span:'M4 25V13M28 25V13M2 13H30M7 24Q16 6 25 24M9 8V5M23 8V5M9 6H23',
 dive:'M6 13h20a5 5 0 0 1 0 10H9a5 5 0 0 1 0-10M12 13V8h7V5h4M18 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M11 18h1',
 press:'M6 26V8h20v18zM6 13h20M11 8V4m10 4V4M11 19h10m-10 3h6',
 woods:'M16 4 7 15h4L4 23h24l-7-8h4zM16 23v5',
 pool:'M4 9h8l4 7 4-7h8v15H4zM7 19q3-3 6 0t6 0t6 0',
 store:'M4 13 16 5l12 8v14H4zM10 27V15h12v12M10 19h12m-12 4h12',
 map:'M4 8l8-4 8 4 8-4v20l-8 4-8-4-8 4zM12 4v20m8-16v20',
 queue:'M11 5h16v18H11zM5 11v17h16M16 11h6m-6 5h4',
 proof:'M21 13a8 8 0 1 0-16 0 8 8 0 1 0 16 0M19 19l9 9m-19-15 3 3 5-6',
 pay:'M16 4q-1 7-7 10a8 8 0 1 0 14 1l-1-5-3 3zM16 18q-6 6 0 9q6-3 0-9',
 tide:'M5 17Q15 4 23 15l5-5v13l-5-5Q15 29 5 17zM11 16h1M17 8V4',
 tea:'M5 13h18v5a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8zM23 14q10 0 1 7M10 9q3-2 0-5m6 5q3-2 0-5',
 leap:'M3 24h8v4H3zM22 19h7v9h-7zM6 19Q13 2 24 11M18 13l7-1-2-7',
 route:'M15 4 11 12 3 14l6 5-1 9 8-4 8 4-1-9 6-5-9-2z',
 snow:'M16 3v26M5 9l22 14M5 23 27 9M12 6l4 3 4-3M12 26l4-3 4 3',
 beat:'M12 22V9l14-4v14M12 14l14-4M12 22a4 4 0 1 0-8 0 4 4 0 1 0 8 0M26 19a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 harbor:'M16 13V4l9 9zM11 8 5 15h6zM4 19h24l-5 6H9z',
 box:'M4 10 16 4l12 6v12l-12 6-12-6zM4 10l12 6 12-6M16 16v12M10 7l12 6v5',
 ledger:'M8 4h13l5 5v18H8zM20 4v7h6M12 18l3 3 7-7',
 sustain:'M4 14h24v5H4zM8 7v2m16-2v2M8 24v2m16-2v2',
 courier:'M5 7h22v16H14l-6 5v-5H5zM10 13h12M10 17h7',
 path:'M4 25h20a5 5 0 0 0 0-10H9a5 5 0 0 1 0-10h11M19 2l5 3-5 4',
 platform:'M4 25h24M7 19v-7h18v7zM12 12V5h8v7M9 19v6m14-6v6',
 freight:'M3 8h16v13H3zM19 12h5l5 6v3H19M12 23a3 3 0 1 0-6 0 3 3 0 1 0 6 0M26 23a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 spin:'M6 17a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 9q-1 10 12 12M9 24q5-10 15-12',
 meeting:'M5 8h22v19H5zM5 14h22M11 4v7m10-7v7M11 20l3 3 6-6',
 drift:'M6 26Q6 7 21 7H27M15 26q0-11 10-10h2M10 24l1-4m4-5 3-2m5-2h3',
 release:'M4 15h4l3-8 4 19 4-18 3 12 2-5h4'
}
const palettes=[['#ffd48a','#774216'],['#a9ebd8','#105951'],['#fcc0aa','#863838'],['#bed6ff','#224778'],['#d8ccfc','#54418b']]
function icon(c){
 const [bg,fg]=palettes[c.g]
 return '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="0" y="0" width="48" height="48" rx="14" fill="'+bg+'"/><path transform="translate(8 8)" fill="none" d="'+symbols[c.id]+'" stroke-width="2.4" stroke="'+fg+'" stroke-linejoin="round" stroke-linecap="round"/></svg>'
}
function poster(c,pick){
 const warm='#fff5d8',ink='#1a263f',orange='#f66b40',mint='#7ffff0',gold='#ffbd39',teal='#176354'
 const shape=(d,color,stroke=0)=>'<path d="'+d+'" '+(stroke?'fill="none" stroke="'+color+'" stroke-width="'+stroke+'"':'fill="'+color+'"')+'/>'
 const oval=(x,y,w,h,f)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+f+'"/>'
 const rect=(x,y,w,h,f,r=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'" rx="'+r+'"/>'
 const at=(x,y,s,v)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+v+'</g>'
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const dark=document.documentElement.dataset.theme==='dark'
 const night=dark||['beat','sustain','release','route'].includes(c.id)
 const sky=night?'#304777':['#87d9de','#8ad4cc','#f9cf95','#a7d9ee','#c8c4f1'][c.g]
 const sea=night?'#175678':'#36abae',wave=night?'#386e9c':'#66d4d0'
 const tree=(x,y,f)=>at(x,y,f,rect(-3,-28,7,30,'#984e34')+oval(0,-34,16,23,teal)+oval(-4,-39,12,17,'#44955e')+oval(5,-36,4,4,gold))
 const home=(x,y,f)=>at(x,y,f,rect(-25,-31,50,33,warm)+rect(-11,-23,14,25,ink)+rect(10,-25,10,12,'#4bb8c3')+shape('M-33 -30L-13 -58H13L33 -30Z',orange)+shape('M-33 -30L-13 -58L4 -30Z',warm)+oval(-13,-39,4,4,teal))
 const boat=(x,y,f)=>at(x,y,f,oval(0,4,48,6,'#17576a')+shape('M-45 -21H45L29 0H-23Z',orange)+rect(-21,-42,41,24,warm)+rect(-16,-37,19,12,ink)+shape('M-4 -43v-25',ink,3)+shape('M-3 -67l28 7-28 8Z',gold)+shape('M-31 -11h65',warm,4))
 const island=(x,y,f)=>at(x,y,f,oval(0,6,86,9,'#1b6077')+rect(-75,-23,150,28,'#bb7247',13)+oval(0,-16,76,15,'#bdd85f')+tree(-44,-20,.9)+home(1,-21,.88)+tree(44,-24,1.15))
 const star=(x,y,f)=>at(x,y,f,shape('M0 -18L6 -6L19 -4L10 5L12 19L0 12L-12 19L-10 5L-19 -4L-6 -6Z',gold))
 let body=rect(0,0,600,180,sky)
 body+=oval(480,43,29,29,warm)
 body+=night?oval(490,34,23,23,sky)+repeat(24,j=>oval(23+97*j%560,13+29*j%62,1.6,1.6,'#ffffffcc')):
 repeat(3,j=>at(160+198*j,49-13*(j%2),.8,oval(0,0,43,9,'#fffcf1c9')+oval(-13,-4,17,15,'#fffcf1d9')+oval(11,-6,13,10,'#fffcf1c9')))
 body+=shape('M0 66L61 38L146 87L199 58L254 89L339 38L443 81L554 53L600 77V145H0Z',night?'#334a6b':'#61acb1')
 body+=shape('M0 82Q71 52 183 96T366 73Q420 55 600 98V124H0Z',night?'#224066':'#348783')
 body+=rect(0,101,600,79,sea)+repeat(28,j=>shape('M'+(j*137%597-6)+' '+(109+j*59%70)+'q11 -4 23 0t17 0',wave,3))
 const light=pick===null?gold:pick?mint:'#ffb199'
 if(c.id==='span'||c.id==='leap'||c.id==='path'){
  body+=island(107,139,1.28)+island(490,123,1.45)
  if(c.id==='leap'){
   body+=shape('M193 111Q259 -13 395 82','#fff5d8',3)+star(306,30,1)+oval(pick===1?315:254,pick===1?43:62,15,15,orange)
  }else{
   body+=shape('M192 112L403 91',ink,16)+shape('M192 110L403 89',pick===0?'#d38754':gold,10)
   body+=repeat(4,i=>at(209+i*55,100-i*5,1,rect(-4,0,8,45,ink)+rect(-5,-2,10,9,warm)))
   body+=pick===0?shape('M203 116L386 99L389 137L207 149Z','#b47748'):boat(299,163,.71)
  }
 }else if(['beat','sustain','release'].includes(c.id)){
  body+=repeat(3,j=>rect(0,70+j*32,600,6,'#79b7d8',3))+repeat(9,j=>at(34+j*67,73+j%3*32,1,oval(0,0,14,11,light)+rect(9,-33,5,32,light)))
  body+=rect(pick===1?376:275,20,5,140,warm)
 }else if(['tide','dive'].includes(c.id)){
  body+=boat(105,117,.91)+shape('M138 97Q262 -9 341 115',ink,3)+repeat(8,j=>oval(383+j*22,133-29*Math.sin(j),4+j%3,4+j%3,mint))
  body+=at(pick===1?335:315,132,1,shape('M-32 0L-60 -24V24Z',gold)+oval(0,0,38,21,orange)+oval(18,-4,7,7,warm)+oval(20,-4,4,4,ink))
  body+=island(546,115,.8)
 }else if(c.id==='pool'){
  body+=island(87,129,.81)+boat(498,143,.84)
  body+=repeat(25,j=>{
   const x=j%5,y=Math.floor(j/5),rock=[6,8,11,17,18].includes(j),gate=[7,13,14].includes(j)
   const block=j===7||j===13&&pick===0||j===14&&pick===1
   const sign=j===7?'北':j===13?'内':j===14?'外':j===12?'泉':''
   const wet=j===12||j===13&&pick!==0||pick===null
   return at(292+(x-2)*46,91+(y-2)*33,1,rect(-22,-15,44,34,ink,6)+rect(-22,-16,44,31,rock?'#5a7980':block?orange:gate?gold:wet?'#4bcdd3':'#f8d689',6)
    +(rock?shape('M-14 3L-6 -7L3 -7L13 6H-12Z','#92a8a3'):'')
    +(sign?'<text x="0" y="7" font-weight="bold" font-size="19" text-anchor="middle" fill="'+ink+'">'+sign+'</text>':''))
  })
 }else if(['woods','map'].includes(c.id)){
  body+=island(81,123,.84)+boat(495,140,.86)
  body+=repeat(9,j=>{
   const a=j%3,b=Math.floor(j/3)
   return at(288+(a-b)*55,52+(a+b)*25,1,shape('M-53 0L0 23L53 0V9L0 34L-53 9Z','#9e6036')+shape('M-53 0L0 23L53 0L0 -24Z',j%2?'#9fc954':light)+
    (c.id==='woods'?j%2&&!(pick===0&&j<4)?tree(0,4,.82):'':j===4?star(0,-7,.79):j===6||j===2?home(0,2,.55):''))
  })
 }else if(['spin','drift','snow','freight','platform'].includes(c.id)){
  body+=island(82,119,.9)+island(528,114,.92)+shape('M0 157Q139 161 273 122T600 152',ink,42)+shape('M0 157Q139 161 273 122T600 152',warm,3)
  body+=at(pick===1?363:245,pick===1?112:126,1,c.id==='spin'?oval(0,-20,26,26,gold)+shape('M-26 -20H26M0 -45Q20 -24 0 5',ink,4):rect(-49,-29,100,31,orange,9)+rect(-27,-53,50,29,gold,7)+rect(-15,-46,31,15,ink)+oval(-27,2,12,12,ink)+oval(25,2,12,12,ink)+oval(-27,2,5,5,warm)+oval(25,2,5,5,warm))
 }else if(['harbor','route','ledger','proof','courier','meeting'].includes(c.id)){
  body+=island(113,111,1.05)+island(500,117,1.17)+boat(pick===1?331:271,146,1.06)+boat(403,165,.68)
 }else{
  body+=island(132,128,1.08)+island(475,132,1.22)+boat(69,164,.62)
  body+=rect(209,61,180,91,warm,6)+shape('M187 75L218 29H378L410 75Z',orange)+repeat(7,i=>rect(201+28*i,65,27,20,i%2?warm:orange,7))+rect(228,93,143,46,ink)+repeat(pick===1?4:3,j=>rect(237+j*32,102,23,28,j%2?gold:mint,5))
 }
 return '<svg viewBox="0 0 600 180" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>'
}
