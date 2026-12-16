"""造场第 11 轮 C 批研究卡核验。默认离线，--online 仅匿名 GET 固定文本和短链首跳。"""
import argparse
import json
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re
import sys
from urllib.parse import quote

# 复用同工程自有研究工具，无需安装依赖，不会访问业务服务。
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from verify import raw, read, require, get, sha, xmeta, shortlink


def inspect_cards(db):
    prior = read('records.json')
    growth = read('growth/records.json')
    notes = read('engine-notes/notes.json')
    scale = read('scale/records.json')
    old = scale['candidates'] + prior['candidates'] + growth['candidates'] + notes
    old += [n['comparison'] for n in notes if isinstance(n.get('comparison'), dict)]
    reserved = {c['source'].casefold() for c in old if 'source' in c}
    used = {r['id'] for r in read('recipes.json') + scale['recipes'] + growth['recipes'] + notes}
    previous_posts = {p['url'].split('/')[-1] for p in prior['xPosts'] + growth['xPosts'] + scale['xPosts']}
    jobs, projects, anchors, cards = {}, {}, {}, {}
    tracks = {k: [] for k in ('readability', 'touch', 'retry', 'feel', 'sound', 'difficulty', 'generation', 'economy')}
    require(db['stepHz'] == 60 and db['base'] == '1f2755b', '基准发生变化')

    def evidence(source, version, f, spans=True):
        loc = raw(source, version, f['path'])
        prefix = f'https://github.com/{source}/blob/{version}/' + quote(f['path'])
        require(f['url'] == prefix and f['http'] == 200 and f['lines'] > 0, prefix)
        digest = f['sha256']
        require(re.fullmatch('[a-f0-9]{64}', digest) and jobs.setdefault(loc, (digest, f['lines'])) == (digest, f['lines']), loc)
        if not spans:
            return []
        expected = []
        for span in f['ranges'].split(','):
            require(re.fullmatch(r'[1-9]\d*(-[1-9]\d*)?', span), prefix)
            ends = list(map(int, span.split('-')))
            require(ends[0] <= ends[-1] <= f['lines'], prefix)
            expected.append(prefix + '#L' + span.replace('-', '-L'))
        require(f['links'] == expected, prefix)
        return expected

    for c in db['candidates']:
        src, version, key = c['source'], c['version'], c['id']
        require(src.casefold() not in reserved and key not in projects, '重复项目 ' + src)
        for name in [src, *c['aliases']]:
            require(name.casefold() not in reserved, '重复项目或历史仓名 ' + name)
            reserved.add(name.casefold())
        projects[key] = c
        require(c['url'] == 'https://github.com/' + src and c['author'] and c['access'], src)
        lic = c['license']
        require(lic['assets'] and lic['code'] and lic['evidence'], src)
        evidence(src, version, lic['evidence'], False)
        anchors[key] = {u for f in c['files'] for u in evidence(src, version, f)}
        require(anchors[key] and c['recipes'], key)
    for r in db['recipes']:
        key, rid = r['projectId'], r['id']
        c = projects[key]
        require(rid not in used and rid not in cards, '重复规则 ' + rid)
        require(all(r[p] == c[p] for p in ('source', 'version', 'author')), rid)
        require(r['license'] == c['license']['code'] and r['assetScope'] == 'no-import', rid)
        require(r['state'] == 'proposal' and r['path'] is None, rid)
        require(r['url'] == r['evidence'][0] and set(r['evidence']) == anchors[key], rid)
        require(all(r[p].strip() for p in ('units', 'title', 'symbol', 'observed', 'proposal',
                                           'check')), rid)
        tracks[r['track']].append(rid)
        cards[rid] = r
    require(len(projects) >= 40 and len(cards) >= len(projects), '未达项目目标')
    require({'Godot', 'Unity', 'Unreal', 'Web'} <= {p['engine'] for p in projects.values()}, '缺少引擎')
    require(db['tracks'] == tracks and all(tracks.values()), '方向索引不一致')
    for key, c in projects.items():
        require(c['recipes'] == [r for r, v in cards.items() if v['projectId'] == key], key)
    by_name = {c['source']: c for c in projects.values()}
    for p in db['xPosts']:
        url = p['url']
        number = url.split('/')[-1]
        require(re.fullmatch(r'https://x\.com/\w+/status/\d{15,23}', url), url)
        require(number not in previous_posts and p['http'] == 200, url)
        previous_posts.add(number)
        require(url.lower().startswith(p['profile'].lower() + '/status/'), url)
        require(p['author'] and p['date'] and p['note'] and re.fullmatch('[a-f0-9]{64}', p['bodySha256']), url)
        require(p['oembed'] == 'https://publish.x.com/oembed?url=' +
                quote(url.replace('x.com/', 'twitter.com/'), safe=''), url)
        repo, hop = by_name[p['source']], p['redirect']
        require(re.fullmatch(r'https://t\.co/[a-zA-Z0-9]{6,20}', hop['from']) and hop['http'] == 301, url)
        if p['linkType'] == '原帖直链仓库':
            require(hop['to'] in ['https://github.com/' + r for r in [repo['source'], *repo['aliases']]], url)
        else:
            require(p['linkType'] == '作者日志交叉引用' and p['blog'] and p['limitation'], url)
            require(hop['to'] == url.replace('x.com/', 'twitter.com/') + '/video/1', url)
    names = set()
    here = Path(__file__).resolve().parent
    for a in db['adapters']:
        name = a['name']
        require(a['integrated'] is False and name not in names and a['refs'] and set(a['refs']) <= cards.keys(), name)
        require(all(a[k] for k in ('fit','entry','adapt','guard','check')), name)
        names.add(name)
        require(a['file'] == 'algorithms.mjs' and a['test'] == 'algorithms.test.mjs', name)
        code = (here/a['file']).read_text(encoding='utf-8')
        tests = (here/a['test']).read_text(encoding='utf-8')
        require(name in a['exports'], name)
        for symbol in a['exports']:
            require('export function ' + symbol + '(' in code and symbol + '(' in tests, symbol)
        if 'comparison' in a:
            require(a['comparison'] == 'pulse-compat.test.mjs' and
                    name + '(' in (here/a['comparison']).read_text(encoding='utf-8'), name)
    require(len(names) >= 6, '实验不足')
    print(f'离线通过，{len(projects)} 个新增项目，{len(cards)} 项建议，{len(jobs)} 份固定文本，'
          f'{len(db["xPosts"])} 条 X 原帖及各一条首跳，{len(names)} 组实验。')
    return jobs


class PostLinks(HTMLParser):
    """媒体链接显示为 pic.twitter.com，核对段落中的 href 属性。"""
    def __init__(self):
        super().__init__()
        self.links = set()

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.links.add(dict(attrs).get('href'))


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--online', action='store_true', help='匿名复核 GitHub 文本哈希、X 官方 oEmbed 和 t.co 首跳')
    args = cli.parse_args()
    db = read('regimes/records.json')
    jobs = inspect_cards(db)
    if not args.online:
        return 0
    posts = db['xPosts']

    def verify_one(job):
        target, data = job
        try:
            if target == 'oembed':
                meta, _ = xmeta(data['url'])
                require(all(meta[k] == data[k] for k in meta), '原帖正文或作者字段变化')
                # 仅解析官方 oEmbed 正文的静态标签，不执行脚本或打开目标站点。
                _, _, body = get(meta['oembed'])
                parser = PostLinks()
                parser.feed(json.loads(body)['html'].split('</p>', 1)[0])
                require(data['redirect']['from'] in parser.links, '原帖正文 href 缺短链')
            elif target == 'redirect':
                return shortlink(data['redirect'])
            else:
                code, _, raw_bytes = get(target)
                length = len(raw_bytes.decode('utf-8-sig', errors='replace').splitlines())
                require(code == 200 and (sha(raw_bytes), length) == data, '正文摘要或行数变化')
        except Exception as error:
            return str(error) + ' ' + (data['url'] if isinstance(data, dict) else target)
        return ''

    tasks = list(jobs.items()) + [(kind, p) for p in posts for kind in ('oembed','redirect')]
    with ThreadPoolExecutor(4) as pool:
        errors = list(filter(bool, pool.map(verify_one, tasks)))
    for error in errors:
        print(error)
    print(f'在线通过 {len(tasks)-len(errors)}/{len(tasks)}，待复核 {len(errors)}。')
    return int(bool(errors))


if __name__ == '__main__':
    sys.exit(main())
