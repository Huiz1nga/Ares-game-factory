import {examples} from './sources.mjs'
import {directions,inspect} from './index.mjs'

const levels={candidate:'局部正例',ask:'只证实一端',exclude:'反例'}
const el=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const notes=examples.map(n=>({...n,...inspect(n.family,n.facts)}))
const entries=Object.entries(directions)
const totals=xs=>Object.entries(levels).map(([k,v])=>v+' '+xs.filter(n=>n.status===k).length).join('　')
function card(n){
  const via=n.source.includes('team17.com')?'Team17 支持页':n.source.includes('playstation.com')?'PlayStation 商品页':'Steam 英文介绍'
  return `<article class="${n.status}" id="${el(n.id)}">
    <div class="bar"><b>${levels[n.status]}</b><code>${el(n.id)}</code></div>
    <h3>${el(n.name)}</h3>
    <div class="tags">${n.observed.map(el).join(' · ')||'只有相近题材或表现'}</div>
    <p>${el(n.original)}</p>
    <p><strong>能支持</strong>${el(n.input)}</p>
    <p class="limit"><strong>止于此</strong>${el(n.limit)}</p>
    <footer><a href="${el(n.source)}" rel="noreferrer" target="_blank">${via} ↗</a><small lang="en">${el(n.section)}</small></footer>
  </article>`
}
function panel([id,d],i){
  const list=notes.filter(n=>n.family===id)
  return `<section id="${id}">
    <small class="kicker">0${i+1} ／ ${totals(list)}</small>
    <h2>${d.title}</h2>
    <p class="question">${d.question}</p>
    <aside><div><strong>两项都要有依据</strong>${d.required.map(k=>d.labels[k]).join(' → ')}</div>
      <div><strong>本机对照 · ${d.demo}</strong>${d.control}${d.visible}</div>
      <div><strong>还不能承诺</strong>${d.missing}</div></aside>
    <div class="grid">${list.map(card).join('\n')}</div>
  </section>`
}
export function render(){
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>造场 · 玩法依据对照</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f5f0;color:#182e30;font:16px/1.63 "Microsoft YaHei",system-ui,sans-serif}
main{margin:auto;max-width:1200px;padding:32px clamp(16px,4vw,45px) 56px}
header{border-top:4px solid #205448;padding-top:16px}
h1,h2,h3,p{margin:0}h1{font-size:clamp(26px,4vw,44px);line-height:1.3;margin:10px 0}h2{font-size:clamp(23px,3vw,32px);margin-top:6px}h3{font-size:19px;line-height:1.35;margin:14px 0 4px}
a{color:#105f55;text-underline-offset:4px}a:hover{color:#963b15}a:focus-visible{outline:3px solid #ec872e;outline-offset:4px}
nav{display:flex;gap:12px;flex-wrap:wrap;margin-top:18px}nav a{font-size:15px;font-weight:700;padding:6px 12px;border:1px solid #a6b7ac;border-radius:8px;text-decoration:none}
.kicker{color:#336b5d;font-weight:700}header p{max-width:840px;color:#3b5152}section{margin-top:36px;padding-top:21px;border-top:1px solid #97aaa0}
aside,.grid{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr))}
aside{margin:15px 0;grid-template-columns:1fr 2fr 1.25fr;background:#184c44;color:#edfcf6;border-radius:12px;padding:18px 21px;font-size:14px}
aside strong{display:block;font-size:13px;color:#aee2ce;margin-bottom:5px}
article{background:#fff;border:1px solid #d9e1d8;padding:18px;display:flex;flex-direction:column;overflow-wrap:anywhere;border-radius:12px}
.bar{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}b{font-size:13px;color:#165445;background:#d8f1e6;padding:3px 9px;border-radius:6px}.ask b{color:#795014;background:#fff0cf}.exclude b{color:#9d3931;background:#ffe5e2}
code,small,.tags{font-size:13px;color:#48625d}.tags{margin-bottom:12px}article p{font-size:14px;margin-bottom:10px}article strong{margin-right:8px}.limit{color:#824328}
footer{margin-top:auto;padding-top:10px;border-top:1px solid #e1e8de;font-size:14px}footer small{display:block;margin-top:3px}
@media(max-width:900px){aside{grid-template-columns:1fr}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){main{padding-top:16px}.grid{grid-template-columns:1fr}nav{gap:6px}nav a{font-size:14px;padding:6px}section{margin-top:25px}article{padding:16px}}
</style>
</head>
<body><main>
<header><small class="kicker">造场　／　第十五轮　·　内部只读预览　／　${notes.length} 款</small>
<h1>原作里的哪一步值得留下？</h1>
<p>把正式说明、能借的动作和简化后的损失放在一起看。局部正例只支持继续追问，不能据此认定整套玩法可做。反例表示这条资料不足以证明对应关系。</p>
<nav aria-label="按决策查看"><a href="#supply">01　库存和订单</a><a href="#clue">02　线索和改判</a><a href="#rhythm">03　缺口和拍点</a></nav>
</header>
${entries.map(panel).join('\n')}
<p>仅作内部资料核对。三项本机对照均指独立组件，不会换作品、改选项或更改评级。只有主动点击来源链接才会离开本地页面。</p>
</main></body></html>\n`
}
