"""Assigns every road-bounded block of the built-in city to one district (run from the repo root):
  python3 docs/districts/assign_blocks.py
Floods the open-land mask M.open (roads, walkways and water cut it), gives each block whose cells are at least 30%
zoned to the district whose seed polygon (seeds.json, world metres) holds or is nearest its centre, and writes an
800 x 800 grid of district ids (4 m cells, 0 none, 255 road or water)."""
import asyncio,sys,json,base64
sys.path.insert(0,'tools/test')
from common import build_page, open_page
from playwright.async_api import async_playwright
D=json.load(open('docs/districts/seeds.json'))
JS='''(D)=>{ensureMasks();const N=ZN,lab=new Int32Array(N*N).fill(-1),st=new Int32Array(N*N);const comps=[];
for(let s=0;s<N*N;s++){if(!M.open[s]||lab[s]>=0)continue;const id=comps.length;let sp=0,n=0,sx=0,sy=0,zz=0;st[sp++]=s;lab[s]=id;
 while(sp){const k=st[--sp];n++;const i=k%N,j=(k/N)|0;sx+=i;sy+=j;if(S.zone[k]&&zoneType(S.zone[k])>2)zz++;
  const nb=[i>0?k-1:-1,i<N-1?k+1:-1,j>0?k-N:-1,j<N-1?k+N:-1];for(const q of nb){if(q>=0&&M.open[q]&&lab[q]<0){lab[q]=id;st[sp++]=q;}}}
 comps.push({n,cx:(sx/n+.5)*ZC,cy:(sy/n+.5)*ZC,z:zz/n});}
const pip=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!=(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
const dseg=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1];let t=((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1);t=Math.max(0,Math.min(1,t));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);};
const dist=(x,y,d)=>{if(d.c){return Math.max(0,Math.hypot(x-d.c[0],y-d.c[1])-d.c[2]);}if(pip(x,y,d.p))return 0;let m=1e9;for(let i=0;i<d.p.length;i++)m=Math.min(m,dseg(x,y,d.p[i],d.p[(i+1)%d.p.length]));return m;};
const cd=comps.map(c=>{if(c.z<0.3||c.n<20)return 0;let best=0,bd=1e9;for(const d of D){const v=dist(c.cx,c.cy,d);if(v<bd){bd=v;best=d.id;}}return best;});
const R=800,f=N/R,out=new Uint8Array(R*R);for(let j=0;j<R;j++)for(let i=0;i<R;i++){const k=(j*f+1)*N+(i*f+1);const l=lab[k];out[j*R+i]=l>=0?cd[l]:255;}
let s='';for(let i=0;i<out.length;i+=8192)s+=String.fromCharCode.apply(null,out.subarray(i,i+8192));
const cnt={};cd.forEach(v=>cnt[v]=(cnt[v]||0)+1);return {b:btoa(s),cnt,ncomp:comps.length};}'''
async def main():
    page=build_page()
    async with async_playwright() as pw:
        b,pg,errs=await open_page(pw,800,600,'low')
        await pg.goto('file://'+page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        await pg.wait_for_timeout(2000)
        r=await pg.evaluate(JS,D)
        open('/tmp/district-ids.bin','wb').write(base64.b64decode(r['b'])); print(r['cnt'],r['ncomp'],errs[:2])
        await b.close()
asyncio.run(main())
