"""Bundle only the three games, the player guide and development sources."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
root=Path(__file__).resolve().parents[1]
out=root/'release'
games=['GoldenField.html','Tidebreak.html','Stacks.html']
for src in [False,True]:
    dest=out/('Frontier-Source.zip' if src else 'Frontier-Offline.zip')
    with ZipFile(dest,'w',ZIP_DEFLATED,compresslevel=9) as z:
        for name in games:
            z.write(out/name,('release/' if src else '')+name)
        z.write(root/'README.md','README.md')
        if src:
            for name in ['package.json','package-lock.json','.gitignore']:
                z.write(root/name,name)
            for d in ['field','play','workshop','tools','tests','baseline']:
                for path in sorted((root/d).iterdir()):
                    if path.is_file() and path.suffix in ['.js','.mjs','.cjs','.json','.html','.css','.py']:
                        z.write(path,path.relative_to(root).as_posix())
    with ZipFile(dest) as z:
        assert z.testzip() is None
        assert z.read(('release/' if src else '')+games[0])==(out/games[0]).read_bytes()
        assert not any(f.startswith(('reference/','review/','director-review/')) for f in z.namelist())
        print(dest.name,len(z.namelist()),dest.stat().st_size,sha256(dest.read_bytes()).hexdigest())
