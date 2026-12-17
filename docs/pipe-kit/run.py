import asyncio,sys,json
sys.path.insert(0,'/home/claude/nickkachuw/neo_rome/tools/test'); from common import *
jobs=json.loads(sys.argv[1]); V={'up':(2564.1,2942.4,None,1.2,.15),'foot':(2547.9,2898.4,124.1,1.2,.1)}
async def main():
    async with async_playwright() as pw:
        b,pg,e=await open_page(pw,1280,800,'high'); await load_city(pg,build_page(),'show'); await enter_walk(pg,True); await pg.add_script_tag(path='/home/claude/nickkachuw/neo_rome/tools/test/walk_page.js'); await pg.add_script_tag(path='/tmp/kit/kit.js')
        await pg.evaluate("()=>{WALK.draft();WALK.full();for(const t of W3.tiles)t.reach=t.key==='x'?t.reach:350;}")
        for lvl,view,h in jobs:
            x,z,y,yaw,p=V[view]; print(lvl,view,h,await pg.evaluate("([l,x,z,yaw,p,h,y])=>{WALK.hour(h);WALK.goto(x,z);if(y){W3.player.y=y;W3.player.flying=true}WALK.yaw(yaw);WALK.pitch(p);const n=l<0?(window.__kit&&W3.scene.remove(window.__kit),0):KIT(l);WALK.draw();return n}",[lvl,x,z,yaw,p,h,y]),flush=True)
            await pg.locator('#world-view').screenshot(path=f'/tmp/kit/k{lvl}_{view}_{int(h)}.jpg',type='jpeg',quality=92,timeout=180000)
        print(e[:3]); await b.close()
asyncio.run(main())
