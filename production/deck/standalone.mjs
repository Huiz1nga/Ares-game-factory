// 固定来源的单文件打包。没有外部依赖、运行时求值或从请求指定脚本路径的接口。
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {options,paramsOf} from './rules.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replace(/\r\n?/g,'\n')
function omitOnce(text,fragment) {
  const parts=text.split(fragment)
  if(parts.length!==2) throw Error('组牌预览模块接口已变化，请检查离线打包器')
  return parts.join('')
}

// 只连接本组件的三个静态 ES 模块，保留原有渲染与结算主体。
// 如新增模块依赖或改变样式引用方式，停止生成，避免离线包保留外部请求。
function runtime() {
  let ui=read('index.mjs')
  for(const fragment of [
    "import {createGame,cards,routes,stops,preview,relay} from './rules.mjs'",
    "import {landscape,art,icon} from './art.mjs'",
    "export {createGame,cards,routes,stops,preview,relay,options,paramsOf} from './rules.mjs'",
    "export {winningPath,replay,prove} from './replay.mjs'",
    "const styleURL=new URL('./deck.css',import.meta.url).href",
    '<link rel="stylesheet" href="${styleURL}">'
  ]) ui=omitOnce(ui,fragment)
  const code=[read('rules.mjs'),read('art.mjs'),ui].map(s=>s.replace(/^export (?=function |const )/gm,'')).join('\n')
  if(/\b(?:import|export|fetch|XMLHttpRequest|WebSocket|eval)\b|<\/script|https?:\/\//i.test(code)) {
    throw Error('离线玩法代码含未处理的依赖')
  }
  return code
}

export function standalone(params) {
  if(!params||Object.keys(options).some(k=>!Object.hasOwn(params,k)))throw Error('离线导出要求完整的组牌参数')
  const config=paramsOf(params)
  const {target,forgiving,pace}=config
  const css=read('deck.css')
  if(/@import|url\s*\(|<\/style/i.test(css)) throw Error('离线样式含未处理的依赖')
  const source=runtime()+'\nmount(document.getElementById("player"),{engine:"deck",params:'+JSON.stringify(config)+'})\n'
  const hash=createHash('sha256').update(source).digest('base64')
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>云港邮路 · 离线版</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:clamp(10px,3vh,28px) 12px;color:#faf8ee;background:radial-gradient(ellipse at 28% 0,#1c424e,transparent 63%),#091724;min-height:100vh;font:15px/1.55 "Microsoft YaHei",system-ui,sans-serif}
main{width:min(830px,100%);margin:auto}
header,header h1,.goal{display:flex;align-items:center;gap:10px}
header,.goal{justify-content:space-between}
header{border-bottom:1px solid #37525d;padding-bottom:13px}
h1,p{margin:0}
h1{font-size:clamp(20px,4vw,27px);letter-spacing:2px}
header svg{width:1.7em;height:1.7em}
header span{color:#99e4d0;font-size:13px;border:1px solid #49746f;padding:5px 13px;border-radius:20px}
.goal{margin:14px 2px;flex-wrap:wrap;gap:4px}
.goal b{color:#f6eacb;font-size:16px}
.goal span,footer{color:#b1cbd3;font-size:14px}
footer{padding:13px 3px}
summary{cursor:pointer;color:#9fefd8;min-height:44px;padding:10px 0}
ol{padding-left:22px;margin:0}
li{margin:0 0 8px}
@media(max-width:500px){body{padding:10px 8px}.goal b{font-size:15px}.goal span,footer{font-size:13px}.goal{margin:10px 3px}}
${css}
</style>
</head>
<body>
<main>
  <header><h1><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#8aefd5"/><g transform="rotate(-14 24 24)" stroke="#132b34" stroke-width="2.2" fill="none" stroke-linecap="round"><rect x="14" y="15" width="24" height="18" rx="3"/><path d="m15 17 11 9 11-9M6 19h5m-4 5h4m-2 5h2"/></g></svg>云港邮路</h1><span>离线版</span></header>
  <div class="goal"><b>投递 ${target} 单，至少赚 ${target*4} 金币</b><span>${pace==='brisk'?'航线风力要求 +1':'标准风力'} · ${forgiving?'失误可重选一次':'失误即结束'}</span></div>
  <div id="player"><noscript>请在允许 JavaScript 的浏览器中打开此文件。</noscript></div>
  <footer>
    <p>每站选航线，出一张牌送信，再挑一张新牌。点「牌组」查看账本。</p>
    <details><summary>玩法说明与键盘操作</summary><ol>
      <li>近岸赚 2 金币，跨岭赚 5 金币。平均每单要赚到 4 金币。</li>
      <li>先加牌上的燃料与金币，风力差多少扣多少燃料。剩余风力不结转。</li>
      <li>上站打出帆牌，本站的信封牌多赚 1 金币，已计入牌面。</li>
      <li>送达后手牌进弃牌堆。下站先抽新牌，再补两张。抽空后依序循环弃牌。</li>
      <li>燃料不足或最后一站收入未达标算失误。重选保留本回合的手牌与资源。</li>
      <li>聚焦牌桌后，按 A 或 D 选路，数字 1 到 3 选牌，回车出发，R 重开。关闭文件不保存进度。</li>
    </ol></details>
  </footer>
</main>
<script type="module">${source}</script>
</body>
</html>
`
}
