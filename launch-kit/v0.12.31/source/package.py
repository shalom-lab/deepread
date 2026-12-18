"""Build local delivery archives and validate their internal links. Run from launch-kit/v0.12.31."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
from urllib.parse import unquote
from tempfile import TemporaryDirectory
import re, json

here = Path.cwd()
repo = here.parent.parent
dist = here / 'dist'
dist.mkdir(exist_ok=True)
prefix='DeepRead-v0.12.31-'
manifest={}
def tree(where):
    root=here/where
    return {f.relative_to(here).as_posix():f.read_bytes() for f in sorted(root.rglob('*')) if f.is_file()}

def build(name, files):
    out=dist/(prefix+name+'.zip')
    with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=5) as z:
        for path, data in files.items():
            assert not path.startswith('/') and '..' not in path.split('/')
            assert data or path.endswith('.nojekyll'),path
            z.writestr(path,data)
    with TemporaryDirectory(dir=here/'build') as tmp,ZipFile(out) as z:
        assert z.testzip() is None
        z.extractall(tmp)
        for key,data in files.items():
            f=Path(tmp)/key
            assert f.read_bytes()==data
            if f.suffix not in ('.md','.html','.txt','.srt','.vtt'): continue
            content=data.decode('utf-8')
            assert not re.search(r'(?i)C:\\Users\\|D:\\Antigravity|file:///|sk-[a-zA-Z0-9]{20,}|shade on campus|reuse it in the next trial',content),key
            links=re.findall(r'(?:src|href|data-src)="([^"]+)"',content)+re.findall(r'\]\(([^)]+)\)',content)
            for url in links:
                if url.startswith(('http:','https:','#','mailto:','data:')): continue
                target=unquote(url.split('#')[0])
                assert (f.parent/target).is_file(),(key,url)
    manifest[out.name]=dict(files=len(files),size=out.stat().st_size,sha256=sha256(out.read_bytes()).hexdigest())
    print(out.name, manifest[out.name])

site=tree('site')
public={p[5:]:data for p,data in site.items() if not p.endswith(('.md','.txt','.wav','.srt')) or p.endswith('narration.txt')}
build('Pages',public)
full={**tree('copy'),**site}
for f in ['index.md','index.html']: full[f]=(here/f).read_bytes()
for f in ['images/logo.svg','extras/deepread-note.css','package.json']:full[f]=(repo/f).read_bytes()
for f in ['README.md','README_zh.md']:
    doc=(repo/f).read_text('utf-8').replace('launch-kit/v0.12.31/site/','site/').replace('](plan.md#','](https://github.com/shalom-lab/deepread/blob/v0.12.31/plan.md#')
    full[f]=doc.encode()
build('Launch-Kit',full)
src=tree('source')
for lang in ['zh-CN','en']:
    for file in ['silent.mp4','timing.json']:
        key='build/'+lang+'/'+file
        src[key]=(here/key).read_bytes()
for file in ['build/media.json','build/web.json']:
    src[file]=(here/file).read_bytes()
build('Source',src)
(dist/'checksums.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
