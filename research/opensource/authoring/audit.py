"""造场 F 批公开证据索引。默认离线，--online 仅匿名复核本批锁定文本。"""
import argparse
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
    known, prior, post_ids = set(), set(), set()
    history = {}
    for path in ['records.json', 'growth/records.json', 'scale/records.json',
                 'regimes/records.json', 'engine-notes/notes.json', 'transfer/catalog.json', 'playbook/records.json']:
        prev = read(path)
        if isinstance(prev, list):
            items = prev + [p['comparison'] for p in prev if isinstance(p.get('comparison'), dict)]
        else:
            items = prev.get('candidates', prev.get('newEvidence', []))
            post_ids.update(p['url'].split('/')[-1] for p in prev.get('xPosts', []))
        for row in items:
            name = row['source'].casefold()
            known.update(n.casefold() for n in [name, *row.get('aliases', [])])
            if re.fullmatch(r'[\w.-]+/[\w.-]+', name):
                prior.add(name)
                if path.split('/')[0] in ['regimes', 'scale', 'playbook']:
                    history[(name, path.split('/')[0])] = row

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

    linked, extra = {}, set()
    for row in db['evidence']:
        name = row['source'].casefold()
        require(name not in current, '重复来源 ' + name)
        if row['origin'] == 'authoring':
            require(name not in known, '增量撞历史库 ' + name)
            extra.add(name)
        else:
            old = history[(name, row['origin'])]
            require(old['version'] == row['version'] and old['files'] == row['files'], name)
            require(old['license']['evidence'] == row['license']['evidence'] and
                    old['license']['code'] == row['license']['code'], name)
        current[name] = row
        require(row['license']['code'] and row['license']['assets'], name)
        evidence(row, row['license']['evidence'], False)
        linked[name] = set()
        for f in row['files']:
            evidence(row, f, True)
            linked[name].update(f['links'])

    ids, used, urls = set(), set(), set()
    for rule in db['mechanisms']:
        n = rule['source'].casefold()
        require(rule['id'] not in ids and rule['symbol'] and rule['observed'], rule['id'])
        require(rule['url'] in linked[n] and rule['url'] not in urls, rule['url'])
        urls.add(rule['url'])
        used.add(n)
        ids.add(rule['id'])
    require(12 <= len(ids) <= 20 and used == set(current), '覆盖错误')
    posts = db['xPosts']
    require(len({p['url'] for p in posts}) == len(posts) == 2, '原帖数量')
    for p in posts:
        known_post = p['url'].split('/')[-1] in post_ids
        require(known_post == (p['origin'] != 'authoring'), '原帖排重')
        row = current[p['source'].casefold()]
        require(p['version'] == row['version'] and p['url'].startswith(p['profile'] + '/status/'), p['url'])
        require(p['redirect']['to'] in ['https://github.com/' + row['source'] + '/releases/tag/' + v
                                        for v in ('2.0','v0.2.0')], '发行页不是该仓')
    print(f"机制 {len(ids)}，来源 {len(current)}，复引 {len(current)-len(extra)}，新增 {len(extra)}")
    print(f"历史 {len(prior)}，合计 {len(prior | extra)}。锁定文本 {len(jobs)}，X 原帖 {len(posts)}。")
    return jobs, posts


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--online', action='store_true')
    args = parser.parse_args()
    jobs, posts = audit(read('authoring/mechanisms.json'))
    if args.online:
        for p in posts:
            data, body = xmeta(p['url'])
            require(data['date'] == p['date'] and p['redirect']['from'] in body and data['oembed'] == p['oembed'], p['url'])
            status, _, html = get(p['redirect']['to'])
            require(status == 200 and ('/commit/' + p['version']).encode() in html, '发行页提交变化')
            print('发行页与提交对应', p['version'])
        sys.exit(remote(jobs, posts))
