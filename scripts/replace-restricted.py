from pathlib import Path
from PIL import Image, ImageDraw
import sys, shutil, json
root=Path(sys.argv[1])
p=root/'proprietary'
for f in p.rglob('*'):
    if not f.is_file() or f.name in ('LICENSE','README.md'): continue
    ext=f.suffix.lower()
    open_asset=root/'resources'/f.relative_to(p)
    if open_asset.is_file():
        f.unlink()
        continue
    if ext in ('.png','.jpg','.jpeg','.webp','.gif','.ico'):
        # New original neutral placeholder, not derived from the restricted art.
        size=(1024,512) if 'background' in f.name.lower() or 'keyart' in f.name.lower() else (512,512)
        im=Image.new('RGB',size,'#172630')
        d=ImageDraw.Draw(im)
        w,h=size
        d.polygon([(w*.2,h*.7),(w*.5,h*.18),(w*.8,h*.7)],fill='#bda16d')
        d.rectangle((w*.36,h*.7,w*.64,h*.76),fill='#bda16d')
        im.save(f)
    elif ext=='.svg':
        f.write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#172630"/><path d="M20 70 L50 18 L80 70 Z" fill="#bda16d"/></svg>')
    else:
        f.unlink()
# Manifest icons must remain resolvable. Original open assets are preferred.
print("Restricted binary assets replaced or removed.")
