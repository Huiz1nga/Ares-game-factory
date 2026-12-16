import {session,show,digest} from './browser.mjs'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const id='remove-'+Date.now()
console.log(id)
const s=await session(id)
try{
  const p=await s.make(show)
  const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await p.waitForTimeout(310)}
  const button=name=>p.getByRole('button',{name,exact:true})
  const hit=async(name)=>{await button(name).tap();await p.waitForTimeout(320)}
  await tap(306,664)
  await tap(335,314)
  await tap(109,521)
  await p.waitForTimeout(1120)
  for(const name of ['接手这一步','向左','确认'])await hit(name)
  await s.shot(p,'before')
  const atFork=await p.getByText('2 / 5',{exact:true}).isVisible() && await p.getByText(/确认换走潮鲸/).isVisible()
  assert(atFork,'未到 2/5 升级')
  await hit('移除')
  await s.shot(p,'removed')
  const result={source:digest(show),atFork,restarted:await button('开始试玩').isVisible(),pinDisabled:await button('留给朋友这一步').isDisabled(),resetNotice:await p.getByText(/接力点已移除，分享版会从头开始/).isVisible(),errors:s.errors,blocked:s.blocked}
  console.log(result)
  fs.writeFileSync(path.join(s.out,'state.json'),JSON.stringify(result,null,2)+'\n')
  assert(result.restarted&&result.pinDisabled&&result.resetNotice&&!s.errors.length&&!s.blocked.length,'行为变化，请对照截图')
}finally{await s.close()}
