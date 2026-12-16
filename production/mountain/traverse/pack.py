"""Make one small offline demo. Player files and films must have a verified local source."""
from base64 import b64encode
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from subprocess import run
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import sys,json,os
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
E=ROOT/'docs/pm/evidence/round22'
SHARE=ROOT/'output/交付'
SHIP=SHARE/'第22轮-雪山演示'
ZIP='造场-一山四项-内部演示.zip'
MOVIE='全山接力-实机高光.mp4'
ARCHIVE='一山四项-实机混剪.mp4'
KEYS=('ski','gift','sprint','hard','hardCard')
PLAYER='燃雪山脊-全山接力.html'
CHALLENGE='翼装三环-从高光接手.html'
FRONT='山地特辑.html'
def read(p):
    return json.loads(p.read_bytes())
def digest(blob):
    return sha256(blob).hexdigest()
def verify(path,code):
    b=path.read_bytes()
    assert digest(b)==code,path
    return b
def clip(stage,source):
    cache=stage/'book-end'
    cache.mkdir(exist_ok=True)
    stamp=cache/'input.txt'
    if stamp.exists():
        assert stamp.read_text()==digest(source)
    else:
        stamp.write_text(digest(source))
    opts=['ffmpeg','-nostdin','-v','error','-y']
    src=stage/'record/presentation.mp4'
    out=cache/'cut.mp4'
    if not out.exists():
        run(opts+['-i',src,'-map','0:v:0','-map','0:a:0','-vf','scale=960:540','-c:v','libx264','-threads','5','-preset','fast','-crf','24','-c:a','aac','-b:a','112k','-movflags','+faststart',out],check=True)
    items={'REEL':out.read_bytes()}
    for label,when in [('WING','15.62'),('SKI','3.075'),('MOTO','8.17')]:
        f=cache/(label+'.jpg')
        if not f.exists():
            run(opts+['-ss',when,'-i',src,'-frames:v','1','-vf','scale=960:-2','-q:v','2',f],check=True)
        items[label]=f.read_bytes()
    page=(HERE/'open.html').read_text('utf8')
    for k,b in items.items():
        pattern='@@'+k+'@@'
        assert page.count(pattern)==1
        page=page.replace(pattern,b64encode(b).decode())
    assert '@@' not in page
    return page.encode()
def film():
    f=SHARE/'技术对齐-1216/燃雪山脊-演示版.zip'
    assert digest(f.read_bytes())=='1ac7c22fb838d07b87b55c565e81aeac17adc9070a8f8830b789b4689854a9e9'
    with ZipFile(f) as z:
        sha=next(n for n in z.namelist() if n.endswith('/SHA256.txt'))
        sub='影像/'+ARCHIVE
        keys={s.split('  ',1)[1]:s.split('  ',1)[0] for s in z.read(sha).decode('utf-8-sig').splitlines() if '  ' in s}
        b=z.read(sha[:-len('SHA256.txt')]+sub)
        assert len(b)==39279145 and digest(b)==keys[sub]=='a01f433a485ea0e5e6f31fd708ad3a36301655d59fc0d2f05c383faf494c6a53'
        return b
def stage_files(s):
    assert s.resolve().is_relative_to((ROOT/'.local/p22').resolve())
    build=read(s/'build.json')
    assert read(s/'rules.json')['sha']==build['sha256']
    assert build['file']==PLAYER
    demo=verify(s/PLAYER,build['sha256'])
    report=read(s/'moment/report.json')
    assert report['sha']==build['sha256'] and report['files'][0]['name']=='dive.html'
    trial=verify(s/'moment/dive.html',report['files'][0]['sha'])
    video=read(s/'record/video.json')
    assert video['build']==build['sha256']
    mp4=verify(s/'record/presentation.mp4',video['result']['sha256'])
    control=read(E/'delivery.json')
    manifest={v['name']:v['sha256'] for v in control['files']}
    small={PLAYER:demo,CHALLENGE:trial,'先看这里.txt':b'\xef\xbb\xbf'+(HERE/'先看这里.txt').read_text('utf8').replace('\n','\r\n').encode()}
    for key in KEYS:
        name=control['examples'][key]
        small[name]=verify(SHARE/'第22轮'/name,manifest[name])
    small[FRONT]=clip(s,mp4)
    buf=BytesIO()
    with ZipFile(buf,'w',compression=ZIP_DEFLATED) as z:
        for name,body in small.items():
            info=ZipInfo(name,(2026,12,16,9,0,0));info.create_system=0
            z.writestr(info,body,compress_type=ZIP_DEFLATED,compresslevel=7)
    with ZipFile(buf) as z:
        assert z.testzip() is None
        assert sorted(z.namelist())==sorted(small)
        assert all(z.read(k)==v for k,v in small.items())
    return {**small,ZIP:buf.getvalue(),MOVIE:mp4,ARCHIVE:film()}
def install(files,dest,preview=False):
    dest.mkdir(parents=True,exist_ok=True)
    # Only advance the two preview files built by this task. The technology
    # handoff, R22 base suite, project sources and any foreign file are read-only.
    previews={PLAYER:'1e01ca34cc2533ec501c8dd6759d334a6a0499f9da3a80d6ae356cc703b532dc',MOVIE:'d6f807541b7e8b1e961fe36f0aea50181078ebe29f2d04405c3852db193daf68'}
    for name,body in files.items():
        out=dest/name
        assert not out.is_symlink()
        if out.exists() and out.read_bytes()!=body and not preview:
            assert name in previews,name
            prior=verify(out,previews[name])
            base=ROOT/'.local/p22/traverse'
            assert (base/('record1/presentation.mp4' if name==MOVIE else name)).read_bytes()==prior
    for name,body in files.items():
        out=dest/name
        if out.exists() and out.read_bytes()==body:continue
        pending=dest/('.'+name+'.r22')
        with pending.open('xb') as f:f.write(body)
        os.replace(pending,out)
        assert out.read_bytes()==body
def describe(files):
    return [{'name':name,'bytes':len(body),'sha256':digest(body)} for name,body in files.items()]
if __name__=='__main__':
    s=ROOT/'.local/p22'/sys.argv[1]
    files=stage_files(s)
    dest=s/'preview'
    install(files,dest,True)
    (s/'pack.json').write_text(json.dumps(describe(files),ensure_ascii=False,indent=2)+'\n','utf8')
    print(len(files),'files.',ZIP,len(files[ZIP]),digest(files[ZIP]))
