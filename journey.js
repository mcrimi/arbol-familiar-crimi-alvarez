// A guided reading of the connections returned by the tree. No extra
// relationships are inferred here. Each stop is keyed to its existing profile.
function createFamilyJourney({ getPeople, getPath, visit, exit, icon, esc, yearOf, reduced }) {
  const notes = {
    andrea: [
      "Lombardía, Italia",
      "La pista más antigua nos lleva a Lombardía, hacia 1650. Todavía buscamos un acta que confirme cuándo y dónde nació Andrea.",
    ],
    carlogiuseppe: [
      "Samarate, Italia",
      "Según un árbol de FamilySearch, Carlo Giuseppe murió tres semanas después del bautismo de su nieto Carlo Giovanni, en 1754.",
    ],
    giovanniangelo: [
      "Samarate, Italia",
      "Su padre se llamaba Carlo Giuseppe y su hijo, Carlo Giovanni. Un árbol de FamilySearch los vincula, aunque faltan las actas.",
    ],
    carlogiovanni: [
      "Samarate, Italia",
      "Según el árbol de FamilySearch, lo bautizaron el 16 de junio de 1754 en la parroquia de la Santísima Trinidad de Samarate.",
    ],
    tranquillo: [
      "Samarate, Italia",
      "En 2023, una familia uruguaya le contó al diario italiano VareseNews que sus raíces en Samarate se remontaban a Tranquillo.",
    ],
    giuseppelorenzo: [
      "De Samarate a Canelones",
      "Giuseppe Lorenzo cruzó el Atlántico con su familia. En 1876, su historia ya se escribía en Canelones, Uruguay.",
    ],
    noe: [
      "De Lombardía a Uruguay",
      "Noè se casó con Carolina Macchi en Samarate en 1867. En Uruguay, su nombre aparece con el acento al revés, «Noé».",
    ],
    angela: [
      "Sauce, Uruguay",
      "En 1888, Ángela se casó con Juan Torterolo en Sauce. Allí se encontraron dos familias llegadas de Lombardía y Liguria.",
    ],
    mariatort: [
      "De Uruguay a la Argentina",
      "Cruzó el Río de la Plata de adolescente con sus padres y hermanos. La primera parada fue una estancia llamada La Eloísa.",
    ],
    olindo: [
      "Buenos Aires, Argentina",
      "Olindo y sus hermanos Ovidio, Orfilia, Oribia y Olimpio compartían la inicial. En 1955, Olindo y Juan Carlos Battista fundaron Talleres Albat.",
    ],
    daniel: [
      "Buenos Aires, Argentina",
      "Daniel es arquitecto y papá de Sol. En su casa se reúne la familia para los asados cada vez que Mariano y Sol vuelven a Buenos Aires.",
    ],
    sol: [
      "De Buenos Aires a Montpellier",
      "Sol llevó los sabores del Río de la Plata al sur de Francia. En Azucre, su pastelería sin gluten, preparó alfajores y chipá.",
    ],
    lea: [
      "Montpellier, Francia",
      "En Montpellier nació Léa, hija de Mariano y Sol. En su apellido y en su historia se encuentran las dos ramas de la familia.",
    ],
  };
  const shell = document.getElementById("treewrap");
  const panel = document.createElement("aside");
  panel.className = "family-journey";
  panel.setAttribute("aria-label", "Recorrido familiar");
  panel.hidden = true;
  panel.innerHTML = `
    <header class="fj-header">
      <span>${icon("waypoints")} <b></b></span>
      <button type="button" class="fj-end" aria-label="Salir del viaje" title="Salir del viaje (Esc)">${icon("x")}</button>
    </header>
    <div class="fj-page" aria-live="polite" aria-atomic="true"></div>
    <div class="fj-controls">
      <div class="fj-track">
        <div class="fj-line"><i></i></div>
        <input type="range" step="1" min="0" value="0" aria-label="Elegir una persona del recorrido">
      </div>
      <div class="fj-bar">
        <span class="fj-count"></span>
        <button type="button" class="fj-prev" aria-label="Paso anterior" title="Paso anterior"> ${icon("chevron-left")}</button>
        <button type="button" class="fj-toggle"></button>
        <button type="button" class="fj-next" aria-label="Paso siguiente" title="Paso siguiente">${icon("chevron-right")}</button>
        <button type="button" class="fj-speed" aria-label="Cambiar la velocidad del viaje">1×</button>
      </div>
    </div>`;
  shell.append(panel);
  const find = (s) => panel.querySelector(s);
  const chapter = find(".fj-page");
  const slider = find("input");
  const line = find(".fj-line");
  const play = find(".fj-toggle");
  const speeds = [1, 1.5, 2, 0.75];
  let ids = [],
    index = 0,
    duration = 0,
    elapsed = 0,
    since = 0,
    timer,
    speed = 0,
    priorFocus;
  let running = false,
    done = false;
  const pad = (n) => String(n).padStart(2, "0");
  function progress() {
    const current = running ? elapsed + (performance.now() - since) * speeds[speed] : elapsed;
    return Math.min(1, current / duration);
  }
  function syncControls() {
    const [action, label] = done
      ? ["history", "Volver a empezar"]
      : running
        ? ["pause", "Pausar"]
        : ["play", "Continuar"];
    play.innerHTML = icon(action);
    play.setAttribute("aria-label", label);
    play.title = label;
    find(".fj-prev").disabled = index === 0;
    find(".fj-next").disabled = index === ids.length - 1;
    find(".fj-count").textContent = pad(index + 1) + " / " + pad(ids.length);
    const rate = find(".fj-speed");
    rate.textContent = String(speeds[speed]).replace(".", ",") + "×";
    rate.title = "Velocidad " + rate.textContent;
    rate.setAttribute("aria-label", "Cambiar la velocidad del viaje. Actual " + rate.textContent);
    // A segment represents the reading time of a single chapter.
    const fill = line.querySelector("i");
    fill.style.transition = "none";
    fill.style.transform = "scaleX(" + (index + progress()) / ids.length + ")";
    if (running && !reduced.matches) {
      fill.getBoundingClientRect();
      fill.style.transition = "transform " + (duration - elapsed) / speeds[speed] + "ms linear";
      fill.style.transform = "scaleX(" + (index + 1) / ids.length + ")";
    }
  }
  function pause() {
    if (!running) return;
    clearTimeout(timer);
    elapsed = duration * progress();
    running = false;
    syncControls();
  }
  function resume() {
    running = true;
    since = performance.now();
    syncControls();
    clearTimeout(timer);
    timer = setTimeout(
      () => {
        if (index < ids.length - 1) show(index + 1, true);
        else {
          running = false;
          elapsed = duration;
          done = true;
          syncControls();
        }
      },
      (duration - elapsed) / speeds[speed],
    );
  }
  function show(i, auto) {
    clearTimeout(timer);
    const backwards = i < index;
    index = i;
    running = done = false;
    elapsed = 0;
    const id = ids[i],
      p = getPeople()[id];
    const [place, note] = notes[id] || [
      p.bp || "",
      p.facts?.find((text) => text.length <= 150) || p.tag || "",
    ];
    const year = yearOf(p.born);
    const uncertain = id === "andrea" || /^(?:aprox|c\.)/i.test(p.born || "");
    const date = year ? (uncertain ? "c. " : "") + year : "";
    const status = { a: "Pista abierta", p: "Probable", c: "Confirmado" }[p.st] || "";
    const previous = getPeople()[ids[i - 1]];
    const possible =
      previous &&
      (previous.sibOf === id ||
        p.sibOf === previous.id ||
        previous.parAlt?.includes(id) ||
        p.parAlt?.includes(previous.id) ||
        (previous.parQ && previous.par?.includes(id)) ||
        (p.parQ && p.par?.includes(previous.id)));
    const evidence = possible ? "Vínculo por confirmar" : status;
    const heading = "Generación " + p.g;
    duration = Math.max(7200, 2200 + note.split(/\s+/).length * 295);
    slider.value = i;
    slider.setAttribute("aria-valuetext", p.n + ", " + heading);
    chapter.innerHTML = `
      <article class="fj-story">
        <div class="fj-caption">${heading} <span aria-hidden="true">·</span> ${evidence}</div>
        ${date ? '<div class="fj-date">' + esc(date) + "</div>" : ""}
        <h3>${esc(p.n)}</h3>
        ${place ? '<div class="fj-place">' + icon("map-pin") + esc(place) + "</div>" : ""}
        ${note ? "<p>" + esc(note) + "</p>" : ""}
      </article>`;
    chapter.scrollTop = 0;
    if (!reduced.matches) {
      chapter.querySelector("article").animate?.(
        [
          { opacity: 0, transform: "translateY(" + (backwards ? -12 : 12) + "px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 520, easing: "cubic-bezier(.16,.73,.28,1)" },
      );
    }
    visit(id, ids, i);
    if (auto) resume();
    else syncControls();
  }
  function toggle() {
    if (done) show(0, true);
    else if (running) pause();
    else resume();
  }
  function onKey(e) {
    if (panel.hidden || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      stop();
    } else if (
      panel.contains(e.target) &&
      e.target !== slider &&
      ["ArrowLeft", "ArrowRight"].includes(e.key)
    ) {
      e.preventDefault();
      const step = index + (e.key === "ArrowLeft" ? -1 : 1);
      if (step >= 0 && step < ids.length) show(step, running);
    }
  }
  function onVisibility() {
    if (document.hidden) pause();
  }
  function start(id = "andrea") {
    const path = getPath(id);
    if (!path?.length || !path.every((k) => getPeople()[k])) return;
    wheelDelta = 0;
    wheelTime = lastStep = -Infinity;
    if (panel.hidden) priorFocus = document.activeElement;
    ids = path.slice();
    const destination = getPeople()[ids.at(-1)].n;
    const title = "Camino a " + destination;
    find(".fj-header b").textContent = title;
    find(".fj-header b").title = title;
    panel.setAttribute("aria-label", title);
    slider.max = ids.length - 1;
    slider.disabled = ids.length <= 1;
    shell.classList.add("touring");
    panel.hidden = false;
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("visibilitychange", onVisibility);
    show(0, !reduced.matches);
    play.focus({ preventScroll: true });
  }
  function stop(restore = true) {
    if (panel.hidden) return;
    clearTimeout(timer);
    running = false;
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("visibilitychange", onVisibility);
    panel.hidden = true;
    shell.classList.remove("touring");
    exit(restore);
    if (restore && priorFocus?.isConnected) priorFocus.focus({ preventScroll: true });
    priorFocus = null;
  }
  find(".fj-end").onclick = () => stop();
  find(".fj-prev").onclick = () => show(index - 1, running);
  find(".fj-next").onclick = () => show(index + 1, running);
  play.onclick = toggle;
  find(".fj-speed").onclick = () => {
    const wasPlaying = running;
    pause();
    speed = (speed + 1) % speeds.length;
    if (wasPlaying) resume();
    else syncControls();
  };
  slider.oninput = () => show(Number(slider.value), false);
  chapter.addEventListener("scroll", () => {
    if (chapter.scrollTop > 4) pause();
  });
  // Treat trackpad momentum as one gesture, not a series of chapter changes.
  let wheelDelta = 0,
    wheelTime = -Infinity,
    lastStep = -Infinity;
  function jump(id) {
    const target = ids.indexOf(id);
    if (target !== -1 && target !== index) show(target, false);
  }
  function step(direction) {
    jump(ids[index + direction]);
  }
  function wheel(e) {
    const now = performance.now();
    const fresh = now - wheelTime > 145;
    wheelTime = now;
    if (fresh) wheelDelta = 0;
    if (now - lastStep < 430 || (!fresh && e.deltaMode === 0 && now - lastStep < 920)) return;
    wheelDelta += e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1);
    if (Math.abs(wheelDelta) < 42) return;
    lastStep = now;
    step(Math.sign(wheelDelta));
    wheelDelta = 0;
  }
  return {
    step,
    jump,
    wheel,
    start,
    stop,
    get active() {
      return !panel.hidden;
    },
  };
}
