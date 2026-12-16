"""Only local HTML, isolated temporary Chrome profile, no server."""
from pathlib import Path
import base64, json, re, subprocess, tempfile, sys, hashlib
here = Path(__file__).resolve().parent
work = here.parents[2] / '.local' / 'ac-first-feedback'
work.mkdir(exist_ok=True, parents=True)
exe = next(x for x in (Path('C:/Program Files/Google/Chrome/Application/chrome.exe'),
                      Path('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')) if x.is_file())
html = subprocess.check_output(['node',str(here / 'views.mjs')],cwd=here)
with tempfile.TemporaryDirectory(dir=work,ignore_cleanup_errors=True) as tmp:
    target=Path(tmp)/'sheet.html'
    target.write_bytes(html)
    args=[str(exe),'--headless=new','--no-first-run','--disable-sync','--disable-extensions',
          '--disable-background-networking','--disable-component-update','--disable-default-apps',
          '--disable-crash-reporter','--no-default-browser-check','--disable-breakpad',
          '--user-data-dir='+str(Path(tmp)/'profile'),'--dump-dom',target.as_uri()]
    r=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=45,cwd=tmp,
                     creationflags=subprocess.CREATE_NO_WINDOW)
    m=re.search(rb'CAPTURE_(\{[^<>]+\})_FINISH',r.stdout)
    if not m:raise RuntimeError('No capture: '+str(r.stdout[-260:]))
    d=json.loads(m.group(1))
    assert sorted(d)==['survive','traverse','workshop']
    for stem,b64 in d.items():
        data=base64.b64decode(b64,validate=True)
        assert data.startswith(b'\x89PNG') and len(data)>10000
        if '--record' in sys.argv:
            with (here/(stem+'.png')).open('xb') as f:f.write(data)
        print(stem,len(data),hashlib.sha256(data).hexdigest()[:12],'same bytes',data==(here/(stem+'.png')).read_bytes())

