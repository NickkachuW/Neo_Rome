/* ================= band stops under the floors slider (zoning item 20) =================
   Some shades build different kinds of building at different heights. Each band is [name, lowest, highest floor],
   keyed by shade id. The slider's range comes from ZONES at runtime, so a band outside it is left out and one
   partly outside is cut to it. Only the name of the band the slider is in is shown, so names never crowd. */
const BANDS = {
  4: [
    ['Estates', 1, 2],
    ['Porticoes', 3, 4],
    ['Palazzi', 5, 7]
  ],
  5: [
    ['Terraces', 4, 14],
    ['Tall terraces', 15, 20]
  ],
  10: [
    ['Warehouses', 1, 2],
    ['Workshops', 3, 5]
  ]
};
// draws the bands of shade zt into #floor-bands, lined up with the slider; hides the row when the shade has none
function renderBands(zt, floors) {
  const box = $('floor-bands'),
    z = ZONES[zt],
    lo = z && z.min,
    hi = z && z.max,
    bands = z && z.mult && hi > lo ? (BANDS[zt] || []).filter(b => b[2] >= lo && b[1] <= hi) : [];
  box.hidden = !bands.length;
  if (!bands.length) return;
  const inp = $('in-floors');
  box.style.width = inp.offsetWidth ? inp.offsetWidth + 'px' : 'calc(100% - 68px)';
  const key = zt + ':' + lo + ':' + hi;
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.textContent = '';
    // a band of whole floors a..b covers the slider from a - 0.5 to b + 0.5; the thumb's middle runs 8 px in from each end
    const pos = v => (clamp(v, lo, hi) - lo) / (hi - lo),
      at = p => 'calc(8px + (100% - 16px) * ' + p.toFixed(4) + ')';
    bands.forEach((b, i) => {
      const p0 = pos(b[1] - 0.5),
        p1 = pos(b[2] + 0.5),
        bar = document.createElement('i'),
        nm = document.createElement('span');
      bar.className = 'band-bar b' + (i % 3);
      bar.style.left = 'calc(' + at(p0) + ' + 1px)';
      bar.style.width = 'calc((100% - 16px) * ' + (p1 - p0).toFixed(4) + ' - 2px)';
      nm.className = 'band-name';
      nm.textContent = b[0];
      nm.style.left = at((p0 + p1) / 2);
      nm.dataset.a = b[1];
      nm.dataset.b = b[2];
      box.append(bar, nm);
    });
  }
  // only the band the slider is in shows its name
  box.querySelectorAll('.band-name').forEach(n => {
    n.hidden = !(floors >= +n.dataset.a && floors <= +n.dataset.b);
  });
}
