# Convincing holograms for Neo Rome statues: research notes

How good the evidence is: the film VFX sources (BR2049, Ghost in the Shell) are solid on *design intent*. Hard shader numbers from AAA games are basically unpublished; the numbers below are my own starting values, not sourced. Only one source backs the claim that flicker is annoying (a single Cyberpunk mod author), so treat it as an anecdote.

## (a) Key traits

1. **Light is added, never painted on.** Real see-through displays are additive: "white will appear brightly, while black will appear transparent" (HoloLens guide). *Impl:* `AdditiveBlending`, keep the depth pre-pass, and make darkness come from emission dropping to zero rather than from alpha. Scale emission by a day/night factor so the statues wash out in daylight (about 0.35 by day, 1.0 at night). This is the single biggest plausibility cue.

2. **Tonal range inside the figure (real shading baked into the light).** BR2049 avoided "the classic blue glowing hologram with interference lines". Joi is a real performance at partial transparency with a Screen-like blend. *Impl:* emission = `mix(0.25, 1.0, sat(dot(N, captureLightDir)))` × cavity/AO term (vertex colour). The fixed "capture-studio" light direction should stay independent of scene lighting. Keep Fresnel subtle: power 2-3, contributing at most +30%.

3. **Readable volume (a faint back shell).** Joi's volume came from a "back-facing shell" visible through the front. Your depth pre-pass removes this. *Impl:* a second pass with `side: BackSide` at 10-20% of front brightness, no depth write, drawn before the front pass.

4. **Projection structure that matches the scale.** In BR2049 the scan-line texture appears *only* on the giant Joi, because a projected image shows its structure when enlarged. Screen-space lines "swim" with zoom, while world-space lines warp from above (realtimevfx thread). *Impl:* world-space lines along height with about 150-300 lines per figure (pitch about 4-8 cm on a 15 m statue), duty cycle around 70% lit, and contrast of only 15-30%. Fade the contrast to 0 once a line covers less than about 2 px (estimate pixels-per-line in the vertex shader from view distance; WebGL1 `fwidth` needs derivatives, which three r128 enables reliably only on ShaderMaterial, so check this).

5. **Grounding: emitter, beam, spill.** GitS solograms bounce light onto buildings; Joi lights and shadows her surroundings; Pepper's ghost always has a physical source. *Impl:* an emitter glyph or lens in the plinth top. Add an additive ground/plinth decal (radius 0.5-1× figure height) driven by the same brightness/flicker signal. Show the beam cone only in proportion to haze density, and tint nearby facades through the existing light system if one exists.

6. **Mostly stable, with rare events.** Constant flicker reads as a bug: a Cyberpunk mod removed hologram-ad flicker because it was "more distracting than convincing". *Impl:* continuous brightness noise of ±2-4% at 6-12 Hz. A glitch event every 15-60 s per statue lasting 0.1-0.4 s, with phase and period from `hash2(position)`; that is deterministic as long as it is driven by game time.

7. **Glitches with a vocabulary.** BUF's Vegas holograms used three kinds: *temporal* (several positions merged), *spatial* (distorted silhouette) and *chromatic aberration*, built from particles. *Impl:* spatial means a vertex shader shifts 1-3 world-height slices sideways by 0.1-0.5 m during an event. Temporal means a ghost duplicate offset along the facing direction at 30% brightness. Chromatic means splitting edges into red on one side and pale yellow on the other using view-space `N.x`, keeping to the amber palette rather than full RGB.

8. **Quantisation into "pixels in space".** MPC put a 3D grid over the GitS solograms so pixels could change in size and spacing; real laser-plasma displays are literally glowing voxels. *Impl:* in the fragment shader, take `cell = fract(worldPos / s)` and darken cell borders, or drop cells using `hash(floor(worldPos/s))` near edges and during glitches. With s = 5-15 cm, the low-poly facets dissolve into texture.

9. **Colour: hot core, tinted falloff.** Neon-like emission goes toward white where it is brightest and saturates where it is dim. *Impl:* `col = mix(deepOrange, paleAmber≈(1.0,0.85,0.6), pow(I,1.5))`, and keep peak below 1.0 before bloom. Avoid one flat saturated hue.

10. **Fade toward the edges of the projection.** Joi fades with distance from the emitter, Looking Glass content blurs away from its focal plane, and the Cyberpunk braindance fades uncaptured space into noise. *Impl:* brightness and coherence drop with distance from the emitter (feet), e.g. 100% at the feet down to 75% at the head, with more cell dropout at the extremities and top.

11. **Viewing-angle dependence (optional, physically grounded).** Real displays work inside a cone: Looking Glass is about 58°, Pepper's ghost is one-sided, and a VES expert's "sightline test" puts it like this: visible only along the eye-to-source line. *Impl:* for billboard-type statues, fade to 30% when the view direction is more than about 70° off the facing direction. Films ignore this, so use it as a per-style option.

12. **Performance, not mannequin.** Every praised film hologram is a captured human performance (Joi, the BUF Elvis/Sinatra, GitS 4D scans). *Impl:* better silhouettes (drapery, cloak and toga masses, a smooth head with a nose and brow), plus a slow deterministic idle sway or breathing in the vertex shader (0.5-1% scale at 0.2 Hz).

## (b) Top 5 goofy pitfalls

1. **Toy/mannequin figures.** The hologram's honesty exposes the CG model, and ball joints read as an artist's dummy.
2. **Thick, high-contrast, uniform scanlines** that alias or shimmer at distance; they turn the figure into a striped plastic toy.
3. **Uniform alpha and one saturated colour.** The figure looks like coloured jelly or glass with no internal form, and an over-strong Fresnel rim gives a cartoon outline.
4. **Constant flicker or scrolling.** It reads as broken rather than "techy".
5. **Ungrounded and context-blind.** The figure floats with no emitter, no spill and no beam in haze, and has the same intensity at noon and midnight.

## (c) Style directions for a concept sheet

**A. "Projected light-field" (physically plausible).** Additive only, with the emitter lens in the plinth and the beam cone visible in haze. Use fine world-space interlace (low contrast, distance-faded), a viewing-cone fade, and brightness falling off from the feet. Daytime: faint, barely there. Night: strong spill on the plinth. Glitches are rare and slice-based.

**B. "Blade Runner billboard" (cinematic presence).** Warm and nearly skin-toned with a Screen-like blend. Strong internal shading, a faint back shell, and scan lines only on the largest (tower-top) statues. The figures light their surroundings, and the colour of that spill shifts with the content. Glitches are temporal ghosts plus amber chromatic fringe, and they are very infrequent. It depends most on better figure models.

**C. "Sologram voxel" (Ghost in the Shell / BUF particles).** The figure resolves into a 3D grid of light cells or points; cell size encodes district wealth (fine and dense in rich fora, coarse and dropping cells in poor quarters). Glitches are cell dropout, slice shifts and colour fringing. This direction hides the low-poly mannequins best and fits a deterministic per-district variety rule.

## (d) Sources

- fxguide, BR2049 Joi (backshell, Screen blend, scan lines only on giant Joi, avoiding blue interference look): https://www.fxguide.com/?p=196645
- Art of VFX, BUF on BR2049 Vegas holograms (particles, temporal/spatial/chromatic glitches): https://www.artofvfx.com/?p=19907
- Art of VFX, Framestore Joi (cubist volume, back side): https://www.artofvfx.com/?p=19799
- Digital Trends, John Nelson on the back-facing shell: https://www.digitaltrends.com/?p=1281847
- AWN, MPC Ghost in the Shell solograms (80-camera capture, 3D pixel grid, resolution by wealth, light bounce): https://awn.com/vfxworld/mpc-delivers-futuristic-spectacle-ghost-shell
- SIGGRAPH blog, Cyberpunk 2077 cyberspace/braindance (point clouds, noisy void, "VHS in VR"): https://blog.siggraph.org/2021/08/cyberspaces-and-braindances-in-cyberpunk-2077.html/
- CurseForge, Cyberpunk hologram ad flicker fix: https://www.curseforge.com/cyberpunk-2077/mods/hologram-adverts-flickering-fix
- Microsoft, colour on additive displays: https://learn.microsoft.com/en-us/windows/mixed-reality/design/color-light-and-materials
- Looking Glass, how it works (about 58° cone, zero-parallax plane blur): https://lfdocs.lookingglassfactory.com/keyconcepts/how-it-works
- IEEE Spectrum, femtosecond-laser plasma voxels: https://spectrum.ieee.org/femtosecond-lasers-create-3d-midair-plasma-displays-you-can-touch
- Engadget, how Pepper's-ghost "hologram" concerts work: https://www.engadget.com/2014-05-30-hologram-people-explainer.html
- VFX Voice, "Coming to terms with holograms" (sightline test, parallax/occlusion): https://vfxvoice.com/coming-to-terms-with-holograms/
- Jalopnik, Star Wars hologram traits (blue cast, scanlines, refresh pulse): https://www.jalopnik.com/why-are-all-the-holograms-in-the-star-wars-universe-so-1753266107/
- realtimevfx, hologram WIP (screen- vs world-space scanline problems, depth pass): https://realtimevfx.com/t/mikolaj-ptaszynski-sketch-18-hologram-wip/6692
- alinen, Unity hologram shader (rim power 5, height alpha fade, binary glitch): https://alinen.github.io/posts/shader-hologram.html

Not found or thin: Cyberpunk 2077 hologram shader internals, Westworld, The Expanse, Halo, Deus Ex, Minority Report specifics (no tech-art breakdowns located in this pass), and published flicker or scanline parameter values from shipped games.
