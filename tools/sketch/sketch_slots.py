"""Diagram for zoning item 19: the twelve shade slots today and after the decisions of 12 Dec."""
import sys
from PIL import Image, ImageDraw, ImageFont
B=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
R=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
bg=(245,241,232); ink=(50,40,34); mute=(120,108,96); acc=(196,74,30)
now=[('Clear','',(255,255,255),(255,255,255)),('Garden','',(150,206,120),(150,206,120)),('Pine grove','',(72,134,82),(72,134,82)),('Forum paving','',(232,220,192),(232,220,192)),
 ('Villas','1 to 7',(238,220,160),(176,126,44)),('Stepped insulae','4 to 31',(248,204,176),(150,52,30)),('Temple quarter','15 to 90',(234,210,238),(104,32,118)),('Stacked insulae','4 to 31',(250,182,200),(140,20,62)),
 ('Twin insulae','6 to 31',(194,228,216),(16,108,94)),('Giant-order plaza','15 to 60',(244,228,182),(150,108,20)),('Forum core','12 to 45',(226,186,146),(104,54,20)),('Imperial skyline','24 to 120',(196,206,236),(52,46,128))]
aft=[r+('',) for r in now]
aft[3]=('Paving','',)+now[3][2:]+('renamed',)
aft[5]=('Stepped insulae','4 to 20',)+now[5][2:]+('cap lowered',)
aft[6]=now[6]+('street wall rises',)
aft[8]=('Market quarter','2 to 4',)+now[8][2:]+('new shade',)
aft[9]=('Academy plaza','15 to 60',)+now[9][2:]+('fixed, renamed',)
aft[10]=('Works','1 to 5',)+now[10][2:]+('new shade',)
aft[11]=now[11]+('taller towers',)
W=1700; bw=132; gap=8; x0=(W-12*bw-11*gap)//2
im=Image.new('RGB',(W,640),bg); d=ImageDraw.Draw(im)
d.text((x0,22),'Item 19: the twelve shade slots, today and after your decisions',font=B(30),fill=ink)
def row(y,title,rows,after):
    d.text((x0,y),title,font=B(22),fill=ink)
    for i,r in enumerate(rows):
        x=x0+i*(bw+gap); name,rng,lt,dk=r[:4]; tag=r[4] if after else ''
        for k in range(bw):
            t=k/(bw-1); col=tuple(int(lt[j]+(dk[j]-lt[j])*t) for j in range(3)); d.line([x+k,y+40,x+k,y+100],fill=col)
        d.rectangle([x,y+40,x+bw,y+100],outline=acc if tag else (150,140,128),width=4 if tag else 1)
        d.text((x+4,y+44),str(i),font=R(14),fill=(60,50,44))
        words=name.split(' '); lines=[words[0]] if len(words)==1 else [words[0],' '.join(words[1:])]
        for k,l in enumerate(lines): d.text((x+2,y+108+k*22),l,font=B(17),fill=ink)
        d.text((x+2,y+108+len(lines)*22+2),rng+(' floors' if rng else ''),font=R(15),fill=mute)
        if tag: d.text((x+2,y+108+len(lines)*22+24),tag,font=B(15),fill=acc)
row(86,'Today',now,False)
row(330,'After your decisions of 12 December',aft,True)
d.line([x0+8*(bw+gap)+bw//2,86+210,x0+7*(bw+gap)+bw//2,330+34],fill=acc,width=3); d.line([x0+10*(bw+gap)+bw//2,86+210,x0+6*(bw+gap)+bw//2,330+34],fill=acc,width=3)
d.text((x0,268),'Old cities: Twin insulae cells load as Stacked insulae, Forum core cells load as Temple quarter (the two lines).',font=R(18),fill=ink)
d.text((x0,580),'All 12 slots are used again. Nothing changes in how a city file is stored; old files only need converting when they load.',font=R(19),fill=ink)
im.save(sys.argv[1])
