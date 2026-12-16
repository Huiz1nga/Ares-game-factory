export const theme=`
*{box-sizing:border-box}
:root{--paper:#fffcf0;--leaf:#126349;--ink:#183f37;--faded:#536a5d;--line:#dddcbc;--orange:#ab451d;color:var(--ink);font:16px/1.5 "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif;font-variant-numeric:tabular-nums;background:#faf3dc}
body{margin:0;background:radial-gradient(#b69c561c .9px,transparent 1px) 0 0/14px 14px,linear-gradient(165deg,#fff9e6,#f5efcc);min-height:100vh}
h1,h2,h3,p{margin:0}
main{width:min(1150px,94%);margin:auto;padding:clamp(14px,6vh,66px) 0 20px}
header,nav,#tools,h1,button,#stats,#stats>div,.line,.duo,.duo>div,.foot,footer,.empty,.supplies,.case{display:flex;align-items:center;gap:10px}
header,.line,.foot,.case{justify-content:space-between}
header{margin-bottom:24px}
h1{font-size:28px;letter-spacing:-1px}
h1 svg{width:42px;height:42px;transform:rotate(-16deg)}
h2{font-size:clamp(24px,2.1vw,30px);letter-spacing:-1px;line-height:1.3;margin:17px 0 10px}
h3{font-size:16px;margin-bottom:9px}
nav,#tools{gap:4px}
button{font:inherit;color:inherit;font-weight:680;cursor:pointer;padding:9px 14px;justify-content:center;border:1px solid transparent;background:transparent;border-radius:13px;min-height:43px;line-height:1.4;touch-action:manipulation}
button:focus-visible,summary:focus-visible{outline:3px solid #b95d2a;outline-offset:2px}
button:active{transform:translateY(1px)}
@media(hover:hover){button:hover{filter:brightness(.96);background-color:#f2efd9}.goals button:hover,.offers button:hover{transform:translateY(-2px)}}
nav button,.foot button{font-size:15px}
button.dark{background:var(--leaf);color:#fff}
button.sun{background:#ffedba;border-color:#e9c67a;box-shadow:0 3px #e7bf75}
button.tea{background:#e4f3d5;border-color:#b3d5ac;box-shadow:0 3px #aac99c}
button.strong{border-color:#b0d5ad;color:var(--leaf);background:#eef7de}
button.short,.diner.short{background:#f3f1e6;border-color:#e0dccb;color:#726b55}
.grid{display:grid;grid-template-columns:minmax(0,1.22fr) minmax(408px,1fr);gap:22px;align-items:start}
article,.panel{min-width:0}
.card,.duo,.compare,.last-action,details{border-radius:24px;background:var(--paper);border:1px solid #d9d4ae;box-shadow:0 4px #e8deb8,0 13px 39px #88551a0b}
.view,.scene{overflow:hidden}
.scene{position:relative}
.land{width:100%;height:auto;display:block}
#stage,.badge{font-size:15px;display:inline-flex;align-items:center;border-radius:50px;font-weight:750;padding:5px 13px}
#stage{position:absolute;left:14px;top:14px;background:var(--paper);box-shadow:0 2px 10px #132e2122}
.badge{color:#854416;background:#ffde8f}
#stats{gap:0;padding:20px 0}
#stats>div{flex:1;justify-content:center;color:var(--faded);font-size:14px}
#stats>div+div,.duo>div+div{border-left:1px solid var(--line)}
#stats strong{display:block;color:var(--ink);font-size:15px;line-height:1.18}
#stats b{font-size:27px}
#stats svg{width:38px;height:41px}
.duo,.compare,.last-action,details{margin-top:16px;padding:16px 18px;border-radius:18px}
.duo>div{flex:1;justify-content:center}
.duo svg{width:45px;height:56px}
small{display:block;font-weight:500;font-size:14px;color:var(--faded);margin-top:2px}
p,li{line-height:1.75;color:var(--faded)}
.panel{padding:27px}
.begin .panel{padding:30px}
.goals,.offers{display:grid;gap:14px;margin:24px 0 22px}
.goals button,.offers button{width:100%;padding:14px 18px;gap:14px;text-align:left;justify-content:start;transition:transform .15s ease;border-radius:17px}
.goals button b,.offers button b{font-size:20px}
.goals svg{width:37px;height:41px}
.goals em{margin-left:8px;padding:2px 6px;font-weight:600;font-style:normal;font-size:12px;vertical-align:2px;background:#fff9e8;border-radius:6px;color:#87501b;white-space:nowrap}
.goals .tea em{color:#17563f}
i{font-style:normal;color:var(--leaf);font-size:28px;margin-left:auto}
.foot{padding-top:8px;border-top:1px dashed var(--line);margin-top:12px}
.foot button{padding:6px 8px}
.begin .foot button:first-child{color:var(--leaf);padding-left:0}
#note{margin:15px 0;color:var(--leaf);font-weight:680;text-align:center;font-size:15px;min-height:1.6em}
.case{padding:9px 12px;gap:6px;text-align:left;font-size:14px;border-radius:12px}
.case>div{flex:1}
.case.mine{background:#e2f1d6;color:#15553c}
.case span{display:block;font-size:13px}
.last-action{font-size:15px}
.last-action b{color:var(--orange)}
.line strong{font-size:17px}
.price{margin:16px 0 12px;padding:6px 10px;min-height:48px;background:#f0eedc;border-radius:13px;font-size:15px}
.price button{padding:4px 8px;min-height:38px;gap:6px}
.price strong{margin-right:auto}
.windows{display:grid;gap:10px}
.empty,.diner{min-height:76px;border-radius:15px;padding:8px 12px}
.empty{border:1px dashed #c8c9ac;color:var(--faded);justify-content:center;font-size:14px}
.diner{width:100%;justify-content:space-between;background:#f4f8e8;border-color:#cdddbd}
.diner svg{width:42px;height:50px}
.diner span{flex:1;text-align:center;white-space:nowrap}
.diner em{padding:6px 10px;background:var(--leaf);color:white;border-radius:10px;font-style:normal;font-size:14px}
.diner.last{background:#fff0da;border-color:#dfb27c}
.diner.last small:first-of-type{color:var(--orange)}
.diner.short em{background:#e6e0cd;color:#625b43}
.diner.over{background:#f8ebdf;border-color:#d7b29d}
.diner.over em{color:#902412;background:#fad7ca}
kbd{font:660 13px/1.4 system-ui;display:inline-grid;place-items:center;color:#516455;background:#fffef4;border:1px solid #d9d5bc;border-bottom-width:2px;min-width:23px;border-radius:7px}
.offers kbd{font-size:18px;padding:3px 8px}
.take{margin-top:10px;text-align:center;font-size:14px;background:#f4f1dc;padding:7px 5px;border-radius:11px}
.take.now{background:#ffdf94;font-weight:700}
.dispatch{margin:14px 0 8px}
.dispatch span{font-size:14px;color:var(--faded)}
.supplies{gap:8px}
.supplies button{padding:9px 4px;font-size:15px;white-space:nowrap;flex:1;gap:6px;min-height:62px}
.supplies button:last-child{background:#eeefd9;flex:.78}
.counter{background:#f1efd9;padding:14px 18px;border-radius:15px;margin:15px 0}
.again{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.again button{border-color:var(--line);padding-inline:5px}
.again .dark{grid-column:1/-1}
summary{cursor:pointer;font-weight:700}
table{border-collapse:collapse;width:100%;text-align:center;font-size:14px;margin:12px 0}
th,td{border-bottom:1px solid var(--line);padding:6px 1px}
dialog{border:0;color:var(--ink);background:var(--paper);width:min(93%,510px);padding:24px;border-radius:20px;max-height:92dvh}
dialog h2{margin-top:0;font-size:23px}
footer{justify-content:flex-end;margin-top:20px;flex-wrap:wrap}
dialog::backdrop{background:#12382cac;backdrop-filter:blur(4px)}
ol{margin:14px 0;padding-left:22px}
li{margin:8px 0}
.mill{animation:wind 19s linear infinite}
.truck{animation:roll .55s ease-out both}
.hop{animation:hop .34s ease-out}
.fresh{animation:fresh .58s ease-in both}
@keyframes wind{to{transform:rotate(360deg)}}
@keyframes roll{from{transform:translateX(-250px)}}
@keyframes hop{45%{transform:translateY(-6px)}}
@keyframes fresh{to{transform:translate(195px,-80px);opacity:0}}
@media(prefers-reduced-motion:reduce){.mill,.truck,.hop{animation:none}.fresh{display:none}}

@media(max-width:1000px){
 main{width:96%}.grid{gap:14px;grid-template-columns:minmax(0,1fr) minmax(366px,1fr)}
 .panel,.begin .panel{padding:16px}.duo,.compare{padding:10px}
 .duo svg{width:36px}.duo small{font-size:12px}
 .diner{gap:5px;padding:6px}.diner svg{width:32px}
 .supplies button{font-size:14px;gap:4px}.case{font-size:13px;padding:8px}
 #stats svg{width:29px}
}
@media(max-width:790px){
 main{width:min(96%,550px);padding-top:7px}
 header{margin-bottom:7px;gap:3px}
 h1{font-size:19px;gap:4px}h1 svg{width:28px;height:30px}
 nav,#tools{gap:1px}nav button{font-size:13px;min-height:38px;padding:5px 7px;border-radius:10px}
 .grid{display:block}.panel,.begin .panel{margin-top:10px;padding:14px}
 .card{border-radius:17px}.land{margin-top:-5%}
 #stage,.badge{font-size:12px;padding:4px 9px}
 #stage{top:8px;left:8px}
 #stats{padding:7px 0}#stats>div{font-size:12px;gap:5px}#stats strong{font-size:13px}#stats b{font-size:21px}#stats svg{width:25px;height:32px}
 .duo,.compare,.last-action,details{margin-top:9px;padding:8px;border-radius:14px}
 .duo,.duo>div{gap:4px}.duo>div{font-size:13px}
 .duo svg{height:36px;width:27px}.duo small{font-size:11px}
 h2{font-size:22px;margin:10px 0 6px}h3{font-size:14px;margin-bottom:3px}
 p,li{font-size:14px;line-height:1.6}small{font-size:13px}
 .offers,.goals{margin:13px 0 12px;gap:9px}
 .goals button,.offers button{padding:9px 14px;gap:10px;border-radius:13px}
 .goals button b,.offers button b{font-size:17px}.goals svg{width:29px;height:35px}
 .foot{margin-top:9px;padding-top:4px;gap:4px}.foot button{font-size:14px;min-height:38px}
 .line strong{font-size:15px}
 #note{margin:9px 0;font-size:13px}
 .active .land{margin-top:-12%}
 .active .panel{padding:10px}
 .case{padding:5px 8px;line-height:1.4}.case span{font-size:12px}
 .price{margin:7px 0;padding:3px 8px;min-height:34px;font-size:14px}
 .price button{font-size:13px}
 .price kbd,.supplies kbd{display:none}
 .windows{gap:6px}.empty,.diner{min-height:54px;font-size:14px}
 .diner small{font-size:12px}.diner svg{height:39px}
 .diner em{font-size:13px;padding:6px}
 .dispatch{margin:7px 0 5px;font-size:14px}.dispatch span{font-size:13px}
 .take{font-size:13px;margin-top:6px;padding-block:5px}
 .supplies{gap:6px}.supplies button{min-height:52px;padding:5px 2px}.supplies small{font-size:12px}
 .last-action{font-size:13px}
 .done article{display:contents}.done .grid{display:flex;flex-direction:column}.done .view,.done .panel,.done #after{width:100%}
 .done .grid{gap:0}.done #after{order:2}
 .again button{font-size:14px}
 dialog{padding:16px}dialog h2{font-size:20px}
 table{font-size:13px}
}
@media(max-width:360px){
 h1{font-size:17px}h1 svg{width:23px}
 nav button{padding-inline:5px;font-size:12px}
 .duo svg{width:23px}
 .duo small{font-size:10px}
 .duo>div{font-size:12px}
 .duo,.compare,.last-action{padding:6px}
 h2{font-size:19px}h3{font-size:13px}
 .panel,.begin .panel,.active .panel{padding:9px}
 .line strong{font-size:14px}.badge{padding-inline:7px}
 .diner{gap:4px;font-size:13px}.diner svg{width:24px}
 .diner small,.case span{font-size:11px}.case{font-size:12px}
 .diner em{padding:5px;font-size:12px}
 .price button{padding-inline:7px}
 .price{gap:6px}
 .price strong{font-size:13px}
 .empty,.diner{min-height:48px;padding-block:4px}
 .supplies button,.dispatch span{font-size:12px}
 .offers button,.goals button{padding:9px}
 .active .land{margin-top:-14%}
 .active .panel{margin-top:6px;padding-block:6px}
 .active .price{margin-block:5px}
 .active .foot{margin-top:5px;padding-top:1px}
 .case{padding-block:3px}
 .foot button{font-size:13px;padding:6px}
 .foot small{font-size:12px}
 .take{font-size:12px}
 .counter{padding:10px 12px}
 table{font-size:12px}
}
`
