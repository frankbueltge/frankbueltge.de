/* CROSSED POLARS, the sound. Web Audio, no recording. Apache-2.0.
   Two tones stand for the two edges of the thawed rock: one for how deep this winter's frost has come, one for where the ice below
   begins; the deeper, the lower: 210 Hz at one metre, falling with the root of the depth. As the frosts come near each other the tones come near each other and beat; when the
   frosts meet the beating stops and one tone is left. In a winter that does not close it does not stop.
   A knock on ice is a call that falls from high to low, as a stone does on a frozen lake: in a plate of ice the high notes travel faster, so
   at a distance r the pitch goes as (r / t)². The further the ice carries it, the longer the call. Water ends it.
   In the calculated part each of the 48 calculations rings once when it closes; all together they are the tone of a meeting.
   A phone's loudspeaker gives next to nothing below 450 Hz, and most of these tones lie there. So each low tone carries higher ones that a small
   loudspeaker can play; the ear hears the low one from them. */
(function () {
'use strict';
const pitch = m => 210 / Math.sqrt(Math.max(.25, m));
function Sound(ctx) {
  const now = () => ctx.currentTime, sr = ctx.sampleRate;
  const out = ctx.createGain(); out.gain.value = .0001; out.connect(ctx.destination);
  const dry = ctx.createGain(), wet = ctx.createGain(), room = ctx.createConvolver(); dry.gain.value = .75; wet.gain.value = .5; dry.connect(out); room.connect(wet); wet.connect(out);
  const n = Math.floor(sr * 3.4), ir = ctx.createBuffer(2, n, sr); let seed = 20261224; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = Math.min(.9, .32 + t * .24); lp += (1 - k) * ((rnd() * 2 - 1) - lp); d[i] = lp * Math.exp(-t * 1.75) * (i < sr * .012 ? i / (sr * .012) : 1) * .5; } }
  room.buffer = ir;
  const noise = ctx.createBuffer(1, sr * 2, sr); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const bus = ctx.createGain(); bus.connect(dry); bus.connect(room);
  const wave = ctx.createPeriodicWave(new Float32Array(15), new Float32Array([0, .86, .58, .42, .32, .26, .22, .19, .16, .14, .12, .10, .08, .06, .05]));
  const tones = [-.25, .25].map(p => { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), s = ctx.createStereoPanner(); o.setPeriodicWave(wave); o.frequency.value = 100; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 1100; s.pan.value = p; o.connect(f); f.connect(g); g.connect(s); s.connect(bus); o.start(); return { o, g }; });
  function ping(t, f, len, gain, pan, type) { const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.createStereoPanner(); o.type = type || 'sine'; o.frequency.value = f; s.pan.value = pan; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .002); g.gain.exponentialRampToValueAtTime(gain * .001, t + len); o.connect(g); g.connect(s); s.connect(bus); o.start(t); o.stop(t + len + .02); }
  function burst(t, f, q, len, gain, pan) { const b = ctx.createBufferSource(), p = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.createStereoPanner(); b.buffer = noise; p.type = 'bandpass'; p.frequency.value = f; p.Q.value = q; s.pan.value = pan; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(gain * .001, t + len); b.connect(p); p.connect(g); g.connect(s); s.connect(bus); b.start(t, rnd() * 1.8, len + .05); }
  return {
    ctx, pitch, tones,
    on(v, t) { out.gain.cancelScheduledValues(now()); out.gain.setTargetAtTime(v ? 2.25 : .0001, now(), t || .15); },
    /* the two edges, in metres (0: no such edge) and how loud they stand */
    edges(frost, ice, level) { const t = now(); [frost, ice].forEach((m, i) => { const e = tones[i]; if (m > 0) e.o.frequency.setTargetAtTime(pitch(m), t, .09); e.g.gain.setTargetAtTime(m > 0 ? level * (i ? .060 : .068) : 0, t, m > 0 ? .25 : .7); }); },
    /* ice that sets: one crack for each crystal */
    crack(pan, depth, soft) { const t = now() + rnd() * .05, f = 2400 + rnd() * 4600; burst(t, f, 5 + rnd() * 9, .018 + rnd() * .05, (soft ? .06 : .14) * (.5 + rnd()), pan); if (rnd() < .3) ping(t, f * .5, .09 + rnd() * .2, .012, pan); },
    drip(pan) { const t = now() + rnd() * .1, f = 700 + rnd() * 900; const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.createStereoPanner(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + .06); s.pan.value = pan; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 + rnd() * .04, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .11); o.connect(g); g.connect(s); s.connect(bus); o.start(t); o.stop(t + .14); },
    /* one of the 48 calculations closes: a small bell, the deeper the lower */
    note(depth, pan) { const t = now() + rnd() * .03, f = pitch(Math.max(1, depth)) * 4; ping(t, f, 1.7, .040, pan); ping(t, f * 2.76, .8, .012, pan); },
    /* the frosts have met at a depth: the two tones land on one, and the mountain sounds */
    met(depth, pan) { const t = now(), f = pitch(depth); [[.5, .09, 5.5], [1, .19, 5], [1.5, .07, 3.6], [2, .11, 3.2], [3, .06, 2.4], [4.02, .045, 2], [5.42, .05, 1.9], [6.83, .04, 1.6], [8.9, .026, 1.2]].forEach(([k, g, l]) => ping(t, f * k, l, g, pan * .4)); burst(t, 160, .8, .4, .3, pan); },
    /* r: how far the ice carried it, metres; ends: 'water', 'rock' or 'thawed' (knocked on thawed rock) */
    knock(r, ends, pan) {
      const t = now(); burst(t, 1900, 1.4, .03, .4, pan);
      if (ends === 'thawed') { ping(t, 74, .22, .3, pan); burst(t, 220, 1.2, .12, .55, pan); burst(t, 480, 1.1, .085, 1.5, pan); return .3; }
      const len = Math.min(1.5, .10 + r * .062), o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.createStereoPanner(), N = 96, c = new Float32Array(N), t0 = .018 + r * .0016;
      for (let i = 0; i < N; i++) { const x = t0 + len * i / (N - 1); c[i] = Math.max(95, Math.min(5200, 5200 * (t0 / x) ** 2 * (1 + r * .05))); }
      s.pan.value = pan; o.frequency.setValueCurveAtTime(c, t, len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.30, t + .004); g.gain.setTargetAtTime(.10, t + .03, .12); g.gain.setTargetAtTime(0, t + len * .82, len * .06 + .01);
      o.connect(g); g.connect(s); s.connect(bus); o.start(t); o.stop(t + len + .3);
      if (ends === 'water') { ping(t + len, 82, .20, .26, pan); burst(t + len, 260, 1, .1, .28, pan); }
      else { const f = pitch(Math.max(2, r)); [[1, .18, 4], [2, .06, 2.6], [2.76, .05, 2.2], [5.4, .02, 1.4]].forEach(([k, a, l]) => ping(t + len * .85, f * k, l, a, pan * .5)); }
      return len; }
  };
}
window.CrossedSound = Sound;
})();
