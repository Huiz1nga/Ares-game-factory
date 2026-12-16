import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {records} from '../../../../library/live-catalog.mjs'
import {createScene} from '../index.mjs'
import {demo,dt,replay} from './matrix.mjs'

export function scan(){
  const all=new Map(),rates=new Map()
  const cfg={...demo,difficulty:'hard',feel:'weight',target:7}
  // 通过公开的产速与相邻两次报价区分所有初始经济参数。六种相邻报价各不相同。
  for(let seed=1;seed<=9999;seed++){
    const game=createScene({...cfg,pattern:'switch',seed}),first=game.snapshot()
    for(let i=0;i<240;i++)game.step(dt,{})
    const key=[first.mineRate,first.forgeRate,first.price,game.snapshot().price].join('/')
    if(!all.has(key))all.set(key,{seed,count:0})
    all.get(key).count++
    if(!rates.has(first.mineRate))rates.set(first.mineRate,seed)
  }
  assert.equal(rates.size,17)
  assert.equal(all.size,102)
  const output={}
  for(const pattern of ['sweep','switch','pulse']){
    const seeds=pattern==='switch'?[...all.values()].map(v=>v.seed):[...rates.values()]
    const tests=seeds.map(seed=>{
      const {tick,state}=replay({...cfg,pattern,seed})
      return {seed,tick,score:state.score,coins:state.coins,status:state.status}
    })
    output[pattern]={runs:tests.length,slowest:Math.max(...tests.map(t=>t.tick)),tests}
  }
  return {cfg,range:[1,9999],pricesAndRates:Object.fromEntries(all),output}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const tags=['增量','挂机游戏','放置与增量','自动化','工厂与自动化']
  const hits=records.filter(g=>g.play.some(t=>tags.includes(t)))
  const count=(games,labels)=>Object.fromEntries(labels.map(k=>[k,games.filter(g=>g.play.includes(k)).length]))
  const evidence={synthetic:true,human:false,source:createHash('sha256').update(readFileSync(new URL('../index.mjs',import.meta.url))).digest('hex'),
    records:records.length,unique:hits.length,tags:count(records,tags),also:count(hits,['资源管理','建造','基地建设','模拟','指向点击','休闲','农业','动作类 Rogue']),automaticAssignments:0,...scan()}
  if(process.argv.includes('--record'))writeFileSync(new URL('../evidence/observations.json',import.meta.url),JSON.stringify(evidence)+'\n')
  console.log(evidence.unique,evidence.tags,evidence.also)
  for(const [key,item] of Object.entries(evidence.output))console.log(key,item.runs,item.slowest)
}
