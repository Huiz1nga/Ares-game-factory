// 仅供当前隔离浏览器演练。只转发已知静态资源、无源图片索引与内存中的组牌调用。
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {once} from 'node:events'
import {dispatch} from '../../api.mjs'

const types={html:'text/html',css:'text/css',mjs:'application/javascript',webp:'image/webp',svg:'image/svg+xml',png:'image/png'}
const root=new URL('../../../../',import.meta.url)
export async function site() {
  const app=createServer(async(req,res)=>{
    const send=(status,text='',type='text/plain')=>{
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'"})
      res.end(text)
    }
    try {
      const host='127.0.0.1:'+app.address().port
      if(req.headers.host!==host)return send(403)
      let path=req.url.split('?')[0]
      if(req.method==='POST'&&path==='/api/deck'&&req.headers.origin==='http://'+host) {
        let raw=''
        req.setEncoding('utf8')
        for await(const part of req){raw+=part;if(raw.length>262144)return send(413)}
        return send(200,JSON.stringify(await dispatch(JSON.parse(raw))),'application/json')
      }
      if(req.method!=='GET')return send(405)
      if(path==='/covers/index.json')return send(200,'{}','application/json')
      if(path==='/favicon.ico')return send(204)
      if(path.endsWith('/'))path+='index.html'
      const type=types[path.split('.').at(-1)]
      if(!type||!/^\/(studio|lab|library|media|production|fusion)\/[a-z0-9_./-]+$/i.test(path)||
        /\/(?:\.|private\b|tests?\b)/.test(path))return send(404)
      send(200,await readFile(new URL(path.slice(1),root)),type)
    } catch {send(400)}
  })
  app.listen(0,'127.0.0.1')
  await once(app,'listening')
  return {origin:'http://127.0.0.1:'+app.address().port,close(){app.close();app.closeAllConnections()}}
}
