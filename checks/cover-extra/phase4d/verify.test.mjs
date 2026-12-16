import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {entries} from '../../../library/volumes/phase4d/entries.mjs';
import {records} from '../../../library/registry.mjs';

const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const volumeRoot = '../../../library/volumes/';
const covers = await read(volumeRoot + 'phase4d/covers.json');
const {products} = await read('sources.json');
const requests = await read('requests.json');
import {entries as previous} from '../../../library/volumes/phase4c/entries.mjs';
const previousCovers = await read(volumeRoot + 'phase4c/covers.json');
const images = await read('images.json');
const normalize = s => s.replace(/[™®©]/gu, '').normalize('NFKC').toLowerCase()
  .replace(/[^a-z0-9\p{Script=Han}]/gu, '');
const names = g => [g.title, g.en, ...(g.aliases || [])].filter(Boolean).map(normalize).filter(Boolean);
const unique = xs => assert.equal(new Set(xs).size, xs.length, 'duplicate values: ' + xs.join(' / '));
const groups = new Set(records.map(g => g.group));
const sha256 = s => createHash('sha256').update(s).digest('hex');
const ids = entries.map(g => g.id);

test('40 independent edited records and complete one-to-one evidence', () => {
  assert.equal(entries.length, 40);
  unique(ids);
  unique(entries.map(g => g.steamId));
  unique(entries.map(g => g.summary));
  for (const src of [covers, products, images.checks]) {
    assert.deepEqual(Object.keys(src).sort(), [...ids].sort());
  }
  assert.equal(new Set(entries.map(e => e.group)).size, 8);
  for (const e of entries) {
    assert.match(e.id, /^phase4d-[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(e.origin, 'edited');
    assert.ok(groups.has(e.group), e.id);
    assert.ok(Number.isInteger(e.year) && e.year >= 1970 && e.year <= 2026, e.id);
    assert.ok(Number.isInteger(e.steamId) && e.steamId > 0);
    for (const s of [e.title, e.series, e.genre, e.summary]) assert.match(s, /\p{Script=Han}/u);
    assert.ok(e.en && e.aliases.length > 0);
    unique(names(e));
    unique(e.platforms);
    for (const tags of [e.art, e.play]) {
      assert.ok(tags.length >= 2 && tags.length <= 4);
      unique(tags);
      for (const tag of tags) assert.match(tag, /^[\p{Script=Han}]{2,10}$/u);
    }
    assert.ok([...e.summary].length >= 20 && [...e.summary].length <= 65, e.id);
    assert.deepEqual(e.stores, ['Steam']);
    assert.equal(e.url, 'https://store.steampowered.com/app/' + e.steamId + '/');
  }
});

test('no Steam, edition, id or normalized title/alias conflict in the registry, raw volumes or Steam index', async t => {
  const oldIds = new Set(), apps = new Set(), labels = new Map();
  const add = g => {
    if (g.id) oldIds.add(g.id);
    const id = g.steamId || g.url?.match(/steampowered\.com\/app\/(\d+)/)?.[1];
    if (id) apps.add(Number(id));
    for (const s of names(g)) labels.set(s, g.id || g.en || g.title);
    for (const ed of g.editions || []) add(ed);
  };
  // Once integrated, ignore only this batch's own records if they have the same identity.
  const baseline = records.filter(r => !entries.some(g =>
    g.id === r.id && g.steamId === r.steamId && g.en === r.en && g.title === r.title));
  baseline.forEach(add);
  previous.forEach(add);
  const steam = await read('../../../library/steam-index.json');
  for (const [steamId, en, title] of steam) add({steamId, en, title});
  let count = 0, rows = 0;
  for (const d of await readdir(new URL(volumeRoot, import.meta.url), {withFileTypes:true})) {
    if (!d.isDirectory() || d.name === 'phase4d') continue;
    let games;
    try { games = await read(volumeRoot + d.name + '/games.json'); }
    catch (err) { if (err.code === 'ENOENT') continue; throw err; }
    count++;
    rows += games.length;
    games.forEach(add);
  }
  t.diagnostic(JSON.stringify({baseline:baseline.length, phase4c:previous.length, steam:steam.length, volumes:count, rows}));
  for (const e of entries) {
    assert.ok(!oldIds.has(e.id), e.id);
    assert.ok(!apps.has(e.steamId), e.id);
    for (const s of names(e)) assert.ok(!labels.has(s), [e.id, s, labels.get(s)].join(' / '));
    add(e);
  }
});

test('Steam product ID, type, language, page identity, release and platform evidence', () => {
  assert.deepEqual(requests.map(r => r.lang).sort(), ['english','schinese']);
  for (const request of requests) {
    const url = new URL(request.url);
    assert.equal(url.origin + url.pathname, 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/');
    const data = JSON.parse(url.searchParams.get('input_json'));
    assert.equal(data.context.language, request.lang);
    assert.equal(request.code, 200);
    for (const g of entries) assert.ok(data.ids.some(it => it.appid === g.steamId));
  }
  for (const g of entries) {
    const p = products[g.id];
    assert.equal(p.appid, g.steamId);
    assert.equal(p.type, 0);
    assert.equal(p.itemType, 0);
    assert.ok(p.visible && p.zh && p.en && p.developer.length, g.id);
    assert.equal(p.en.replace(/[™®]/g,''), g.en);
    assert.equal(p.status, 200);
    assert.match(p.mime, /^text\/html/);
    assert.equal(p.pageId, g.steamId);
    assert.equal(p.pageTitle, p.en + ' on Steam');
    assert.deepEqual(g.platforms.filter(s => ['Windows','macOS','Linux'].includes(s)), p.desktop);
    const steamYear = new Date(p.steamReleaseUnix * 1000).getUTCFullYear();
    const pageYear = Number(p.dateShown.slice(-4));
    const apiOriginal = p.originalReleaseUnix && new Date(p.originalReleaseUnix * 1000).getUTCFullYear();
    assert.ok(pageYear === steamYear || pageYear === apiOriginal, g.id);
    if (pageYear !== steamYear) assert.equal(pageYear, g.year);
    assert.equal(g.year, p.originalYear ?? steamYear);
    if (g.year !== steamYear || g.platforms.length > p.desktop.length) {
      assert.ok(p.additional?.length > 0, g.id);
      for (const a of p.additional) assert.equal(new URL(a).protocol, 'https:');
    }
  }
});

test('publisher Steam assets match page metadata and decoded GET results', () => {
  assert.equal(images.method, 'GET');
  unique(Object.values(covers).map(x => x.url));
  unique(Object.values(images.checks).map(x => x.sha256));
  for (const g of entries) {
    const c = covers[g.id], p = products[g.id], r = images.checks[g.id];
    assert.deepEqual(Object.keys(c).sort(), ['source','title','url']);
    assert.equal(c.source, g.url);
    assert.equal(c.title, p.en);
    assert.equal(c.url, p.asset);
    const u = new URL(c.url);
    assert.equal(u.origin, 'https://shared.fastly.steamstatic.com');
    assert.ok(u.pathname.startsWith('/store_item_assets/steam/apps/' + g.steamId + '/'));
    assert.equal(r.hash, sha256(JSON.stringify(c)));
    assert.ok(r.ok && r.status === 200 && r.bytes >= 1024 && r.bytes <= 6*1024*1024);
    assert.match(r.sha256, /^[a-f0-9]{64}$/);
    assert.equal(r.mime, 'image/jpeg');
    assert.equal(r.format, 'JPEG');
    const header = [21000,13600,13500,13530,3330,3390].includes(g.steamId);
    assert.equal(p.field, header ? 'header' : 'og:image');
    assert.deepEqual([r.width,r.height], header ? [460,215] : [616,353]);
  }
});

test('no mismatched targets in existing cover manifests', async t => {
  const prior = new Set(Object.values(previousCovers).flatMap(c => [c.source,c.url]));
  for(const g of entries) {
    assert.ok(!prior.has(g.url) && !prior.has(covers[g.id].url) && !previousCovers[g.id],g.id);
  }
  const path = '../../../library/covers/';
  const files = (await readdir(new URL(path, import.meta.url))).filter(x => x.endsWith('.json'));
  for (const file of files) {
    const rows = await read(path + file);
    const sourceToId = new Map(Object.entries(rows).filter(([,v]) => v.source).map(([id,v]) => [v.source,id]));
    for (const g of entries) {
      const existing = sourceToId.get(g.url);
      if (existing) assert.equal(existing, g.id, file);
      if (rows[g.id]) assert.deepEqual(rows[g.id], covers[g.id], file);
      if (file === 'steam.json' && rows[g.steamId]) {
        assert.equal(rows[g.steamId][3], covers[g.id].title, file);
      }
    }
  }
  t.diagnostic('Checked ' + files.length + ' cover manifests.');
});

test('live catalogue and closed cover index resolve every phase4d ID without network access',async t=>{
  const {records:active}=await import('../../../library/live-catalog.mjs');
  const {serveCover}=await import('../../../cover-server.mjs');
  let status, contentType, manifest;
  await serveCover('/covers/index.json',{method:'GET'},{
    writeHead(code,headers){status=code;contentType=headers['content-type'];},
    end(raw){manifest=JSON.parse(raw);}
  },{});
  assert.equal(status,200);
  assert.match(contentType,/^application\/json/);
  const byId=new Map(active.map(g=>[g.id,g]));
  assert.equal(byId.size,active.length);
  for(const g of entries){
    assert.deepEqual(byId.get(g.id),g);
    assert.equal(manifest[g.id],g.url,g.id);
  }
  t.diagnostic(JSON.stringify({live:active.length,phase4dMatched:entries.length}));
});
