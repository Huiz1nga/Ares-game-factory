const box=document.querySelector('#researchbox')
document.querySelector('#research')?.addEventListener('click',()=>box.showModal())
box?.addEventListener('click',e=>{if(e.target===box&&e.clientX!==0){ const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()}})
const shots=[...document.querySelectorAll('.backdrop img')]
const buttons=[...document.querySelectorAll('.sample')]
buttons.forEach((b,i)=>b.onclick=()=>{
 buttons.forEach((t,k)=>{t.setAttribute('aria-pressed',k===i);shots[k].classList.toggle('on',k===i)})
 const link=document.querySelector('#example')
 link.href='/studio/?seed='+['route','garden','grid'][i]
 link.textContent=['试试这条航线 ↗','开一家小店 ↗','走一趟迷宫 ↗'][i]
})

if(document.querySelector('#library-size'))import('../library/edition.mjs').then(({count})=>{document.querySelector('#library-size').textContent=count.toLocaleString('en-US')}).catch(()=>{})
