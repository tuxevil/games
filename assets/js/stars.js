/* Campo de estrellas sutil de fondo (canvas fijo). */

(function stars() {
  const canvas = document.getElementById("stars");
  if (!canvas) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = canvas.getContext("2d");
  let w, h, stars;

  const COLORS = ["#c8ffe4", "#00ff9c", "#00e5ff", "#ff2bd6"];

  function init() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    const count = Math.min(160, Math.floor((w * h) / 9000));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.4 + 0.3,
      a: Math.random() * 0.6 + 0.2,
      vy: Math.random() * 0.08 + 0.02,
      color: Math.random() < 0.85
        ? COLORS[0]
        : COLORS[1 + Math.floor(Math.random() * 3)],
      tw: Math.random() * Math.PI * 2,
    }));
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      const alpha = reduceMotion
        ? s.a
        : s.a * (0.6 + 0.4 * Math.sin(s.tw + t / 900));
      ctx.globalAlpha = Math.max(0.05, alpha);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x, s.y, s.r, s.r);
      if (!reduceMotion) {
        s.y += s.vy;
        if (s.y > h) { s.y = 0; s.x = Math.random() * w; }
      }
    }
    ctx.globalAlpha = 1;
    if (!reduceMotion) requestAnimationFrame(draw);
  }

  init();
  requestAnimationFrame(draw);
  window.addEventListener("resize", init);
})();