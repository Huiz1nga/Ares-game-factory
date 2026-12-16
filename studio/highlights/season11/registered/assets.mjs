// 限定公开产品资源的本地管道应答。只为测试进程返回文件，不监听端口。
import assert from 'node:assert/strict'
import {readFileSync,realpathSync,existsSync} from 'node:fs'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=realpathSync(fileURLToPath(new URL('../../../../',import.meta.url))).replace(/[\\/]$/,'')
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.mp4':'video/mp4','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}
export const host='http://127.0.0.1'

export async function localAssets(request,route){
  await route(async({requestId,request:r})=>{
    const u=new URL(r.url)
    const rel=decodeURIComponent(u.pathname).slice(1)+(u.pathname.endsWith('/')?'index.html':'')
    const send=(code,body=Buffer.alloc(0),more=[])=>request('Fetch.fulfillRequest',{requestId,responseCode:code,body:body.toString('base64'),
      responseHeaders:[...more,{name:'Content-Length',value:String(body.length)},{name:'Content-Type',value:mime[extname(rel)]||'text/plain'}]})
    if(u.origin!==host||r.method!=='GET')throw Error('禁止外部请求')
    if(rel==='favicon.ico')return send(204)
    if(!/^(studio|production|library|fusion|covers)\/[\w./-]+$/.test(rel)||/(^|\/)\.|audit|benchmark|first-draw|\.private|\.scratch|\.vault|blind|reserve/i.test(rel)||!mime[extname(rel)])return send(404)
    const file=resolve(root,rel)
    if(!existsSync(file))return send(404)
    assert.ok(realpathSync(file).startsWith(root+sep))
    const body=readFileSync(file)
    if(extname(rel)!=='.mp4')return send(200,body)
    const accept={name:'Accept-Ranges',value:'bytes'}
    const range=/^bytes=(\d+)-(\d*)$/.exec(r.headers.Range||r.headers.range||'')
    if(!range)return send(200,body,[accept])
    const start=+range[1],end=Math.min(body.length-1,range[2]?+range[2]:body.length-1)
    if(start>end)return send(416)
    return send(206,body.subarray(start,end+1),[accept,{name:'Content-Range',value:'bytes '+start+'-'+end+'/'+body.length}])
  })
}
