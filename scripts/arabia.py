import io,json,sys,urllib.request,urllib.parse,time,math,concurrent.futures
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops
root=Path(sys.argv[1]); dest=root/'map-generator/assets/maps/world'
W,H=3584,2560
west,south,east,north=24,10,64,41
def get(url):
 for i in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'MAJD-map-builder/2.0'}),timeout=90) as r: return r.read()
  except Exception:
   if i==2: raise
   time.sleep(2**i)
def xy(p): return ((p[0]-west)*W/(east-west),(north-p[1])*H/(north-south))
def polygons(g):
 return [g['coordinates']] if g['type']=='Polygon' else g['coordinates'] if g['type']=='MultiPolygon' else []
base='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_'
def data(name): return json.loads(get(base+name+'.geojson'))['features']
mask=Image.new('L',(W,H),0); draw=ImageDraw.Draw(mask)
for f in data('admin_0_countries'):
 if f['properties'].get('ADM0_A3') not in {'SAU','YEM','OMN','ARE','QAT','BHR','KWT','IRQ','EGY','IRN','JOR','SYR','LBN','ISR','PSX','PSE'}: continue
 for poly in polygons(f['geometry']):
  draw.polygon([xy(p) for p in poly[0]],fill=255)
  for ring in poly[1:]: draw.polygon([xy(p) for p in ring],fill=0)
land=Image.new('L',(W,H),0); ld=ImageDraw.Draw(land)
for f in data('land'):
 for poly in polygons(f['geometry']):
  ld.polygon([xy(p) for p in poly[0]],fill=255)
  for ring in poly[1:]: ld.polygon([xy(p) for p in ring],fill=0)
# All visible land is playable, including previously blocked border areas.
mask=land.copy()
for f in data('lakes'):
 for poly in polygons(f['geometry']):
  ImageDraw.Draw(mask).polygon([xy(p) for p in poly[0]],fill=0)
params={'SERVICE':'WMS','VERSION':'1.1.1','REQUEST':'GetMap','LAYERS':'BlueMarble_ShadedRelief_Bathymetry','STYLES':'','SRS':'EPSG:4326','BBOX':f'{west},{south},{east},{north}','WIDTH':str(W),'HEIGHT':str(H),'FORMAT':'image/jpeg'}
photo=Image.open(io.BytesIO(get('https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?'+urllib.parse.urlencode(params)))).convert('RGB')
assert photo.size==(W,H)
# Mapzen Terrarium DEM (meter elevation); interpolate from Web Mercator onto
# the exact satellite grid. A download error fails the build rather than
# silently publishing fabricated elevation.
z=6; n=2**z; size=n*256
def mx(lon): return (lon+180)/360*size
def my(lat): return (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*size
x0,x1=int(mx(west)//256),int(mx(east)//256)
y0,y1=int(my(north)//256),int(my(south)//256)
mosaic=Image.new('RGB',((x1-x0+1)*256,(y1-y0+1)*256))
def fetch_tile(pair):
 x,y=pair
 url=f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
 return x,y,Image.open(io.BytesIO(get(url))).convert('RGB')
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
 for x,y,tile in pool.map(fetch_tile,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]):
  mosaic.paste(tile,((x-x0)*256,(y-y0)*256))
# Quantize elevation to engine blue-channel classes (140..200).
levels=Image.new('L',mosaic.size)
levels.putdata([max(140,min(200,140+round(max(0,r*256+g+b/256-32768)/50))) for r,g,b in mosaic.getdata()])
elevation=Image.new('L',(W,H))
for y in range(H):
 sy=my(north-(y+0.5)*(north-south)/H)-y0*256
 row=levels.transform((W,1),Image.Transform.AFFINE,((mx(east)-mx(west))/W,0,mx(west)-x0*256,0,0,sy),resample=Image.Resampling.NEAREST)
 elevation.paste(row,(0,y))
print('Real elevation raster generated',elevation.size)
photo=photo.quantize(colors=224).convert('RGB')
# Administrative borders are decorative; factions still expand freely.
pd=ImageDraw.Draw(photo)
for f in data('admin_1_states_provinces'):
 if f['properties'].get('adm0_a3') not in {'SAU','YEM','OMN','ARE','QAT','BHR','KWT','IRQ','EGY','IRN','JOR','SYR','LBN','ISR','PSX','PSE'}: continue
 for poly in polygons(f['geometry']):
  for ring in poly: pd.line([xy(p) for p in ring],fill=(105,88,65),width=1)
terrain=Image.new('RGB',(W,H),(0,0,106)); tp=terrain.load(); mp=mask.load(); lp=land.load()
for y in range(H):
 for x in range(W):
  if mp[x,y]:
   v=elevation.getpixel((x,y)); tp[x,y]=(v,v,v)
terrain.save(dest/'image.png')
photo.save(dest/'w2kland.png'); photo.save(dest/'w2kwater.png')
places=[('الرياض',46.72,24.71,'sa'),('مكة المكرمة',39.83,21.42,'sa'),('المدينة المنورة',39.61,24.47,'sa'),('المنطقة الشرقية',50.1,26.4,'sa'),('القصيم',43.97,26.33,'sa'),('حائل',41.69,27.52,'sa'),('الجوف',40.1,29.97,'sa'),('تبوك',36.57,28.38,'sa'),('الحدود الشمالية',41.04,30.98,'sa'),('عسير',42.5,18.22,'sa'),('جازان',42.7,16.9,'sa'),('نجران',44.13,17.49,'sa'),('الباحة',41.47,20.01,'sa'),('الكويت',47.98,29.35,'kw'),('البحرين',50.57,26.15,'bh'),('قطر',51.48,25.29,'qa'),('أبوظبي',54.6,24.35,'ae'),('دبي',55.3,25.16,'ae'),('الشارقة',55.5,25.3,'ae'),('الفجيرة',56.3,25.12,'ae'),('مسقط',58.4,23.55,'om'),('نزوى',57.53,22.93,'om'),('ظفار',54.1,17.1,'om'),('مسندم',56.25,26.1,'om'),('صنعاء',44.2,15.35,'ye'),('عدن',45.03,12.82,'ye'),('حضرموت',48.8,15.9,'ye'),('مأرب',45.32,15.46,'ye'),('المهرة',52.17,16.2,'ye'),('تعز',44.02,13.58,'ye'),('الحديدة',43.0,14.8,'ye'),('صعدة',43.76,16.94,'ye')]
places += [('بغداد',44.37,33.31,'iq'),('البصرة',47.78,30.5,'iq'),('الموصل',43.13,36.34,'iq'),('أربيل',44.01,36.19,'iq'),('النجف',44.34,32.0,'iq'),('كربلاء',44.02,32.61,'iq'),('الأنبار',43.3,33.42,'iq'),('كركوك',44.39,35.47,'iq'),('ذي قار',46.26,31.05,'iq'),('القاهرة',31.24,30.04,'eg'),('الإسكندرية',29.92,31.2,'eg'),('أسوان',32.9,24.09,'eg'),('الأقصر',32.64,25.69,'eg'),('السويس',32.55,29.97,'eg'),('سيناء',33.7,30.8,'eg'),('مطروح',27.24,31.35,'eg'),('أسيوط',31.18,27.18,'eg'),('طهران',51.39,35.69,'ir'),('أصفهان',51.67,32.65,'ir'),('شيراز',52.53,29.59,'ir'),('الأهواز',48.68,31.32,'ir'),('تبريز',46.29,38.08,'ir'),('مشهد',59.6,36.3,'ir'),('كرمان',57.07,30.28,'ir'),('بندر عباس',56.27,27.18,'ir'),('زاهدان',60.86,29.5,'ir'),('كرمانشاه',47.06,34.31,'ir'),('عمّان',35.93,31.95,'jo'),('العقبة',35.01,29.53,'jo'),('دمشق',36.29,33.51,'sy'),('حلب',37.16,36.2,'sy'),('بيروت',35.5,33.89,'lb'),('القدس',35.23,31.78,'ps'),('تل أبيب',34.78,32.08,'il')]
meta=json.loads((dest/'info.json').read_text()); meta['nations']=[]
for name,lon,lat,flag in places:
 x,y=map(round,xy((lon,lat)))
 cand=[(dx*dx+dy*dy,x+dx,y+dy) for dx in range(-16,17) for dy in range(-16,17) if 0<=x+dx<W and 0<=y+dy<H and mp[x+dx,y+dy]]
 if cand:
  _,xx,yy=min(cand); meta['nations'].append({'name':name,'flag':flag,'coordinates':[xx,yy]})
meta['custom_tribes']=['جدة','الطائف','ينبع','العلا','أملج','الوجه','ضباء','حقل','دومة الجندل','القريات','طبرجل','رفحاء','طريف','بقعاء','الغزالة','عنيزة','الرس','المذنب','البكيرية','الدوادمي','شقراء','عفيف','القويعية','المجمعة','الزلفي','الغاط','ضرما','المزاحمية','الخرج','حوطة بني تميم','الأفلاج','السليل','وادي الدواسر','رماح','حريملاء','ثادق','الدرعية','الدمام','الخبر','القطيف','الجبيل','الأحساء','بقيق','النعيرية','الخفجي','حفر الباطن','رأس تنورة','خميس مشيط','بيشة','النماص','محايل','بلقرن','ظهران الجنوب','شرورة','صامطة','صبيا','أبو عريش','فرسان','الدرب','المخواة','بلجرشي','قلوة','المندق','صلالة','صور','صحار','البريمي','عبري','الرستاق','خصب','إبراء','الدقم','ثمريت','العين','عجمان','رأس الخيمة','أم القيوين','خورفكان','الرويس','الوكرة','الخور','الشمال','الريان','الجهراء','الأحمدي','الفروانية','المحرق','الرفاع','إب','ذمار','رداع','سيئون','تريم','المكلا','زنجبار','لحج','الضالع','حجة','عمران','البيضاء','عتق','شبوة','سقطرى']
# Static city labels are separate from faction names.
(root/'src/client/render/gl/passes/name-pass/majd-cities.json').write_text(json.dumps({'width':W,'height':H,'places':[{'name':name,'x':round(xy((lon,lat))[0]),'y':round(xy((lon,lat))[1])} for name,lon,lat,flag in places if west<lon<east and south<lat<north]},ensure_ascii=False))
meta['display_name']='جزيرة العرب والشرق الأوسط';meta['description']='MAJD — Arabian Peninsula. NASA Blue Marble and Natural Earth boundaries. Fictional regional factions.'
meta.pop('forced_modifiers',None)
for l in meta['layers']: l['alpha']=0.94 if l['placement']=='land' else 0.7;l['nukeable']=False
(dest/'info.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
print('MAJD Arabia satellite map generated',W,H,len(meta['nations']),'regional factions')
