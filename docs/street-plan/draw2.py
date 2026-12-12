import sys, json, math, collections; sys.path.insert(0,'/tmp/plan'); from kit import *
import numpy as np, cv2
p=json.load(open('/tmp/plan/proposal3.json'))
S=1400; sur,c,k=base(S,shades=False)
# blocks: land minus streets, each block one colour (majority of the planned shade under it)
R=4; M=W//R
Hf=cv2.resize(H.astype(np.float32),(M,M)); ZN=d['ZN']//2
Zf=cv2.resize(np.array(d['z']).reshape(ZN,ZN).astype(np.uint8),(M,M),interpolation=cv2.INTER_NEAREST)
land=((Hf>0.6)).astype(np.uint8); land[:,:int(420/R)]=0; land[:int(150/R),:]=0; land[int(3050/R):,:]=0; land[:,int(3150/R):]=0
st=land.copy()
def pl(pts,w):
    a=np.array([[x/R,y/R] for x,y in pts],np.int32); cv2.polylines(st,[a],False,0,max(1,int(round(w/R))))
for _,(kind,pts) in p['art'].items(): pl(pts,16)
for q in p.get('diag',[]): pl(q,10)
for kind,pts in p['local']: pl(pts,8)
cx,cy=p['core']; rr=p['rr']
n,lab=cv2.connectedComponents(st)
img=np.zeros((M,M,4),np.float32)
for i in range(1,n):
    m=lab==i
    if m.sum()<20: continue
    zz=collections.Counter(Zf[m].tolist()).most_common(1)[0][0]
    col=ZC.get(zz) or (0.86,0.84,0.78)
    img[m,:3]=col; img[m,3]=1
img=cv2.resize(img,(S,S),interpolation=cv2.INTER_NEAREST)
buf=np.frombuffer(sur.get_data(),np.uint8).reshape(S+80,sur.get_stride()//4,4)
reg=buf[80:80+S,:S,:3].astype(np.float32)/255
a=img[:,:,3:4]*0.55
reg=reg*(1-a)+img[:,:,2::-1][:,:,:3]*a if False else reg*(1-a)+img[:,:,[2,1,0]]*a
buf[80:80+S,:S,:3]=(np.clip(reg,0,1)*255).astype(np.uint8); sur.mark_dirty()
c.save(); c.translate(0,80)
def line(pts,w,col,dash=None):
    c.set_source_rgba(*col); c.set_line_width(w); c.set_dash(dash or [])
    for i,q in enumerate(pts): (c.move_to if i==0 else c.line_to)(q[0]*k,q[1]*k)
    c.stroke()
COL={'row':(0.13,0.11,0.10),'con':(0.13,0.11,0.10),'terr':(0.45,0.18,0.10),'loop':(0.30,0.42,0.22),'link':(0.13,0.11,0.10),'keep':(0.13,0.11,0.10),'climb':(0.45,0.18,0.10)}
for kind,pts in p['local']: line(pts,1.5,COL.get(kind,(0,0,0))+(0.95,))

for r0,a0,a1 in [(170,0,2*math.pi),(235,0,2*math.pi)]:
    line([(cx+r0*math.cos(a0+(a1-a0)*t/60),cy+r0*math.sin(a0+(a1-a0)*t/60)) for t in range(61)],1.3,(0.13,0.11,0.10,0.95))
for a_ in (0,math.pi/2,math.pi,3*math.pi/2):
    line([(cx+90*math.cos(a_),cy+90*math.sin(a_)),(cx+rr*math.cos(a_),cy+rr*math.sin(a_))],2.2,(0.13,0.11,0.10,1))
c.set_source_rgba(0.82,0.74,0.60,1); c.rectangle((cx-70)*k,(cy-95)*k,140*k,190*k); c.fill()
for q in p.get('diag',[]): line(q,4.4,(1,1,1,1)); line(q,3.0,(0.36,0.20,0.12,1))
for name,(kind,pts) in p['art'].items():
    col={'avenue':(0.10,0.08,0.07,1),'triumph':(0.62,0.12,0.06,1),'quay':(0.15,0.30,0.42,1)}[kind]
    line(pts,6.5 if kind=='triumph' else 4.6,(1,1,1,1)); line(pts,5 if kind=='triumph' else 3.2,col)
for x,y in p['piaz']:
    c.set_source_rgb(0.82,0.74,0.60); c.arc(x*k,y*k,10,0,7); c.fill()
    c.set_source_rgb(0.10,0.08,0.07); c.set_line_width(2); c.arc(x*k,y*k,10,0,7); c.stroke()
c.restore()
for x,y,t in [(1600,800,'Porta north'),(1600,1180,'FORUM'),(1720,1780,'high bridge'),(1050,1380,'Market rua'),(2380,1450,'gorge terraces'),(2450,1000,'Imperial peak'),(1300,2600,'Imperial peak 2'),(700,560,'villa hill'),(2950,520,'villa hill'),(700,2950,'villa hill'),(2650,2560,'megastructure')]:
    label(c,x*k,y*k+80,t,12)
c.set_source_rgba(1,1,1,0.88); c.rectangle(S-330,S+80-190,315,180); c.fill()
items=[((0.10,0.08,0.07),4,None,'avenue (meets others only at a piazza)'),((0.62,0.12,0.06),5,None,'via triumphalis and high bridge'),((0.15,0.30,0.42),4,None,'quays'),((0.36,0.20,0.12),3,None,'diagonal street through a grid'),((0.13,0.11,0.10),1.5,None,'street (both ends join a street)'),((0.45,0.18,0.10),1.5,None,'terrace street, runs along the slope'),((0.45,0.18,0.10),1.5,None,'climbing street between terraces'),((0.82,0.74,0.60),6,None,'piazza: the only place avenues meet')]
yy=S+80-172
for col,w,dash,t in items:
    c.set_source_rgb(*col); c.set_line_width(w); c.set_dash(dash or []); c.move_to(S-318,yy); c.line_to(S-280,yy); c.stroke(); c.set_dash([])
    c.select_font_face('DejaVu Sans',0,0); c.set_font_size(12); c.set_source_rgb(0.15,0.12,0.1); c.move_to(S-270,yy+4); c.show_text(t); yy+=20
st=json.load(open('/tmp/plan/stats3.json'))
title(c,S,'Proposal v5: diagonals, and no block longer than about 200 m',f"Every street joins others at both ends. {st['junctions']:,} junctions: {st['T']:,} T, {st['X']} four-way (today 1,054); {st['acute']} have a sharp corner under 60 degrees. Some districts turn.")
sur.write_to_png('/tmp/plan/proposal5.png')
