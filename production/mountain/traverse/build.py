"""Rebuild the independent, offline multi-sport challenge solely from the team handoff."""
from hashlib import sha256
from base64 import b64encode
import re
from io import BytesIO
from pathlib import Path, PurePosixPath
from tarfile import open as read_tar
from zipfile import ZipFile
import json, os, subprocess, sys

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parents[2]
INNER = PROJECT / '.local/p22'
INPUT = PROJECT / 'output/交付/技术对齐-1216/燃雪山脊-技术联调.zip'
PIN = '2a633e3a1abb4cab622edbf2f56c18592bedd97a8463756b512acc29bf5aaccf'
def digest(data):
    return sha256(data).hexdigest()
def get_src():
    if digest(INPUT.read_bytes()) != PIN:
        raise ValueError('unexpected source archive')
    with ZipFile(INPUT) as z:
        work = z.read('燃雪山脊-技术联调/v1/workspace.tar.gz')
        review = json.loads(z.read('燃雪山脊-技术联调/证据/gate-r07/decision.json'))
    with read_tar(fileobj=BytesIO(work)) as tar:
        src = {}
        for f in tar:
            if not f.isfile() or not (f.name.startswith('game/') or f.name=='tools/build.mjs'):
                continue
            p=PurePosixPath(f.name)
            if '..' in p.parts or p.is_absolute() or '\\' in f.name or ':' in f.name or f.name in src:
                raise ValueError(f.name)
            src[f.name]=tar.extractfile(f).read()
    return src,digest(work),review
def patch(src):
    for name,edits in json.loads((HERE/'edits.json').read_bytes()).items():
        rows = src[name].decode().replace('\r\n','\n').split('\n')
        for entry in reversed(edits):
            i = entry['at']-1
            rows[i:i+entry['delete']] = entry['lines']
        src[name]='\n'.join(rows).encode()
    assert src['game/game.js'].count(b'// @TRAVERSE')==1
    src['game/game.js']=src['game/game.js'].replace(b'// @TRAVERSE',(HERE/'meet.js').read_text('utf-8').encode())
    for f in ['exchange.js','pass.js','traverse.css','relay-world.js','src/tour.js']:
        blob=(HERE/f).read_text('utf-8').replace('\r\n','\n').encode()
        if f=='traverse.css':
            src['game/style.css']+=b'\n'+blob
        else:
            src['game/'+f]=blob
    src['game/game_config.json']=b'{"course":"tour","sport":"ski","speed":22,"gateWidth":9,"target":12,"scene":"sunset"}\n'
    return src
def assemble(folder='traverse',reference=False):
    if not folder.replace('-','').isalnum() or not folder.startswith('traverse'):
        raise ValueError('choose a local traverse-* directory')
    root=(INNER/folder).resolve()
    assert root.is_relative_to(INNER.resolve())
    base,tarhash,gate=get_src()
    if not reference:
        patch(base)
    # Bundle from the known read-only local compiler. Include no absolute paths or package folders in the game.
    compiler=Path(os.environ.get('ZC_ESBUILD',PROJECT.parent/'燃雪山脊/node_modules/esbuild/lib/main.js')).resolve(strict=True)
    if json.loads((compiler.parents[1]/'package.json').read_bytes())['version']!='0.28.2':
        raise ValueError("unexpected esbuild version")
    script=base.pop('tools/build.mjs').decode().replace("import { build } from 'esbuild'","import {createRequire} from 'node:module'\nconst {build}=createRequire(import.meta.url)(process.env.ZC_ESBUILD)")
    base['tools/build.mjs']=script.encode()
    base['package.json']=b'{"type":"module","private":true}\n'
    for k,v in base.items():
        file=(root/k).resolve()
        if not file.is_relative_to(root):
            raise ValueError(k)
        file.parent.mkdir(parents=True,exist_ok=True)
        file.write_bytes(v)
    name='燃雪山脊-全山接力.html' if not reference else 'reference.html'
    path=root/name
    subprocess.run(['node','tools/build.mjs',name],cwd=root,env={**os.environ,'ZC_ESBUILD':str(compiler)},check=True,capture_output=True)
    if not reference:
        # Non-recursive, inert shell for exporting a portable challenge. Keep styles,
        # bundled code, licenses and immutable markup out of the live DOM snapshot.
        doc=path.read_text('utf-8')
        style=re.search(r'<style>(.*?)</style>',doc,re.S).group(1)
        bundle=re.search(r'<script>(window.ALPINE_PACKED=true;.*)</script>',doc,re.S).group(1)
        doc=doc.replace('<style>','<style id="trail-style">',1).replace('<script>window.ALPINE_PACKED=true;','<script id="trail-engine">window.ALPINE_PACKED=true;',1)
        static='<script type="text/plain" id="trail-shell">%%SHELL%%</script>'
        doc=doc.replace('<!--alpine-config-->', '<!--alpine-config-->'+static,1)
        shell=doc.replace(style,'%%STYLE%%',1).replace(bundle,'%%CODE%%',1).replace('id="trail-run" type="application/json">{}</script>', 'id="trail-run" type="application/json">%%PASS%%</script>',1)
        assert all(shell.count('%%'+k+'%%')==1 for k in ['STYLE','CODE','PASS','SHELL'])
        path.write_bytes(doc.replace('%%SHELL%%',b64encode(shell.encode()).decode(),1).encode())
    data=path.read_bytes()
    assert b'file:///' not in data and b'workspace_url' not in data and str(PROJECT).encode() not in data
    if not reference:
        assert data.count(b'id="trail-run"')==1 and data.count(b'<!--alpine-script-->')==1
        assert data.count(b'<!--alpine-config-->')==1
    report={'input':PIN,'base':tarhash,'referenceBuild':reference,'reviewKey':gate['reviewKey'],'browserScope':gate['deviceScope'],
            'file':name,'bytes':len(data),'sha256':digest(data),'compiler':'esbuild@0.28.2','game':{f:digest(b)for f,b in sorted(base.items()) if f.startswith('game/')}}
    print(name,len(data),digest(data))
    (root/'build.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n','utf-8')
if __name__=='__main__':
    assemble(sys.argv[1] if len(sys.argv)>1 else 'traverse','--reference' in sys.argv)
