from PIL import Image, ImageDraw, ImageFont, ImageFilter
F=lambda s,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
im=Image.open('/home/user/neo_rome/test-out/hb_1.png').convert('RGBA'); W,H=im.size
ov=Image.new('RGBA',im.size,(0,0,0,0)); dr=ImageDraw.Draw(ov)
# route: dashed arc from harbour mouth to the island
import math
pts=[(470+(-400)*t, 335-12*math.sin(math.pi*t)-8*t) for t in [i/60 for i in range(61)]]
for i in range(0,60,3): dr.line([pts[i],pts[i+1]],fill=(0,120,150,255),width=4)
# ferry at t=0.45
cx,cy=pts[27]
# hull (seen from side, heading left)
dr.polygon([(cx-46,cy-6),(cx+40,cy-6),(cx+36,cy+6),(cx-38,cy+6)],fill=(40,60,70,255),outline=(10,10,10,255))
dr.line([(cx-44,cy-2),(cx+38,cy-2)],fill=(180,40,40,255),width=2)
dr.rectangle([cx-24,cy-16,cx+26,cy-6],fill=(235,228,210,255),outline=(20,20,20,255))
for x in range(int(cx-21),int(cx+24),6): dr.rectangle([x,cy-13,x+3,cy-9],fill=(255,210,140,255))
dr.rectangle([cx+12,cy-24,cx+26,cy-16],fill=(235,228,210,255),outline=(20,20,20,255))
# square sail with neon trim
dr.line([(cx-4,cy-16),(cx-4,cy-62)],fill=(60,40,30,255),width=2)
dr.polygon([(cx-22,cy-58),(cx+14,cy-58),(cx+12,cy-22),(cx-20,cy-22)],fill=(200,50,50,235),outline=(255,90,200,255))
dr.ellipse([cx-10,cy-48,cx+2,cy-36],outline=(255,220,120,255),width=2)
# wake
for i in range(1,6): dr.line([(cx+40+i*9,cy+3-i),(cx+40+i*9,cy+5+i)],fill=(230,240,245,200),width=2)
# pier at island end
ex,ey=pts[-1]
dr.rectangle([ex-14,ey-3,ex+18,ey+3],fill=(200,190,170,255),outline=(20,20,20,255))
dr.ellipse([pts[0][0]-7,pts[0][1]-7,pts[0][0]+7,pts[0][1]+7],fill=(255,255,255,255),outline=(0,120,150,255),width=3)
im=Image.alpha_composite(im,ov); dr=ImageDraw.Draw(im)
def call(xy,txt,tx,ty):
  dr.line([xy,(tx,ty)],fill=(20,20,20),width=2); dr.ellipse([xy[0]-4,xy[1]-4,xy[0]+4,xy[1]+4],fill=(20,20,20))
  bb=dr.multiline_textbbox((tx,ty),txt,font=F(16))
  dr.rectangle([bb[0]-8,bb[1]-6,bb[2]+8,bb[3]+6],fill=(255,252,240,235),outline=(20,20,20))
  dr.multiline_text((tx,ty),txt,fill=(20,20,20),font=F(16))
call((cx,cy-40),'Harbour ferry: a 40 m ship with a square red sail\n(trimmed in neon at night) and a lit cabin deck.\nShuttles between the harbour and the megastructure\nisland every few minutes; walk on at either pier.',120,120)
call((pts[0][0],pts[0][1]),'Ferry pier inside the harbour moles,\nbeside the moored ships',560,420)
call((ex,ey),'Pier at the island',20,430)
call((520,310),'The moored ships could also come and go:\none ship sails out and back every few minutes',700,180)
dr.rectangle([0,0,W,52],fill=(32,30,40,255))
dr.text((16,8),'Boats at sea: a harbour ferry to the megastructure island',fill=(255,255,255),font=F(22,True))
dr.text((16,33),'Drawn over a picture of the game today, looking west over the harbour. Fishing boats near the shore would be a cheap extra.',fill=(200,200,210),font=F(13))
im.convert('RGB').save('/tmp/tp/out/6-harbour-ferry.png')
