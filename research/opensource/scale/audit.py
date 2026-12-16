"""造场第 11 轮研究卡核验。默认离线，--online 仅匿名 GET 固定文本和短链首跳。"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import math
from pathlib import Path
import re
import sys
from urllib.parse import quote

# 复用同工程自有研究工具，无需安装依赖，不会访问业务服务。
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from verify import raw, read, remote, require, shortlink


def inspect_cards(db):
    prior = read('records.json')
    growth = read('growth/records.json')
    notes = read('engine-notes/notes.json')
    old = prior['candidates'] + growth['candidates'] + notes
    old += [n['comparison'] for n in notes if isinstance(n.get('comparison'), dict)]
    reserved = {c['source'].casefold() for c in old if 'source' in c}
    used = {r['id'] for r in read('recipes.json') + growth['recipes'] + notes}
    previous_posts = {p['url'].split('/')[-1] for p in prior['xPosts'] + growth['xPosts']}
    jobs, projects, anchors, cards = {}, {}, {}, {}
    tracks = {k: [] for k in ('puzzle', 'economy', 'space', 'choice', 'feel', 'rhythm')}
    require(db['stepHz'] == 60 and db['base'] == '1f2755b', '基准发生变化')

    def evidence(source, version, f, spans=True):
        loc = raw(source, version, f['path'])
        prefix = f'https://github.com/{source}/blob/{version}/' + quote(f['path'])
        require(f['url'] == prefix and f['http'] == 200 and f['lines'] > 0, prefix)
        digest = f['sha256']
        require(re.fullmatch('[a-f0-9]{64}', digest) and jobs.setdefault(loc, digest) == digest, loc)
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
        reserved.add(src.casefold())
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
        require(r['url'] == r['evidence'][0] and set(r['evidence']) <= anchors[key], rid)
        require(all(r[p].strip() for p in ('condition', 'title', 'symbol', 'observed', 'proposal',
                                           'control', 'check', 'failure')), rid)
        args, units = r['webParams'], r['units']
        require(units['source'] and args and args.keys() == units['web'].keys(), rid)
        require(all(type(v) in (int, float) and math.isfinite(v) and units['web'][k]
                    for k, v in args.items()), rid)
        tracks[r['track']].append(rid)
        cards[rid] = r
    require(len(projects) >= 25 and len(cards) >= 35, '未满足项目和规则目标')
    require(db['tracks'] == tracks and all(tracks.values()), '方向索引不一致')
    for key, c in projects.items():
        require(c['recipes'] == [r for r, v in cards.items() if v['projectId'] == key], key)
    index = db['xSearch']['secondary']
    evidence('theolundqvist/frontier-games', index['url'].split('/blob/')[1][:40], index)
    sources = {c['source'] for c in projects.values()}
    for p in db['xPosts']:
        url = p['url']
        number = url.split('/')[-1]
        require(re.fullmatch(r'https://x\.com/\w+/status/\d{15,23}', url), url)
        require(number not in previous_posts and p['http'] == p['directPageHttp'] == 200, url)
        previous_posts.add(number)
        require(url.lower().startswith(p['profile'].lower() + '/status/'), url)
        require(p['author'] and p['date'] and re.fullmatch('[a-f0-9]{64}', p['bodySha256']), url)
        require(p['oembed'] == 'https://publish.x.com/oembed?url=' +
                quote(url.replace('x.com/', 'twitter.com/'), safe=''), url)
        require(p['source'] in sources or p['source'] is None, url)
        if p['linkType'] == '原帖直链仓库':
            require(any(l['to'] == 'https://github.com/' + p['source'] for l in p['links']), url)
        require(any('/status/' + number + '/' in l['to'] for l in p['links']), url)
        if 'possibleSiteSource' in p:
            f = p['possibleSiteSource']
            evidence('futsalife24-bot/echo-play', f['url'].split('/blob/')[1][:40], f)
        for hop in p['links']:
            require(re.fullmatch(r'https://t\.co/[a-zA-Z0-9]{6,20}', hop['from'])
                    and hop['http'] in (301, 302, 307, 308) and hop['to'].startswith('https://'), url)
    links = [l for p in db['xPosts'] for l in p['links']]
    print(f'离线检查通过，{len(projects)} 个新项目，{len(cards)} 条规则，{len(jobs)} 份固定文本，'
          f'{len(db["xPosts"])} 条 X 原帖，{len(links)} 个短链首跳。')
    return jobs, links



def coverage(db):
    """只解码基线百科的静态数组。忽略作品内容、题目、运行时和当前工作树的其他变更。"""
    import json
    import subprocess
    base = '1f2755b'
    root = Path(__file__).resolve().parents[3]
    records = []
    for path, name in [('registry.mjs', 'records'), ('volumes/phase4c/entries.mjs', 'entries'),
                       ('volumes/phase4d/entries.mjs', 'entries')]:
        code = subprocess.check_output(['git', 'show', base + ':library/' + path], cwd=root)
        body = re.split(r'export const ' + name + r'\s*=\s*', code.decode('utf-8-sig'), maxsplit=1)[1]
        records.extend(json.JSONDecoder().raw_decode(body)[0])
    require(len(records) == len({row['id'] for row in records}) == db['catalog']['records'], '基线总量不符')
    groups = db['catalog']['totals']
    require(groups.keys() == db['tracks'].keys(), '标签分组不符')
    union = set()
    for key, info in groups.items():
        tags = set(info['tags'])
        match = [r for r in records if tags.intersection(r['play'])]
        require(len(match) == info['n'], key + ' 交集计数不符')
        require({t: sum(t in r['play'] for r in match) for t in tags} == info['tags'], key + ' 标签计数不符')
        union.update(r['id'] for r in match)
    require(len(union) == db['catalog']['any'], '全组并集不符')
    print(f'基线 {base} 的 {len(records)} 条百科记录中，{len(union)} 条命中至少一组所选标签。仅用于研究排序。')


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--online', action='store_true', help='可选，复查 GitHub 文本哈希、X 官方 oEmbed、t.co 首跳')
    cli.add_argument('--catalog', action='store_true', help='从基线 Git 对象核对全库玩法标签计数')
    args = cli.parse_args()
    db = read('scale/records.json')
    jobs, links = inspect_cards(db)
    if args.catalog:
        coverage(db)
    if not args.online:
        return 0
    failed = remote(jobs, db['xPosts'])
    with ThreadPoolExecutor(4) as pool:
        errors = list(filter(bool, pool.map(shortlink, links)))
    for error in errors:
        print(error)
    print(f'短链首跳通过 {len(links)-len(errors)}/{len(links)}。不继续访问跳转目标。')
    return int(bool(failed or errors))


if __name__ == '__main__':
    sys.exit(main())
