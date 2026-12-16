// Run manually. HEAD requests only, no image files or response bodies.
import {readFile} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
import {createHash} from 'node:crypto';

const base = new URL('../../../library/covers/phase4.json', import.meta.url);
const list = JSON.parse(await readFile(base, 'utf8'));
const hosts = new Set([
  'shared.fastly.steamstatic.com', 'www.nintendo.com', 'images.squarespace-cdn.com',
  'pixeltoys.com', 'gmedia.playstation.com', 'image.api.playstation.com',
  'store-images.s-microsoft.com', 'static.bandainamcoent.eu', 'img.konami.com'
]);
const queue = new Map();
for (const [id, item] of Object.entries(list)) {
  const u = new URL(item.url);
  if (u.protocol !== 'https:' || !hosts.has(u.hostname) || u.username || u.password || u.port || u.hash)
    throw Error('Unexpected host or URL for ' + id);
  if (!queue.has(u.hostname)) queue.set(u.hostname, []);
  queue.get(u.hostname).push([id,item]);
}

const result = {started:new Date().toISOString(), method:'HEAD', checks:{}};
async function inspect(items) {
  for (const [index,[id,item]] of items.entries()) {
    if (index) await pause(1100);
    const record = {sha256:createHash('sha256').update(JSON.stringify(item)).digest('hex')};
    result.checks[id] = record;
    const started = performance.now();
    try {
      const r = await fetch(item.url, {
        method:'HEAD', signal:AbortSignal.timeout(9500), redirect:'manual', credentials:'omit',
        headers:{Accept:'image/avif,image/webp,image/png,image/jpeg'}
      });
      record.status = r.status;
      record.type = r.headers.get('content-type')?.split(';')[0].trim() ?? null;
      record.length = r.headers.has('content-length') ? Number(r.headers.get('content-length')) : null;
      record.compatible = r.status === 200 && ['image/jpeg','image/png','image/webp','image/avif'].includes(record.type)
        && record.length >= 1024 && record.length <= 6*1024*1024;
    } catch (error) {
      record.error = error.cause?.code || error.name;
      record.compatible = false;
    }
    record.ms = Math.round(performance.now() - started);
    if (record.status === 403 || record.status === 429) break;
  }
}
const groups = [...queue.values()];
await Promise.all(Array.from({length:4}, async () => {
  while (groups.length) await inspect(groups.shift());
}));
result.finished = new Date().toISOString();
result.checks = Object.fromEntries(Object.keys(list).map(id => [id, result.checks[id] ?? {compatible:false,error:'host paused'}]));
console.log(JSON.stringify(result,null,2));
if (Object.values(result.checks).some(v => !v.compatible)) process.exitCode=1;
