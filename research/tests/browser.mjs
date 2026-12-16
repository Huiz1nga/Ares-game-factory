// 离线冒烟。只向回环地址的随机端口暴露前端白名单，浏览器使用本目录临时资料。
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import path from 'node:path';
import assert from 'node:assert/strict';

function exercise(){
  const frame = document.querySelector('iframe');
  const result = document.querySelector('pre');
  const check = (v,msg)=>{ if(!v) throw Error(msg); };
  const one = q=>frame.contentDocument.querySelector(q);
  const text = ()=>frame.contentDocument.body.innerText;
  const click = q=>{
    const root=frame.contentDocument.documentElement;
    check(root.scrollWidth<=root.clientWidth+1,'页面横向溢出 '+root.scrollWidth+' / '+root.clientWidth);
    check(one(q),'找不到 '+q); one(q).click();
  };
  const cmd = c=>click('[data-cmd="'+c+'"]');
  const write = (name,v)=>{
    const f = one('[name="'+name+'"]');
    check(f,'找不到字段 '+name);
    f.value = v;
    f.dispatchEvent(new Event('input',{bubbles:true}));
  };
  const answer = (name,v)=>click('[name="'+name+'"][value="'+v+'"]');
  const submit = ()=> {
    click('dialog[open] [type=submit], body:not(:has(dialog[open])) main [type=submit]');
    if (one('#notice:not([hidden]), #modalError:not([hidden])')) throw Error('页面报错 '+text());
  };
  const key='zc.research.v1.synthetic';
  const current = ()=>JSON.parse(localStorage.getItem(key)).current;
  const ready = ()=>cmd('ready');
  const start = ()=>{click('[name=first]');click('[name=agree]');submit();};
  const waitPage = async q=>{
    for(let i=0;i<150 && !one(q);i++) await new Promise(r=>setTimeout(r,20));
    check(one(q),'等待超时 '+q);
  };
  async function run() {
    await waitPage('[name=first]');
    check(!localStorage.getItem(key),'测试环境不干净');
    check(!text().includes('参考选择'),'知情同意页过早展示入口');
    cmd('decline');
    check(!localStorage.getItem(key),'拒绝后写入记录');
    cmd('home');
    start();
    check(!text().includes('参考选择'),'原话页过早展示入口');
    const reserved = one('[name=raw]').value;
    check(reserved.length>0,'合成题未加载');
    write('recipient','合成作者');
    write('raw','合成原话 <svg onload=alert(1)> 绝密甲');
    submit();
    write('moment','合成乙');write('outcome','合成丙');write('reject','合成丁');submit();
    ready();
    answer('audience','好友挑战');answer('device','常用电脑');answer('jargon','否');
    answer('feeling','否');answer('named','多款');write('names','合成甲、合成乙');write('extra','虚拟机位');
    submit();ready();
    const initial=current().path;
    write('note','延续内容');
    const flip = ()=>{cmd('switch');if (one('[name=initialReason]')) write('initialReason','刚才想试试');one('dialog [name=reason]').value='好奇';submit();};
    if (initial==='free') flip();
    check(one('#games select'),'没有参考选项');
    const select=one('#games select');
    select.value='exclude';select.dispatchEvent(new Event('change',{bubbles:true}));
    flip();
    check(current().picks.length===1 && one('[name=note]').value==='延续内容','切换丢失');
    cmd('ask');write('question','要多久？');write('answer','两分钟');submit();
    submit();ready();
    const auto = !!one('[name=plan]').value;
    check(!one('[name=plan]').value.includes('绝密甲'),'自动草案暴露原话');
    write('plan','玩家摘花，凑齐三朵后开门。仅为纸面设想。');
    answer('lookup','未查');answer('expressed','是');answer('refusal','是');answer('prompted','否');
    click('[name=clean]');submit();
    check(!text().includes('绝密甲'),'交接泄露');
    await new Promise(resolve=>{frame.addEventListener('load',resolve,{once:true});frame.contentWindow.location.reload();});
    await waitPage('[data-cmd=ready]');ready();
    check(text().includes('玩家摘花') && !frame.contentDocument.body.innerHTML.includes('绝密甲') && !text().includes('合成乙'),'复述隔离失败');
    write('action','摘花');write('result','开门');write('scope','未实现');submit();ready();
    check(text().includes('绝密甲') && !one('main svg'),'原话转义失败');
    answer('accept','是');answer('accurate','是');write('actual','尚无');answer('confused','否');submit();ready();
    answer('independent','是');answer('overpromise','否');click('[name=done]');submit();
    check(JSON.parse(localStorage.getItem(key)).rows[0].status==='complete','未完成');
    cmd('home');start();cmd('stop');cmd('exit');answer('reason','时间不够');submit();
    cmd('home');start();cmd('stop');cmd('fail');answer('reason','方案未能生成');submit();
    cmd('home');start();cmd('stop');click('[name=confirm]');submit();
    check(JSON.parse(localStorage.getItem(key)).rows.length===3 && !current(),'退出、失败、撤回异常');
    cmd('home');cmd('admin');
    const w=frame.contentWindow;
    let blob;
    w.URL.createObjectURL=b=>{blob=b;return 'blob:local';};
    w.HTMLAnchorElement.prototype.click=()=>{};
    cmd('export');
    const exported=await blob.text();
    check(!exported.includes('绝密甲') && !exported.includes('虚拟机位') && JSON.parse(exported).realCount===0,'导出未脱敏');
    cmd('clear');click('[name=confirm]');submit();
    check(!localStorage.getItem(key) && !localStorage.getItem('zc.research.v1.real'),'清除或分流错误');
    for(let i=1;i<=60;i++){
      if (i===41) {
        check(!one('[name=agree]') && text().includes('定稿'),'40 条没有暂停');
        cmd('admin');cmd('freeze');click('[name=confirm]');submit();cmd('home');
      }
      start();write('recipient','合成演练');
      if(i>40) {
        check(!one('[name=raw]').value,'不应预填或复用任何留出样本');
        write('raw','合成分流占位 '+i);
      }
      submit();cmd('stop');cmd('exit');answer('reason','时间不够');submit();cmd('home');
      if(i===59 || i===60){
        if(i===60) check(!one('[name=agree]'),'已达 60 条仍可录入');
        cmd('admin');cmd('export');
        const data=JSON.parse(await blob.text());
        check(data.realCount===0 && data.analysis.total===40,'分组或真人统计污染');
        if(i===59) check(data.rows.length===40 && data.holdout===null && data.holdoutCount===19,'留出提前开放');
        if(i===60) check(data.rows.length===60 && data.holdout.interrupted===20 && data.threshold==='未判定','分流异常');
        if(i===59) cmd('home');
      }
    }
    cmd('clear');click('[name=confirm]');submit();
    check(!localStorage.getItem(key) && !localStorage.getItem('zc.research.v1.real'),'分流后未清空');
    await new Promise(resolve=>{frame.addEventListener('load',resolve,{once:true});frame.src='/research/';});
    await waitPage('[name=first]');
    check(text().includes('本机真人原话 · 0 条'),'真人页初始值不是零');
    start();
    check(!one('[name=raw]').value,'真人原话被预填');
    write('recipient','本机隔离测试');
    write('raw',reserved);submit();
    await waitPage('#notice:not([hidden])');
    const pending=JSON.parse(localStorage.getItem('zc.research.v1.real'));
    check(text().includes('公开合成题') && !pending.current.raw && !pending.rows.length,'合成题混入真人');
    cmd('stop');click('[name=confirm]');submit();cmd('home');cmd('admin');cmd('clear');click('[name=confirm]');submit();
    check(!localStorage.getItem('zc.research.v1.real'),'隔离测试没有清空');
    result.textContent='SMOKE_OK '+initial+' '+(auto?'compiled':'manual')+' 40+20 isolated';
  }
  run().catch(e=>{result.textContent='FAILED '+e.message+' '+text().slice(0,200);});
}

const project=fileURLToPath(new URL('../../',import.meta.url));
const here=fileURLToPath(new URL('./',import.meta.url));
const ports=createServer(async(req,res)=>{
  const file=new URL(req.url,'http://127.0.0.1').pathname;
  if (file==='/phone') {
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end('<!doctype html><style>body{margin:0}iframe{display:block;border:0}</style><iframe width="390" height="844" src="/research/"></iframe>');
    return;
  }
  if (file==='/test') {
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end(`<!doctype html><meta charset="utf-8"><pre>Waiting</pre><iframe src="/research/?demo" width="390" height="830"></iframe><script>(${exercise.toString()})()</script>`);
    return;
  }
  const target=file==='/research/'?'/research/index.html':file;
  if (process.argv.includes('--paper') && !target.startsWith('/research/')) {
    res.writeHead(404).end();return;
  }
  if (!/^\/(research\/(index\.html|style\.css|(app|paper|study|fixtures)\.mjs)|library\/catalog\.mjs|fusion\/(core|parse|rules|index)\.mjs)$/.test(target)) {
    res.writeHead(404).end();return;
  }
  try {
    const bytes=await readFile(path.join(project,target));
    res.setHeader('Content-Type',target.endsWith('html')?'text/html':target.endsWith('css')?'text/css':'text/javascript');
    res.end(bytes);
  } catch {res.writeHead(404).end();}
});
const browser=process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
await access(browser);
await new Promise(r=>ports.listen(0,'127.0.0.1',r));
const root='http://127.0.0.1:'+ports.address().port;
const temp=await mkdtemp(path.join(here,'profile-'));
async function chrome(url,args) {
  const proc=spawn(browser,['--headless','--disable-gpu','--disable-background-networking','--disable-extensions','--no-first-run','--disable-default-apps','--disable-sync',
    '--no-default-browser-check','--disable-component-update','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--user-data-dir='+temp,
    '--virtual-time-budget=8000',...args,root+url],{cwd:here,windowsHide:true,env:{...process.env,TEMP:temp,TMP:temp}});
  let out='',err='';
  proc.stdout.setEncoding('utf8');proc.stderr.setEncoding('utf8');
  proc.stdout.on('data',c=>out+=c);proc.stderr.on('data',c=>err+=c);
  const code=await new Promise((resolve,reject)=>{proc.on('exit',resolve);proc.on('error',reject);});
  if (code!==0) throw Error(err.slice(-500));
  return out;
}
try {
  for (const url of ['/research/private/holdout.json','/research/tests/study.test.mjs','/research/HOLDOUT.sha256']) {
    assert.equal((await fetch(root+url)).status,404);
  }
  if (process.argv.includes('--screens')) {
    for(const size of ['1280,880','390,844']) await chrome(size.startsWith('390')?'/phone':'/research/',['--window-size='+size,'--screenshot='+path.join(here,size.split(',')[0]+'.png')]);
  }
  const dump=await chrome('/test',['--dump-dom']);
  const result=dump.match(/<pre>(.*?)<\/pre>/s)?.[1] || dump.slice(0,500);
  console.log(result);
  assert.match(result,/^SMOKE_OK/);
} finally {
  ports.close();
  if(path.dirname(temp)===path.resolve(here) && path.basename(temp).startsWith('profile-')) {
    await rm(temp,{recursive:true,force:true,maxRetries:8,retryDelay:250});
  }
}
