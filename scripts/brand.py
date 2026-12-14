import json,sys
from pathlib import Path
from PIL import Image,ImageDraw
root=Path(sys.argv[1]); res=root/'resources'
icons=res/'icons';icons.mkdir(exist_ok=True)
# Original geometric gold fortress monogram on a deep green field.
im=Image.new('RGB',(512,512),'#102b28');d=ImageDraw.Draw(im)
d.rounded_rectangle((35,35,477,477),radius=82,outline='#b79b60',width=4)
d.polygon([(116,341),(116,190),(157,190),(157,144),(200,144),(200,190),(234,190),(234,119),(278,119),(278,190),(312,190),(312,144),(355,144),(355,190),(396,190),(396,341)],fill='#d6b675')
d.rounded_rectangle((221,254,291,342),radius=30,fill='#102b28')
d.rectangle((105,357,407,370),fill='#d6b675')
for name in ['icon512_maskable.png','icon512_rounded.png']:
 im.save(icons/name)
im.resize((180,180),Image.Resampling.LANCZOS).save(icons/'majd-touch.png')
(res/'images'/'Favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="90" fill="#102b28"/><path fill="#d6b675" d="M116 341V190h41v-46h43v46h34v-71h44v71h34v-46h43v46h41v151H291v-57a35 35 0 0 0-70 0v57zM105 357h302v13H105z"/></svg>')
p=res/'manifest.json';m=json.loads(p.read_text());m.update(name='مَجد',short_name='مَجد',lang='ar',dir='rtl',theme_color='#102b28',background_color='#102b28',description='مَجد — لعبة استراتيجية في شبه الجزيرة العربية');p.write_text(json.dumps(m,ensure_ascii=False,indent=2))
p=root/'index.html';s=p.read_text();import re
s=re.sub(r'<meta[^>]+name=["\']apple-mobile-web-app-title["\'][^>]*>','',s,flags=re.I)
s=s.replace('</head>','<meta name="apple-mobile-web-app-title" content="مَجد"><meta name="application-name" content="مَجد"></head>')
p.write_text(s)
print('MAJD home-screen branding generated')
