import json, numpy as np, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
d=json.load(open('/tmp/tp/city.json')); HV=d['HV']; W=d['world']; h=np.array(d['hm'],dtype=np.float32).reshape(HV,HV)
F=lambda s,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
X0,Y0,X1,Y1=250,450,3200,3000; SC=0.5
def P(x,y): return ((x-X0)*SC,(y-Y0)*SC+70)
Wd,Hd=int((X1-X0)*SC),int((Y1-Y0)*SC)+70+200
# terrain: hillshade-ish
land=np.clip(h/60,0,1)
gy,gx=np.gradient(h)
shade=np.clip(1-0.04*(gx+gy),0.6,1.2)
r=(236-40*land)*shade; g=(229-42*land)*shade; b=(212-45*land)*shade
img=np.stack([r,g,b],-1).clip(0,255).astype(np.uint8)
img[h<0.35]=(150,190,215)
big=Image.fromarray(img).resize((int(W*SC),int(W*SC)),Image.BILINEAR).crop((int(X0*SC),int(Y0*SC),int(X1*SC),int(Y1*SC)))
im=Image.new('RGB',(Wd,Hd),(250,247,240)); im.paste(big,(0,70))
dr=ImageDraw.Draw(im,'RGBA')
for p in d['paths']:
  if p['kind'] in ('alley',): continue
  pts=[P(q['x'],q['y']) for q in p['pts']]
  if p['kind']=='rail': dr.line(pts,fill=(120,120,120,255),width=5); dr.line(pts,fill=(250,250,250,255),width=1)
  elif p['kind']=='quay': continue
  else: dr.line(pts,fill=(150,140,125,150),width=2 if p['kind']=='avenue' else 1)
for s in d['stations']:
  x,y=P(s['x'],s['y']); dr.rectangle([x-5,y-5,x+5,y+5],fill=(250,250,250),outline=(90,90,90),width=2)
# river centreline from the two quays
q=[p for p in d['paths'] if p['kind']=='quay']
def dens(pts,step=10):
  out=[]
  for a,b in zip(pts,pts[1:]):
    L=math.hypot(b[0]-a[0],b[1]-a[1]); n=max(1,int(L/step))
    for i in range(n): out.append((a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))
  return out
A=dens([(t['x'],t['y']) for t in q[0]['pts']]); B=dens([(t['x'],t['y']) for t in q[1]['pts']])
cl=[]
for a in A[::4]:
  bb=min(B,key=lambda b:(b[0]-a[0])**2+(b[1]-a[1])**2); cl.append(((a[0]+bb[0])/2,(a[1]+bb[1])/2))
# boat line
BOAT=(0,120,150)
dr.line([P(*c) for c in cl],fill=BOAT+(255,),width=4)
# stops: every ~520 m along centreline, snapped; plus named ones
acc=[0]
for a,b in zip(cl,cl[1:]): acc.append(acc[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
names={}
stopsS=[60,600,1150,1700,2250,2800,3300,3800]
stops=[]
for s in stopsS:
  if s>acc[-1]: break
  i=min(range(len(acc)),key=lambda i:abs(acc[i]-s)); stops.append(cl[i])
labels=['Porta Orientalis','Ripa Templi','Pons Triumphi?','Sub Foro','Ripa Rotundae?','Pons Ferreus','Insula','Ostium']
for k,c in enumerate(stops):
  x,y=P(*c); dr.ellipse([x-8,y-8,x+8,y+8],fill=(255,255,255),outline=BOAT,width=4)
json.dump({'cl':cl,'stops':stops,'acc':acc[-1]},open('/tmp/tp/river.json','w'))
# low bridges
for (x,y) in [(870,1557),(1267,1949),(1313,1986),(1381,2028)]:
  px,py=P(x,y); dr.line([px-9,py-9,px+9,py+9],fill=(200,60,0),width=3); dr.line([px-9,py+9,px+9,py-9],fill=(200,60,0),width=3)
# harbour ferry
hf=[(470,760),(390,800),(330,900),(300,1000),(290,1060)]
dr.line([P(*c) for c in hf],fill=BOAT+(255,),width=3)
for c in (hf[0],hf[-1]):
  x,y=P(*c); dr.ellipse([x-8,y-8,x+8,y+8],fill=(255,255,255),outline=BOAT,width=4)
# metro lines: list of (x,y,state) state u=under, a=above
M1=[(1691,914,'u'),(1691,1250,'u'),(1691,1562,'u'),(1691,1890,'u'),(1691,1900,'a'),(1691,2250,'a'),(1691,2260,'u'),(1691,2420,'u'),(1691,2712,'u')]
M2=[(773,1196,'a'),(950,1270,'a'),(1150,1350,'a'),(1160,1355,'u'),(1524,1440,'u'),(1691,1562,'u'),(1900,1640,'u'),(2110,1690,'u'),(2120,1692,'a'),(2440,1720,'a'),(2450,1722,'u'),(2620,1800,'u'),(3093,1691,'u')]
def line(M,col):
  for a,b in zip(M,M[1:]):
    pa,pb=P(a[0],a[1]),P(b[0],b[1])
    if b[2]=='u' and a[2]=='u':
      L=math.hypot(pb[0]-pa[0],pb[1]-pa[1]); n=max(1,int(L/12))
      for i in range(n):
        t0,t1=i/n,(i+0.55)/n
        dr.line([(pa[0]+(pb[0]-pa[0])*t0,pa[1]+(pb[1]-pa[1])*t0),(pa[0]+(pb[0]-pa[0])*t1,pa[1]+(pb[1]-pa[1])*t1)],fill=col,width=7)
    else: dr.line([pa,pb],fill=col,width=9)
M1C=(200,40,40); M2C=(220,150,0)
line(M1,M1C); line(M2,M2C)
def stn(x,y,col,name,dx=10,dy=-8):
  px,py=P(x,y); dr.ellipse([px-9,py-9,px+9,py+9],fill=(255,255,255),outline=col,width=4)
  dr.text((px+dx,py+dy),name,fill=(30,30,30),font=F(15,True),stroke_width=3,stroke_fill=(255,255,255))
for (x,y,n) in [(1691,914,'Porta Septentrionalis'),(1691,1250,'Porta Capitolina'),(1691,2420,'Circus'),(1691,2712,'Porta Meridiana')]: stn(x,y,M1C,n)
for (x,y,n) in [(773,1196,'Litus (coast line)'),(1524,1440,'Capitolium'),(2620,1800,'Amphitheatrum'),(3093,1691,'Porta Orientalis')]: stn(x,y,M2C,n,-60 if n=='Porta Orientalis' else 10, 12 if n=='Porta Orientalis' else -8)
px,py=P(1691,1562); dr.ellipse([px-12,py-12,px+12,py+12],fill=(255,255,255),outline=(30,30,30),width=5); dr.text((px+14,py+4),'FORUM (M1 + M2)',fill=(0,0,0),font=F(16,True),stroke_width=3,stroke_fill=(255,255,255))
# gorge callouts
for (x,y,t) in [(1691,2075,'M1 crosses the gorge on a\nlower deck of the triumphal bridge'),(2280,1705,'M2 on its own viaduct,\n45 m over the river'),(1000,1290,'M2 on a viaduct over the\nlow west quarter, into the hill')]:
  px,py=P(x,y); dr.text((px+16,py+14),t,fill=(30,30,30),font=F(13),stroke_width=3,stroke_fill=(255,255,255))
for k,c in enumerate(stops):
  x,y=P(*c); dr.text((x+10,y+6),'W%d'%(k+1),fill=BOAT,font=F(13,True),stroke_width=3,stroke_fill=(255,255,255))
x,y=P(*hf[-1]); dr.text((x-180,y+8),'Ferry pier at the\nmegastructure island',fill=BOAT,font=F(13,True),stroke_width=3,stroke_fill=(255,255,255))
x,y=P(*hf[0]); dr.text((x+12,y-26),'Harbour ferry pier',fill=BOAT,font=F(13,True),stroke_width=3,stroke_fill=(255,255,255))
# title & legend
dr.rectangle([0,0,Wd,66],fill=(32,30,40))
dr.text((18,10),'Neo Rome transport proposal: metro and boats (plan)',fill=(255,255,255),font=F(24,True))
dr.text((18,40),'Drawn on the real map of the showcase city. Sketch only: lines and stops are where I would start, not final.',fill=(200,200,210),font=F(14))
ly=Hd-190
dr.rectangle([0,ly,Wd,Hd],fill=(250,247,240))
def leg(x,y,kind,col,txt):
  if kind=='solid': dr.line([x,y,x+50,y],fill=col,width=9)
  elif kind=='dash':
    for i in range(0,50,12): dr.line([x+i,y,x+i+7,y],fill=col,width=7)
  elif kind=='stop': dr.ellipse([x+17,y-8,x+33,y+8],fill=(255,255,255),outline=col,width=4)
  elif kind=='x': dr.line([x+16,y-8,x+32,y+8],fill=(200,60,0),width=3); dr.line([x+16,y+8,x+32,y-8],fill=(200,60,0),width=3)
  elif kind=='rail': dr.line([x,y,x+50,y],fill=(120,120,120),width=5); dr.line([x,y,x+50,y],fill=(250,250,250),width=1)
  dr.text((x+62,y-9),txt,fill=(30,30,30),font=F(15))
leg(20,ly+25,'dash',M1C,'M1, north-south: underground (dashed)')
leg(20,ly+55,'solid',M1C,'M1 above ground (the gorge crossing)')
leg(20,ly+85,'dash',M2C,'M2, west-east: underground')
leg(20,ly+115,'solid',M2C,'M2 above ground (west viaduct, gorge viaduct)')
leg(20,ly+145,'rail',None,'existing elevated rail: the ring and the coast line, with their stations')
leg(760,ly+25,'solid',BOAT,'boats: river water-bus line and harbour ferry')
leg(760,ly+55,'stop',BOAT,'water-bus stop (pontoon off the lower quay walk)')
leg(760,ly+85,'x',None,'low bridges, 3.2 m clear: only low boats pass')
dr.text((780,ly+115),'River line about %.1f km, %d stops. Tall ships stay in the harbour and the sea.'%(acc[-1]/1000,len(stops)),fill=(30,30,30),font=F(15))
im.save('/tmp/tp/out/1-plan.png')
print(acc[-1])
