import asyncio,sys,json
sys.path.insert(0,'/home/claude/nickkachuw/neo_rome/tools/test'); from common import *
mode=sys.argv[1]; kit=sys.argv[2] if len(sys.argv)>2 else ''
async def main():
    async with async_playwright() as pw:
        b,pg,e=await open_page(pw,1280,800,'high'); await pg.add_init_script(f'window.ZIGMODE={mode}'); await load_city(pg,build_page(),'show'); await enter_walk(pg,True); R='/home/claude/nickkachuw/neo_rome/'
        for f in (R+'tools/test/walk_page.js','/tmp/kit/lib.js','/tmp/kit/kit.js'): await pg.add_script_tag(path=f)
        r=await pg.evaluate("""()=>{const p=ST.P(370,0);WALK.hour(13);WALK.goto(p[0],p[1]);W3.crowdOff=true;const out={};for(const v of [0,-1.5,1.5]){const h=ST.hold(315,v,40);out['hold W at '+v]=+(h.to-315).toFixed(0)+' of 120 m in 40 s'}const w=ST.way(316,436);out.shortest=w?+w.len.toFixed(0)+' m for 120 m':'none';let t=0,n=0;if(w)for(let i=8;i<w.pts.length-8;i+=4){const a=w.pts,d1=Math.atan2(a[i][1]-a[i-8][1],a[i][0]-a[i-8][0]),d2=Math.atan2(a[i+8][1]-a[i][1],a[i+8][0]-a[i][0]);let d=Math.abs(d1-d2);if(d>Math.PI)d=2*Math.PI-d;t+=d/2}out.turning=Math.round(t*57.3)+' degrees';window.__w=window.ZIGMODE?ST.hold(315,window.ZIGMODE===2?-1:0,33):w;return out}"""); print('mode',mode,r,flush=True)
        if kit: await pg.evaluate(f"()=>KIT({kit})")
        await pg.evaluate("()=>{W3.crowdOff=false}")
        V=json.loads(sys.argv[3])
        for n,s,v,h,ds,dv,pitch,hour in V:
            await pg.evaluate("""([s,v,h,ds,dv,pitch,hour,kit])=>{WALK.hour(hour);const a=ST.P(s,v),b=ST.P(s+ds,dv);WALK.goto(a[0],a[1],a[2]+h);WALK.face(b[0],b[1]);W3.player.pitch=pitch;KIT(kit);WALK.draw();for(let i=0;i<40;i++)crowdStep(.05);WALK.draw()}""",[s,v,h,ds,dv,pitch,hour,int(kit)]); await pg.locator('#world-view').screenshot(path=f'/tmp/kit/u_{n}.jpg',type='jpeg',quality=92,timeout=180000)
        print(e[:3]); await b.close()
asyncio.run(main())
