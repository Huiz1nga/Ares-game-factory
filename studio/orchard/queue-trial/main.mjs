import {modules} from './package.mjs'
const source=await fetch(new URL('./style.css',import.meta.url))
if(!source.ok)throw Error('缺少样式文件')
modules[0](2,modules,await source.text())
