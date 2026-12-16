"""造场 D 批。核对选用的机制、来源和固定修订，生成浏览器独立模块。"""
import argparse
from collections import Counter
from pathlib import Path
import json
import re
import sys
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parent))
from verify import read, require, raw, remote

def local(name):
    return (HERE/name).read_text(encoding='utf-8')

def encode(obj, pretty=False):
    kwargs = dict(indent=2) if pretty else dict(separators=(',', ':'))
    return json.dumps(obj, ensure_ascii=False, allow_nan=False, **kwargs)

def prepare(catalog):
    sources, known, links, used = {}, set(), {}, set()
    archives = []
    def archive(item):
        src=item['source'].casefold()
        if re.fullmatch(r'[\w.-]+/[\w.-]+',src):
            archives.append(item)
        known.update(s.casefold() for s in [src,*item.get('aliases',[])])
    for path in ['records.json', 'growth/records.json', 'scale/records.json', 'regimes/records.json']:
        db = read(path)
        projects = {p['source']: p for p in db['candidates']}
        for item in projects.values():
            archive(item)
        for rule in (read('recipes.json') if path == 'records.json' else db['recipes']):
            key = rule['id']
            require(key not in sources, key)
            sources[key] = (path, projects[rule['source']], rule)
        if path == 'regimes/records.json':
            for post in db['xPosts']:
                if post['linkType'] == '原帖直链仓库':
                    links[post['source']] = post
    for row in read('engine-notes/notes.json'):
        archive(row)
        if isinstance(row.get('comparison'),dict):
            archive(row['comparison'])
        require(row['id'] not in sources, row['id'])
        sources[row['id']] = ('engine-notes/notes.json', row, row)
    old_count = len(known)
    historical = {c['source'].casefold() for c in archives}
    documented = {c['source'].casefold() for c in archives
                  if re.fullmatch('[a-f0-9]{40}', c.get('commit') or c.get('version',''))
                  and c.get('license',{}).get('evidence')}
    for item in catalog['newEvidence']:
        key = item['id']
        require(item['source'].casefold() not in known and key not in sources, '增量重复 '+key)
        known.add(item['source'].casefold())
        used.add(key)
        sources[key] = ('transfer/catalog.json', item, item)
    jobs, proofs, projects, posts = {}, {}, {}, {}

    def check_file(src, sha, f):
        key = raw(src,sha,f['path'])
        prefix = f'https://github.com/{src}/blob/{sha}/' + quote(f['path'])
        require(f['url'] == prefix and f['http'] == 200 and f['lines'] > 0, prefix)
        digest = f['sha256']
        require(re.fullmatch('[a-f0-9]{64}',digest) and jobs.setdefault(key,digest)==digest, key)
        lines = []
        if f.get('ranges'):
            for span in f['ranges'].split(','):
                require(re.fullmatch(r'\d+(-\d+)?',span), prefix)
                bounds = list(map(int,span.split('-')))
                require(1 <= bounds[0] <= bounds[-1] <= f['lines'], prefix)
                lines.append(prefix + '#L' + span.replace('-', '-L'))
            if 'links' in f:
                require(lines == f['links'], prefix)
            if 'anchors' in f:
                require(lines == [prefix + a for a in f['anchors']], prefix)
        return lines

    def resolve(key):
        if key in proofs:
            return proofs[key]
        origin, project, rule = sources[key]
        src, url = project['source'], rule['url']
        version = project.get('commit') or project['version']
        require(rule.get('commit', rule.get('version',version)) == version, key)
        lic = project['license']
        check_file(src,version,lic['evidence'])
        assets = lic.get('assets') or lic.get('scope')
        require(lic['code'] and assets and rule['observed'],key)
        files = project.get('files') or project['evidence']
        relevant = [f for f in files if url.startswith(f['url']+'#L')]
        require(len(relevant)==1 and url in check_file(src,version,relevant[0]), '未锚定 '+url)
        project_row = projects.setdefault(src, dict(version=version, code=lic['code'], assets=assets,
          licenseURL=lic['evidence']['url'], licenseSHA256=lic['evidence']['sha256'], files={}))
        require(project_row['version']==version and project_row['code']==lic['code'],src)
        for f in (files if key in used else relevant):
            check_file(src,version,f)
            project_row['files'][f['path']] = {i:f[i] for i in ('sha256','lines','ranges')}
        proof = dict(origin=origin,source=src,url=url,observed=rule['observed'])
        if src in links:
            p = links[src]
            require(p['redirect']['to'] in ['https://github.com/'+s for s in [src,*project.get('aliases',[])]],src)
            posts[src] = p
            proof['post'] = p['url']
        proofs[key] = proof
        return proof

    names, titles, routes, engines, output = set(), set(), Counter(), [], []
    dimensions = catalog['aliases']
    patterns = ['sweep','switch','pulse']
    aliases = [s for words in dimensions.values() for s in words]
    require(len(aliases)==len(set(aliases)), '标签歧义')
    issues = set()
    for row in catalog['cards']:
        key, title = row['id'],row['title']
        require(key not in names and title not in titles and re.fullmatch('tr-[a-z-]+',key),key)
        names.add(key)
        titles.add(title)
        common = key.startswith('tr-shared-')
        if not common:
            require(len(row['engines'])==1, key)
            engine = row['engines'][0]
            routes[(engine,row['pattern'])] += 1
            if not row['pattern']:
                engines.append(engine)
        require(set(row['tags'])<=dimensions.keys() and row['tags'] and row['refs'],key)
        require(not issues.intersection(row['issues']) and not set(aliases).intersection(row['issues']),key)
        issues.update(row['issues'])
        require(all(row[p].strip() and not re.search(r'[<>;；]',row[p]) for p in ('title','action','test','limit')),key)
        require(re.search('[0-9]',row['action']), '缺试调数量或阈值 '+key)
        refs = [resolve(k) for k in row['refs']]
        urls = list(dict.fromkeys(p['url'] for p in refs))
        # 最后一项可带原帖。只有固定实现是判定事实的依据。
        post = next((p.get('post') for p in refs if p.get('post')), None)
        if post:
            urls.append(post)
        require(1<=len(urls)<=3 and all(u.startswith('https://') for u in urls),key)
        output.append([key,row['engines'],row['pattern'],row['tags'],row['issues'],title,
                       row['action'],row['test'],row['limit'],urls])
    require(used <= proofs.keys(), '新增案例未用于卡片')
    require(len(set(engines)) == len(engines) == 21, '引擎数不符')
    require(routes == Counter({(e,p):1 for e in engines for p in [None,*patterns]}), '路线不完整')
    for row in catalog['cards']:
        require(row['engines']==['*'] or set(row['engines'])<=set(engines),row['id'])
    require(len(output)-len(routes)>=5,'跨玩法卡片不足')
    stats = dict(cards=len(output),engineCount=len(engines),routes=len(engines)*3,shared=len(output)-len(routes),
                 selectedRepos=len(projects),newRepos=len(used),rules=len(proofs),pinnedTexts=len(jobs),
                 posts=len(posts),historyRepos=len(historical),allRepos=len(historical)+len(used),
                 documentedRepos=len(documented)+len(used))
    require(len(known)==old_count+len(used),'去重异常')
    receipt = dict(schema=1,stats=stats,scope='静态取证。原帖仅核对创作者来源，参数见固定提交。试调建议不代表已接入。',
                   projects=projects,proofs=proofs,posts=posts)
    payload = dict(engines=engines,patterns=patterns,tags=dimensions,cards=output)
    return payload,receipt,jobs

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write',action='store_true',help='仅更新本目录独立模块和来源清单')
    parser.add_argument('--online',action='store_true',help='匿名复验已引用的固定文本、许可及 X 入口')
    args=parser.parse_args()
    catalog=json.loads(local('catalog.json'))
    data,receipt,jobs=prepare(catalog)
    template=local('selector.js.in')
    require(template.count('/*PAYLOAD*/')==1,'模板缺占位符')
    content=template.replace('/*PAYLOAD*/',encode(data))
    out={'evidence.json':encode(receipt,True)+'\n','index.mjs':content}
    for file, body in out.items():
        if args.write:
            (HERE/file).write_bytes(body.encode('utf-8'))
        else:
            require(local(file)==body,file+' 与精选库不一致')
    print(encode(receipt['stats']))
    if args.online:
        return remote(jobs,list(receipt['posts'].values()))
    return 0

if __name__ == '__main__':
    sys.exit(main())
