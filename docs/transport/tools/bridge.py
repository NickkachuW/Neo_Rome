from PIL import Image, ImageDraw, ImageFont, ImageFilter
F=lambda s,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
im=Image.open('/home/user/neo_rome/test-out/sk_1.png').convert('RGB')
W,H=im.size
ov=Image.new('RGBA',im.size,(0,0,0,0)); dr=ImageDraw.Draw(ov)
x0,x1,y0,y1=383,1088,170,238
# gallery band: a cornice under the deck, then the band
dr.rectangle([x0,y0,x1,y0+6],fill=(222,205,180,255))     # travertine string course under road
dr.rectangle([x0,y0+6,x1,y1],fill=(150,72,55,255))       # brick band
dr.rectangle([x0,y1,x1,y1+5],fill=(222,205,180,255))     # lower string course
# openings
glow=Image.new('RGBA',im.size,(0,0,0,0)); gd=ImageDraw.Draw(glow)
x=x0+12; i=0
train_from,train_to=470,930
while x<x1-20:
  ox0,ox1,oy0,oy1=x,x+17,y0+16,y1-6
  dr.rectangle([ox0,oy0+8,ox1,oy1],fill=(40,30,30,255)); dr.pieslice([ox0,oy0,ox1,oy0+17],180,360,fill=(40,30,30,255))
  if train_from<x<train_to:
    # train body in the opening: cream car, lit window strip, red belt
    dr.rectangle([ox0+1,oy0+12,ox1-1,oy1],fill=(235,225,200,255))
    dr.rectangle([ox0+1,oy0+16,ox1-1,oy0+30],fill=(255,214,140,255))
    dr.rectangle([ox0+1,oy1-8,ox1-1,oy1-5],fill=(170,30,35,255))
    gd.rectangle([ox0-4,oy0+8,ox1+4,oy1+4],fill=(255,190,100,110))
  x+=27; i+=1
glow=glow.filter(ImageFilter.GaussianBlur(5))
im=Image.alpha_composite(im.convert('RGBA'),glow); im=Image.alpha_composite(im,ov)
dr=ImageDraw.Draw(im)
# keystones over openings
# callouts
def call(xy,txt,tx,ty):
  dr.line([xy,(tx,ty)],fill=(20,20,20),width=2); dr.ellipse([xy[0]-4,xy[1]-4,xy[0]+4,xy[1]+4],fill=(20,20,20))
  bb=dr.multiline_textbbox((tx,ty),txt,font=F(17))
  dr.rectangle([bb[0]-8,bb[1]-6,bb[2]+8,bb[3]+6],fill=(255,252,240,235),outline=(20,20,20))
  dr.multiline_text((tx,ty),txt,fill=(20,20,20),font=F(17))
call((700,205),'M1 runs in a gallery inside the top of the bridge,\n9 m under the road: a row of small arched windows.\nBy day you glimpse the cars, by night lit windows\nslide across the bridge.',420,575)
call((395,215),'Portal into the cliff,\nbehind the quay houses',40,640)
call((1080,215),'and back into the\nsouth bank',1040,520)
dr.rectangle([0,0,W,52],fill=(32,30,40,255))
dr.text((16,8),'M1 over the gorge: a metro gallery in the triumphal bridge',fill=(255,255,255),font=F(22,True))
dr.text((16,33),'Drawn over a picture of the game today, from the river. Alternative: a separate light steel viaduct beside the bridge.',fill=(200,200,210),font=F(13))
im.convert('RGB').save('/tmp/tp/out/3-m1-bridge.png')
