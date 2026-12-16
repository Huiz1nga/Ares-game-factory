// Keep this checkout separate from any previously running studio.
process.env.ZAOCHANG_PORT ||= '47461'
const port=Number(process.env.ZAOCHANG_PORT)
if(!Number.isInteger(port)||port<1||port>65535)throw Error('ZAOCHANG_PORT 需要 1 到 65535 之间的整数')
await import('../server.mjs')
console.log('发现与接手  http://127.0.0.1:'+port+'/studio/highlights/')
console.log('三款创作室  http://127.0.0.1:'+port+'/studio/forge/')
console.log('像素机甲    http://127.0.0.1:'+port+'/lab/tidebreak/play/')
