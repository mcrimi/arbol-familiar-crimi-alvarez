// The local Natural Earth map uses an equirectangular projection, 8 units per degree.
function createAtlas({ $, $$, esc, chip, icon, reduced }) {
  const box = $("#mapbox"),
    inner = $("#mapinner"),
    svg = $("#mapsvg"),
    panel = $("#mappanel");
  const point = ({ lon, lat }) => [1440 + lon * 8, 720 - lat * 8];
  const pins = {},
    routes = {};
  const make = (tag, attrs, parent = svg) => {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, val] of Object.entries(attrs)) e.setAttribute(key, val);
    parent.append(e);
    return e;
  };
  const lineLayer = make("g", {}),
    dotLayer = make("g", {});
  ROUTES.forEach((r, i) => {
    const [x, y] = point(PLACES[r.from]),
      [a, b] = point(PLACES[r.to]);
    const bend = (x < a ? 1 : -1) * (0.12 + (i % 4) * 0.1);
    const d =
      "M" +
      x +
      " " +
      y +
      " Q" +
      ((x + a) / 2 + (b - y) * bend) +
      " " +
      ((y + b) / 2 - (a - x) * bend) +
      " " +
      a +
      " " +
      b;
    const path = make("path", { d, class: "route", stroke: r.c }, lineLayer);
    const hit = make("path", { d, class: "hit", "data-route": r.id }, lineLayer);
    make("title", {}, hit).textContent = r.t;
    routes[r.id] = { r, path, hit };
  });
  const shortNames = {
    castilla: "Castilla y León",
    castillas: "Las dos Castillas",
    sauce: "Sauce",
    caserta: "Caserta",
  };
  for (const [id, p] of Object.entries(PLACES)) {
    const g = make("g", { class: "pin", "data-place": id }, dotLayer);
    make("title", {}, g).textContent = p.n;
    make("circle", { r: 10, class: "halo" }, g);
    make("circle", { r: 5, class: "core" }, g);
    const label = make("text", { x: 10, y: 4 }, g);
    label.textContent = shortNames[id] || p.n.split(" (")[0];
    pins[id] = { g, label, xy: point(p) };
  }
  // Longitude, latitude and the visible bounds in degrees.
  const views = {
    world: [0, 0, 360, 180],
    1: [-42, 5, 141, 104],
    eu: [4, 40, 41, 26],
    sa: [-58, -35, 13, 9],
  };
  let view = "1",
    scale = 1,
    x = 0,
    y = 0;
  const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
  const priority = ["bsas", "montpellier", "mexico", "centuripe", "leon", "montevideo", "samarate"];
  const order = [...new Set([...priority, ...Object.keys(pins)])];
  function draw() {
    const w = box.clientWidth,
      h = box.clientHeight;
    if (!w) return;
    const limit = (v, room) => (room > 0 ? room / 2 : clamp(v, room, 0));
    x = limit(x, w - 2880 * scale);
    y = limit(y, h - 1440 * scale);
    inner.style.transform = "translate(" + x + "px," + y + "px) scale(" + scale + ")";
    // Keep marker and label sizes constant. Give selected towns first choice of space.
    const used = [];
    const sorted = order
      .slice()
      .sort(
        (a, b) => Number(pins[b].g.classList.contains("on")) - Number(pins[a].g.classList.contains("on")),
      );
    for (const id of sorted) {
      const {
        g,
        label,
        xy: [a, b],
      } = pins[id];
      g.setAttribute("transform", "translate(" + a + " " + b + ") scale(" + 1 / scale + ")");
      const cx = x + a * scale,
        cy = y + b * scale;
      const width = label.textContent.length * 7 + 6;
      const leftward = cx + width + 12 > w;
      const l = leftward ? cx - width - 11 : cx + 11;
      label.setAttribute("x", leftward ? -11 : 11);
      label.setAttribute("text-anchor", leftward ? "end" : "start");
      const rect = [Math.min(l - 4, cx - 7), cy - 11, Math.max(l + width + 4, cx + 7), cy + 11];
      const overlap = used.some(([a, b, c, d]) => a < rect[2] && b < rect[3] && c > rect[0] && d > rect[1]);
      label.classList.toggle("crowded", overlap);
      if (!overlap) used.push(rect);
    }
  }
  function refresh() {
    const w = box.clientWidth,
      h = box.clientHeight;
    if (!w) return;
    if (view) {
      const [lon, lat, dw, dh] = views[view];
      scale = Math.min(w / dw, h / dh) / 8;
      const [a, b] = point({ lon, lat });
      x = w / 2 - a * scale;
      y = h / 2 - b * scale;
    }
    $$("[data-zoom]").forEach((b) => b.classList.toggle("on", b.dataset.zoom === view));
    draw();
  }
  function setView(key) {
    view = key;
    refresh();
  }
  new ResizeObserver(refresh).observe(box);
  function zoom(factor, a = box.clientWidth / 2, b = box.clientHeight / 2) {
    const next = clamp(scale * factor, Math.min(box.clientWidth / 2880, box.clientHeight / 1440), 60);
    x = a + ((x - a) * next) / scale;
    y = b + ((y - b) * next) / scale;
    scale = next;
    view = null;
    refresh();
  }
  $("#plus").onclick = () => zoom(1.6);
  $("#minus").onclick = () => zoom(0.625);
  $$("[data-zoom]").forEach((b) => (b.onclick = () => setView(b.dataset.zoom)));
  $("#lbl").onclick = (e) => e.currentTarget.setAttribute("aria-pressed", inner.classList.toggle("lbl"));
  box.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = box.getBoundingClientRect();
      zoom(Math.exp(-e.deltaY * 0.005), e.clientX - r.left, e.clientY - r.top);
    },
    { passive: false },
  );
  const fingers = new Map();
  let moved = false;
  function gesture() {
    const [a, b] = [...fingers.values()];
    return b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])] : [...a, 0];
  }
  box.onpointerdown = (e) => {
    if (!fingers.size) moved = false;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
  };
  window.addEventListener("pointermove", (e) => {
    if (!fingers.has(e.pointerId)) return;
    const [a, b, d] = gesture(),
      old = fingers.get(e.pointerId);
    if (!moved && Math.hypot(old[0] - e.clientX, old[1] - e.clientY) < 4) return;
    moved = true;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    const [l, t, n] = gesture(),
      r = box.getBoundingClientRect();
    x += l - a;
    y += t - b;
    zoom(d && n ? n / d : 1, l - r.left, t - r.top);
  });
  for (const type of ["pointerup", "pointercancel"])
    window.addEventListener(type, (e) => fingers.delete(e.pointerId));
  function clear() {
    for (const { g } of Object.values(pins)) g.classList.remove("on");
    for (const { path } of Object.values(routes)) path.classList.remove("on");
    lineLayer.classList.remove("selected");
    panel.scrollTop = 0;
  }
  function row(attr, id, name, sub, color) {
    return (
      "<button data-" +
      attr +
      '="' +
      id +
      '">' +
      (color ? '<span class="dot" style="background:' + color + '"></span>' : icon("map-pin")) +
      "<span>" +
      esc(name) +
      "<small>" +
      esc(sub) +
      "</small></span>" +
      icon("chevron-right") +
      "</button>"
    );
  }
  const routeRow = (r) => row("route", r.id, r.t, r.yl, r.c);
  let list = "places";
  function home() {
    clear();
    const places = list === "places";
    panel.innerHTML =
      '<div class="seg"><button data-list="places" class="' +
      (places ? "on" : "") +
      '">Lugares (' +
      Object.keys(PLACES).length +
      ')</button><button data-list="routes" class="' +
      (!places ? "on" : "") +
      '">Rutas (' +
      ROUTES.length +
      ')</button></div><div class="placelist">' +
      (places
        ? Object.entries(PLACES)
            .map(([id, p]) => row("place", id, p.n, p.p))
            .join("")
        : ROUTES.map(routeRow).join("")) +
      "</div>";
    draw();
  }
  function describe(title, meta, body, people) {
    panel.innerHTML =
      '<button class="return" data-home>' +
      icon("arrow-left") +
      ' Lugares y rutas</button><div class="place">' +
      esc(meta) +
      "</div><h3>" +
      esc(title) +
      "</h3>" +
      body +
      (people.length ? '<h4>Personas</h4><div class="chips">' + people.map(chip).join("") + "</div>" : "");
    panel.scrollTop = 0;
  }
  function mark(id) {
    const g = pins[id].g;
    g.classList.add("on");
    dotLayer.append(g);
  }
  function place(id) {
    clear();
    mark(id);
    const p = PLACES[id];
    describe(p.n, p.p, "<p>" + esc(p.d) + "</p>", p.people);
    const links = ROUTES.filter((r) => r.from === id || r.to === id);
    if (links.length)
      panel.insertAdjacentHTML(
        "beforeend",
        '<h4>Rutas</h4><div class="placelist">' + links.map(routeRow).join("") + "</div>",
      );
    draw();
  }
  function route(id) {
    clear();
    const { path, r } = routes[id];
    mark(r.from);
    mark(r.to);
    lineLayer.classList.add("selected");
    path.classList.add("on");
    describe(
      r.t,
      r.yl,
      "<strong>" + esc(PLACES[r.from].n) + " → " + esc(PLACES[r.to].n) + "</strong><p>" + esc(r.d) + "</p>",
      r.people,
    );
    draw();
  }
  const region = (id) => (PLACES[id].lat < 0 ? "sa" : PLACES[id].lon > -20 ? "eu" : "1");
  function locate(id) {
    stop();
    setView(region(id));
    place(id);
  }
  function routeView(r) {
    return region(r.from) === region(r.to) ? region(r.from) : "1";
  }
  function select(e) {
    if (e.currentTarget === box && moved) return;
    const target = e.target.closest("[data-place],[data-route],[data-home],[data-list]");
    if (!target && e.currentTarget === panel) return;
    stop();
    const { place: id, route: key, list: mode } = target?.dataset || {};
    if (id) {
      if (e.currentTarget === panel) locate(id);
      else place(id);
    } else if (key) {
      if (e.currentTarget === panel) setView(routeView(routes[key].r));
      route(key);
    } else {
      if (mode) list = mode;
      home();
    }
    if (window.innerWidth <= 990) {
      const dest = e.currentTarget === panel ? box : panel;
      if (target && !mode) dest.scrollIntoView({ block: "start" });
    }
  }
  panel.onclick = box.onclick = select;
  home();

  // The source groups some events by family. Play them in chronological order.
  const events = TIMELINE.slice().sort((a, b) => a.y - b.y);
  const slider = $("#moment"),
    tour = $(".tour");
  slider.max = events.length - 1;
  let index = 0,
    timer,
    playing = false,
    animation;
  function pause() {
    playing = false;
    clearTimeout(timer);
    animation?.pause();
    $("#pause").innerHTML = icon("play");
    $("#pause").setAttribute("aria-label", "Continuar");
  }
  function queue() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (index === events.length - 1) pause();
      else frame(index + 1);
    }, 4600);
  }
  function resume() {
    playing = true;
    animation?.play();
    $("#pause").innerHTML = icon("pause");
    $("#pause").setAttribute("aria-label", "Pausar");
    queue();
  }
  function frame(n) {
    animation?.cancel();
    animation = null;
    index = clamp(n, 0, events.length - 1);
    const ev = events[index];
    $("#year").textContent = ev.y;
    $("#caption").textContent = ev.t;
    slider.value = index;
    slider.setAttribute("aria-valuetext", String(ev.y));
    $("#back").disabled = index === 0;
    $("#forward").disabled = index === events.length - 1;
    if (ev.route) {
      const { r, path } = routes[ev.route];
      setView(routeView(r));
      route(r.id);
      if (playing && !reduced.matches) {
        const len = path.getTotalLength();
        animation = path.animate(
          [
            { strokeDasharray: len + "px", strokeDashoffset: len + "px" },
            { strokeDasharray: len + "px", strokeDashoffset: "0px" },
          ],
          { duration: 2100, easing: "ease-in-out" },
        );
      }
    } else if (ev.place) {
      setView(region(ev.place));
      place(ev.place);
    } else {
      setView("1");
      clear();
      describe("Historia familiar", ev.y, "<p>" + esc(ev.t) + "</p>", []);
      draw();
    }
    if (playing) queue();
  }
  function stop() {
    if (tour.hidden) return;
    pause();
    animation?.cancel();
    animation = null;
    tour.hidden = true;
    $("#play").hidden = false;
  }
  function play() {
    $("#play").hidden = true;
    tour.hidden = false;
    playing = true;
    frame(0);
    resume();
    box.parentElement.scrollIntoView({ block: "center", behavior: reduced.matches ? "instant" : "smooth" });
    $("#pause").focus({ preventScroll: true });
  }
  $("#play").onclick = play;
  $("#stop").onclick = () => {
    stop();
    setView("1");
    home();
  };
  $("#pause").onclick = () => {
    if (playing) pause();
    else {
      if (index === events.length - 1) frame(0);
      resume();
    }
  };
  $("#back").onclick = () => {
    pause();
    frame(index - 1);
  };
  $("#forward").onclick = () => {
    pause();
    frame(index + 1);
  };
  slider.oninput = () => {
    pause();
    frame(Number(slider.value));
  };
  return { refresh, locate, play, stop, pause };
}
