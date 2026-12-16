import {mountDecision} from './page.mjs'
const q=new URLSearchParams(location.search)
if(q.size===0||q.size===1&&['capital','volume'].includes(q.get('goal')))mountDecision(q.get('goal'))
else document.body.textContent='目标参数无效。请选择多赚每单或尽量不漏单。'
