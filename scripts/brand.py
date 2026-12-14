import json,sys
from pathlib import Path
from PIL import Image
root=Path(sys.argv[1]); res=root/'resources'
icons=res/'icons';icons.mkdir(exist_ok=True)
# Approved MAJD artwork. Pad the maskable variant for OS crop safe areas.
assets=Path(__file__).resolve().with_name('brand')
im=Image.open(assets/'cover.webp').convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
for name in ['icon512_maskable.png','icon512_rounded.png']:
 if 'maskable' in name:
    padded=Image.new('RGB',(512,512),'#151714')
    padded.paste(im.resize((354,354),Image.Resampling.LANCZOS),(79,79))
    padded.save(icons/name)
 else:
    im.save(icons/name)
im.resize((180,180),Image.Resampling.LANCZOS).save(icons/'majd-touch.png')
p=res/'manifest.json';m=json.loads(p.read_text());m.update(name='مَجد',short_name='مَجد',lang='ar',dir='rtl',theme_color='#151714',background_color='#151714',description='مَجد — لعبة استراتيجية في شبه الجزيرة العربية');p.write_text(json.dumps(m,ensure_ascii=False,indent=2))
p=root/'index.html';s=p.read_text();import re
s=re.sub(r'<meta[^>]+name=["\']apple-mobile-web-app-title["\'][^>]*>','',s,flags=re.I)
s=s.replace('</head>','<meta name="apple-mobile-web-app-title" content="مَجد"><meta name="application-name" content="مَجد"></head>')
p.write_text(s)
print('MAJD home-screen branding generated')
