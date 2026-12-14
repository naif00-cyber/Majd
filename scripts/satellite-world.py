#!/usr/bin/env python3
"""Build a geographic 2:1 world map with NASA Blue Marble imagery.
World gameplay uses a Natural Earth land mask; other maps are unchanged.
"""
import io, json, sys, urllib.request, urllib.parse, time
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps
root=Path(sys.argv[1])
dest=root/'map-generator/assets/maps/world'
W,H=2064,1032
def get(url):
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'MAJD-map-builder/1.0'})
            with urllib.request.urlopen(req,timeout=90) as r: return r.read()
        except Exception:
            if attempt==2: raise
            time.sleep(2**attempt)
def coords(p): return ((p[0]+180)*W/360,(90-p[1])*H/180)
def load_shape(kind):
    url='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_'+kind+'.geojson'
    return json.loads(get(url))
mask=Image.new('L',(W,H),0)
draw=ImageDraw.Draw(mask)
def paint(data, color):
    for feature in data['features']:
        geom=feature['geometry']
        if not geom: continue
        polygons=[geom['coordinates']] if geom['type']=='Polygon' else geom['coordinates'] if geom['type']=='MultiPolygon' else []
        for poly in polygons:
            if not poly: continue
            draw.polygon([coords(p) for p in poly[0]],fill=color)
            for ring in poly[1:]: draw.polygon([coords(p) for p in ring],fill=255-color)
paint(load_shape('land'),255)
paint(load_shape('lakes'),0)
params={'SERVICE':'WMS','VERSION':'1.1.1','REQUEST':'GetMap','LAYERS':'BlueMarble_ShadedRelief_Bathymetry','STYLES':'','SRS':'EPSG:4326','BBOX':'-180,-90,180,90','WIDTH':str(W),'HEIGHT':str(H),'FORMAT':'image/jpeg'}
url='https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?'+urllib.parse.urlencode(params)
photo=Image.open(io.BytesIO(get(url))).convert('RGB')
if photo.size!=(W,H): raise ValueError(f'Unexpected NASA raster dimensions: {photo.size}')
# The photographic layer follows precisely the same lon/lat grid as the land mask.
# Quantize colors, not geography; the engine uses nearest-neighbor filtering.
photo=photo.quantize(colors=128,method=Image.Quantize.MEDIANCUT).convert('RGB')
# Preserve elevation-like variation from the previous World terrain where its
# land pixels overlap after the approximate historical longitude shift.
old=Image.open(dest/'image.png').convert('RGBA').resize((W,H))
terrain=Image.new('RGBA',(W,H),(0,0,106,255))
tp=terrain.load(); mp=mask.load(); op=old.load()
for y in range(H):
    for x in range(W):
        if mp[x,y]:
            q=op[(x-60)%W,y]
            v=max(140,min(200,q[2])) if q[3]>=20 and q[2]!=106 and q[:3]!=(0,0,0) else 140
            tp[x,y]=(v,v,v,255)
terrain.save(dest/'image.png')
photo.save(dest/'w2kland.png')
photo.save(dest/'w2kwater.png')
meta=json.loads((dest/'info.json').read_text())
# Coordinates of capitals or representative inland locations (longitude,latitude).
places={'Alaska':(-150,64),'California':(-121,38),'Canada':(-75.7,45.4),'Cuba':(-79.5,22),'Greenland':(-42,70),'Hawaii':(-155.5,19.6),'Mexico':(-99.1,19.4),'Nunavut':(-96,65),'Quebec':(-71.2,46.8),'Texas':(-97.7,30.3),'United States':(-77,39),'Yukon':(-135,62),'Argentina':(-64,34*-1),'Bolivia':(-65,-19),'Brazil':(-47.9,-15.8),'Colombia':(-74,4.7),'Peru':(-76,-12),'Uruguay':(-56,-34),'Venezuela':(-67,10),'Belarus':(27.6,53.9),'Finland':(26,62),'France':(2.3,48.8),'Germany':(13.4,52.5),'Iceland':(-19,65),'Ireland':(-8,53),'Italy':(12.5,42),'Latvia':(24,57),'Norway':(10,60),'Poland':(21,52),'Romania':(26,44.5),'Russia':(37.6,55.8),'Türkiye':(32.9,39.9),'Spain':(-3.7,40.4),'Sweden':(16,61),'Ukraine':(30.5,50.5),'United Kingdom':(-1,52),'Algeria':(3,35),'Benin':(2,8),'Chad':(15,13),'DR Congo':(23,-4),'Egypt':(31,30),'Ethiopia':(39,9),'Kenya':(37,-1),'Libya':(14,30),'Madagascar':(47,-19),'Morocco':(-7,33),'Namibia':(17,-23),'Niger':(8,17),'Senegal':(-14,14),'South Africa':(28,-26),'Sudan':(32,16),'Zambia':(28,-15),'Bhutan':(90.5,27.5),'China':(116.4,39.9),'Iran':(51.4,35.7),'India':(77.2,28.6),'Japan':(139,36),'Kazakhstan':(71.4,51.2),'Mongolia':(106.9,47.9),'Oman':(57,22),'Pakistan':(73,33.7),'Saudi Arabia':(46.7,24.7),'Siberia':(100,62),'Sri Lanka':(80.7,7.5),'Taiwan':(121,24),'Thailand':(100.5,14),'Australia':(149,-35),'Indonesia':(110,-7),'New Zealand':(175,-39),'Philippines':(121,16)}
for n in meta['nations']:
    if n['name'] not in places:
        n.pop('coordinates',None); continue
    x,y=map(round,coords(places[n['name']]))
    candidates=[(dx*dx+dy*dy,x+dx,y+dy) for dx in range(-12,13) for dy in range(-12,13) if 0<=x+dx<W and 0<=y+dy<H and mp[x+dx,y+dy]]
    if candidates:
        _,xx,yy=min(candidates); n['coordinates']=[xx,yy]
    else: n.pop('coordinates',None)
meta['description']='MAJD satellite world: NASA Blue Marble imagery and Natural Earth coastlines. Approximate game relief.'
meta['display_name']='World - Satellite'
for l in meta['layers']: l['alpha']=0.94 if l['placement']=='land' else 0.82
(dest/'info.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
print('NASA satellite map prepared:',photo.size,'land pixels:',sum(mask.histogram()[1:]))
