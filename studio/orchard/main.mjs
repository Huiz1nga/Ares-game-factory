import {createHarvest} from '../../production/forge/harvest/index.mjs'
import {createArt} from './art.mjs'
import {mountOrchard} from './app.mjs'
import {packagePage,saveVersion} from './pack.mjs'

let template
async function source(path) {
  const response=await fetch(new URL(path,import.meta.url),{cache:'no-store'})
  if (!response.ok) throw Error('缺少离线文件')
  return response.text()
}
async function download(config) {
  if(!template) {
    const [html,css,...modules]=await Promise.all([
      './index.html','./style.css','../../production/forge/harvest/index.mjs','./art.mjs','./app.mjs','./pack.mjs'
    ].map(source))
    // Only the save helper belongs in the offline bundle. The builder stays here.
    modules[3]=modules[3].split('export function packagePage(')[0]
    template=packagePage(html,css,modules)
  }
  saveVersion(template,config)
}

mountOrchard(createHarvest,createArt,download)
