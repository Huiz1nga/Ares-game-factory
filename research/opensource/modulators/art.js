// 原创横幅插画。逻辑已先结算，重画和动画帧率不影响结果。
function paint(canvas,id,x,choice,r,t) {
  const c=canvas.getContext('2d')
  c.setTransform(2,0,0,2,0,0)
  const ink='#16314a', paper='#fff5d4', red='#ff573c', sun='#ffd449', mint='#91edbd'
  const sat=v=>Math.min(1,Math.max(0,v)), ease=v=>1-(1-sat(v))**2
  const mix=(a,b,k)=>a+(b-a)*k
  function box(a,b,w,h,color,rad=0){
    c.fillStyle=color;c.beginPath()
    if(rad && c.roundRect)c.roundRect(a,b,w,h,rad)
    else c.rect(a,b,w,h)
    c.fill()
  }
  function sky(a,b){
    const g=c.createLinearGradient(0,0,0,190)
    g.addColorStop(0,a);g.addColorStop(1,b);box(0,0,760,190,g)
  }
  function disk(a,b,q,color,w=q){c.fillStyle=color;c.beginPath();c.ellipse(a,b,q,w,0,0,Math.PI*2);c.fill()}
  function path(points,color,l=0){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    if(l){c.lineWidth=l;c.lineJoin=c.lineCap='round';c.strokeStyle=color;c.stroke()}
    else {c.fillStyle=color;c.closePath();c.fill()}
  }
  function ring(a,b,q,color,l=4){c.beginPath();c.arc(a,b,q,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=l;c.stroke()}
  function star(a,b,q,color=sun,n=5){
    const points=[]
    for(let i=0;i<2*n;i++){
      const angle=i*Math.PI/n-Math.PI/2,rad=i%2?q*.48:q
      points.push(a+rad*Math.cos(angle),b+rad*Math.sin(angle))
    }
    path(points,color)
  }
  function clouds(a,b,len){
    disk(a,b,len,'#fffbe0bb',len*.19)
    for(let i=-1;i<=1;i++)disk(a+i*len*.36,b-len*.07,len*(.36-.06*Math.abs(i)),'#fffbe0bb',len*(.37-.13*Math.abs(i)))
  }
  function rays(a,b,color){
    for(let i=0;i<9;i++){
      const dx=Math.cos(i*.698),dy=Math.sin(i*.698)
      path([a+dx*26,b+dy*26,a+dx*38,b+dy*38],color,4)
    }
  }
  function runner(a,b,tilt=0){
    c.save();c.translate(a,b);c.rotate(tilt)
    path([-16,-18,-43,-28,-30,-14,-49,-7,-15,-5],red)
    path([-10,4,-16,14,-23,14,8,4,14,15,20,15],ink,6)
    box(-20,-21,40,30,ink,13);box(-16,-21,32,24,sun,11)
    box(-22,-36,44,32,ink,15);box(-19,-36,38,28,paper,15)
    box(-9,-30,28,15,ink,9);disk(9,-24,3,mint)
    box(-20,-10,39,6,red,3);c.restore()
  }
  function hills(snow) {
    sky(snow?'#6dbade':'#50c9bf',snow?'#ffe4bf':'#f9e598')
    disk(547,45,37,paper)
    clouds(139,39,70);clouds(639,53,81);clouds(391,30,36)
    for(let n=0;n<8;n++){
      const a=n*117-25,b=19+(n*43%68)
      path([a-147,145,a,b,a+149,145],snow?'#5488ae':'#378c84')
      path([a-147,145,a,b,a-12,74,a+17,92,a-13,144],snow?'#97c8d8':'#8bc786')
      path([a-33,b+29,a,b,a+28,b+24,a+5,b+17,a-8,b+27,a-13,b+18],paper)
    }
    for(let n=0;n<28;n++){
      const a=n*31-40,b=75+(n*19%37)
      path([a-19,136,a,b,a+18,136],snow?'#265484':'#216353')
      path([a-15,108,a,b-16,a+15,108],snow?'#377498':'#28765c')
    }
  }
  if(id==='tide'){
    sky('#ff9a66','#ffe89d');disk(546,72,52,paper)
    clouds(297,32,76);clouds(690,50,51)
    for(let i=0;i<3;i++)path([373+i*31,51-i*8,382+i*31,56-i*8,391+i*31,51-i*8],ink,3)
    path([0,55,45,62,114,91,209,96,242,109,0,109], '#ac6760')
    path([760,44,693,54,642,81,588,93,525,105,760,106],'#9b5c64')
    box(676,30,15,38,paper);box(672,26,23,8,red);path([670,26,684,11,699,26],ink)
    box(0,100,760,90,'#3389a0')
    for(let i=0;i<9;i++)box(503+i%3*13,102+i*9,90-i*6,5,'#ffe381',4)
    for(let j=0;j<2;j++)for(let i=0;i<16;i++)disk(i*53-j*12,140+j*40,45,j?'#135272':'#20708c',15+i%3*4)
    for(let i=1;i<=32;i++)box((i*119)%750,106+i*27%80,9+i%6*4,3,'#b2efda92',2)
    const k=ease(t),lost=r.snapped && t>.53
    const fx=595-(lost?-65:choice?65:235)*k,fy=123+(lost?25:0)-Math.sin(t*Math.PI)*34
    const tip=264+(choice?5:x*6)*Math.sin(t*2)
    path([173,82,239,31,tip,31+x*2],ink,6)
    c.beginPath();c.moveTo(tip,31+x*2);c.quadraticCurveTo(360,choice?145:62,lost?379:fx-37,lost?70:fy);c.lineWidth=3;c.strokeStyle=paper;c.stroke()
    if(lost)rays(383,70,red)
    path([fx+19,fy,fx+57,fy-23,fx+55,fy+22],red)
    disk(fx,fy,40,sun,22);disk(fx-12,fy+10,22,paper,9)
    path([fx-2,fy-18,fx+21,fy-33,fx+25,fy-14],red)
    disk(fx-19,fy-4,6,ink);disk(fx-21,fy-6,2,paper)
    runner(161,76,-.1)
    path([61,83,235,83,209,122,97,122],ink)
    path([68,87,227,87,215,103,83,103],red);box(57,78,182,10,paper,4)
    box(37,143,244,34,ink,9)
    for(let i=0;i<10;i++)box(47+23*i,151,19,18,i<Math.round(mix(4,r.tension,k))?(i===9?red:sun):'#426482',3)
  }else if(id==='tea'){
    sky('#f5c98a','#f3a160')
    for(let i=0;i<19;i++){
      box(i*42,0,40,32,i%2?'#f25340':paper,11)
      box(i*42,-3,40,21,i%2?'#f25340':paper)
    }
    for(const i of [25,555]){
      box(i,39,174,98,'#8e4b42',12);box(i+7,45,160,90,'#96ccbd',7)
      clouds(i+47,72,36)
      box(i+82,43,9,90,'#b86747');box(i,83,170,7,'#b86747')
    }
    box(0,127,760,63,'#793e38');box(0,122,760,13,'#fff3c5')
    for(let i=0;i<14;i++)box(i*64,138,6,55,'#995440')
    function treat(a,isTea,ok,done){
      disk(a,126,66,ink,8);disk(a,122,61,paper,7)
      if(isTea){
        ring(a+33,94,17,ink,8)
        box(a-36,74,74,46,ink,13);box(a-32,78,66,37,'#1aafa6',11);disk(a,76,37,paper,9);disk(a,76,30,'#7d4933',6)
        for(let i=-1;i<2;i++)path([a+15*i,62,a+15*i+4,53,a+15*i,44],'#fffad7',4)
      }else{
        box(a-47,91,94,28,'#ad562a',12);box(a-50,86,100,17,'#ffb840',9)
        disk(a,87,46,'#d68221',19)
        for(let i=-1;i<2;i++)path([a-25+i*21,89,a-12+i*21,76],paper,5)
      }
      if(done){
        disk(a+55,62,21,ok?'#146554':'#b12c28')
        if(ok)path([a+44,62,a+52,70,a+66,54],paper,5)
        else for(const k of [-1,1])path([a+46,62-k*9,a+64,62+k*9],paper,5)
      }
    }
    const teaX=choice?568:187,pieX=760-teaX
    treat(teaX,true,r.teaOK,t*5>=r.tea)
    treat(pieX,false,r.pieOK,t*5>=r.pie)
    runner(380,101)
    for(let i=1;i<=5;i++)box(113+(i-1)*108,150,100,21,t*5>=i?sun:'#aa6153',5)
    for(let i=0;i<Math.min(x,5);i++)box(113+i*108,174,100,5,'#7be8c1',2)
    disk(113+534*t,161,10,paper)
  }else if(id==='leap'){
    hills(false)
    for(const [a,w] of [[0,222],[480,280]]){
      box(a,120,w,85,'#16445a')
      for(let i=0;i<w-12;i+=29)box(a+i,130,21,17+i%51,'#245866',6)
      box(a,114,w,19,'#479d61',7);box(a,109,w,11,'#c0ec62',4)
    }
    path([695,110,695,44],ink,5);path([695,42,743,54,695,68],red)
    const v=sat((t-.22)/.78),y=93+(r.landed?-63*4*v*(1-v):66*v*v)
    const take=212+choice*48,land=510+choice*110
    const px=t<.22?mix(134,take,t/.22):mix(take,r.landed?land:385,v)
    for(let i=0;i<6;i++)box(225+i*16,111,12,8,i<x?sun:ink,4)
    if(v<.65 || !choice || !r.landed)star(478,35,25)
    if(v>=.65 && choice && r.landed)rays(px,y-11,sun)
    if(!r.landed){
      for(let i=1;i<7*v;i++)disk(mix(take,385,i/7),93+66*(i/7)**2,4,red)
    }
    runner(px,y,!r.landed?v*1.2:.13)
  }else if(id==='route'){
    sky('#21184e','#6559a1')
    for(let i=1;i<94;i++)disk(i*41%759,i*137%188,i%5===1?1.9:1,paper)
    disk(121,44,62,'#b7a5eb40');disk(130,33,55,'#232153')
    const points=[82,111,371,111,670,111]
    path(points,'#a599dc',5)
    disk(82,111,41,'#58bfc6');disk(91,102,32,'#81e5cb')
    disk(670,111,45,'#e36648');disk(660,103,35,'#ff985f')
    path([616,130,729,93],sun,8)
    box(340,86,62,50,choice?sun:'#9075bd',8)
    path([319,86,371,53,423,86],choice?red:'#a99acd')
    box(361,98,21,38,ink,5)
    if(choice)star(371,40,18)
    const stop=choice?sat((t-.4)/.2):0, u=choice?(t<.4?t*1.25:t<.6?.5:.5+1.25*(t-.6)):t
    const a=82+588*u,b=choice?98-44*Math.abs(Math.sin(u*2*Math.PI)):98-55*Math.sin(u*Math.PI)
    if(stop>0 && stop<1)rays(371,108,sun)
    path([a-72,b,a-20,b-10,a-20,b+10],sun)
    path([a-28,b-23,a-19,b,a-28,b+23,a+14,b],red)
    disk(a,b,31,paper,12);disk(a+8,b,9,'#1995b7')
    for(let i=0;i<r.legs;i++){
      const origin=75+i*290
      for(let j=0;j<x;j++)disk(origin+j*15,171,5,red)
    }
  }else if(id==='snow'){
    hills(true)
    box(0,123,760,67,'#ccf0f2')
    for(let i=0;i<69;i++)disk(i*89%760,i*61%149,1+i%3,paper)
    for(let i=0;i<=3;i++){
      const a=91+190*i,selected=r.target===i
      box(a-89,132,178,43,selected?sun:'#8bc4dc',10)
      if(i%2===1){
        box(a-35,66,69,61,selected?red:'#668199',5)
        path([a-53,71,a,29,a+53,71],ink)
        path([a-48,64,a,29,a+48,64],paper,7)
        box(a-15,82,30,45,ink,4);box(a-10,88,20,14,sun)
        if(selected)star(a,29,17)
      }
    }
    const px=91+190*mix(0,r.stop,ease(t))
    path([px-59,157,px+40,157,px+55,145],ink,9)
    box(px-40,101,77,49,'#ff9550',6);box(px-47,100,91,13,'#ce5640',5)
    box(px-8,101,16,49,sun)
    for(let i=0;i<5;i++)disk(px-51-11*i,146-i%2*9,8-i,paper)
  }else{
    sky('#211942','#542d68')
    for(let i=0;i<47;i++){
      const h=12+i*13%48
      box(i*17,170-h,10,h,'#9052a4',3)
    }
    for(let i=0;i<18;i++)path([i*45,0,i*45-120,190],'#443168',2)
    const w=v=>99+v*1.65
    const target=w(240), at=w(Math.min(370,r.gap??240))
    box(80,84,600,32,'#170f37',16)
    if(choice)box(w(240-x),51,x*3.3,97,'#38bcb5',17)
    else box(99,82,396,35,'#45c1ae',12)
    for(let i=0;i<9;i++)box(w(i*40)-2,90,4,20,paper,2)
    ring(99,100,25,paper);ring(target,100,25,paper)
    const head=99+Math.min(1,t*1.25)*570
    path([head,40,head,157],'#ff9dd4',3)
    disk(99,100,14,sun)
    if(head>=at){
      disk(at,100,20,choice&&!r.hit?red:sun)
      if(!choice||r.hit)rays(at,100,paper)
      else path([at-9,91,at+9,109,at,100,at+9,91,at-9,109],paper,4)
    }
    if(r.gap>370)path([702,100,688,90,688,110],sun)
    for(let i=0;i<4;i++)star(52+i*197,32+i%2*124,11,'#efa6ec',4)
  }
}
