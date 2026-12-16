"""造场 E 批公开证据索引。默认离线，--online 仅匿名复核本批锁定文本。"""
import argparse
from collections import Counter
from pathlib import Path

import re
import sys
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parent))
from verify import read, raw, require, remote, xmeta, get


def audit(db):
    require(db['base'] == '1f2755b', '基线变化')
    known, prior, pinned, post_ids = set(), set(), set(), set()
    history = {}
    for path in ['records.json', 'growth/records.json', 'scale/records.json',
                 'regimes/records.json', 'engine-notes/notes.json', 'transfer/catalog.json']:
        prev = read(path)
        if isinstance(prev, list):
            items = prev + [p['comparison'] for p in prev if isinstance(p.get('comparison'), dict)]
        else:
            items = prev.get('candidates', prev.get('newEvidence', []))
            post_ids.update(p['url'].split('/')[-1] for p in prev.get('xPosts', []))
            if path.startswith('regimes/'):
                history = {r['id']: r for r in prev['recipes']}
        for row in items:
            name = row['source'].casefold()
            known.update(n.casefold() for n in [name, *row.get('aliases', [])])
            if re.fullmatch(r'[\w.-]+/[\w.-]+', name):
                prior.add(name)
                if (re.fullmatch('[a-f0-9]{40}', row.get('commit') or row.get('version') or '') and
                        row.get('license', {}).get('evidence')):
                    pinned.add(name)

    jobs, current = {}, {}

    def evidence(row, f, anchor):
        source, version, path = row['source'], row['version'], f['path']
        href = raw(source, version, path)
        url = f'https://github.com/{source}/blob/{version}/' + quote(path)
        require(f['url'] == url and f['http'] == 200 and f['lines'] > 0, path)
        digest = f['sha256']
        require(re.fullmatch('[a-f0-9]{64}', digest) and jobs.setdefault(href, digest) == digest, href)
        if anchor:
            spans = f['ranges'].split(',')
            require(f['links'] == [url + '#L' + s.replace('-', '-L') for s in spans], path)
            for s in spans:
                require(re.fullmatch(r'\d+(-\d+)?', s), s)
                parts = [int(x) for x in s.split('-')]
                require(1 <= parts[0] <= parts[-1] <= f['lines'], s)

    for row in db['candidates']:
        name = row['source'].casefold()
        k = row['id']
        require(k not in current and name not in known, '重复仓或 ID ' + name)
        known.add(name)
        current[k] = row
        for field in ['owner', 'topic', 'symbol', 'observed', 'hypothesis', 'limit']:
            require(row[field].strip(), k + ' ' + field)
        require(row['kind'] in ('game', 'mixed', 'sample', 'tool'), k)
        require(row['level'] in ('A', 'B', 'C') and row['license']['code'], k)
        require(row['level'] != 'C' or row['kind'] in ('mixed', 'sample'), k)
        require(row['url'] == row['files'][0]['links'][0], k)
        evidence(row, row['license']['evidence'], False)
        for f in row['files']:
            evidence(row, f, True)
        paths = {f['path'] for f in row['files'] if not re.search('readme|copying|notices', f['path'], re.I)}
        require(len(paths) >= (2 if row['level'] == 'A' else 1), k)

    posts = db['xPosts']
    for p in posts:
        row = current[p['id']]
        pid = p['url'].split('/')[-1]
        require(pid not in post_ids and p['url'] == p['profile'] + '/status/' + pid, pid)
        post_ids.add(pid)
        require(p['source'] == row['source'] and p['version'] == row['version'], pid)
        require(p['http'] == 200 and re.fullmatch('[a-f0-9]{64}', p['bodySha256']), pid)
        require(p['redirect']['to'] in ['https://github.com/' + row['source'] + suffix
                                        for suffix in ('', '.git', '/releases/tag/v0.2.0')], pid)
    require(len(posts) == 4, 'X 条目缺失')
    categories = Counter(p['kind'] for p in current.values())
    levels = Counter(p['level'] for p in current.values())
    require(categories['game'] >= 25, '游戏数量不足')
    print('历史唯一仓', len(prior), '历史固定且许可留证', len(pinned))
    print('新增', len(current), dict(categories), dict(levels), '累计', len(prior)+len(current))
    print('本批唯一文本', len(jobs), '原帖', len(posts), '首跳', len(posts))
    cards = read('playbook/contrasts.json')
    seen = set()
    module = (HERE/'index.mjs').read_text(encoding='utf-8')
    subjects = {c['source']: c for c in read('regimes/records.json')['candidates']}
    shared = set()
    for c in cards:
        require(c['id'] not in seen and c['refs'] and c['previous'], c['id'])
        seen.add(c['id'])
        for key in ['question', 'parameters', 'plan', 'accept', 'avoid']:
            require(c[key].strip(), key)
        for fn in c['functions']:
            require('export function ' + fn + '(' in module, fn)
        for rid in c['refs']:
            require(current[rid]['level'] != 'C', '证据不足 ' + rid)
        for rid in c['previous']:
            r = history[rid]
            p = subjects[r['source']]
            shared.add(p['source'])
            require(r['version'] == p['version'], rid)
            evidence(p, p['license']['evidence'], False)
            links = set()
            for f in p['files']:
                evidence(p, f, True)
                links.update(f['links'])
            require(set(r['evidence']) <= links, rid)
    require(len(seen) == 8, '对照数不符')
    print('定量对照', len(seen), '历史复引仓', len(shared), '合计文本', len(jobs))
    return jobs, posts


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--online', action='store_true', help='只读固定文本、X 官方嵌入及首跳')
    args = parser.parse_args()
    jobs, posts = audit(read('playbook/records.json'))
    if args.online:
        for p in posts:
            data, body = xmeta(p['url'])
            require(data['oembed'] == p['oembed'] and p['redirect']['from'] in body and data['date'] == p['date'], p['url'])
            if p['redirect']['to'].endswith('/releases/tag/v0.2.0'):
                status, _, html = get('https://github.com/' + p['source'] + '/releases/tag/v0.2.0')
                require(status == 200 and ('/commit/' + p['version']).encode() in html, '发行页提交变化')
                print('额外校验发行页固定提交', p['version'])
        sys.exit(remote(jobs, posts))
