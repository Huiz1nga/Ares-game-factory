"""仅测试本目录原创页面。Edge 无头窗口，无外部服务。"""
from pathlib import Path
import tempfile,subprocess,time,json
root=Path(__file__).resolve().parent
exe="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
subprocess.run(['node',str(root/'build.mjs'),'--check'],check=True)
src=[(root/(id+'.html')).read_text(encoding='utf8') for id in ('bells','post')]
# 场景逻辑保持原样。把输入时刻和动画帧设在确定的毫秒上。
clock="""<script>
let t=0,cb;
Object.defineProperty(performance,'now',{value:()=>t});
window.requestAnimationFrame=f=>{cb=f;return 1};
window.tick=ms=>{t+=ms;const f=cb;cb=null;if(f)f(t)};
</script>"""
sheet="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;background:#879a9a;display:grid;grid-template-columns:repeat(4,320px);gap:8px}
output{display:block;color:white;text-align:center;font:bold 15px/36px 'Microsoft YaHei UI';background:#ba3417}iframe{display:block;width:320px;height:870px;border:none;background:white}
</style><body><script>
const pages="""+json.dumps([p.replace('<script>',clock+'<script>',1) for p in src],ensure_ascii=False).replace('<','\\u003c')+"""
for(const [j,html] of [...pages,pages[1]].entries())for(let i=0;i<4;i++){
 const main=document.createElement('main'),f=document.createElement('iframe'),flag=document.createElement('output')
 main.append(flag,f);document.body.append(main);flag.textContent='载入中'
 f.onload=()=>{
  const w=f.contentWindow,d=f.contentDocument,$=id=>d.getElementById(id),txt=id=>$(id).textContent
  const ok=(cond,msg)=>{if(!cond)throw Error(msg)}
  const fits=()=>{ok(d.documentElement.scrollWidth<=320,'宽度 '+d.documentElement.scrollWidth);ok(d.documentElement.scrollHeight<=870,'高度 '+d.documentElement.scrollHeight)}
  const key=(k,kind='keydown',repeat=false)=>{w.dispatchEvent(new w.KeyboardEvent(kind,{key:k,code:k===' '?'Space':/^\\d$/.test(k)?'Digit'+k:'Key'+k.toUpperCase(),repeat,bubbles:true,cancelable:true}));fits()}
  const phase=s=>ok($(j?'report':'result').dataset.phase===s,'应为 '+s+'，实为 '+txt('headline'))
  const touch=(type,id=5)=>$('helm').dispatchEvent(new w.PointerEvent('pointer'+type,{button:0,isPrimary:true,pointerId:id,pointerType:'touch',bubbles:true,cancelable:true}))
  const ride=(ms,mode=0)=>{
    if(mode)touch('down');else key(' ')
    phase('hold');w.tick(ms)
    if(mode)touch('up');else key(' ','keyup')
    phase('coast');key(' ');w.tick(1400);fits()
  }
  let caption='待测'
  try{
    fits();ok(d.querySelector('svg'),'缺画面')
    if(!j){
      const total=x=>ok(txt('total')===x+'/6','亮灯数 '+txt('total'))
      total(0);ok(txt('clue').includes('酥饼'),'缺线索');key('h');ok($('clue').hidden,'线索仍可见');ok($('ask').disabled,'排练状态')
      key('1');key('1','keydown',true);key('1');total(2)
      key('2');phase('lost');total(4)
      key('z');phase('play');total(2);key('3');phase('won');ok(txt('headline').includes('排练'),'排练章')
      key('r');key('5');key('2');phase('won');ok(txt('headline').includes('小巷'),'支线')
      key('n');key('1');key('3');phase('lost')
      key('r');key('2');key('4');phase('won')
      for(let n=0;n<11;n++)key('n')
      phase('play');total(0)
      if(i>=1){key('1');total(2)}
      if(i===2){key('2');phase('lost');total(4)}
      if(i===3){key('3');phase('won');total(6)}
      caption=['敲铃前 · 0 盏','按 1 · 2 盏','按 1 → 2 · 漏 2 盏','按 1 → 3 · 合唱'][i]
    }else if(j===2){
      if(i===0){ride(1800);ride(1800);caption='近港绿 → 再按 1.8 秒 · 短 60'}
      if(i===1){ride(2200);ride(1800);caption='近港橙 → 再按 1.8 秒 · 到港'}
      if(i===2){ride(1800);ride(2200);ride(1600);caption='远港绿 → 再按 1.6 秒 · 加急'}
      if(i===3){ride(1800);ride(3000);ride(1600);caption='远港橙 → 再按 1.6 秒 · 超 67'}
      const last=$('history').children[i<2?1:2].textContent
      ok(last===['失手540','+1622','+2485','失手567'][i],'载重 '+last)
    }else{
      const marks=n=>ok(parseInt(txt('marks'))===n,'邮戳 '+txt('marks'))
      phase('ready');w.tick(30000);marks(0)
      touch('down');w.tick(1500);touch('cancel');phase('ready');marks(0)
      key('g');ok(txt('mode')==='关','预报开关');ride(2200);marks(2)
      ride(2200,1);marks(3);ok(txt('history').includes('732'),'重载误差')
      key('r');key('g');phase('ready')
      key(' ');w.tick(1200);key(' ','keydown',true);w.tick(1000)
      ok(txt('plot').includes('650'),'轻载预报')
      key(' ','keyup');w.tick(1500);marks(2)
      ride(1800,1);ride(1100);ride(2200);marks(5);phase('won')
      key('r');for(const ms of [1800,2200,1100,2200])ride(ms)
      marks(4);phase('lost');key('r');phase('ready')
      if(i===1){key(' ');w.tick(2200);phase('hold')}
      if(i===2){ride(200);ride(200,1);phase('lost');marks(0)}
      if(i===3){ride(2200);ride(1800,1);ride(1100);ride(2200);marks(5);phase('won')}
      caption=['出发前 · 0 戳','空格按住 2.2 秒 · 预停 650','两次过早放开 · 停航','一橙三绿 · 集齐 5 戳'][i]
    }
    fits();flag.textContent=caption;flag.style.background='#147256'
  }catch(e){flag.textContent=e.message}
 }
 f.srcdoc=html
}
</script></body></html>"""
def snap(folder,page,name,w,h):
    out=folder/(name+'.png')
    args=['--headless=new','--disable-background-networking','--disable-sync','--disable-component-update','--disable-extensions','--disable-gpu','--no-default-browser-check','--no-first-run','--disable-features=msEdgeFirstRunExperience','--user-data-dir='+str(folder/'profile'),'--window-size='+str(w)+','+str(h),'--force-device-scale-factor=1','--hide-scrollbars','--virtual-time-budget=4000','--screenshot='+str(out),page.as_uri()]
    info=subprocess.STARTUPINFO()
    info.dwFlags|=subprocess.STARTF_USESHOWWINDOW
    info.wShowWindow=0
    subprocess.run([exe,*args],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=24,check=True,startupinfo=info)
    for _ in range(35):
        if out.exists():break
        time.sleep(.15)
    (root/out.name).write_bytes(out.read_bytes())
with tempfile.TemporaryDirectory(prefix='browser-',dir=root) as profile:
    folder=Path(profile)
    testpage=folder/'screens.html'
    testpage.write_text(sheet,encoding='utf8')
    for name in ['index','bells','post']:snap(folder,root/(name+'.html'),name,1120,820)
    snap(folder,testpage,'keys',1304,2734)
    time.sleep(.7)
ps="""Add-Type -AssemblyName System.Drawing
$exe=Get-Item -LiteralPath 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
Write-Output $exe.VersionInfo.ProductVersion
$img=[Drawing.Bitmap]::FromFile((Get-Item -LiteralPath 'keys.png').FullName)
try{
  foreach($x in @(5,333,661,989)){foreach($y in @(5,919,1833)){
    if($img.GetPixel($x,$y).Name -ne 'ff147256'){throw "Check keys.png $x $y"}
  }}
}finally{$img.Dispose()}"""
subprocess.run(['pwsh','-NoProfile','-Command',ps],cwd=root,check=True)
print('Edge / 320 CSS px / 12 views OK / DOM synthetic input')
