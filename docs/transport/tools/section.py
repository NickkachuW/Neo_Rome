import json, numpy as np, math
from PIL import Image, ImageDraw, ImageFont
d=json.load(open('/tmp/tp/city.json')); HV=d['HV']; h=np.array(d['hm'],dtype=np.float32).reshape(HV,HV)
F=lambda s,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
def H(x,y):
  fx,fy=x/8,y/8; i,j=int(fx),int(fy); a,b=fx-i,fy-j
  return float(h[j,i]*(1-a)*(1-b)+h[j,i+1]*a*(1-b)+h[j+1,i]*(1-a)*b+h[j+1,i+1]*a*b)
def walk(pts,step=5):
  out=[];s=0
  for (a,b) in zip(pts,pts[1:]):
    L=math.hypot(b[0]-a[0],b[1]-a[1]); n=max(1,int(L/step))
    for i in range(n): out.append((s+L*i/n,a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))
    s+=L
  out.append((s,pts[-1][0],pts[-1][1])); return out
M1=[(1691,914),(1691,2712)]
M2=[(773,1196),(950,1270),(1150,1350),(1524,1440),(1691,1562),(1900,1640),(2110,1690),(2440,1720),(2620,1800),(3093,1691)]
def track1(s,x,y): return 45.0
def mk2(sm):
  z=[];cur=12.0
  for k,(s,x,y) in enumerate(sm):
    if k: 
      ds=s-sm[k-1][0]
      tgt=36 if x<1700 else 46
      cur=min(tgt,cur+0.034*ds) if cur<tgt else cur
    z.append(cur)
  return z
Wd=1600; ROWH=430
im=Image.new('RGB',(Wd,70+2*ROWH+150),(250,247,240)); dr=ImageDraw.Draw(im,'RGBA')
dr.rectangle([0,0,Wd,62],fill=(32,30,40))
dr.text((18,10),'Metro sections: where the lines run under and over the ground',fill=(255,255,255),font=F(24,True))
dr.text((18,38),'Ground from the real height map along each line. Heights drawn 4 times taller than lengths. Water level 0 m.',fill=(200,200,210),font=F(14))
def section(row,pts,zf,col,title,stations,notes):
  sm=walk(pts); L=sm[-1][0]
  top=70+row*ROWH; x0=90; x1=Wd-50; zs=lambda z: top+330-z*4.2; xs=lambda s: x0+(x1-x0)*s/L
  dr.text((x0,top+8),title,fill=(20,20,20),font=F(18,True))
  g=[H(x,y) for (s,x,y) in sm]
  z=zf(sm) if callable(zf) and zf.__code__.co_argcount==1 else [zf(*p) for p in sm]
  # water
  for k,(s,x,y) in enumerate(sm):
    if g[k]<0.35: dr.line([xs(s),zs(0),xs(s),zs(min(g[k],0))],fill=(150,190,215),width=3)
  # ground polygon
  poly=[(xs(s),zs(max(gg,-6))) for (s,_,_),gg in zip(sm,g)]+[(xs(L),zs(-12)),(xs(0),zs(-12))]
  dr.polygon(poly,fill=(214,200,176),outline=(150,130,100))
  for k,(s,x,y) in enumerate(sm):
    if g[k]<0.35: dr.line([xs(s),zs(0),xs(s),zs(-0.3)],fill=(150,190,215),width=4)
  dr.line([(xs(sm[0][0]),zs(0)),(xs(L),zs(0))],fill=(110,160,200,120),width=1)
  # track: under (in ground) vs above
  prev=None
  for k,(s,x,y) in enumerate(sm):
    p=(xs(s),zs(z[k]))
    if prev:
      under=z[k]<g[k]-1
      if under:
        dr.rectangle([prev[0],p[1]-7,p[0],p[1]+3],fill=(70,60,55))  # tunnel bore
        dr.line([prev,p],fill=col,width=4)
      else:
        dr.line([prev,p],fill=col,width=6)
        if k%6==0: dr.line([p[0],p[1]+3,p[0],zs(max(g[k],-0.3))],fill=(150,90,60),width=3)  # piers
    prev=p
  # portals
  for k in range(1,len(sm)):
    a=z[k-1]<g[k-1]-1; b=z[k]<g[k]-1
    if a!=b:
      px,py=xs(sm[k][0]),zs(z[k]); dr.polygon([(px-6,py-14),(px+6,py-14),(px+6,py+4),(px-6,py+4)],outline=(30,30,30),width=2)
      dr.text((px-24,py-34),'portal',fill=(30,30,30),font=F(12,True))
  for (name,sx,depthnote) in stations:
    # nearest sample
    k=min(range(len(sm)),key=lambda k:(sm[k][1]-sx[0])**2+(sm[k][2]-sx[1])**2)
    px,py=xs(sm[k][0]),zs(z[k])
    dr.rectangle([px-22,py-12,px+22,py+4],fill=(255,255,255),outline=col,width=3)
    gy=zs(max(g[k],0))
    if g[k]>z[k]+1:
      dr.line([px+18,py-12,px+30,gy],fill=(60,60,60),width=3)  # escalator shaft
      dr.rectangle([px+24,gy-8,px+40,gy],fill=(60,60,60))
    if px>Wd-200: px-=150
    dr.text((px-30,py+10),name,fill=(20,20,20),font=F(13,True))
    dr.text((px-30,py+27),depthnote,fill=(70,70,70),font=F(12))
  if col==(200,40,40):
    ks=[k for k in range(len(sm)) if 1880<sm[k][2]<2270]
    a,b=xs(sm[ks[0]][0]),xs(sm[ks[-1]][0])
    dr.line([a,zs(54),b,zs(54)],fill=(120,110,100),width=5)
    dr.text((a+60,zs(54)-20),'existing triumphal bridge, road deck at 54 m; metro deck hung 9 m below it',fill=(60,50,40),font=F(12,True))
  for (s_frac,txt) in notes:
    dr.text((xs(L*s_frac),top+40),txt,fill=(40,40,40),font=F(13))
  # scale
  for zz in (0,20,40,60):
    dr.line([x0-8,zs(zz),x0-2,zs(zz)],fill=(0,0,0)); dr.text((x0-52,zs(zz)-7),'%d m'%zz,fill=(0,0,0),font=F(11))
  dr.text((x1-120,top+360),'%.1f km'%(L/1000),fill=(0,0,0),font=F(13))
  return L
section(0,M1,track1,(200,40,40),'M1, north to south (Porta Septentrionalis to Porta Meridiana), track level at 45 m all the way',
  [('Porta Sept.',(1691,914),'12 m down; stairs up to the ring'),('Porta Capitolina',(1691,1250),'13 m down'),('Forum',(1691,1562),'12 m down; M2 below'),('Circus',(1691,2420),'9 m down'),('Porta Mer.',(1691,2712),'11 m down; ring above')],
  [(0.02,'Under the old core plateau: shallow tunnel, stations about 12 m down'),(0.52,'Out of the cliff, over the gorge on the bridge, back in')])
section(1,M2,mk2,(220,150,0),'M2, west to east (coast line to Porta Orientalis): viaduct, climb into the hill, under the core, viaduct over the gorge',
  [('Litus',(773,1196),'on a viaduct, with the coast line'),('Capitolium',(1524,1440),'about 20 m down'),('Forum',(1691,1562),'21 m down, under M1'),('Amphitheatrum',(2620,1800),'10 m down'),('Porta Or.',(3093,1691),'10 m down')],
  [(0.0,'Viaduct over the low west quarter, climbing 3.4 %'),(0.55,'Out of the east cliff, 45 m over the river')])
ly=70+2*ROWH+10
dr.text((20,ly),'Reading it: dark bands are tunnel bored through the ground; thin brown posts are viaduct piers; grey slants are the stair and escalator shafts up to street kiosks.',fill=(30,30,30),font=F(14))
dr.text((20,ly+24),'Rail stays below 3.5 % slope like the existing lines, so M2 climbs on its viaduct and keeps climbing inside the hill before it reaches the core.',fill=(30,30,30),font=F(14))
dr.text((20,ly+48),'M1 never has to climb: the plateaus on both sides of the gorge are about the same height, so a level track crosses straight from cliff to cliff.',fill=(30,30,30),font=F(14))
im.save('/tmp/tp/out/2-sections.png')
