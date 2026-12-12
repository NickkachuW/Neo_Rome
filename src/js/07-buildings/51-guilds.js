  /* Guilds as brands (zoning item 65). templeTower calls these when it is given a guild (gd, from guildAt() in
     guild-mats.js): the Temple quarter's guild towers, the placed Guild tower and the Giant-order temple. Without one (the
     Academy plaza) it builds as before. Every picture comes from the one guild atlas, m.wall.guild. */
  const guildUV = gd => GUILD_UV[GUILDS.indexOf(gd)];
  // the vow on the frieze, in place of the old inscription
  const guildVow = (gd, pt, ua, ub, v, ya, yb) => decal('guild', pt, ua, ub, v, ya, yb, 0, guildUV(gd).vow);
  // a banner with the guild's mark, in place of the SPQR and festival banners
  const guildBanner = (gd, pt, ua, ub, v, ya, yb) => decal('guild', pt, ua, ub, v, ya, yb, 0, guildUV(gd).banner);
  // the mark in its medallion, d across, centred on (uc, yc), on a face at v (facing as decal())
  const guildMedal = (gd, pt, uc, v, yc, d, facing) =>
    decal('guild', pt, uc - d / 2, uc + d / 2, v, yc - d / 2, yc + d / 2, facing, guildUV(gd).medal);
  /* the mark in the tympanum of a pediment built with pediment(pt, ua, ub, vf, vb, y, hp, ..., { centre: false }): it
     takes the place of the middle figure of the gilded group */
  const guildPediment = (gd, pt, ua, ub, vf, y, hp) => {
    const s = Math.max(0.45, Math.min(1.4, hp / 4.4)),
      d = Math.min(0.78 * hp - 0.3 * s, 0.36 * (ub - ua), 4.2);
    if (d > 0.6) guildMedal(gd, pt, (ua + ub) / 2, vf + 0.5 * s - 0.06, y + 0.25 * s + d / 2, d);
  };
  /* the mark high on the shaft: on all four faces of its top tier (shaft() calls this through opt.mark). The sides are
     drawn in a frame with u and v swapped, so decal() can stand them on the faces at u = p0 and u = p1. */
  const guildShaft = gd => (pt, p0, p1, q0, q1, ya, yz) => {
    const d = Math.min((p1 - p0) * 0.55, (q1 - q0) * 0.55, (yz - ya) * 0.6, 14);
    if (d < 2) return;
    const yc = ya + (yz - ya) * 0.5,
      pS = (s, t) => pt(t, s);
    guildMedal(gd, pt, (p0 + p1) / 2, q0 - 0.1, yc, d);
    guildMedal(gd, pt, (p0 + p1) / 2, q1 + 0.1, yc, d, 1);
    guildMedal(gd, pS, (q0 + q1) / 2, p0 - 0.1, yc, d);
    guildMedal(gd, pS, (q0 + q1) / 2, p1 + 0.1, yc, d, 1);
  };
  // the patron god in solid light, standing still on the roof of the temple front, facing the street.
  // test hook: W3.guildLog = [] before a build collects the guild of every guild tower
  const guildGod = (gd, pt, u, v, y, s) => {
    if (W3.guildLog) W3.guildLog.push(gd.name);
    statue(pt, u, v, y, s, gd.holo, { kind: gd.god, wide: true });
  };
  // the two guards either side of the door: living statues in polished bronze with spears, on low plinths. Never more.
  const guildGuards = (pt, uc, du, v, y) => {
    for (const u of [uc - du, uc + du]) {
      box('marble', pt, u - 0.55, u + 0.55, v - 0.55, v + 0.55, y, y + 0.45, 'travRoof');
      statue(pt, u, v, y + 0.45, 0.72, 'bronzeGuild', { kind: 'mars' });
    }
  };
