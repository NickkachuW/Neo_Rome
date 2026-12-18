import json, math, numpy as np
d=json.load(open('/tmp/tp/city.json'))
q=[p for p in d['paths'] if p['kind']=='quay']
def cam(x,z,y,yaw,pitch,W=1280,H=800,fov=68,eye=1.7):
  e=np.array([x,y+eye,z]); f=np.array([math.cos(yaw)*math.cos(pitch),math.sin(pitch),math.sin(yaw)*math.cos(pitch)])
  r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f)
  fl=(H/2)/math.tan(math.radians(fov/2))
  def P(X,Y,Z):
    v=np.array([X,Y,Z])-e; zc=v@f
    if zc<0.5: return None
    return (W/2+fl*(v@r)/zc, H/2-fl*(v@u)/zc)
  return P
def dens(pts,step=4):
  out=[]
  for a,b in zip(pts,pts[1:]):
    L=math.hypot(b[0]-a[0],b[1]-a[1]); n=max(1,int(L/step))
    for i in range(n): t=i/n; out.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/L,(b[1]-a[1])/L))
  return out
