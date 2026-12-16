import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const model=read('model.mjs').replaceAll('export function ','function ').split('// --- FERRY ---')
const styles=`
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.55 "Microsoft YaHei UI",system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
button{font:inherit;cursor:pointer;border:0;background:none;color:inherit;font-weight:700;touch-action:manipulation;min-height:44px}
button:disabled{cursor:default}
button:focus-visible,summary:focus-visible{outline:3px solid var(--hot);outline-offset:3px}
main{max-width:1040px;margin:auto;padding:clamp(12px,3.6vw,44px)}
header,nav,.stripe,.dock,.buttons{display:flex;align-items:center;justify-content:space-between;gap:8px}
header{border-bottom:1px solid var(--edge);padding-bottom:13px}
.mark{font-size:14px;letter-spacing:.16em;font-weight:800}
.mark:before{content:"";display:inline-block;width:13px;height:13px;background:var(--hot);margin-right:9px;transform:rotate(45deg);border-radius:3px}
.tag{font:700 13px/1.5 Consolas,monospace;letter-spacing:.08em}
h1{font-size:clamp(29px,5vw,46px);letter-spacing:.035em;margin:0;line-height:1.24}
section{display:grid;grid-template-columns: minmax(0,1.53fr) minmax(305px,1fr);gap:clamp(20px,3vw,40px);align-items:center}
.title{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;margin:25px 0 18px}
p{margin:0}
.lead{color:var(--muted);font-size:16px}
.panel{align-self:stretch;display:flex;flex-direction:column;justify-content:center;gap:14px}
.art{position:relative;overflow:hidden;border-radius:26px;border:1px solid var(--edge);isolation:isolate;box-shadow:0 13px 34px #0b254515}
.art>svg{display:block;width:100%;height:auto}
.stripe{font-size:14px;font-weight:bold}
.meter{background:var(--card);padding:6px 12px;border-radius:20px;color:var(--ink)}
.report{background:var(--card);border-radius:18px;padding:16px 18px;min-height:135px;border:1px solid var(--edge)}
h2{margin:0 0 6px;font-size:21px;line-height:1.38}
#explain{color:var(--muted);font-size:15px;line-height:1.65}
.primary,.secondary{border-radius:14px;padding:9px 12px;min-height:48px}
.primary{background:var(--act);color:var(--on);flex:1;font-size:16px}
.secondary{border:1px solid var(--edge);background:var(--card);font-size:14px}
.primary:disabled,.secondary:disabled{background:var(--edge);color:var(--muted)}
nav button{font-size:14px;color:var(--muted);padding:4px}
nav{border-top:1px solid var(--edge)}
[hidden]{display:none!important}
.help{margin-top:22px;font-size:14px;line-height:1.75;color:var(--muted)}
summary{cursor:pointer;font-weight:700}
.help p{margin:9px 0}
.history{display:flex;align-items:center;gap:8px}
.history span{flex:1;text-align:center;border-radius:11px;font-size:14px;padding:7px 0;border:1px dashed var(--edge)}
.history .used{background:var(--card);border-style:solid}
.history b{font-size:16px}
@media (max-width:740px){
 main{max-width:510px}
 section{display:flex;flex-direction:column;align-items:stretch;gap:13px}
 .title{gap:5px;display:block;margin:13px 0}
 .lead{margin-top:4px;font-size:14px}
 header{padding-bottom:9px}
 .panel{gap:10px}
 .art{border-radius:19px}
 .report{padding:12px 14px;min-height:0}
 #explain{font-size:14px}
 h2{font-size:18px}
 .primary{font-size:15px;padding:8px}
 .help{margin-top:9px}
 .stripe{font-size:13px}
 .mark{font-size:12px}
}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`
for(const [i,id] of ['bells','post'].entries()){
  const title=['风铃夜市','落潮邮渡'][i]
  const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data:"><title>'+title+' · 造场实验室</title><style>'+styles+'</style></head><body>'+read(id+'.page').replace('/*MODEL*/',model[i])+'</body></html>\n'
  const name=id+'.html'
  if(process.argv.includes('--check')){if(html!==read(name))throw Error(name+' 与模板不符')}
  else writeFileSync(new URL(name,import.meta.url),html)
}

// 阅读索引为静态 HTML，资料与行号离线可翻。只有点击来源才离开本地。
import {fragments} from './fragments.mjs'
const db=JSON.parse(read('records.json'))
const rows=db.candidates
const refs=new Map(rows.map(r=>[r.id,r]))
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const anchor=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a>'
const chips=[...new Set(rows.map(v=>v.axis))]
const pages=[['bells','风铃夜市','推断谁先接声','只敲两次。按 1、3 能全亮，换到第二夜还能照做吗？'],['post','落潮邮渡','控制惯性靠岸','试着把菱形送进橙区。下一趟多滑 82 格，会帮你还是害你？']]
const index=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'">
<title>一个选择，两种后果 · 造场实验室</title>
<style>
*{box-sizing:border-box}
body{font:16px/1.7 system-ui,'Microsoft YaHei UI',sans-serif;color:#173b40;background:#faf8ee;margin:0}
main{max-width:1020px;padding:clamp(14px,4vw,48px);margin:auto}
h1{font-size:clamp(25px,5vw,43px);line-height:1.3;letter-spacing:.03em;margin:12px 0}
h2{font-size:23px;margin:28px 0 8px}
p{margin:7px 0}a{color:#076660;overflow-wrap:anywhere;text-underline-offset:4px}
nav,.chips{display:flex;gap:12px;flex-wrap:wrap}
nav a,.chips a{display:block;text-decoration:none;font-weight:700;border-radius:12px;background:#e4ece3;padding:8px 13px}
nav a{flex:1;min-width:min(290px,100%);padding:20px 24px;color:#fffbeb;background:#192b48;border-radius:20px}
nav a+a{color:#422412;background:#ffbc79}
nav strong{display:block;font-size:27px}
nav span{display:block;font-size:15px;font-weight:400;margin:6px 0}
small{font-size:14px;letter-spacing:.04em}
details{border-bottom:1px solid #d3ddcf;padding:0 11px;overflow-wrap:anywhere}
details[open],details:target{background:#fffef9;border-radius:12px;padding-bottom:15px}
summary{font-size:16px;cursor:pointer;padding:12px 0;font-weight:700}
summary small{color:#536e65;font-weight:500;margin-left:12px}
code{font-size:14px}
.muted{color:#4a655e;font-size:14px}
.chips{margin:12px 0}
@media(max-width:520px){details{padding:0 3px}summary small{display:block;margin-left:0}nav a{padding:14px}.chips{gap:5px}.chips a{font-size:14px}}
</style></head><body><main id="top">
<small>造场　/　玩法实验室　·　Z</small>
<h1>一个选择，两种后果</h1>
<p>一个靠读线索，一个靠松手时机。两项都可离线试玩，不会改动你的游戏。</p>
<nav>${pages.map(([file,title,tag,line],i)=>`<a href="${file}.html"><small>0${i+1}　${tag}</small><strong>${title} ↗</strong><span>${line}</span></a>`).join('')}</nav>
<p class="muted"><a href="keys.png">查看 12 个操作画面</a>　<a href="#sources">查 35 个仓库的机制和许可</a></p>
<h2>把选择放进自己的游戏</h2>
<p class="muted">展开看调法、反例和来源。数字为这两项原创实验的参数。适配类型仅供作者参考。</p>
${fragments().map(c=>`<details><summary>${esc(c.title)}<small>${esc(c.engines.join(' · '))}</small></summary>
<p>${esc(c.action)}${esc(c.rule)}</p><p><b>对照　</b>${esc(c.test)}</p><p><b>限制　</b>${esc(c.limit)}</p>
<div class="chips">${c.sources.map(id=>`<a href="#ref-${id}">${esc(refs.get(id).source)}</a>`).join('')}</div></details>`).join('')}
<h2 id="sources">机制与来源</h2>
<p class="muted">新增 ${rows.length} 个主仓，累计 ${db.dedup.total} 个。只静读固定提交。下方对照是建议，未运行第三方工程。许可按仓库根文本记录，不能推定字体、美术、音乐、引擎或商标可用。点源码或许可链接才联网。</p>
<div class="chips">${chips.map((cat,i)=>`<a href="#cat${i}">${cat} · ${rows.filter(r=>r.axis===cat).length}</a>`).join('')}</div>
${chips.map((cat,i)=>`<h3 id="cat${i}">${cat}　<small><a href="#sources">返回分类</a></small></h3>`+rows.filter(r=>r.axis===cat).map(r=>`<details id="ref-${r.id}"><summary>${esc(r.source)}<small>${esc(r.engine)} · ${r.kind} · ${r.license.code}${r.aiSelfReport?' · AI 自述':''}</small></summary>
<p>${esc(r.observed)}</p><p><b>输入对照　</b>${esc(r.check)}</p><p><b>边界　</b>${esc(r.limit)}</p>
<p class="muted">${anchor(r.license.evidence.url,r.license.code+' 许可')}　<code>${r.version}</code></p>
${r.files.map(f=>`<p><code>${esc(f.path)}</code>　${f.links.map((url,j)=>anchor(url,'L'+f.range.split(',')[j])).join(' · ')}</p>`).join('')}
${db.xPosts.filter(p=>p.id===r.id).map(p=>`<p>${anchor(p.url,'X · '+p.date)}　${esc(p.scope)}</p>`).join('')}
</details>`).join('')).join('')}
<p><a href="#top">返回试玩区 ↑</a>　<a href="records.json">结构化来源</a>　<a href="verification.json">测试记录</a></p>
</main></body></html>\n`
if(process.argv.includes('--check')){if(index!==read('index.html'))throw Error('索引待重建')}
else writeFileSync(new URL('index.html',import.meta.url),index)
