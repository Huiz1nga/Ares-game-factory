// Original vector artwork, in a single 840 × 412 scene. The serving cards reuse
// the same little customers as the storefront. No fonts, bitmap or remote assets.
export function orchardArt(){
  const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const group=(x,y,s,shape,angle=0)=>`<g transform="translate(${x} ${y}) scale(${s}) rotate(${angle})">${shape}</g>`
  const use=(id,x,y,s=1,angle=0)=>group(x,y,s,`<use href="#${id}"/>`,angle)
  const oval=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`
  const box=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
  const path=(d,c)=>`<path d="${d}" fill="${c}"/>`
  const orange=oval(0,1,17,16,'url(#citrus)')+oval(-6,-5,5,3,'#ffe898')+path('M0-12Q-16-10-20-24Q-5-27 0-12M0-12Q4-26 15-22Q14-12 0-12','#468045')
  function animal(kind){
    const [fur,ear,shirt]=({bunny:['#fff8dc','#f3a897','#ed876b'],bear:['#b87444','#763f31','#8aa949'],
      fox:['#ef893f','#944732','#62a89c'],duck:['#ffe078','#e79d38','#659dbb'],panda:['#fff7dc','#393f40','#ce7161'],
      cat:['#ffc56d','#eb8971','#48a589']})[kind]
    const triangular=kind==='cat'||kind==='fox',dark='#493326'
    const pair=f=>[-1,1].map(n=>`<g transform="scale(${n} 1)">${f()}</g>`).join('')
    const ears=kind==='duck'?path('M-8-25Q-16-43-4-33Q5-47 9-29Z',fur):pair(()=>triangular?
      path('M9-24L32-40L34-10Z',fur)+path('M19-23L29-34L30-16Z',ear):
      group(21,-25,1,oval(0,0,kind==='bunny'?10:13,kind==='bunny'?25:13,kind==='panda'?ear:fur)+
        oval(0,-1,kind==='bunny'?5:8,kind==='bunny'?18:8,ear),15))
    return pair(()=>oval(12,33,10,6,dark))+box(-22,3,44,31,12,shirt)+
      box(-11,10,22,20,5,'#fff1c9')+pair(()=>oval(22,20,8,9,fur))+ears+
      box(-35,-29,70,49,23,fur)+
      (triangular?pair(()=>path('M0 13Q5-2 34-5Q35 22 0 20Z','#fff2ce')):oval(0,7,12,9,'#fff2ce'))+
      (kind==='cat'?range(3,i=>box(-11+i*9,-28,5,i===1?12:9,3,'#da7733')):'')+
      pair(()=>(kind==='panda'?oval(15,-5,10,11,ear):'')+oval(15,-5,3.4,4.8,dark)+oval(14,-7,1.35,1.35,'#fff8eb')+
        oval(24,4,5.5,3,'#f49774'))+
      (kind==='duck'?oval(0,4,10,5,'#f48328'):oval(0,0,4,2.8,dark)+'<path d="M-6 5Q-4 10 0 5Q4 10 6 5" fill="none" stroke="#523427" stroke-width="2" stroke-linecap="round"/>')
  }
  const defs=`<defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#78cdd6"/><stop offset="1" stop-color="#fff4b9"/></linearGradient>
    <linearGradient id="citrus" x2=".3" y2="1"><stop stop-color="#ffdf60"/><stop offset=".65" stop-color="#ff9827"/><stop offset="1" stop-color="#e26c1c"/></linearGradient>
    <linearGradient id="road" x2="0" y2="1"><stop stop-color="#f9d784"/><stop offset="1" stop-color="#e8ab56"/></linearGradient>
    <g id="orange">${orange}</g>
    <g id="bloom">${range(5,i=>group(0,0,1,oval(0,4,3,4,'#fffbe1'),i*72))}${oval(0,0,2.8,2.8,'#ffaa26')}</g>
    <g id="puff">${oval(0,0,48,13,'#fff9df')+oval(-14,-8,20,18,'#fff9df')+oval(12,-13,16,16,'#fff9df')}</g>
    <g id="bush">${oval(0,0,41,29,'#377952')+oval(-22,-11,23,20,'#529448')+oval(9,-18,30,23,'#78ad48')+oval(-3,-32,19,10,'#a7c64b')}
      ${range(8,i=>group(Math.sin(i*2)*28,Math.cos(i*2)*16-9,1,oval(0,0,6,2.7,i%3?'#bbd557':'#5b923d'),i*53))}</g>
    <g id="tray">${box(-59,-16,118,34,4,'#ac5733')+box(-62,-18,124,9,3,'#f4b65f')+box(-58,-6,116,8,2,'#dc8340')+box(-58,5,116,10,2,'#df8741')}
      ${[-51,51].map(x=>box(x-5,-18,10,36,2,'#f5ad58')+oval(x,-12,2,2,'#8b4d30')+oval(x,11,2,2,'#8b4d30')).join('')}</g>
    <g id="glass">${box(-12,-32,24,35,5,'#ffefd1')+box(-10,-26,20,26,3,'#ffa629')+box(-7,-24,4,21,2,'#ffe482')+box(-14,-35,28,6,3,'#fff9e8')+box(3,-47,4,13,1,'#ec6644')}${use('orange',-6,-35,.46)}</g>
    ${['cat','bunny','bear','duck','fox','panda'].map(k=>`<g id="guest-${k}">${animal(k)}</g>`).join('')}
  </defs>`
  const blade=path('M-4 0L-10-59L9-65L4-20L0-14L0 0Z','#fffae4')+box(-2,-68,4,68,1,'#a65c36')+
    range(4,i=>box(-8,-58+i*10,16,1.4,0,'#d6a964'))
  const scenery=box(0,0,840,412,0,'url(#sky)')+oval(390,57,34,34,'#fffac6')+
    use('puff',190,62,1.3)+use('puff',324,88,.7)+use('puff',40,130,1.45)+
    path('M0 142Q73 95 163 145T375 115Q454 87 520 169V315H0Z','#8cbba0')+
    path('M0 168Q92 90 212 179Q355 114 502 174L530 295H0Z','#94bc55')+
    path('M0 213Q173 152 314 182T510 200V312H0Z','#c1d862')+
    range(6,i=>path(`M${260+i*15} 175Q${180+i*21} 198 ${70+i*45} 240l10 3Q${202+i*20} 198 ${264+i*15} 175`,'#f0dc75'))+
    group(282,120,1,path('M-27 73L-15 2H14L27 74Z','#fbf3d5')+path('M5 74L4 4H14L27 74Z','#ecd4a4')+
      path('M-23 5L0-22L23 5Z','#cd4d39')+box(-7,49,13,24,6,'#865032')+box(-6,19,12,15,4,'#638a83')+
      '<g class="mill">'+range(4,i=>group(0,0,1,blade,22+i*90))+'</g>'+oval(0,0,6,6,'#99522e'))+
    range(10,i=>use('bush',i*54,224+Math.sin(i)*10,.9+.17*Math.sin(7*i)))+
    path('M0 239Q281 197 600 249V412H0Z','#a5bc4f')+
    path('M0 248Q235 232 600 263V412H0Z','url(#road)')+
    range(36,i=>oval(32+(i*197)%422,265+(i*63)%147,3+i%7,1.5,i%3?'#d89d52':'#ffe6a3'))+
    range(9,i=>box(i*49,202,10,42,5,'#ffebb4'))+box(0,218,430,6,2,'#fbda9c')+
    path('M17 250Q57 160 0 84L0 40Q55 72 55 137L113 90Q114 136 68 171L77 248Z','#91522f')+
    range(11,i=>use('bush',5+(i*67)%150,10+(i*77)%144,1.6-i%3*.17))+
    [[93,33],[39,83],[136,95],[98,141],[32,156],[180,30]].map(([x,y])=>use('orange',x,y,.83)).join('')+
    [[69,49],[120,70],[14,120],[156,22],[90,107]].map(([x,y])=>use('bloom',x,y,.8)).join('')+
    range(4,i=>use('bush',i*29,241,1-i*.1))+
    range(4,i=>use('bush',i*41-15,430,1.2))+
    range(5,i=>use('bloom',i*30,387+Math.sin(i)*14,.92))
  const shop=box(478,54,362,345,0,'#99522c')+box(494,96,330,174,0,'#653e31')+
    range(10,i=>box(494+33*i,118,30,139,0,'#784831'))+box(492,177,330,9,2,'#ad6536')+
    range(3,i=>use('glass',528+i*31,174,.78))+box(742,137,65,90,3,'#244f44')+
    use('orange',768,165,.71)+use('glass',784,198,.7)+
    range(2,i=>group(532+183*i,94,1,box(-2,0,4,34,1,'#573522')+oval(0,34,13,13,'#ffe47e')+box(-7,17,14,9,2,'#995124')))+
    box(468,39,376,18,5,'#8d4c2d')+box(479,19,370,24,6,'#c77834')+
    range(10,i=>group(439+i*43,36,1,path('M0 58L35 0H78L43 58Z',i%2?'#ffeac4':'#e7653d')+
      path('M0 58H43V67Q21 100 0 67Z',i%2?'#f5d195':'#c84c33')))+
    box(439,90,420,4,0,'#ffffff44')+box(477,120,16,129,2,'#c27a43')+
    group(660,211,1.48,use('guest-cat',0,0)+path('M-32-24Q-21-46 5-39Q26-35 28-25Z','#fcfaf0')+
      box(-34,-28,67,7,3,'#3e9a72')+use('orange',0,-33,.32))+
    box(434,252,411,157,6,'#804424')+
    range(10,i=>box(439+41*i,274,39,110,3,i%2?'#ce773d':'#da8641'))+
    box(416,245,430,27,7,'#8e482c')+box(413,237,438,21,6,'#f5b664')+
    box(417,238,427,5,2,'#ffe297')+use('glass',517,236,1)+use('glass',554,236,.9)+
    box(439,372,414,17,2,'#a05830')+box(440,376,413,7,2,'#f4b35f')
  function van(load){
    return group(161,272,1,oval(0,15,83,9,'#82603566')+box(-67,-27,140,31,6,'#196b62')+
      path('M14-48Q14-56 23-56H49Q57-56 69-26V-1H14Z','#368e73')+
      path('M24-49H46Q51-49 59-29H24Z','#d6f3dc')+box(66,-22,7,12,2,'#ffe7a0')+
      range(load,i=>use('orange',-52+(i%4)*17,-44-Math.floor(i/4)*12,.61))+
      use('tray',-23,-28,.65)+[-42,42].map(x=>oval(x,4,13,13,'#503a2e')+oval(x,4,6,6,'#f7c89b')).join(''))
  }
  const portrait=face=>`<svg viewBox="-40 -53 80 92" aria-hidden="true">${use('guest-'+face,0,0)}</svg>`
  const base=`<svg class="land" viewBox="0 0 840 412" aria-hidden="true">${defs+scenery+shop}<g id="actors"></g></svg>`
  function actors(s){
    const entry=s.history.at(-1)
    return (s.van?`<g class="truck">${van(s.van.amount)}</g>`:entry?.arrival?van(0):'')+
      s.counters.map((g,i)=>g?.ready?group(200+136*i,339-i*8,1.32,oval(0,36,40,8,'#90512755')+
        '<g class="hop">'+use('guest-'+g.face,0,0)+'</g>'):'').join('')+
      range(2,i=>group(533+i*198,348,1.48,range(Math.min(3,Math.max(0,s.fruit-i*3)),k=>use('orange',-35+35*k,-19,1.09,k*14-14))+use('tray',0,0)))+
      (entry?.arrival?`<g class="fresh">${use('orange',395,265,.87)}</g>`:'')
  }
  return {base,actors,portrait}
}
