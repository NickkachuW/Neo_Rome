import json, math, cairocffi as cairo, numpy as np, cv2
d=json.load(open('/tmp/plan/city.json')); W=d['W']; N=d['N']; H=np.array(d['h']).reshape(N,N)
ZC={0:None,1:(0.62,0.72,0.50),2:(0.40,0.52,0.38),3:(0.80,0.74,0.62),4:(0.86,0.80,0.66),5:(0.80,0.58,0.42),6:(0.72,0.45,0.30),7:(0.70,0.40,0.32),8:(0.87,0.48,0.07),9:(0.80,0.78,0.72),10:(0.49,0.29,0.16),11:(0.45,0.42,0.44)}
def base(S=1400, shades=True, title=None):
    sur=cairo.ImageSurface(cairo.FORMAT_RGB24,S,S+80); c=cairo.Context(sur); k=S/W
    c.set_source_rgb(0.96,0.94,0.89); c.paint()
    # terrain hillshade
    img=np.zeros((N,N,3))
    gy,gx=np.gradient(H)
    shade=np.clip(0.75+(-gx*0.6-gy*0.6)/ (W/N) *6,0.35,1.1)
    lev=np.clip(H/85,0,1)
    for i in range(3): img[:,:,i]=(0.93-0.10*lev)*shade
    water=H<0.5
    img[water]=(0.62,0.74,0.80)
    arr=(np.clip(img,0,1)*255).astype(np.uint8)
    import cv2
    arr=cv2.resize(arr,(S,S),interpolation=cv2.INTER_LINEAR)
    rgba=np.zeros((S,S,4),np.uint8); rgba[:,:,0]=arr[:,:,2]; rgba[:,:,1]=arr[:,:,1]; rgba[:,:,2]=arr[:,:,0]; rgba[:,:,3]=255
    im=cairo.ImageSurface.create_for_data(memoryview(bytearray(rgba.tobytes())),cairo.FORMAT_RGB24,S,S)
    c.set_source_surface(im,0,80); c.paint()
    # contours
    c.save(); c.translate(0,80)
    for lv in range(10,90,10):
        m=(H>=lv).astype(np.uint8)
        cs,_=cv2.findContours(m,cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)
        c.set_source_rgba(0.45,0.38,0.30,0.35 if lv%20 else 0.6); c.set_line_width(0.8)
        for cn in cs:
            if len(cn)<4: continue
            for ii,p in enumerate(cn[:,0,:]):
                x,y=(p[0]+0.5)*S/N,(p[1]+0.5)*S/N
                (c.move_to if ii==0 else c.line_to)(x,y)
            c.close_path(); c.stroke()
    c.restore()
    if shades:
        ZN=d['ZN']//2; Z=np.array(d['z']).reshape(ZN,ZN)
        col=np.zeros((ZN,ZN,4),np.float32)
        for zt,cc in ZC.items():
            if cc: col[Z==zt,:3]=cc; col[Z==zt,3]=1
        col=cv2.resize(col,(S,S),interpolation=cv2.INTER_NEAREST)
        col=cv2.GaussianBlur(col,(0,0),S/ZN*2.5)
        a=col[:,:,3:4]*0.42; rgb=col[:,:,:3]/np.maximum(col[:,:,3:4],1e-3)
        buf=np.frombuffer(sur.get_data(),np.uint8).reshape(S+80,sur.get_stride()//4,4)
        reg=buf[80:80+S,:S,:3].astype(np.float32)/255
        bgr=rgb[:,:,::-1]
        reg=reg*(1-a)+bgr*a
        buf[80:80+S,:S,:3]=(np.clip(reg,0,1)*255).astype(np.uint8); sur.mark_dirty()
    return sur,c,k
def label(c,x,y,t,sz=13,col=(0.15,0.12,0.1),bold=False):
    c.select_font_face('DejaVu Sans',0,1 if bold else 0); c.set_font_size(sz)
    e=c.text_extents(t); ew,eh=e[2],e[3]; c.set_source_rgba(1,1,1,0.75); c.rectangle(x-ew/2-3,y-eh-3,ew+6,eh+7); c.fill()
    c.set_source_rgb(*col); c.move_to(x-ew/2,y); c.show_text(t)
def title(c,S,t,sub):
    c.set_source_rgb(0.15,0.12,0.1); c.select_font_face('DejaVu Sans',0,1); c.set_font_size(26); c.move_to(24,38); c.show_text(t)
    c.select_font_face('DejaVu Sans',0,0); c.set_font_size(15); c.set_source_rgb(0.35,0.3,0.25); c.move_to(24,64); c.show_text(sub)
