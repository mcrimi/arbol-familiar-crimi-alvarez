// Ease the point under the viewport center in tree coordinates. Zooming out
// mid-flight keeps distant branches in context without overshooting the target.
function createTreeCamera({ tv, tc, horizon, reduced }) {
  let frame, shown;
  function draw(p) {
    shown = p;
    tc.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) scale(${p.s})`;
    const x = Math.tanh(p.x / 1150) * 1.45,
      y = Math.tanh(p.y / 1200) * 1.6;
    horizon.style.transform = reduced.matches
      ? "none"
      : `translate3d(${x}%, ${y}%, 0) scale(${1 + p.s * 0.012})`;
  }
  function interrupt() {
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = 0;
    return { ...shown };
  }
  function move(target, animate, tour) {
    interrupt();
    const to = { ...target },
      from = shown;
    if (!animate || !from || reduced.matches) return draw(to);
    const cx = tv.clientWidth / 2,
      cy = tv.clientHeight / 2;
    const ax = (cx - from.x) / from.s,
      ay = (cy - from.y) / from.s;
    const dx = (cx - to.x) / to.s - ax,
      dy = (cy - to.y) / to.s - ay;
    const distance = Math.hypot(dx, dy) * Math.min(from.s, to.s);
    const screens = distance / Math.max(320, Math.hypot(cx, cy) * 2);
    const span = Math.log(to.s / from.s);
    if (distance < 0.5 && Math.abs(span) < 0.002) return draw(to);
    const duration = tour ? 1190 : Math.min(980, 345 + 390 * screens + 95 * Math.abs(span));
    const dip = tour
      ? Math.min(0.52, 0.09 + screens * 0.2)
      : Math.min(0.67, Math.max(0, screens - 0.25) * 0.32);
    const start = performance.now();
    function tick(now) {
      const t = Math.max(0, (now - start) / duration);
      if (t >= 1 || reduced.matches || !tv.clientWidth) {
        frame = 0;
        return draw(to);
      }
      const u = t * t * (3 - 2 * t),
        s = from.s * Math.exp(u * span) * (1 - dip * 4 * u * (1 - u));
      draw({ x: cx - (ax + dx * u) * s, y: cy - (ay + dy * u) * s, s });
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  return { move, interrupt };
}
