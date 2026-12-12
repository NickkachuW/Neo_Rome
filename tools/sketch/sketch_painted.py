"""Diagram for zoning item 71: class painted by the player, or earned by the neighbourhood over time."""
import sys
from PIL import Image, ImageDraw, ImageFont
B=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
R=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
bg=(245,241,232); ink=(50,40,34); mute=(120,108,96); acc=(196,74,30)
C={'v':(214,180,100),'s':(214,150,120),'k':(190,90,125),'w':(140,98,62),'g':(150,206,120),'m':(96,170,152),'b':(120,170,214)}
names={'v':'Villas','s':'Stepped insulae','k':'Stacked insulae','w':'Works','g':'Garden','m':'Market quarter','b':'Baths (placed)'}
start=["kkkkss","kkksss","wkkssv","wwksvv"]
frames_b=[start,["kkkkss","kkbsss","wkssvv","wwkkvv"],["kksssv","ksbsvv","wkssvv","wwkkkv"]]
frames_a=[start,start,start]
W=1700; im=Image.new('RGB',(W,860),bg); d=ImageDraw.Draw(im)
d.text((30,22),'Item 71: is class painted, or earned?',font=B(30),fill=ink)
cell=58; gap=6
def grid(x,y,rows,prev=None):
    d.rectangle([x-8,y-8,x+6*(cell+gap)+2,y+4*(cell+gap)+2],fill=(74,64,72))
    for j,row in enumerate(rows):
        for i,ch in enumerate(row):
            x0=x+i*(cell+gap); y0=y+j*(cell+gap); d.rectangle([x0,y0,x0+cell,y0+cell],fill=C[ch])
            if ch=='b': d.ellipse([x0+14,y0+14,x0+cell-14,y0+cell-14],fill=(240,246,250))
            if prev and prev[j][i]!=ch: d.rectangle([x0,y0,x0+cell,y0+cell],outline=acc,width=5)
def row(y,title,sub,frames,labels):
    d.text((30,y),title,font=B(24),fill=ink); d.text((30,y+34),sub,font=R(18),fill=mute)
    for k,fr in enumerate(frames):
        x=60+k*520; grid(x,y+96,fr,frames[k-1] if k else None); d.text((x,y+66),labels[k],font=B(18),fill=ink)
        if k<2: d.line([x+6*(cell+gap)+26,y+96+2*(cell+gap),x+6*(cell+gap)+96,y+96+2*(cell+gap)],fill=ink,width=4); d.polygon([(x+6*(cell+gap)+96,y+96+2*(cell+gap)-10),(x+6*(cell+gap)+116,y+96+2*(cell+gap)),(x+6*(cell+gap)+96,y+96+2*(cell+gap)+10)],fill=ink)
row(74,'A. Painted (today)','You paint the shade and it stays exactly as you painted it, whatever you put next to it.',frames_a,['You paint it','You place a bath house: nothing else changes','Any time later: still your map'])
row(440,'B. Earned','The game repaints blocks by itself. Near baths, gardens and markets a block moves up a class; next to works it moves down.',frames_b,['You paint it','You place a bath house: the blocks round it rise','Later: it spreads; the works pull their side down'])
x=30
for k in ['v','s','k','w','b']:
    d.rectangle([x,820,x+22,842],fill=C[k]); d.text((x+30,821),names[k],font=R(17),fill=ink); x+=60+int(d.textlength(names[k],font=R(17)))
d.rectangle([x+10,820,x+32,842],outline=acc,width=4); d.text((x+42,821),'a block the game changed',font=R(17),fill=ink)
im.save(sys.argv[1])
