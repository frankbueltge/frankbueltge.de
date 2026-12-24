/* CRY WATER — the sound. Made in the browser, no recording.
   Every fall is a roar as loud as the water that lands at that moment; the ear hears the two walls apart.
   Each of the seven tests has its own pitch, so a horn says which of them sounded. */
(function (root) {
  "use strict";
  var CRY = root.CRY = root.CRY || {};
  var PITCH = [98, 110, 130.81, 146.83, 164.81, 196, 220];      // one tone for each test
  var OURS = [55, 61.74, 73.42, 82.41, 92.5, 110, 123.47];      // the same seven, lower, for the Atlantic's own horn

  function create() {
    var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
    var ac = new AC(), rate = ac.sampleRate, r = CRY.ocean.rng(20091219);
    var out = ac.createGain(), limit = ac.createDynamicsCompressor(); out.gain.value = 0;
    limit.threshold.value = -14; limit.ratio.value = 5; limit.attack.value = 0.004; limit.release.value = 0.22;
    var head = ac.createGain(); head.gain.value = 0.60; out.connect(limit); limit.connect(head); head.connect(ac.destination);      // the limiter lifts what it holds: room for its peaks

    /* the gorge answers */
    var hall = ac.createConvolver(), L = Math.floor(rate * 3.4), ir = ac.createBuffer(2, L, rate);
    for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c), lp = 0; for (var i = 0; i < L; i++) { var t = i / rate, k = 0.16 + 0.5 * Math.exp(-t * 2.2); lp += k * ((r.u() * 2 - 1) - lp); d[i] = lp * Math.exp(-t * 1.75) * (t < 0.035 ? t / 0.035 : 1); } }
    hall.buffer = ir; var hallGain = ac.createGain(); hallGain.gain.value = 0.55; hall.connect(hallGain); hallGain.connect(out);

    /* water: noise, dark for the wide fall, lighter for the thin ones */
    function water(seconds, dark, clump) {
      var n = Math.floor(rate * seconds), b = ac.createBuffer(1, n, rate), x = b.getChannelData(0), a = 0, q = 0, slow = 0, m = 0;
      for (var i = 0; i < n; i++) {
        var w = r.u() * 2 - 1; a += dark * (w - a); q += dark * 0.35 * (a - q);
        if (i % 220 === 0) slow += 0.09 * ((r.u() * 2 - 1) - slow);
        x[i] = (a * 0.75 + q * 2.1 + w * 0.05) * (1 + clump * slow * 5); m = Math.max(m, Math.abs(x[i]));
      }
      var f = Math.floor(rate * 0.4); for (i = 0; i < f; i++) { var g = i / f; x[i] = x[i] * g + x[n - f + i] * (1 - g); }
      for (i = 0; i < n; i++) x[i] *= 0.9 / m;
      return { b: b, end: seconds - 0.4 };
    }
    function loop(w, type, freq, q) {
      var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner();
      s.buffer = w.b; s.loop = true; s.loopEnd = w.end; f.type = type; f.frequency.value = freq; f.Q.value = q || 0.5; g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(p); p.connect(out); p.connect(hall); s.start();
      return { gain: g.gain, pan: p.pan, freq: f.frequency };
    }
    var big = water(7.3, 0.09, 0.35), thin = water(6.1, 0.34, 0.2), thin2 = water(5.3, 0.36, 0.2), hiss = water(4.7, 0.6, 0.12);
    var ours = loop(big, "lowpass", 900), oursHiss = loop(hiss, "bandpass", 1700, 0.4);
    var left = loop(thin, "lowpass", 3600), right = loop(thin2, "lowpass", 3600), wind = loop(water(6.7, 0.22, 0.9), "bandpass", 420, 1.6);

    /* a horn: harmonics through a throat, a little breath, a slow attack. Drawn once for each pitch. */
    function tone(f0, seconds, bright) {
      var n = Math.floor(rate * seconds), b = ac.createBuffer(1, n, rate), x = b.getChannelData(0), K = Math.min(22, Math.floor(3200 / f0)), amp = [], ph = [];
      for (var k = 1; k <= K; k++) { var f = f0 * k; amp.push((1 / Math.pow(k, 0.72)) * (0.35 + Math.exp(-Math.pow((f - 480) / 300, 2)) + 0.45 * Math.exp(-Math.pow((f - 1150) / 420, 2)) * bright)); ph.push(r.u() * 6.283); }
      var p = 0, m = 0, br = 0;
      for (var i = 0; i < n; i++) {
        var t = i / rate, e = Math.min(1, t / 0.13) * Math.min(1, (seconds - t) / 0.42); e = e * e * (3 - 2 * e);
        p += 6.283185 * f0 * (1 - 0.035 * Math.exp(-t * 9) + 0.0022 * Math.sin(t * 27)) / rate;
        var s = 0; for (k = 0; k < K; k++) s += amp[k] * Math.sin((k + 1) * p + ph[k]);
        br += 0.2 * ((r.u() * 2 - 1) - br); x[i] = (s + br * 1.3) * e; m = Math.max(m, Math.abs(x[i]));
      }
      for (i = 0; i < n; i++) x[i] *= 0.9 / m;
      return b;
    }
    var tones = PITCH.map(function (f) { return tone(f, 1.9, 1); }), low = OURS.map(function (f) { return tone(f, 3.6, 1.4); });

    /* one blast. mask: which of the seven sounded. where: pan -1..1, dist in metres */
    var busy = 0;
    function horn(mask, pan, dist, delay, isOurs, short) {
      if (busy > 64) return;
      var g = ac.createGain(), p = ac.createStereoPanner(), lp = ac.createBiquadFilter(), at = ac.currentTime + (delay || 0), n = 0, q;
      for (q = 0; q < 7; q++) if (mask >> q & 1) n++;
      var level = (isOurs ? 0.75 : 0.30) / (1 + dist / (isOurs ? 260 : 60)) / Math.sqrt(n);
      g.gain.value = level; p.pan.value = Math.max(-1, Math.min(1, pan)); lp.type = "lowpass"; lp.frequency.value = 500 + 5200 / (1 + dist / 55);
      lp.connect(g); g.connect(p); p.connect(out); p.connect(hall);
      for (q = 0; q < 7; q++) if (mask >> q & 1) {
        var s = ac.createBufferSource(); s.buffer = (isOurs ? low : tones)[q]; s.playbackRate.value = (1 + (Math.random() - 0.5) * 0.014) * (short || 1); s.connect(lp); s.start(at); busy++; s.onended = function () { busy--; };
      }
    }
    var level = 0;
    function set(param, v, t) { param.setTargetAtTime(v, ac.currentTime, t || 0.06); }
    return {
      ac: ac, horn: horn,
      on: function (yes) { level = yes ? 1 : 0; if (yes && ac.state === "suspended") ac.resume(); set(out.gain, yes ? 0.9 : 0, 0.25); },
      isOn: function () { return !!level; },
      hush: function (yes) { if (yes) ac.suspend(); else if (level) ac.resume(); },       // the page is out of sight
      /* what lands now, in shares of the mean flow; yaw turns the head */
      water: function (o, l, rr, windy, dist, yaw) {
        var near = 1 / (1 + dist / 240), c = Math.cos(yaw), s = Math.sin(yaw), pow = function (v) { return Math.pow(Math.max(0, v), 1.25); };
        set(ours.gain, 1.25 * near * pow(o)); set(oursHiss.gain, 0.16 * near * near * pow(o)); set(ours.pan, -s * 0.9, 0.1); set(oursHiss.pan, -s * 0.9, 0.1);
        set(left.gain, 0.30 * pow(l)); set(right.gain, 0.30 * pow(rr)); set(left.pan, -c, 0.1); set(right.pan, c, 0.1);
        set(wind.gain, 0.55 * windy, 0.5); set(wind.freq, 300 + 380 * windy, 0.7);
      }
    };
  }
  CRY.sound = { create: create, PITCH: PITCH };
})(typeof self !== "undefined" ? self : globalThis);
