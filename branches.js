// All coordinates are local to the tree. The camera can pan and zoom independently.
function createBranchMotion({ tv, tc, tl, reduced }) {
  const svgNS = "http://www.w3.org/2000/svg";
  const phase = (t, delay, duration) => Math.max(0, Math.min(1, (t - delay) / duration));
  const smooth = (x) => x * x * (3 - 2 * x);
  const mix = (a, b, t) => a + (b - a) * t;
  const ids = (value) => (value || "").trim().split(/\s+/).filter(Boolean);
  let last = new Map(),
    previous = null,
    wasTouring = false,
    pending = 0,
    stop = null;
  tv.classList.add("branch-motion");

  function before() {
    // Interrupt at the current on-screen positions. The next movement begins there.
    ++pending;
    if (stop) stop();
    if (!tv.clientWidth || !tv.clientHeight) last.clear();
  }
  function cancel() {
    before();
    for (const n of last.values()) {
      n.x = n.targetX;
      n.y = n.targetY;
      n.alpha = 1;
    }
  }
  reduced.addEventListener?.("change", cancel);

  function after(state) {
    // A tab change can call paint several times in one turn. Animate the final layout only.
    const token = ++pending;
    queueMicrotask(() => {
      if (pending !== token) return;
      if (
        !tv.clientWidth ||
        !tv.clientHeight ||
        reduced.matches ||
        !tc.animate ||
        typeof requestAnimationFrame !== "function"
      ) {
        last.clear();
        previous = null;
        wasTouring = false;
        return;
      }
      play(state);
    });
  }

  function play({ selected, route, journey, positions, parents }) {
    const old = last,
      prior = previous;
    const touring = Boolean(journey),
      switched = touring !== wasTouring;
    const first = !old.size;
    const nodes = Array.from(tc.querySelectorAll(".tnode[data-tn]"));
    if (!nodes.length) return;
    const w = nodes[0].offsetWidth,
      h = nodes[0].offsetHeight;
    const bottom = Math.max(...Object.values(positions).map((p) => p.y));
    const live = new Map();
    const children = new Map();
    for (const id of Object.keys(positions)) {
      for (const p of parents(id)) if (!children.has(p)) children.set(p, id);
    }
    const related = (id) => [children.get(id), ...parents(id)].find((k) => positions[k]);
    const bulk = nodes.length > 50;
    let moving = false;
    for (const el of nodes) {
      const id = el.dataset.tn,
        p = positions[id],
        from = old.get(id);
      if (!p) continue;
      const anchor = positions[related(id)];
      const dx = anchor ? anchor.x - p.x : 0,
        dy = anchor ? anchor.y - p.y : 60;
      const dist = Math.hypot(dx, dy) || 1;
      const fresh = !from || switched;
      const row = Math.round((bottom - p.y) / 180);
      const delay = first ? Math.min(330, row * 155) : switched ? 0 : bulk ? Math.min(240, row * 23) : 110;
      const x0 = !fresh ? from.x : p.x + (first || switched ? 0 : (dx * 65) / dist);
      const y0 = !fresh ? from.y : p.y + (first ? 18 : switched ? 12 : (dy * 65) / dist);
      const move = Math.abs(x0 - p.x) + Math.abs(y0 - p.y) > 0.1;
      moving ||= move && !fresh;
      live.set(id, {
        id,
        el,
        x0,
        y0,
        x: x0,
        y: y0,
        targetX: p.x,
        targetY: p.y,
        move,
        fresh,
        delay,
        alpha0: fresh ? 0 : from.alpha,
        alpha: 1,
      });
    }
    last = live;
    previous = selected;
    wasTouring = touring;

    // Keep collapsed cards briefly as inert, non-selectable leaves behind the live cards.
    const ghosts = [];
    if (!switched && old.size - live.size <= 24) {
      for (const [id, n] of old) {
        if (live.has(id) || n.el.isConnected) continue;
        const el = n.el,
          anchor = positions[related(id)];
        el.removeAttribute("data-tn");
        el.querySelector(".tgl")?.remove();
        el.className = "branch-ghost";
        el.inert = true;
        el.setAttribute("aria-hidden", "true");
        el.style.width = w + "px";
        el.style.height = h + "px";
        el.style.left = n.x + "px";
        el.style.top = n.y + "px";
        tl.after(el);
        const ratio = anchor ? Math.min(0.4, 65 / (Math.hypot(anchor.x - n.x, anchor.y - n.y) || 1)) : 0;
        ghosts.push({
          el,
          dx: anchor ? (anchor.x - n.x) * ratio : 0,
          dy: anchor ? (anchor.y - n.y) * ratio : 25,
          alpha: n.alpha,
        });
      }
    }
    const links = [],
      labels = [];
    const hasNew = [...live.values()].some((n) => n.fresh);
    const changed = moving || hasNew || ghosts.length;
    if (changed && !touring) {
      // A family link has several subpaths. Rebuild each joint from the interpolated
      // card centers so parents and children remain attached during reflow.
      for (const el of tl.querySelectorAll("path.lk")) {
        const pair = ids(el.dataset.pair)
          .map((id) => live.get(id))
          .filter(Boolean);
        const pp = ids(el.dataset.parents)
          .map((id) => live.get(id))
          .filter(Boolean);
        const kids = ids(el.dataset.children)
          .map((id) => live.get(id))
          .filter(Boolean);
        const members = [...pp, ...kids, ...pair];
        const grow = members.some((n) => n.fresh);
        if (members.length && !grow && !members.some((n) => n.move)) continue;
        const delay = grow ? Math.max(...members.map((n) => n.delay)) : 0;
        links.push({ el, pair, pp, kids, grow, delay, d: el.getAttribute("d") });
      }
      for (const el of tl.querySelectorAll(".ring,.lbl")) {
        const point = el.querySelector("circle") || el;
        const x = Number(point.getAttribute("cx") || point.getAttribute("x"));
        const y = Number(point.getAttribute("cy") || point.getAttribute("y"));
        const nearest = links.find(
          (l) =>
            l.pair.length === 2 &&
            Math.abs(l.pair[0].targetY + h / 2 - y) < 100 &&
            Math.abs((l.pair[0].targetX + l.pair[1].targetX + w) / 2 - x) < 1,
        );
        if (nearest) labels.push({ el, link: nearest });
      }
    }
    const lineage = route && route.length > 0;
    const step = selected && prior !== selected && live.has(selected);
    const trail =
      step && !switched && live.has(prior) && (!moving || touring)
        ? makeTrail(prior, selected, live, w, h, touring)
        : null;
    const pulse = selected && (step || switched) && live.get(selected);
    if (!changed && !pulse) return;

    const pulseAt = trail ? (touring ? 975 : 420) : touring ? 400 : 260;
    const duration = Math.max(changed ? (first ? 730 : 550) : 0, pulse ? pulseAt + 600 : 0);
    let frame;
    const cleanup = () => {
      cancelAnimationFrame(frame);
      stop = null;
      for (const n of live.values()) {
        n.el.style.removeProperty("transform");
        n.el.style.removeProperty("opacity");
      }
      for (const g of ghosts) g.el.remove();
      for (const l of links) {
        l.el.setAttribute("d", l.d);
        l.el.style.removeProperty("opacity");
      }
      for (const { el } of labels) {
        el.style.removeProperty("transform");
        el.style.removeProperty("opacity");
      }
      if (pulse) pulse.el.style.removeProperty("--arrival");
      trail?.remove();
    };
    stop = cleanup;
    const start = performance.now();
    function tick(now) {
      const t = Math.max(0, now - start);
      if (t >= duration || !tc.isConnected) {
        cancel();
        return;
      }
      const sway = smooth(phase(t, 0, 488)),
        fall = smooth(phase(t, 0, 205));
      for (const g of ghosts) {
        g.el.style.transform =
          "translate(" + g.dx * fall + "px," + g.dy * fall + "px) scale(" + (1 - 0.14 * fall) + ")";
        g.el.style.opacity = g.alpha * (1 - fall);
      }
      for (const n of live.values()) {
        if (!n.move && !n.fresh && n.alpha0 === 1) continue;
        const progress = n.fresh ? 1 - Math.pow(1 - phase(t, n.delay, first ? 365 : 300), 3) : sway;
        n.x = mix(n.x0, n.targetX, progress);
        n.y = mix(n.y0, n.targetY, progress);
        const scale = n.fresh ? 0.89 + 0.11 * progress : 1;
        n.el.style.transform =
          "translate(" + (n.x - n.targetX) + "px," + (n.y - n.targetY) + "px) scale(" + scale + ")";
        n.alpha = mix(n.alpha0, 1, smooth(phase(t, n.fresh ? n.delay : 0, 200)));
        // Dimmed cards retain the opacity from the current filter.
        if (n.alpha === 1) n.el.style.removeProperty("opacity");
        else n.el.style.opacity = n.alpha * (n.el.classList.contains("dim") && selected !== n.id ? 0.26 : 1);
      }
      for (const l of links) drawFamily(l, t, w, h);
      for (const { el, link: l } of labels) {
        const [a, b] = l.pair;
        const dx = (a.x - a.targetX + b.x - b.targetX) / 2;
        el.style.transform = "translate(" + dx + "px," + (a.y - a.targetY) + "px)";
        if (l.grow) el.style.opacity = smooth(phase(t, l.delay + 50, 200));
      }
      if (pulse) {
        const glow = Math.sin(Math.PI * phase(t, pulseAt, 590)) ** 2;
        pulse.el.style.setProperty("--arrival", String(glow * (touring || lineage ? 0.75 : 0.45)));
      }
      trail?.draw(t);
      frame = requestAnimationFrame(tick);
    }
    tick(start);
  }

  function drawFamily(l, t, w, h) {
    const { el, pair, pp, kids, grow, delay } = l;
    if (grow) el.style.opacity = smooth(phase(t, Math.max(0, delay - 68), 160));
    if (pair.length === 2) {
      const [a, b] = pair,
        cy = a.y + h / 2;
      if (el.classList.contains("sib")) {
        const x = a.x + w / 2,
          z = b.x + w / 2;
        el.setAttribute(
          "d",
          "M" + x + " " + a.y + "C" + x + " " + (a.y - 46) + " " + z + " " + (a.y - 46) + " " + z + " " + a.y,
        );
      } else {
        const spread = grow ? smooth(phase(t, delay, 160)) : 1;
        const mid = (a.x + b.x + w) / 2;
        el.setAttribute("d", "M" + mix(mid, a.x + w, spread) + " " + cy + "H" + mix(mid, b.x, spread));
      }
      return;
    }
    if (!pp.length || !kids.length) return;
    const offset = pp.reduce((sum, n) => sum + n.x - n.targetX, 0) / pp.length;
    const mid = Number(el.dataset.mid) + offset,
      bar = Number(el.dataset.bar) + kids[0].y - kids[0].targetY;
    if (!Number.isFinite(mid) || !Number.isFinite(bar)) return;
    const y = pp[0].y + (pp.length === 1 ? h : h / 2);
    const growUp = grow && pp.every((n) => n.fresh);
    const age = t - Math.max(0, delay - 90);
    const length = growUp ? smooth(phase(age, 60, 150)) : 1;
    const arm = growUp ? smooth(phase(age, 25, 115)) : 1;
    const leg = growUp ? smooth(phase(age, 0, 90)) : 1;
    // Keep a single crossbar, especially for tentative links where drawing the same
    // span twice would fill the gaps between dashes. Build toward the new ancestor.
    const xs = kids.map((n) => n.x + w / 2);
    const anchor = xs.reduce((sum, x) => sum + x, 0) / xs.length;
    const left = mix(anchor, Math.min(mid, ...xs), arm),
      right = mix(anchor, Math.max(mid, ...xs), arm);
    let d = "M" + mid + " " + mix(bar, y, length) + "V" + bar + "M" + left + " " + bar + "H" + right;
    kids.forEach((k, i) => {
      d += "M" + xs[i] + " " + mix(k.y, bar, leg) + "V" + k.y;
    });
    el.setAttribute("d", d);
  }

  // A single bead runs over the exact drawn edge. Tentative connections keep their gaps.
  function makeTrail(from, to, live, w, h, touring) {
    const pair = Array.from(tl.querySelectorAll("path[data-pair]")).find((el) => {
      const idsHere = ids(el.dataset.pair);
      return idsHere.includes(from) && idsHere.includes(to);
    });
    const family = Array.from(tl.querySelectorAll("path[data-parents]")).find((el) => {
      const pp = ids(el.dataset.parents),
        kids = ids(el.dataset.children);
      return (pp.includes(from) && kids.includes(to)) || (pp.includes(to) && kids.includes(from));
    });
    const edge = pair || family;
    if (!edge || typeof edge.getTotalLength !== "function") return;
    let d = edge.getAttribute("d"),
      reverse = false;
    if (pair) reverse = ids(pair.dataset.pair)[0] !== from;
    else {
      const parents = ids(family.dataset.parents);
      reverse = parents.includes(to);
      const a = live.get(reverse ? to : from),
        b = live.get(reverse ? from : to);
      const mid = Number(edge.dataset.mid),
        bar = Number(edge.dataset.bar);
      if (!Number.isFinite(mid) || !Number.isFinite(bar)) return;
      const y = a.targetY + h / (parents.length === 1 ? 1 : 2);
      const x = parents.length === 1 ? mid : a.targetX + (mid > a.targetX + w / 2 ? w : 0);
      d = "M" + x + " " + y + "H" + mid + "V" + bar + "H" + (b.targetX + w / 2) + "V" + b.targetY;
    }
    const group = document.createElementNS(svgNS, "g");
    group.setAttribute("class", "branch-trace");
    group.setAttribute("aria-hidden", "true");
    tl.insertBefore(group, tl.querySelector(".ring"));
    function child(tag, attrs) {
      const el = document.createElementNS(svgNS, tag);
      for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
      group.append(el);
      return el;
    }
    const thread = child("path", { d });
    const uncertain = edge.classList.contains("dash");
    const length = thread.getTotalLength();
    if (!length) {
      group.remove();
      return;
    }
    const dot = child("g", {});
    for (const r of [11, 5]) {
      const circle = child("circle", { r });
      dot.append(circle);
    }
    thread.style.strokeDasharray = length + " " + length;
    if (uncertain) thread.style.stroke = "none";
    const start = touring ? 105 : 35,
      duration = touring ? 1020 : 475;
    return {
      draw(t) {
        const u = phase(t, start, duration),
          progress = smooth(u);
        const pos = thread.getPointAtLength((reverse ? 1 - progress : progress) * length);
        thread.style.strokeDashoffset = (reverse ? -1 : 1) * length * (1 - progress);
        group.style.opacity = smooth(phase(u, 0, 0.12)) * (1 - smooth(phase(t, start + duration - 80, 320)));
        dot.setAttribute("transform", "translate(" + pos.x + " " + pos.y + ")");
      },
      remove() {
        group.remove();
      },
    };
  }
  return { before, after, cancel };
}
