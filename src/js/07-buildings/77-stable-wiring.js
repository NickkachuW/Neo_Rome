  /* ================= the automata stable hall in the Market quarter and Works (zoning item 35) =================
     Hands automataHall (76-automata-hall.js) to the two hooks left for it: marketStableHall (64-market.js), offered a
     block's largest range of shops, and worksHooks.stableHall (37-works.js), offered a 33 by 13 m rectangle in about
     one yard in three. Front toward -v (the street side in both frames). */
  const STABLE_MARKET_SHARE = 0.3; // about one market block in three that has a big enough range gets a hall
  const stableAng = pt => {
    const a = pt(0, 0),
      b = pt(0, -1);
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  marketStableHall = cand => {
    if (cand.hash > STABLE_MARKET_SHARE) return false;
    const P = cand.local;
    let u0 = Infinity,
      u1 = -Infinity,
      v0 = Infinity;
    for (const q of P) {
      u0 = Math.min(u0, q[0]);
      u1 = Math.max(u1, q[0]);
      v0 = Math.min(v0, q[1]);
    }
    const uc = (u0 + u1) / 2,
      vc = v0 + 7.5,
      corners = [
        [uc - 16.5, vc - 6.5],
        [uc + 16.5, vc - 6.5],
        [uc + 16.5, vc + 6.5],
        [uc - 16.5, vc + 6.5],
        [uc, vc]
      ];
    if (!corners.every(q => pointInPoly(q[0], q[1], P))) return false;
    const c = cand.pt(uc, vc);
    automataHall(c[0], c[1], stableAng(cand.pt), cand.yF);
    W3.stableLog = (W3.stableLog || 0) + 1;
    return true;
  };
  worksHooks.stableHall = (G, u0, u1, v0, v1, y) => {
    if (u1 - u0 < 32 || v1 - v0 < 12) return false;
    const c = G((u0 + u1) / 2, (v0 + v1) / 2);
    automataHall(c[0], c[1], stableAng(G), y);
    W3.stableLog = (W3.stableLog || 0) + 1;
    return true;
  };
