"""Produce a small data-only review packet and independently check the delta."""
import hashlib, json, subprocess, sys, zipfile
from pathlib import Path

here = Path(__file__).resolve().parent
repo = here.parent.parent
case = repo / '.local' / 'p19'
proposed = case / 'ios-v2'
packet = repo / 'output' / '交付' / '第19轮' / '手机交接'
fixture = case / 'phone-e'
hashfile = lambda b: hashlib.sha256(b).hexdigest()
diff = proposed / 'Zaochang-Pocket-Return19.patch'
d = json.loads((proposed/'delta.json').read_text('utf-8'))
assert hashfile(diff.read_bytes()) == d['patch']
assert len(d['before']) == len(d['after']) == 4
assert b'.pbxproj' not in diff.read_bytes()
def stage_trial(subdir):
    target = proposed / subdir
    if not target.exists():
        for name, raw_hash in d['before'].items():
            raw = (here.parent/name).read_text('utf-8').encode('utf-8')
            assert hashfile(raw) == raw_hash
            path = target / name
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(raw)
        subprocess.run(['git','apply','--whitespace=error','--directory='+target.relative_to(repo).as_posix(),
                        str(diff)],cwd=repo,check=True)
    for name,code in d['after'].items():
        check = (target/name).read_text('utf-8').encode('utf-8')
        assert hashfile(check) == code, name
    a=(target/'Pocket/Source/PocketApp.swift').read_text('utf-8')
    b=(target/'Pocket/Source/LocalMedia.swift').read_text('utf-8')
    assert 'path[path.count - 1] = .returned(start, value)' in a
    assert 'closeAfterReturn: false' in a and 'if closeAfterReturn { dismiss() }' in b
    assert 'guard recipe == start' in a and 'if let value = choice' in b
    assert 'struct WebScreen:' in b and b.count('struct WebScreen:') == 1
    assert 'latest = url' in b and 'source == latest' in b
    assert 'evaluateJavaScript(' not in b
stage_trial('PatchTrial')
review=json.loads((fixture/'check.json').read_text('utf-8'))
assert len(review['runs'])==8 and len(review['blocked'])==8
assert review['requests']==review['errors']==[]
files={
  'README.md':(here/'MAC.md').read_bytes(),
  'Zaochang-Pocket-Return19.patch':diff.read_bytes(),
  'delta.json':(proposed/'delta.json').read_bytes(),
  'browser-check.json':(fixture/'check.json').read_bytes()
}
for run in review['runs']:
    short = '%03d-%d'%(run['id'],run['after']['target'])
    payload = (fixture/(short+'.json')).read_bytes()
    assert json.loads(payload) == run['after'] and len(payload) < 4097
    files['fixtures/'+short+'.json']=payload
    if run['id']==89:
        files['fixtures/'+short+'.jpg']=(fixture/(short+'.jpg')).read_bytes()
for k,blob in files.items():
    assert k.endswith(('.md','.json','.patch','.jpg'))
    if not k.endswith('.jpg'):
        assert b'C:\\Users' not in blob and b'C:/Users' not in blob
files['SHA256SUMS.txt']=''.join(hashfile(blob)+'  '+k+'\n' for k,blob in files.items()).encode()
packet.mkdir(parents=True,exist_ok=True)
zip_path=packet / 'Zaochang-iOS-Return19.zip'
if not zip_path.exists():
    with zipfile.ZipFile(zip_path,'x',compression=zipfile.ZIP_DEFLATED) as z:
        for name,content in files.items():
            info=zipfile.ZipInfo(name,(2026,12,16,0,0,0))
            info.external_attr = 0o100644 << 16
            z.writestr(info,content,compress_type=zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(zip_path) as z:
    assert len(z.namelist())==len(files) and z.testzip() is None
    for name,content in files.items():
        assert content==z.read(name)
print(json.dumps(dict(archive=zip_path.name,entries=len(files),sha256=hashfile(zip_path.read_bytes()),
  bytes=zip_path.stat().st_size,verifiedAppliedSources=4,macBuild=False,onDevice=False),ensure_ascii=False))
