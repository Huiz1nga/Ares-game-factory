import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {packagePage,saveVersion} from '../pack.mjs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const html=read('index.html'), css=read('style.css')
const modules=['../../production/forge/harvest/index.mjs','art.mjs','app.mjs','pack.mjs'].map(read)
modules[3]=modules[3].split('export function packagePage(')[0]

test('站内只用外部脚本，下载件内联原控制器、果园和采收组件',()=>{
  assert.deepEqual(html.match(/<script\b[^>]*>/gi),['<script type="module" src="./main.mjs">'])
  assert.match(html,/href="\/studio\/highlights\/"/)
  assert.match(html,/href="\/studio\/forge\/"/)
  const page=packagePage(html,css,modules)
  assert.match(page,/<html data-offline="true"/)
  assert.equal(page.match(/<script\b/g).length,1)
  assert.ok(page.includes('<style>'+css+'</style>'))
  for (const source of modules) assert.ok(page.includes(source.replace('export function ','function ')))
  assert.doesNotMatch(page,/<script[^>]*src=|<link rel="stylesheet"|\/studio\/|fetch\(|\bimport\s+|<nav>/i)
})

test('缺少资源、入口变化或提前结束标签时不生成残页',()=>{
  assert.throws(()=>packagePage(html,css,modules.slice(1)),/素材不完整/)
  assert.throws(()=>packagePage(html,css+'</style>',modules),/素材不完整/)
  assert.throws(()=>packagePage(html,css,[...modules.slice(0,3),modules[3]+'</script>']),/模块格式不匹配/)
  assert.throws(()=>packagePage(html,css,['',...modules.slice(1)]),/模块格式不匹配/)
  assert.throws(()=>packagePage(html.replace('main.mjs','missing.mjs'),css,modules),/页面缺少入口/)
})

test('拒绝非白名单难度或目标，不把未生效的配置写入文件',()=>{
  for (const difficulty of ['easy','normal','hard']) {
    for (const target of ['3',4,8,null]) assert.throws(()=>saveVersion(html,{difficulty,target}),/关卡设置无效/)
  }
  assert.throws(()=>saveVersion(html,{difficulty:'turbo',target:5}),/关卡设置无效/)
  assert.throws(()=>saveVersion('',{difficulty:'hard',target:5}),/离线模板不匹配/)
})
