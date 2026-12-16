"""仅测试本目录原创页面。Edge 无头窗口，无外部服务。"""
from pathlib import Path
import tempfile,subprocess,time,json
root=Path(__file__).resolve().parent
exe="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
subprocess.run(['node',str(root/'build.mjs'),'--check'],check=True)
src=[(root/(id+'.html')).read_text(encoding='utf8') for id in ('index','trials')]
sheet="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;background:#8d989d;display:flex;gap:8px}
output{display:block;color:white;text-align:center;font:bold 14px/36px 'Microsoft YaHei UI';background:#ba3417}iframe{display:block;height:1410px;border:none;background:white}
</style><body><script>
const pages="""+json.dumps(src,ensure_ascii=False).replace('<','\\u003c')+"""
for(let i=0;i<4;i++){
 const w=[320,390,320,390][i]
 const main=document.createElement('main'),f=document.createElement('iframe'),flag=document.createElement('output')
 f.width=w;main.append(flag,f);document.body.append(main);flag.textContent='载入中'
 f.onload=()=>{
  if(f.dataset.done)return
  f.dataset.done=1
  const d=f.contentDocument,$=id=>d.getElementById(id),txt=id=>$(id).textContent
  const ok=(cond,msg)=>{if(!cond)throw Error(msg)}
  const fit=()=>{ok(d.documentElement.scrollWidth<=w,'超宽 '+d.documentElement.scrollWidth)}
  const set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new f.contentWindow.Event(id==='q'||i>1?'input':'change',{bubbles:true}));fit()}
  const click=id=>{$(id).click();fit()}
  try{
    fit()
    if(i<2){
      const count=()=>Number($('found').dataset.total)
      ok(count()===442,'数目 '+count())
      ok($('picks').children.length===8,'卡片')
      for(const btn of $('picks').children){
        btn.click();ok($('focus').dataset.op===btn.dataset.op,'选项')
        ok(d.querySelector('#focus .cta').getAttribute('href').includes('.html'),'示例');fit()
      }
      set('group','ab');ok(count()===27,'AB')
      set('engine','Unity');ok(count()===7,'Unity')
      set('engine','Unreal');ok(count()===3,'UE')
      set('engine','Web');set('stage','tested');ok(count()===3,'对照')
      set('topic','创作工具');ok(count()===2,'编辑')
      set('q','lumen');ok(count()===1,'检索')
      set('family','未确认');ok(count()===0&&$('next').disabled,'空态')
      click('clear');set('family','未确认');ok(count()===2,'未知许可')
      click('clear');click('next');ok(txt('page')==='2 / 50','翻页');click('prev')
      const first=d.querySelector('#hits summary');first.click();fit()
      ok(first.parentNode.open,'展开')
      if(i===0){$('picks').firstElementChild.click();f.contentWindow.scrollTo(0,0)}
      else{click('theme');set('group','ab');set('topic','创作工具');d.querySelector('#hits summary').click();fit();$('sources').scrollIntoView()}
    }else{
      const result=()=>txt('result')
      ok(result().includes('入库 0 件')&&result().includes('入库 2 件'),'采样')
      click('constant');ok(!result().includes('入库 2 件'),'匀速')
      click('base');click('over');ok(!result().includes('入库 2 件'),'超速');click('base')
      click('editor');ok(result().includes('4 步')&&result().includes('未找到'),'票价1')
      click('tight');ok(result().includes('到限'),'预算')
      set('budget',6);set('fee',0);ok(result().includes('3 步'),'票价0')
      set('fee',2);ok(result().includes('无解'),'票价2')
      click('again')
      if(i===2)click('steady');else click('theme')
    }
    fit();flag.textContent=w+' px · '+['操作卡','筛选与证据','颠簸采样','改图找路'][i];flag.style.background='#147256'
  }catch(e){flag.textContent=e.message}
 }
 f.srcdoc=pages[i<2?0:1]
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
    for name in ['index','trials']:snap(folder,root/(name+'.html'),name,1280,1050)
    snap(folder,testpage,'mobile',1444,1446)
    time.sleep(.7)
ps="""Add-Type -AssemblyName System.Drawing
$exe=Get-Item -LiteralPath 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
Write-Output $exe.VersionInfo.ProductVersion
$img=[Drawing.Bitmap]::FromFile((Get-Item -LiteralPath 'mobile.png').FullName)
try{
  foreach($x in @(5,333,731,1059)){foreach($y in @(5)){
    if($img.GetPixel($x,$y).Name -ne 'ff147256'){throw "Check mobile.png $x $y"}
  }}
}finally{$img.Dispose()}"""
subprocess.run(['pwsh','-NoProfile','-Command',ps],cwd=root,check=True)
print('Edge / 320,390 CSS px / 4 views OK / DOM synthetic input')
