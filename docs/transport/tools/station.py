from PIL import Image, ImageDraw, ImageFont
import math
F=lambda s,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
W,H=1500,730
im=Image.new('RGB',(W,H),(250,247,240)); dr=ImageDraw.Draw(im,'RGBA')
dr.rectangle([0,0,W,62],fill=(32,30,40))
dr.text((18,10),'Forum station, cut open: where M1 and M2 cross under the old core',fill=(255,255,255),font=F(24,True))
dr.text((18,38),'Section across M1 (looking north). Scale about 1:300. Concept only.',fill=(200,200,210),font=F(14))
S=14  # px per metre
gx=80; GY=200   # ground line y (57 m)
def Y(depth): return GY+depth*S
def X(m): return gx+m*S
# ground & sky
dr.rectangle([0,62,W,GY],fill=(214,232,244))
dr.rectangle([0,GY,W,H-140],fill=(206,190,165))
# rock texture lines
for i in range(0,W,40): dr.line([i,GY+10,i+30,H-160],fill=(195,178,150),width=1)
# forum paving
dr.rectangle([0,GY-6,W,GY],fill=(225,220,205))
# houses / colonnade hint
for xm in range(0,95,6):
  dr.rectangle([X(xm),GY-60,X(xm)+10,GY-6],fill=(235,230,215),outline=(150,140,120))
dr.rectangle([X(0)-10,GY-72,X(96),GY-60],fill=(225,215,195),outline=(150,140,120))
dr.text((X(62),GY-95),'forum colonnade above',fill=(80,70,60),font=F(13))
# kiosk: a bronze and glass pavilion with a dome, at X(8..18)
kx0,kx1=X(6),X(18)
dr.rectangle([kx0,GY-46,kx1,GY-6],fill=(160,215,225,200),outline=(110,80,40),width=3)
for k in range(5): xx=kx0+k*(kx1-kx0)/4; dr.line([xx,GY-46,xx,GY-6],fill=(110,80,40),width=3)
dr.pieslice([kx0-6,GY-80,kx1+6,GY-14],180,360,fill=(80,150,130),outline=(40,90,80),width=2)
dr.ellipse([(kx0+kx1)/2-16,GY-122,(kx0+kx1)/2+16,GY-90],fill=(190,30,35),outline=(250,210,120),width=3)
dr.text(((kx0+kx1)/2-9,GY-118),'M',fill=(255,240,200),font=F(20,True))
# second kiosk at right
kx2=X(76); dr.rectangle([kx2,GY-40,kx2+X(8)-gx,GY-6],fill=(160,215,225,200),outline=(110,80,40),width=3)
dr.pieslice([kx2-5,GY-66,kx2+X(8)-gx+5,GY-14],180,360,fill=(80,150,130),outline=(40,90,80),width=2)
# stair/escalator shaft from kiosk down to concourse at 5 m
def shaft(x0,d0,x1,d1,w=3.0):
  dr.polygon([(X(x0),Y(d0)),(X(x0+w),Y(d0)),(X(x1+w),Y(d1)),(X(x1),Y(d1))],fill=(238,232,220),outline=(90,80,70))
  n=int(abs(x1-x0)*2)
  for i in range(n):
    t=i/n; xa=X(x0+(x1-x0)*t); ya=Y(d0+(d1-d0)*t)
    dr.line([xa,ya,xa+w*S,ya],fill=(150,140,130))
shaft(8,0,18,4.8)
shaft(76,0,68,4.8)
# concourse (ticket hall) at 5 m: vaulted
cx0,cx1=X(16),X(74)
dr.rectangle([cx0,Y(1.6),cx1,Y(5)],fill=(240,232,214),outline=(90,80,70),width=2)
for xm in range(16,74,4): dr.arc([X(xm),Y(1.6)-12,X(xm+4),Y(1.6)+30],200,340,fill=(170,140,100),width=2)
dr.text((X(18),Y(2.7)),'concourse: ticket gates, shops, mosaic floor',fill=(60,50,40),font=F(13))
# M1 hall: barrel vault, two side platforms, tracks; floor at 13 m depth
hx0,hx1=X(31),X(57); spring=Y(9.5); fl=Y(13)
r=(hx1-hx0)/2; cxm=(hx0+hx1)/2
dr.pieslice([hx0,spring-r*0.3,hx1,spring+r*0.3],180,360,fill=(244,236,220),outline=(90,80,70),width=3)
dr.rectangle([hx0,spring,hx1,fl],fill=(244,236,220))
dr.line([hx0,spring,hx0,fl],fill=(90,80,70),width=3); dr.line([hx1,spring,hx1,fl],fill=(90,80,70),width=3)
for i in range(1,10):
  a_=math.pi*i/10; px=cxm-r*0.92*math.cos(a_); py=spring-r*0.26*math.sin(a_)
  dr.rectangle([px-5,py-4,px+5,py+4],fill=(205,175,125))
for xm in (37,44,51):
  dr.line([X(xm),spring-r*0.29 if xm==44 else Y(7.2),X(xm),Y(9.3)],fill=(60,60,60),width=2); dr.ellipse([X(xm)-8,Y(9.3),X(xm)+8,Y(9.3)+12],fill=(255,220,150))
dr.rectangle([hx0,Y(12),X(38.5),fl],fill=(200,190,170),outline=(90,80,70))
dr.rectangle([X(49.5),Y(12),hx1,fl],fill=(200,190,170),outline=(90,80,70))
dr.rectangle([X(38.5),fl-4,X(49.5),fl+6],fill=(90,80,70))
for xm in (39.2,45.8):
  dr.rounded_rectangle([X(xm),Y(9.0),X(xm+3.0),Y(12.9)],radius=10,fill=(235,225,200),outline=(60,40,40),width=2)
  dr.rectangle([X(xm)+6,Y(9.7),X(xm+3)-6,Y(10.8)],fill=(255,210,140))
  dr.rectangle([X(xm)+2,Y(11.8),X(xm+3)-2,Y(12.1)],fill=(170,30,35))
shaft(17,5,31,12,2.2); shaft(71,5,57,12,2.2)
dr.text((X(60),Y(10)),'M1 hall, 13 m down:\none coffered barrel vault,\nside platforms, hanging lamps',fill=(40,30,20),font=F(14,True))
# M2 crossing below: tunnel seen in section along its length? It runs perpendicular: show as a long hall below
m2t=Y(17.5); m2f=Y(21)
dr.rectangle([X(4),m2t,X(92),m2f],fill=(244,236,220),outline=(90,80,70),width=3)
for xm in range(4,92,6): dr.arc([X(xm),m2t-16,X(xm+6),m2t+24],200,340,fill=(170,140,100),width=2)
dr.rectangle([X(4),Y(20.2),X(92),m2f],fill=(200,190,170))
dr.rounded_rectangle([X(10),Y(18),X(60),Y(20.6)],radius=10,fill=(250,230,170),outline=(120,80,20),width=2)
for xm in range(12,58,4): dr.rectangle([X(xm),Y(18.5),X(xm+2.5),Y(19.4)],fill=(255,210,140))
dr.text((X(62),Y(18.9)),'M2 platform, 21 m down, at right angles',fill=(40,30,20),font=F(14,True))
# escalators linking M1 platform to M2
shaft(36,13,48,17.6,2.0)
# depth scale
for dpt in (0,5,13,21):
  dr.line([X(96),Y(dpt),X(98),Y(dpt)],fill=(0,0,0),width=2); dr.text((X(98.5),Y(dpt)-8),'%d m'%dpt,fill=(0,0,0),font=F(13))
# notes
ny=H-128
notes=['Street kiosks: small bronze and glass pavilions with a green dome and the red M disc, two or three per station, on the pavement or in a square.',
 'Stairs land in a vaulted concourse, then a second flight to side platforms. Stations are walk-in like the baths: real floors, stairs and walls you collide with.',
 'Where two lines cross, escalators link the platforms. Trains are the existing walk-in cars, in metro livery; no panorama car underground.',
 'Lit like an interior at all hours (the sun does not reach). The tunnels between stations are dark with a lamp every 25 m.']
for i,n in enumerate(notes): dr.text((20,ny+i*26),'• '+n,fill=(30,30,30),font=F(14))
im.save('/tmp/tp/out/5-station.png')
