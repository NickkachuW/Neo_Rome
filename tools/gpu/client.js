/* The walker on a computer with a graphics card: this page with the game in it, opened from disk in Chrome or Edge.
   Pick a folder once. Every jobs/<name>.json that appears there is walked, its pictures go to shots/<name>/, and
   shots/<name>/done.json says it is finished. A job: { "steps": [...], "draft": false } (steps as in tools/test/walk.py). */
{
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:99999;right:16px;top:64px;width:340px;padding:16px;background:#240a12;color:#f7ece2;font:16px/1.5 system-ui;border-radius:6px';
  box.innerHTML = '<b>Neo Rome camera</b><p id="gpu-msg" style="margin:8px 0">Loading the city. This takes a minute.</p><button id="gpu-go" hidden style="font:inherit;padding:10px 14px;cursor:pointer">Choose the shared folder</button>';
  document.body.append(box);
  const msg = t => (document.getElementById('gpu-msg').textContent = t),
    wait = ms => new Promise(r => setTimeout(r, ms)),
    write = async (d, name, data) => {
      const w = await (await d.getFileHandle(name, { create: true })).createWritable();
      await w.write(data);
      await w.close();
    };
  const card = () => {
    const gl = W3.renderer.getContext(),
      e = gl.getExtension('WEBGL_debug_renderer_info');
    return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown';
  };
  const size = () => {
    // every picture is 1120 x 650, whatever the window is
    W3.renderer.setPixelRatio(1);
    W3.renderer.setSize(1120, 650, false);
    W3.camera.aspect = 1120 / 650;
    W3.camera.updateProjectionMatrix();
    gfxResize();
  };
  const run = async (job, out) => {
    const log = [],
      t0 = performance.now();
    size();
    WALK[job.draft ? 'draft' : 'full']();
    for (const [c, ...a] of job.steps) {
      let r = {};
      const t = performance.now();
      try {
        if (c === 'shot') {
          const canvas = W3.renderer.domElement;
          WALK.draw();
          const blob = await new Promise(f => canvas.toBlob(f, 'image/jpeg', 0.88));
          await write(out, a[0] + '.jpg', blob);
          r = { file: a[0] + '.jpg', ms: Math.round(performance.now() - t) };
        } else r = WALK[c](...a) || {};
        Object.assign(r, WALK.state());
      } catch (e) {
        r = { error: String(e).slice(0, 300) };
      }
      log.push([c, r]);
    }
    return { took: +((performance.now() - t0) / 1000).toFixed(1), card: card(), steps: log };
  };
  window.gpuServe = async (root, once) => {
    const jobs = await root.getDirectoryHandle('jobs', { create: true }),
      shots = await root.getDirectoryHandle('shots', { create: true }),
      seen = new Set();
    let n = 0;
    await write(root, 'ready.json', JSON.stringify({ card: card(), at: new Date().toISOString() }));
    for (;;) {
      msg(`Ready on ${card()}. Jobs done: ${n}. Keep this tab in view.`);
      for await (const [name, h] of jobs.entries()) {
        if (!name.endsWith('.json') || seen.has(name)) continue;
        const id = name.slice(0, -5);
        seen.add(name);
        const out = await shots.getDirectoryHandle(id, { create: true });
        if (await out.getFileHandle('done.json').catch(() => null)) continue; // done in an earlier session
        let job;
        try {
          job = JSON.parse(await (await h.getFile()).text());
        } catch (e) {
          seen.delete(name); // still being written
          continue;
        }
        msg(`Walking ${id}`);
        await write(out, 'done.json', JSON.stringify(await run(job, out)));
        n++;
      }
      if (once) return n;
      await wait(1000);
    }
  };
  addEventListener('load', async () => {
    await wait(300);
    replaceCity(showcaseCity3, '');
    W3.tileSync = true;
    document.getElementById('view-walk').click();
    while (W3.builtVersion !== cityVersion) await wait(300);
    await wait(500);
    W3.running = false; // the game's own loop stops: pictures are drawn one at a time
    window.gpuReady = true;
    const go = document.getElementById('gpu-go');
    msg('The city is ready. Choose the folder you share with Claude.');
    go.hidden = false;
    go.onclick = async () => {
      try {
        const root = await showDirectoryPicker({ mode: 'readwrite' });
        go.hidden = true;
        await gpuServe(root);
      } catch (e) {
        msg('That folder could not be used: ' + e.message);
        go.hidden = false;
      }
    };
  });
}
