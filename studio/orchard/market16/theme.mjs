export const theme=`*{box-sizing:border-box}
:root{color-scheme:light;--pine:#173d34;--green:#136448;--mint:#dfefce;--line:#dddbbb;--paper:#fffdf3;--rust:#a8401c;--moss:#526554;color:var(--pine);background:#faf4de;font:16px/1.5 "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif;font-variant-numeric:tabular-nums}
body{margin:0;min-height:100vh;background:radial-gradient(#b69c561a .85px,transparent 1px) 0 0/14px 14px,linear-gradient(#fffae9,#f5edcf)}
main{width:min(1180px,94%);margin:auto;padding:clamp(16px,3.3vh,42px) 0 max(20px,env(safe-area-inset-bottom))}
h1,h2,p,fieldset{margin:0}
h1,h2,.toolbar,header,.goals,.head,.foot,#metrics,#actions,#pickup,#timing,#steps,button,#stage,footer,.compare div{display:flex;align-items:center;gap:9px}
header,.head,.foot,#steps{justify-content:space-between}
h1{font-size:clamp(25px,2.35vw,36px);letter-spacing:-.05em}
h1 svg{width:1.5em;height:1.5em;transform:rotate(-15deg)}
h2{font-size:20px}
button,select{cursor:pointer;font:inherit;font-weight:700;color:inherit;border:1px solid transparent;border-radius:13px;background:none;min-height:43px;justify-content:center;padding:7px 13px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
button:focus-visible,select:focus-visible,input:focus-visible+span{outline:3px solid #e17a25;outline-offset:2px}
button:disabled{opacity:.5;cursor:default}
button:active:not(:disabled){transform:translateY(2px)}
.icon{width:1.25em;height:1.25em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.toolbar,.foot{font-size:14px;gap:2px}
#edit,#save,footer button{background:var(--paper);border-color:var(--line);margin-left:6px}
#save,.primary,#counters .tag:not(.low):not(.urgent):not(.no){background:var(--green);color:white}
.goals{margin:15px 0 21px;gap:14px;font-size:17px}
.goals strong{font-size:14px;color:#874518;background:#ffdf91;padding:4px 12px;border-radius:50px}
.goals b{color:var(--rust)}
.shop{display:grid;grid-template-columns:minmax(0,1.42fr) minmax(375px,1fr);gap:21px;align-items:start}
.visual,.till{background:var(--paper);border-radius:26px;border:1px solid #d9d5b3;box-shadow:0 4px #e7deba,0 16px 50px #6548130b;min-width:0}
.visual{overflow:hidden}
.scene{position:relative}
.land{display:block;width:100%;height:auto}
#stage{position:absolute;left:14px;top:14px;border-radius:30px;background:#fffef0fa;box-shadow:0 2px 8px #14211725;padding:7px 14px;font-size:16px;font-weight:800}
#metrics{gap:0;padding:24px 0}
#metrics>div{flex:1;display:grid;grid-template-columns:auto auto;align-items:center;justify-content:center;column-gap:10px}
#metrics>div+div{border-left:1px solid var(--line)}
#metrics>div>svg{grid-row:1/3;width:41px;height:45px;color:#d68f24;fill:#ffdb6b}
#metrics span{font-size:14px;color:var(--moss)}
#metrics strong{font-size:16px;line-height:1.25}
#metrics b{font-size:30px}
#metrics strong .icon{color:var(--green);vertical-align:middle;margin-left:4px}
.route{border-top:1px dashed var(--line);padding:18px 25px 26px}
#timing{font-weight:650;color:var(--green);font-size:15px}
#timing small{margin-left:auto;color:var(--moss);font-size:13px;font-weight:500}
#steps{margin-top:13px;position:relative;isolation:isolate}
#steps:before{content:"";position:absolute;left:10px;right:10px;height:3px;background:#e7e2c9;z-index:-1}
#steps span{width:34px;display:grid;place-items:center;aspect-ratio:1;border-radius:50%;background:#f2eedb;color:#6a705c;font-weight:700;position:relative}
#steps .past{background:#dce8d1;color:#527056}
#steps .current{background:var(--green);color:white;box-shadow:0 0 0 3px #b6d2b2}
#steps .pick:after{content:"";position:absolute;bottom:-6px;width:9px;height:9px;background:#ef832e;border:2px solid var(--paper);border-radius:50%}
#steps .missed:after{background:#ae4838}
#steps .due{box-shadow:inset 0 0 0 2px var(--green)}
.till{padding:20px 21px 10px}
.head span,.dish small,#actions small,.empty{font-size:13px;font-weight:500;color:var(--moss)}
#counters{display:grid;gap:10px;margin-top:13px}
#counters button{width:100%;padding:9px 10px;min-height:82px;position:relative;background:#f5f9e9;border-color:#cdddbd;text-align:left;gap:9px;border-radius:16px}
#counters button.urgent{background:#fff1df;border-color:#e6ad70}
#counters button.empty{background:transparent;border:1.5px dashed var(--line)}
#counters button.short{background:#f4f1e4;border-color:#dfd9c3}
kbd{font:600 13px/1.5 system-ui;display:inline-grid;place-items:center;color:var(--moss);background:#fffef4cc;border:1px solid #d7d7c4;border-bottom-width:2px;min-width:22px;border-radius:6px}
#counters button>svg{height:53px;width:48px;flex:none}
.dish{display:flex;flex-direction:column;flex:1;min-width:95px}
.dish b{font-size:17px}
.urgent .dish small{color:var(--rust);font-weight:700}
.cost{font-size:14px;line-height:1.5;white-space:nowrap;margin-right:4px;text-align:center}
.cost b{display:block}
.cost svg{width:19px;height:21px;vertical-align:bottom}
.tag{background:#e0edcf;color:#245c42;border-radius:10px;padding:7px 11px;font-size:14px;font-weight:700;white-space:nowrap}
.tag.urgent{color:white;background:#b84a1e}
.tag.low{background:#e6e0cd;color:#635a41}
#pickup{margin-top:10px;gap:11px;padding:10px 12px;background:#f4f0dc;border-radius:14px;font-size:13px;line-height:1.5}
#pickup.now{background:#ffedc0}
#pickup .icon{font-size:21px;color:#985719}
#pickup .tag{margin-left:auto}
.supplies{margin:16px 0 10px;border-top:1px dashed var(--line);padding-top:14px}
#actions{gap:8px}
#actions button{background:#ffedbc;flex:1;padding:11px 3px;font-size:15px;white-space:nowrap;border:1px solid #e5c987;gap:6px;box-shadow:0 2px #e2bf7d}
#actions button:last-child{flex:.85;background:#eef4e7;border-color:#c4d8ba;box-shadow:0 2px #c9d8bd}
#actions button.blocked{background:#f4f1e5;color:#776f57;border-color:#e3ddc6;box-shadow:0 2px #e1d9bb}
#actions small{display:block}
#notice{font-size:14px;font-weight:600;min-height:3em;margin:14px 0 4px;color:var(--green);display:flex;align-items:center}
#notice.warn,.warn{color:var(--rust)}
.foot{border-top:1px solid var(--line);padding-top:5px}
.foot button{padding-inline:2px}
dialog{width:min(94vw,520px);border:none;background:var(--paper);border-radius:23px;color:inherit;padding:22px;max-height:92dvh;box-shadow:0 12px 70px #153e3355}
dialog::backdrop{background:#18332dad;backdrop-filter:blur(4px)}
dialog p,li{margin-top:10px;font-size:15px}
ol{padding-left:24px}
footer{justify-content:flex-end;flex-wrap:wrap;margin-top:18px;gap:8px}
footer button{margin:0}
fieldset{border:0;padding:12px 0 4px;display:flex;gap:8px;margin-top:16px}
fieldset label{flex:1;position:relative}
fieldset input{opacity:0;position:absolute}
fieldset label span{display:block;border:1px solid var(--line);border-radius:13px;text-align:center;cursor:pointer;padding:10px 0}
fieldset input:checked+span{background:var(--mint);font-weight:700;border-color:var(--green)}
.total{font-size:18px;font-weight:700;color:var(--green)}
.compare{padding:13px;background:#edf4db;border-radius:14px;margin-top:14px;font-size:14px}
.compare small{margin-left:8px;color:var(--moss)}
.compare div{margin-top:9px}
select{flex:1;min-width:0;padding:4px;font-size:14px;border-color:#c6d4ad;background:#fffef6;border-radius:8px}
table{font-size:14px;width:100%;border-collapse:collapse;margin-top:14px;text-align:center}
td,th{padding:5px 2px;border-bottom:1px solid var(--line)}
td small{font-size:11px;display:block;color:var(--rust)}
@media(hover:hover){button:hover:not(:disabled){filter:brightness(.96)}.toolbar button:hover,.foot button:hover{background-color:#e8e7c9}}
.mill{animation:wind 19s linear infinite}
.truck{animation:roll .62s ease-out both}
.hop{animation:hop .34s ease-out}
.fresh{animation:fresh .58s ease-in both}
@keyframes wind{to{transform:rotate(360deg)}}
@keyframes roll{from{transform:translateX(-250px)}}
@keyframes hop{45%{transform:translateY(-6px)}}
@keyframes fresh{to{transform:translate(195px,-80px);opacity:0}}
@media(prefers-reduced-motion:reduce){.mill,.truck,.hop{animation:none}.fresh{display:none}}
@media(max-width:1010px){main{width:96%}.shop{grid-template-columns:minmax(0,1.25fr) minmax(355px,1fr);gap:13px}.till{padding:15px 12px 6px}.head span{font-size:12px}#actions button{font-size:14px}#metrics>div>svg{width:33px}#metrics>div{column-gap:6px}#counters button{gap:6px;padding-inline:7px}#counters button>svg{height:44px;width:38px}.tag{font-size:13px;padding:6px 9px}.route{padding:13px 13px 22px}#steps span{width:27px}.toolbar button{padding:7px 9px}}
@media(max-width:790px){
 main{width:min(96%,560px);padding-top:8px}
 .shop{display:flex;flex-direction:column;gap:10px}
 .visual,.till{width:100%;border-radius:18px}
 header{flex-wrap:wrap;gap:4px}
 h1{font-size:20px;gap:5px}h2{font-size:17px}
 .toolbar{margin-left:auto}
 .toolbar button{padding:1px 7px;min-height:38px;font-size:13px;gap:4px;border-radius:10px}
 #edit,#save{margin-left:2px}
 .toolbar .icon{display:none}
 .goals{gap:7px;font-size:14px;margin:5px 0 8px}.goals strong{font-size:12px;padding:3px 9px}
 #stage{top:7px;left:7px;font-size:12px;padding:4px 8px;gap:5px}
 #metrics{padding:8px 0}#metrics b{font-size:21px}#metrics strong{font-size:13px}#metrics span{font-size:12px}#metrics>div>svg{width:27px;height:32px}#metrics>div{column-gap:5px}
 .route{padding:7px 10px 10px}
 #timing{font-size:12px;gap:5px}#timing small{font-size:11px}
 #steps{margin:7px 4px 0}#steps span{width:22px;font-size:12px}
 #steps .pick:after{width:6px;height:6px;bottom:-4px;border-width:1px}
 .till{padding:10px 12px 5px}
 #counters{gap:6px;margin-top:6px}
 #counters button{min-height:57px;padding-block:3px;border-radius:12px}
 #counters button>svg{width:35px;height:43px}
 .dish b{font-size:15px}.dish small,.head span,#actions small{font-size:12px}
 #pickup{padding:6px 9px;font-size:12px;gap:6px;margin-top:6px}
 .supplies{padding-top:7px;margin:8px 0 5px}
 #actions button{padding:7px 3px;font-size:14px}
 #notice{font-size:13px;margin:8px 0 3px}
 .foot{padding-top:0}.foot button{min-height:38px}
 dialog{padding:16px}dialog p{font-size:14px}td,th{padding:4px 1px}table{font-size:13px}
}
@media(max-width:420px){.toolbar button{padding-inline:5px}#actions{gap:6px}#actions kbd{display:none}#timing small{display:none}.tag{padding:7px 9px}.cost{margin:0}}
@media(max-width:420px){
 dialog{padding:13px;max-height:96dvh}
 dialog footer{margin-top:10px;gap:6px}
 dialog p{margin-top:6px}
 dialog h2{font-size:18px}
 .compare{margin-top:8px;padding:9px}
 .compare div{margin-top:6px}
 .compare select{min-height:40px}
 table{margin-top:7px;line-height:1.35}
 td,th{padding:3px 1px}
}
@media(max-width:360px){.toolbar button{font-size:12px;padding-inline:3px}.toolbar{gap:0}h1{font-size:17px}.goals{font-size:13px}.goals strong{padding-inline:6px}.till{padding-inline:8px}.head span{font-size:11px}#counters button{padding-inline:5px;gap:4px}#pickup{padding-inline:6px}#pickup .icon{display:none}.tag{padding-inline:7px}.dish{min-width:82px}.cost{font-size:13px}#metrics>div>svg{width:22px}.total{font-size:15px}.compare{padding:9px}.compare small{display:block;margin:0}footer button{font-size:14px;padding-inline:9px}#steps{display:none}#stage{font-size:11px}}

#list{min-height:37px;color:var(--green);padding:1px 8px;font-size:14px}
#list span{font-size:20px}
#price{display:grid;grid-template-columns:1fr 1fr .93fr;gap:6px;align-items:center;padding:5px 7px;background:#f1efde;border-radius:15px;margin:6px 0 11px}
#price button{font-size:15px;white-space:nowrap;padding:7px 4px;color:#536451}
#price button[aria-pressed=true]{background:var(--green);color:white;box-shadow:0 2px 4px #19413530}
#price button:disabled{opacity:1}
#price button:disabled:not([aria-pressed=true]){opacity:.55}
#price kbd{background:#fffef2}
#period{text-align:center;font-size:14px;line-height:1.4}
#period small{display:block;color:var(--moss);font-size:12px}
.head .warn,.refused .cost{color:var(--rust)}
#counters button.refused{background:#f7ebdf;border-color:#d6b6a1}
#counters .tag.no{background:#f7d6c8;color:#912612}
.cost b{display:inline}
.cost small{font-size:13px;font-weight:500;display:block}
#pickup{padding-block:6px}
#counters button{min-height:73px}
.till{padding-top:14px}
.supplies{padding-top:11px;margin:11px 0 9px}
#notice{margin-top:9px}
.compare select{display:block;width:100%;margin-top:5px}
dialog #start{font-size:14px}
fieldset{min-width:0}
fieldset label span{font-weight:700}
fieldset label span small{display:block;font-size:13px;color:var(--moss);font-weight:500}
#downloaded:empty{display:none}
#downloaded{font-size:13px;color:var(--green)}
@media(min-width:1011px){
  #metrics{padding:28px 0}
  .route{padding-top:24px;padding-bottom:30px}
  .shop{grid-template-columns:minmax(0,1.35fr) minmax(415px,1fr)}
}
@media(max-width:1010px){
 #price button{font-size:14px}
 #price button,#counters button{gap:5px}
 #counters button .cost{margin:0}
}
@media(max-width:790px){
 #price{padding:4px;margin:3px 0 6px}
 #price button{min-height:40px;font-size:14px}
 #list{font-size:13px;min-height:32px}
 #period{font-size:12px}
 #period small{font-size:11px}
 #counters button{min-height:56px}
 .cost small{font-size:12px}
 .supplies{padding-top:6px;margin:7px 0 4px}
 .till{padding:4px 10px}
 #pickup{padding-block:4px}
 #pickup .tag{padding-block:4px}
 #notice{margin-top:6px}
 .scene{overflow:hidden}
 .land{margin-top:-7%}
 .goals{font-size:13px}
 fieldset{margin-top:9px;padding-top:6px}
 fieldset label span{padding:8px 1px;font-size:14px}
 fieldset label span small{font-size:12px}
 footer{margin-top:10px}
 dialog{max-height:96dvh}
 .compare{padding:8px;margin-top:6px}
 .compare select{min-height:38px}
}
@media(max-width:420px){
 #price kbd{display:none}
 #counters button{gap:4px;padding-inline:6px}
 .dish small{white-space:nowrap}
 .tag{padding-inline:7px}
 #metrics{padding-block:6px}
 #counters button>svg{width:32px}
 table{font-size:12px}
 dialog{padding:12px}
 fieldset{gap:5px}
}
@media(max-width:360px){
 #counters button>svg{width:27px}
 #counters button{padding-inline:4px;gap:3px}
 #counters kbd{min-width:16px;font-size:12px}
 .head span{font-size:11px}
 .dish small{font-size:11px}
 .dish{min-width:82px}
 .cost svg{width:14px;height:18px}
 .cost small,.tag{font-size:12px}
 .tag{padding:6px}
 .till{padding-inline:7px}
 .goals{font-size:12px;gap:6px}
 .goals strong{font-size:11px}
 .land{margin-top:-10%}
 #period small,fieldset label span small{font-size:11px}
 #price{gap:3px}
 #price button{font-size:13px}
 #notice{font-size:12px}
 dialog h2{font-size:16px}
 .compare select,.compare p{font-size:13px}
 #pickup{gap:4px}
}
`
