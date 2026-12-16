"""造场 G 批公开证据索引。默认离线，--online 仅匿名复核本批锁定文本。"""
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

    for path in ['records.json', 'growth/records.json', 'scale/records.json',
                 'regimes/records.json', 'engine-notes/notes.json', 'transfer/catalog.json', 'playbook/records.json', 'authoring/mechanisms.json']:
        prev = read(path)
        if isinstance(prev, list):
            items = prev + [p['comparison'] for p in prev if isinstance(p.get('comparison'), dict)]
        else:
            items = prev.get('candidates', prev.get('newEvidence', prev.get('evidence', [])))
            post_ids.update(p['url'].split('/')[-1] for p in prev.get('xPosts', []))
        for row in items:
            name = row['source'].casefold()
            known.update(n.casefold() for n in [name, *row.get('aliases', [])])
            if re.fullmatch(r'[\w.-]+/[\w.-]+', name):
                prior.add(name)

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

    from collections import Counter
    classes = Counter()
    tracks = Counter()
    for row in db['candidates']:
        ids = {s.casefold() for s in [row['source'], *row['aliases']]}
        key = row['id']
        require(not ids.intersection(known) and key not in current, '重复 ' + key)
        known.update(ids)
        current[key] = row
        for field in ['symbol', 'observed', 'decision', 'limit', 'owner', 'evidenceLevel']:
            require(row[field].strip(), key + '/' + field)
        require(row['url'] == row['files'][0]['links'][0] and row['license']['code'], key)
        evidence(row, row['license']['evidence'], False)
        for f in row['files']:
            evidence(row, f, True)
        classes[row['kind']] += 1
        tracks[row['loop']] += 1
    require(20 <= classes['game'] <= 35 and set(tracks)=={'dispatch','freight','calendar','drift','bounce','perform'}, '分类')
    posts = db['xPosts']
    require(len(posts)==2, '原帖')
    for p in posts:
        pid = p['url'].split('/')[-1]
        require(pid not in post_ids and p['url'].startswith(p['profile'] + '/status/'), p['url'])
        post_ids.add(pid)
        row = current[p['id']]
        if 'port' in p:
            port=p['port']
            require(port['source'] in row['aliases'], '移植排重')
            require(p['redirect']['to'] == 'https://github.com/'+port['source']+'/releases', '移植首跳')
            require(port['release']==p['redirect']['to']+'/tag/v5.1-nx1', '移植版')
            for f in port['files']:
                evidence(port,f,True)
            require(port['files'][1]['sha256']==row['files'][0]['sha256'], '判定文件不一致')
        else:
            require(p['redirect']['to']=='https://github.com/'+row['source'], '原帖目标')
    print(f"历史 {len(prior)}，新增 {len(current)}，合计 {len(prior)+len(current)}。文本 {len(jobs)}，原帖 {len(posts)}。")
    print(dict(classes), dict(tracks))
    return jobs,posts,current


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--online',action='store_true')
    args=parser.parse_args()
    jobs,posts,current=audit(read('loops/records.json'))
    if args.online:
        for p in posts:
            meta,body=xmeta(p['url'])
            require(p['redirect']['from'] in body and p['date']==meta['date'] and p['oembed']==meta['oembed'],p['url'])
            if 'port' in p:
                port=p['port']
                require(('/commit/'+port['version']).encode() in get(port['release'])[2], '移植发布页变化')
                link=raw(port['source'],port['version'],port['files'][0]['path'])
                require(current[p['id']]['version'].encode() in get(link)[2], '上游修订变化')
        sys.exit(remote(jobs,posts))
