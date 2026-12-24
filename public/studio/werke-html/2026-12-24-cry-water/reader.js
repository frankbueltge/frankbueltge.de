/* CRY WATER — the reader at the posts. A worker: it is handed the falls, and once for every year it runs the seven tests on
   what a fall has poured so far. Answers are seven bits, one for each test. */
importScripts("ocean.js", "tests.js");
var flows = [], own = null, limits = null, seed = 0;
self.onmessage = function (e) {
  var m = e.data;
  if (m.flows) { flows = m.flows; own = m.own; limits = m.limits; seed = m.seed; return; }
  var got = m.jobs.map(function (j) {
    var i = j[0], k = j[1], n = 120 + 12 * k, ours = i === 120, x = (ours ? own : flows[i]).subarray(0, n);
    var o = CRY.tests.run(x, { rng: CRY.ocean.rng(ours ? 41 + n : seed * 31 + i * 997 + k * 7), copies: ours ? 999 : 99, limits: limits });
    var bits = 0; o.sounds.forEach(function (s, q) { if (s) bits |= 1 << q; });
    return [i, k, bits];
  });
  self.postMessage({ got: got, seed: seed });
};
