"use strict";
window.flarikSound = (() => {
  const button = document.querySelector("#sound");
  const channels = {};
  const files = ["brush", "happy", "grumble"];
  let context, idle, ended = false, enabled = true;
  try { enabled = localStorage.getItem("flarik-muted") !== "1"; } catch {}
  const update = () => {
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", enabled ? "Выключить звук" : "Включить звук");
  };
  update();

  const recordings = files.map(async name => {
    try {
      const response = await fetch(name + ".wav");
      if (response.ok) return await response.arrayBuffer();
    } catch {} // The game can run offline with a partial cache.
  });

  function unlock() {
    if (!enabled || ended) return;
    try {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)();
        files.forEach(async (name, i) => {
          const gain = context.createGain();
          gain.gain.value = 0;
          gain.connect(context.destination);
          channels[name] = gain.gain;
          try {
            const data = await recordings[i];
            if (!data) return;
            const source = context.createBufferSource();
            source.buffer = await context.decodeAudioData(data);
            source.loop = true;
            source.connect(gain);
            source.start();
          } catch {}
        });
      }
      if (context.state !== "running") context.resume().catch(() => {});
    } catch { button.hidden = true; }
  }

  // Keep playback continuous. Retarget each envelope from its current level.
  function mix(brush = 0, happy = 0, grumble = 0, fade = .065) {
    if (!context) return;
    const now = context.currentTime;
    const levels = {brush, happy, grumble};
    for (const [name, gain] of Object.entries(channels)) {
      gain.setTargetAtTime(levels[name], now, fade);
    }
  }
  function quiet() {
    clearTimeout(idle);
    mix();
  }
  function stroke(zone, score) {
    if (!enabled || ended || document.hidden) return;
    clearTimeout(idle);
    mix(.085, zone > 0 ? .43 + Math.max(score, 0) / 180 : 0, zone < 0 ? .29 : 0);
    idle = setTimeout(quiet, 210);
  }
  function finish(result) {
    ended = true;
    clearTimeout(idle);
    if (!enabled || document.hidden) return;
    mix(0, result > 0 ? .81 : 0, result < 0 ? .32 : 0);
    idle = setTimeout(quiet, 480);
  }
  button.onclick = () => {
    enabled = !enabled;
    if (enabled) unlock();
    else quiet();
    try { localStorage.setItem("flarik-muted", enabled ? "0" : "1"); } catch {}
    update();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) quiet();
  });
  return {unlock, stroke, finish};
})();
