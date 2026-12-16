import {localPage} from './local-page.mjs'
import assert from 'node:assert/strict'
const b=await localPage()
const routes=[
 ['两地实时玩同一局','这局需要实时同步'],
 ['共用一台设备','轮流操作','需要轮流交接'],
 ['共用一台设备','两人同时按不同的键','需要两套独立输入'],
 ['发给姐姐，各玩一份','亲手做巧克力','保留手作要求'],
 ['发给姐姐，各玩一份','经营店铺，接单和定价','保留经营要求'],
 ['发给姐姐，各玩一份','保留原话，暂不选','暂不选择']
]
try{
 await b.load(true)
 const tap=async label=>{
  const r=(await b.cards()).find(row=>row[1]===label)
  assert.ok(r&&!r[4],label)
  await b.touch(r[2],r[3])
 }
 for(const row of routes){
  assert.equal(await b.read('document.querySelector("h1").innerText'),'你们想怎么一起玩？')
  for(const key of row.slice(0,-1))await tap(key)
  assert.equal(await b.read('document.querySelector("h1").innerText'),row.at(-1))
  assert.equal(await b.read('document.querySelector("nav").childElementCount'),0)
  assert.ok(await b.read('document.body.innerText.includes("想和姐姐一起做手工巧克力。")'))
  assert.ok(await b.read('document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight'))
  await tap('上一步')
  assert.ok(await b.read('document.querySelector("nav").childElementCount>0'))
  await tap('重置')
  console.log('示意页触屏',row.at(-1),'OK')
 }
}finally{await b.close()}
