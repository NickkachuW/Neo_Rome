exec(open('/tmp/tp/proj.py').read())
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F=lambda s,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
CAM=(1500,2030,7.5,2.7,-0.22)
P=cam(*CAM)
e=np.array([CAM[0],CAM[2]+1.7,CAM[1]])
pts=dens([(t['x'],t['y']) for t in q[1]['pts']],2)
def frame(k):
  x,y,dx,dy=pts[k]; return x,y,dx,dy
faces=[]   # (depth, poly2d, fill, outline)
def W(k0,a,off,h):
  # a metres along from sample k0 (direction of path), off metres to water side, h up
  x,y,dx,dy=pts[k0]; nx,ny=-dy,dx
  return (x+dx*a+nx*off, h, y+dy*a+ny*off)
def face(pw,fill,outline=None,width=1,glow=None):
  pp=[P(*p) for p in pw]
  if any(p is None for p in pp): return
  c=np.mean([np.array([p[0],p[1],p[2]]) for p in pw],0); dep=np.linalg.norm(c-e)
  faces.append((dep,pp,fill,outline,width,glow))
def box(k0,a0,a1,o0,o1,h0,h1,top,side,end,outline=(30,30,30)):
  A=lambda a,o,h: W(k0,a,o,h)
  face([A(a0,o0,h1),A(a1,o0,h1),A(a1,o1,h1),A(a0,o1,h1)],top,outline)
  face([A(a0,o0,h0),A(a1,o0,h0),A(a1,o0,h1),A(a0,o0,h1)],side,outline)
  face([A(a0,o1,h0),A(a1,o1,h0),A(a1,o1,h1),A(a0,o1,h1)],side,outline)
  face([A(a0,o0,h0),A(a0,o1,h0),A(a0,o1,h1),A(a0,o0,h1)],end,outline)
  face([A(a1,o0,h0),A(a1,o1,h0),A(a1,o1,h1),A(a1,o0,h1)],end,outline)
# which way is "toward camera" along the path? sample k increasing goes west (away), so a<0 is nearer.
K=1066
# pontoon (with railings) and the gangway from the lower walk
box(K,-18,18,2.2,6.2,0,0.55,(150,120,90),(70,60,55),(70,60,55))
for a in range(-18,19,3):
  face([W(K,a,6.1,0.55),W(K,a+0.15,6.1,0.55),W(K,a+0.15,6.1,1.6),W(K,a,6.1,1.6)],(40,40,40))
face([W(K,-18,6.1,1.55),W(K,18,6.1,1.55),W(K,18,6.1,1.65),W(K,-18,6.1,1.65)],(200,170,90))
# gangways from lower walk (at 1.4) down to pontoon
for a in (-6,6):
  face([W(K,a-1.2,0.5,1.45),W(K,a+1.2,0.5,1.45),W(K,a+1.2,2.3,0.6),W(K,a-1.2,2.3,0.6)],(120,100,80),(30,30,30))
# shelter on pontoon: verdigris canopy on bronze posts
for a in (-12,-4,4,12):
  for o in (2.6,5.8): face([W(K,a,o,0.55),W(K,a+0.2,o,0.55),W(K,a+0.2,o,3.0),W(K,a,o,3.0)],(120,90,40))
box(K,-13,13,2.2,6.2,3.0,3.25,(70,140,120),(50,110,95),(50,110,95))
# stop sign: round disc on a post, at the bow end of the shelter
face([W(K,13.5,2.5,0.55),W(K,13.7,2.5,0.55),W(K,13.7,2.5,4.6),W(K,13.5,2.5,4.6)],(40,40,40))
# water bus: hull from a=-14 to 12 with a pointed bow toward a=+12..+16; offsets 6.6 to 11.4
o0,o1=6.6,11.4; om=(o0+o1)/2
hull=[(-13,0),(12,0)]
# hull sides
face([W(K,-13,o0,-0.1),W(K,12,o0,-0.1),W(K,12,o0,1.1),W(K,-13,o0,1.1)],(36,70,66),(20,20,20))
face([W(K,-13,o1,-0.1),W(K,12,o1,-0.1),W(K,12,o1,1.1),W(K,-13,o1,1.1)],(36,70,66),(20,20,20))
# bow wedge (prow) 
face([W(K,12,o0,-0.1),W(K,16.5,om,0.2),W(K,16.8,om,1.5),W(K,12,o0,1.1)],(30,60,58),(20,20,20))
face([W(K,12,o1,-0.1),W(K,16.5,om,0.2),W(K,16.8,om,1.5),W(K,12,o1,1.1)],(30,60,58),(20,20,20))
face([W(K,-13,o0,-0.1),W(K,-13,o1,-0.1),W(K,-13,o1,1.1),W(K,-13,o0,1.1)],(30,60,58),(20,20,20))
# deck
face([W(K,-13,o0,1.1),W(K,12,o0,1.1),W(K,16.8,om,1.5),W(K,12,o1,1.1),W(K,-13,o1,1.1)],(160,120,80),(20,20,20))
# red/bronze stripe on hull (near side = o0 since camera... both drawn; o0 is quay side)
for o in (o0,o1):
  face([W(K,-13,o,0.75),W(K,12,o,0.75),W(K,12,o,0.95),W(K,-13,o,0.95)],(170,40,40))
# cabin: a=-10..9, offsets 7.1..10.9, from 1.1 to 2.9 (fits under 3.2 m bridges)
c0,c1=7.1,10.9
box(K,-10,9,c0,c1,1.1,2.85,(230,220,200),(225,215,195),(225,215,195))
# windows: lit, arched tops suggested by rounded rectangles: draw as faces on both sides
for o in (c0,c1):
  a=-9.4
  while a<8.4:
    face([W(K,a,o,1.55),W(K,a+1.3,o,1.55),W(K,a+1.3,o,2.55),W(K,a,o,2.55)],(255,205,130),None,1,glow=(255,180,90))
    a+=1.75
# roof overhang + neon band
box(K,-10.6,9.6,c0-0.3,c1+0.3,2.85,3.0,(70,140,120),(60,120,105),(60,120,105))
for o in (c0-0.3,c1+0.3):
  face([W(K,-10.6,o,2.9),W(K,9.6,o,2.9),W(K,9.6,o,2.97),W(K,-10.6,o,2.97)],(80,255,230),None,1,glow=(80,255,230))
# bow lamp
face([W(K,16.5,om,1.5),W(K,16.7,om,1.5),W(K,16.7,om,2.3),W(K,16.5,om,2.3)],(255,230,160),None,1,glow=(255,210,120))
# barge, mid river further out, heading toward camera: K2 sample, offsets 22..29
K2=1112
b0,b1=24,30
box(K2,-20,20,b0,b1,-0.1,1.3,(110,80,55),(90,55,40),(80,50,35))
for a in range(-17,15,6):
  box(K2,a,a+4.5,b0+0.8,b1-0.8,1.3,2.4,(190,140,90),(170,120,70),(160,110,65))  # crates/amphora stacks
box(K2,15,19,b0+0.6,b1-0.6,1.3,2.9,(200,190,170),(190,180,160),(190,180,160))  # wheelhouse
face([W(K2,19,b0+1,2.6),W(K2,19,b1-1,2.6),W(K2,19,b1-1,2.75),W(K2,19,b0+1,2.75)],(255,120,60),None,1,glow=(255,120,60))
# water taxi, nearer, mid river
K3=1088
box(K3,-4,4,16,18.6,-0.05,0.8,(200,190,160),(120,30,35),(110,28,30))
box(K3,-1.5,2.5,16.3,18.3,0.8,1.9,(70,140,120),(220,210,190),(220,210,190))
face([W(K3,4,16,0.8),W(K3,6,17.3,0.5),W(K3,4,18.6,0.8)],(200,190,160),(30,30,30))
# wakes
im=Image.open('/home/user/neo_rome/test-out/wb_1.png').convert('RGBA')
glow=Image.new('RGBA',im.size,(0,0,0,0)); gd=ImageDraw.Draw(glow)
ov=Image.new('RGBA',im.size,(0,0,0,0)); dr=ImageDraw.Draw(ov)
# wake for barge & taxi
for (k,o0_,o1_,a) in ((K2,b0,b1,-20),(K3,16,18.6,-4)):
  for i in range(1,7):
    pa=P(*W(k,a-i*5,o0_-i*1.2,0.02)); pb=P(*W(k,a-i*5,o1_+i*1.2,0.02))
    if pa and pb: dr.line([pa[:2] if len(pa)==2 else pa,pb],fill=(200,220,230,120),width=2)
for f in sorted(faces,key=lambda f:-f[0]):
  dep,pp,fill,outl,wd,gl=f
  dr.polygon(pp,fill=fill+(255,),outline=(outl+(200,)) if outl else None)
  if gl: gd.polygon(pp,fill=gl+(160,))
# reflection of lit things on water: soft vertical smear
glow2=glow.filter(ImageFilter.GaussianBlur(6))
im=Image.alpha_composite(im,glow2); im=Image.alpha_composite(im,ov); im=Image.alpha_composite(im,glow.filter(ImageFilter.GaussianBlur(2)))
dr=ImageDraw.Draw(im)
def call(xy,txt,tx,ty):
  dr.line([xy,(tx,ty)],fill=(20,20,20),width=2); dr.ellipse([xy[0]-4,xy[1]-4,xy[0]+4,xy[1]+4],fill=(20,20,20))
  bb=dr.multiline_textbbox((tx,ty),txt,font=F(16))
  dr.rectangle([bb[0]-8,bb[1]-6,bb[2]+8,bb[3]+6],fill=(255,252,240,235),outline=(20,20,20))
  dr.multiline_text((tx,ty),txt,fill=(20,20,20),font=F(16))
def at(k,a,o,h): p=P(*W(k,a,o,h)); return (int(p[0]),int(p[1]))
call(at(K,0,9,2.2),'Water bus: 30 m long, cabin only 3 m high so it\npasses under the low 3.2 m bridges. Lit windows,\nneon line under the roof, bronze prow. Walk on\nand ride it like the trams.',380,520)
call(at(K,-10,4,3.1),'Stop: a pontoon off the lower quay walk,\ngangways from the walk, verdigris canopy.\nReached by the stairs down from the quay.',20,640)
call(at(K2,0,27,2.3),'Cargo barge: crates and amphorae,\nslow, never stops',860,450)
call(at(K3,0,17.3,1.6),'Water taxi',700,640)
dr.rectangle([0,0,im.size[0],52],fill=(32,30,40,255))
dr.text((16,8),'Boats on the river: water bus at a stop, a barge and a water taxi',fill=(255,255,255),font=F(22,True))
dr.text((16,33),'Drawn over a picture of the game today (evening, the south quay below the forum, looking downstream).',fill=(200,200,210),font=F(13))
im.convert('RGB').save('/tmp/tp/out/4-water-bus.png')
