import {marketEngine} from '../market16/market.mjs'
import {orchardArt} from '../market16/scene.mjs'
import {theme} from '../decision17/theme.mjs'
import {twoShifts} from './shifts.mjs'
import {renderShifts} from './ui.mjs'

const css=theme+`
/* Two-shift details on top of the orchard controls. */
h1{letter-spacing:.03em}
.night .badge{background:#594673;color:#fff3d3}
.night #sky stop:first-child{stop-color:#7b6098}
.night #sky stop:last-child{stop-color:#ffb66b}
.night #road stop:first-child{stop-color:#f3bb79}
.night #road stop:last-child{stop-color:#cf7849}
.night .card{background-color:#fffaeb}
.night .last-action{background:#f9ecde}
.night .panel{border-color:#d6ad77}
.night .again{margin-top:15px;display:flex;flex-direction:column}
.night .again>*{width:100%;text-align:center}
.edit{background:#faefd4;color:#80461f}
.booked{background:#e6f0d6;border-radius:16px;padding:14px 16px;margin:16px 0;display:flex;align-items:center;gap:15px}
.booked svg{width:54px;height:62px}
.booked b{font-size:19px}
.aside{font-size:14px}
.last-action p{margin-top:3px;line-height:1.45}
.last-action .warning{color:#922d1f}
.counter .strong{background:var(--paper);margin-top:10px}
.flip{background:#fee4b3}
.pair small{font-size:12px}
dialog h3{margin-top:16px}
dialog:has(.pair){width:min(96%,630px)}
.pair td+td{width:46%}
@media(max-width:790px){
 header{gap:2px}
 .last-action{font-size:13px;padding:10px}
 .last-action p{font-size:13px}
 .night .offers{gap:10px}
 .night .offers button{padding-block:9px}
 .booked{margin:9px 0;padding:8px 11px}
 .booked svg{width:43px;height:45px}
 .booked b{font-size:16px}
 .night .again{margin-top:8px;gap:7px}
 .night .again button{min-height:40px}
 .night .panel{padding-block:11px}
 .aside{font-size:13px}
 .counter .strong{margin-top:5px;min-height:38px;font-size:14px;padding:6px}
 .pair small{font-size:11px}
 .pair td{padding-block:4px}
 .active .last-action{min-height:70px}
}
@media(max-width:360px){
 .last-action{padding:7px}
 .last-action p,.last-action b{font-size:12px}
 .offers button b{font-size:16px}
 .night .offers kbd{font-size:13px}
 .night .offers small,.night .aside{font-size:12px}
 .active .last-action{min-height:64px}
 .night h2{margin-top:6px}
 .night p{line-height:1.42}
 .pair small{font-size:10px}
}
`
export function mountShifts(){renderShifts(marketEngine,orchardArt,twoShifts,css)}
export function makeShiftsHTML(){
  const code=[renderShifts,marketEngine,orchardArt,twoShifts].map(fn=>Function.prototype.toString.call(fn)).join(',\n').replace(/\r\n?/g,'\n')
  if(/<\/script/i.test(code))throw Error('无法内联源码')
  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<link rel="icon" href="data:,"><title>回头客 · 橘子山果铺</title>
</head><body>
<div id="fallback" style="max-width:24rem;margin:10vh auto;padding:24px;font:16px/1.7 system-ui;color:#183f37;background:#fff5d7;border-radius:22px">
<h1>回头客</h1><p>站内预览请走下方入口。下载后可用启用 JavaScript 的浏览器直接双击打开这一份文件。</p>
<a href="./play.html">进果铺 →</a></div>
\x3cscript type="module">
const [show,...parts]=[${code}]
show(...parts,${JSON.stringify(css.replace(/\r\n?/g,'\n')).replaceAll('<','\\u003c')})
<\/script>
</body></html>
`
}
