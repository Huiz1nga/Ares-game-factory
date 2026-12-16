// Read-only inspection of the production section data. No debug exports or extra
// textures are linked into the game, and the private model is built from source.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const moduleFile=path.resolve(__dirname,'../../play/pilot-stack.mjs');
 const txt=fs.readFileSync(moduleFile,'utf8')+'\nexport { buildModel, palette, bake };';
 const {buildModel,palette,bake}=await import('data:text/javascript;base64,'+Buffer.from(txt).toString('base64'));
 const model=buildModel(),parts=[...Object.values(model.body),...model.sides.flatMap(s=>Object.values(s).filter(p=>p.planes))];
 const inventory=parts.map(({name,planes})=>({name,layers:planes.length,cells:planes.reduce((sum,p)=>sum+p.cells.reduce((n,m)=>n+Number(m!==0),0),0)}));
 const summary={source:'play/pilot-stack.mjs',partCount:parts.length,planeCount:inventory.reduce((a,p)=>a+p.layers,0),paintedCells:inventory.reduce((a,p)=>a+p.cells,0),parts:inventory};
 fs.writeFileSync(path.join(__dirname,'sections.json'),JSON.stringify(summary,null,2));
 console.log(summary.partCount,summary.planeCount,summary.paintedCells);
 const hull=model.body.hull,sections=hull.planes.map(({x,z,h,cells,w,d})=>({x,z,h,w,d,cells:Array.from(cells)}));
 const isolated=(a,b)=>Array.from(bake({planes:hull.planes.filter(p=>p.h>=a&&p.h<=b),turns:new Map()},-.49,64));
 const bands=[[0,5],[6,11],[12,17],[18,24]].map(([a,b])=>isolated(a,b));
 const compiled=isolated(0,24);
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-networking']});
 try {
 const page=await browser.newPage({viewport:{width:1440,height:850}});
 await page.goto('about:blank');
 await page.evaluate(({sections,bands,compiled,palette,summary})=>{
  document.body.style.margin='0';
  const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=850;document.body.appendChild(canvas);
  const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
  const paper='#111a21',slate='#18262e',muted='#89a0a5',sun='#f1ae69',white='#e7e4d6',water='#6fcdd0';
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const text=(s,x,y,color,size=16,weight=400,mono=false)=>{g.fillStyle=color;g.font=weight+' '+size+'px '+(mono?'Consolas':'"Microsoft YaHei",sans-serif');g.fillText(s,x,y)};
  const colors=palette.map(p=>p.split(' ').map(k=>'#'+k));
  function face(data,x,y,k){
   for(let j=0;j<data.length;j+=2){
    const sy=Math.round(data[j]/144),sx=data[j]-144*sy,v=data[j+1]&255;
    rect(x+k*sx,y+k*sy,k,k,colors[v>>3][v&7]);
   }
  }
  rect(0,0,1440,850,paper);
  text('隼式回收机',46,64,white,32,700);text('胸舱的 25 层水平切片',251,64,water,27,500);
  text('PILOT  /  XZ SECTIONS',1150,60,muted,18,400,true);rect(46,94,1348,1,'#40545a');
  text('叠合效果',46,137,white,21,600);text('分组展开',379,137,white,21,600);text('逐层俯视',701,137,white,21,600);
  text('用相同的切片数据，从左后侧观察胸舱。',46,173,muted,16);
  face(compiled,186,466,7);
  for(let n=0;n<4;n++){
   const y=661-n*130;
   face(bands[n],474,y,5);
   text(['01–06','07–12','13–18','19–25'][n],582,Math.round(y-4-n*26),sun,16,400,true);
  }
  for(let i=0;i<25;i++){
   const p=sections[i],x=700+(i%5)*140,y=164+Math.floor(i/5)*118;
   rect(x,y,133,111,slate);text(String(i+1).padStart(2,'0'),x+9,y+19,muted,14,400,true);
   for(let j=0;j<p.cells.length;j++){
    const m=p.cells[j];if(!m)continue;
    rect(x+65+(p.x+j%p.w)*3,y+50+(p.z+Math.floor(j/p.w))*3,3,3,colors[m][m===10||m===11?6:5]);
   }
  }
  rect(46,769,1348,1,'#40545a');
  text('全机  '+summary.partCount+' 个活动部件    /    '+summary.planeCount+' 张局部切片    /    '+summary.paintedCells.toLocaleString('en-US')+' 个着色单元',46,809,white,18);
  text('数据直接读取自机甲模块，右侧为未施加光照的原始色块。',918,809,muted,16);
 },{sections,bands,compiled,palette,summary});
 await page.screenshot({path:path.join(__dirname,'sections.png')});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
