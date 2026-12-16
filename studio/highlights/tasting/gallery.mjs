// 本地打开 HTML 也能读清单。无需服务、模块请求或远程字体。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {tastings} from './manifest.mjs'
import {root,sha,paths} from './replay.mjs'
import {shortCode,inspect} from './check-config.mjs'
import {captions} from './captions.mjs'
const {exact}=inspect()
const text=file=>readFileSync(root(file),'utf8')
const ledger=JSON.parse(text('./replays.json')),checks=JSON.parse(text('./checks.json'))
assert.equal(checks.replaysSha256,sha(text('./replays.json')))
assert.equal(checks.manifestHash,sha(JSON.stringify(tastings)))
const labels=['夜路弯道','水墨跳台','沙海穿环','雪地追逐','山野巡灯','球场对拍','建城开工','飞行节奏','闪避惯性']
const data=tastings.map((item,i)=>{
  const p=ledger.pairs[i]
  assert.equal(item.id,p.id)
  const out={...item,short:labels[i]}
  for(const [j,k] of paths.entries()){
    const {recipe,evidence,video}=p.takes[j]
    const {runs,rates,scores}=video
    const {engine,grade}=recipe.applied
    const sources=evidence.map(x=>x.title)
    const sample=shortCode(item,k)
    const cues=captions[sample]
    assert.equal(cues[0][0],0)
    assert.ok(cues.every(([n,s],idx)=>Number.isInteger(n)&&n<item.frames&&(!idx||n>cues[idx-1][0])&&s.trim().length>0&&s.length<=14))
    out[k]={...item[k],engine,sources,runs,rates,scores,recipeData:recipe,colors:grade?.slice(0,3),
      cues,sample:exact.includes(sample)?sample:null}
  }
  return out
})
const html=`<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src 'self' file:; img-src 'self' file:; style-src 'self' file:; script-src 'self' file:; base-uri 'none'; form-action 'none'">
<title>只换一款 · 造场对照放映室</title>
<link rel="stylesheet" href="./tasting.css">
<header><b><i aria-hidden="true"></i>造场出品</b><span>对照放映室</span><small id="nav-back">本地试映　/　09 组</small></header>
<main>
  <nav aria-label="选择对照组"></nav>
  <section class="lead">
    <div><b id="kind"></b><h1></h1><p id="effect"></p></div>
    <div class="meta">普通难度　·　种子 42　·　目标 5 分</div>
  </section>
  <div class="pair"></div>
  <div class="transport">
    <button id="play">同步播放</button>
    <button id="prev" aria-label="上一帧" title="上一帧">−1 帧</button>
    <button id="next" aria-label="下一帧" title="下一帧">+1 帧</button>
    <input type="range" min="0" step="1" value="0" aria-label="逐帧定位">
    <output></output>
    <button id="hero">看差别</button>
  </div>
  <p id="error" role="alert"></p>
  <p id="note"></p>
  <div class="recipes"></div>
  <footer>两边均从开局录制，画面来自造场原创游戏。方向键和空格由脚本输入，亮键表示截至当前帧的两次采样中按过该键。点击「试玩」从头操作，下载的 JSON 可导入工作台继续改。</footer>
</main>
<script type="application/json" id="pairs">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>
<script src="./player.js"></script>
</html>`
if(process.argv.includes('--save'))writeFileSync(root('./index.html'),html+'\n')
else assert.equal(text('./index.html'),html+'\n','预览页与清单不一致，请重建')
console.log('gallery',data.length,'pairs')

