const titles={alpine:'雪岭',ink:'水墨江山',neon:'夜色都市',dusk:'暖色沙海'}
const style={native:'引擎原景',world:'加世界层',paper:'纸纹',spectrum:'取色',pixel:'像素',deep:'深色',deepGrade:'深色与取色'}
const rating={pass:'两项都达到',structure:'落笔不足',edges:'边缘不足',both:'两项都不足'}
const seq=a=>a.map(x=>x==null?'—':x.toFixed(3)).join(' · ')
const label=t=>style[t]||style[t.replace('Plain','')]+'，诊断时关闭保护'
function section({title,engine,pattern,world,to,rows},i){
  const id=(i+1).toString().padStart(2,'0')
  return '<article id="s'+id+'"><div class="bar"><b>场景 '+id+'</b> <span>'+engine+' / '+pattern+'</span><button class="flip">只看左侧</button><button class="compare">只看上排</button></div>'+
    rows.map(r=>'<a class="pair" href="'+r.filename+'" target="_blank" rel="noopener"><img alt="场景 '+id+' 的世界对照，打开原始尺寸" width="1920" height="540" src="'+r.filename+'"></a>').join('')+
    '<details><summary>查看世界、画法与量尺结果</summary><p>'+title+'　'+titles[world]+' → '+titles[to]+'</p>'+
    rows.map((r,j)=>'<p><b>'+(j?'下':'上')+'排　'+r.side+'　'+label(r.style)+'</b>　'+rating[r.reason]+'　'+r.ticks+' 个逻辑步<br>落笔 '+seq(r.structure)+'<br>边缘 '+seq(r.edges)+'<br>末帧共有 '+r.points[2].common+' / '+r.points[2].union+' 个落笔格，逐帧与稀疏绘制相差 '+r.delta.join('、')+' 像素。</p>').join('')+'</details></article>'
}
export function gallery(panels){
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\' file:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'">'+
  '<title>换了世界，哪些地方看得出来？</title><style>'+
  '*{box-sizing:border-box}body{background:#10161e;color:#e8efef;margin:4vw auto 6em;padding:0 3vw;max-width:1580px;font:16px/1.7 system-ui,sans-serif}header{max-width:780px}h1{line-height:1.2;font-size:clamp(24px,4vw,46px);letter-spacing:.02em}p,span{color:#b5c6d3}a,summary,header b{color:#87dfca}button,summary{cursor:pointer;font:inherit}button{color:inherit;background:#263442;border:1px solid #556273;padding:4px 14px;border-radius:30px;margin-left:4px}button:hover{background:#405569}button:focus-visible,a:focus-visible,summary:focus-visible{outline:2px solid #f4d57f}article{border-top:1px solid #425265;padding-top:18px;margin-top:3em}.bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:14px}span{margin-right:auto}img{height:auto;display:block;width:100%}.pair{display:block;overflow:hidden;margin:5px 0}.left img,.right img{width:200%}.right img{transform:translateX(-50%)}.upper .pair+.pair,.lower .pair:first-of-type{display:none}details{padding:10px 0}details p{display:inline-block;vertical-align:top;margin:8px 2em 8px 0}details p:first-of-type{display:block;color:#fff}details b{color:#eee}@media(max-width:600px){body{font-size:14px}.bar span{flex-basis:60%}.bar button{margin:6px 4px 0 0}}'+
  '</style><header><b>造场　/　公开合成场景 · 第 60 显示帧</b><h1>换了世界，哪些地方看得出来？</h1>'+
  '<p>先看同一排的左右两幅，再切换上下排。试着说出除色调和文字以外的两个地标，并找出下一步要操作的位置。手机上可在同一位置交替看单幅。点击图片打开原图。</p>'+
  '<p>这些是从固定场景中选出的差异与反例，不能用来估算出现概率。页面不记录回答。<a href="REPORT.md">查看分母与统计</a></p></header>'+
  panels.map(section).join('')+
  '<script>for(const card of document.querySelectorAll("article")){function cycle(sel,a,b,labels){let n=0;const btn=card.querySelector(sel);btn.onclick=()=>{n=(n+1)%3;card.classList.toggle(a,n===1);card.classList.toggle(b,n===2);btn.textContent=labels[n]}}cycle(".flip","left","right",["只看左侧","切到右侧","恢复左右"]);cycle(".compare","upper","lower",["只看上排","切到下排","恢复两排"])}</script></html>'
}
