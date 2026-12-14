// A soft kalimba-like chime, synthesised with Web Audio (no sound files needed).
// Each mood gets its own little phrase.

(function () {
  let ctx = null;

  const PHRASES = {
    hello: [659.25, 783.99, 1046.5],
    water: [880, 1174.66, 1318.51],
    break: [523.25, 659.25, 783.99],
    lunch: [587.33, 739.99, 880, 739.99],
    celebrate: [523.25, 659.25, 783.99, 1046.5, 1318.51],
    notice: [783.99, 987.77],
    sleepy: [659.25, 587.33, 523.25],
    yay: [1046.5, 1318.51],
  };

  function pluck(freq, t, dur, gain) {
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    out.connect(ctx.destination);

    const tone = ctx.createOscillator();
    tone.type = 'sine';
    tone.frequency.value = freq;
    tone.connect(out);

    // A quiet overtone gives the "tine" shimmer.
    const shimmer = ctx.createOscillator();
    const sg = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.value = freq * 2.01;
    sg.gain.value = 0.22;
    shimmer.connect(sg).connect(out);

    for (const o of [tone, shimmer]) {
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  function play(mood) {
    try {
      ctx = ctx || new AudioContext();
      if (ctx.state === 'suspended') ctx.resume();
      const notes = PHRASES[mood] || PHRASES.hello;
      const t0 = ctx.currentTime + 0.05;
      notes.forEach((f, i) => pluck(f, t0 + i * 0.13, 1.3, 0.11));
    } catch {
      /* audio is a nicety; never let it break the popup */
    }
  }

  window.MochiChime = { play };
})();
