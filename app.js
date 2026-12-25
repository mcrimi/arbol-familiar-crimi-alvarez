(function () {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)];
  const byId = {};
  PEOPLE.forEach((p) => {
    byId[p.id] = p;
    p.par = p.par || [];
    p.sp = p.sp || [];
    p.facts = p.facts || [];
    p.src = p.src || [];
  });
  const kids = {};
  PEOPLE.forEach((p) =>
    p.par.concat(p.parAlt || []).forEach((q) => {
      (kids[q] = kids[q] || []).push(p.id);
    }),
  );
  const spouses = (id) => {
    const s = new Set(byId[id].sp);
    PEOPLE.forEach((p) => {
      if (p.sp.includes(id)) s.add(p.id);
    });
    return [...s].filter((x) => byId[x]);
  };
  const siblings = (id) => {
    const p = byId[id];
    if (!p.par.length) return [];
    return PEOPLE.filter((o) => o.id !== id && o.par.some((x) => p.par.includes(x))).map((o) => o.id);
  };
  const docById = {};
  DOCS.forEach((d) => (docById[d.id] = d));
  const esc = (s) =>
    String(s == null ? "" : s).replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );
  const norm = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const GEN_NAMES = {
    1: "Léa, Elo y primos",
    2: "Padres",
    3: "Abuelos",
    4: "Bisabuelos",
    5: "Tatarabuelos",
    6: "Trastatarabuelos",
  };
  const genName = (g) => GEN_NAMES[g] || g - 2 + ".º abuelos";
  const years = (p) => {
    const b = p.born ? p.born : "",
      d = p.died ? p.died : "";
    if (b && d) return "✶ " + b + " · ✝ " + d;
    if (b) return "✶ " + b;
    if (d) return "✝ " + d;
    return "";
  };
  const chip = (id) => {
    const p = byId[id];
    if (!p) return "";
    return (
      '<button class="chip" data-person="' +
      id +
      '"><span class="dot" style="background:' +
      BRANCHES[p.b].c +
      '"></span>' +
      esc(p.n) +
      "</button>"
    );
  };
  const icon = (name) =>
    '<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#' + name + '"/></svg>';
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const atlas = createAtlas({ $, $$, esc, chip, icon, reduced });
  const menu = $("#menu"),
    finder = $("#finder");
  function setMenu(open) {
    menu.setAttribute("aria-expanded", open);
    menu.innerHTML = icon(open ? "x" : "menu");
    $("#tabs").classList.toggle("open", open);
  }
  menu.onclick = () => setMenu(!$("#tabs").classList.contains("open"));
  document.addEventListener("click", (e) => {
    if (menu.getAttribute("aria-expanded") === "true" && !e.target.closest("#menu")) setMenu(false);
  });
  function showTab(id) {
    journey.stop(false);
    setMenu(false);
    if (id !== "mapa") atlas.stop();
    $$("#tabs a").forEach((a) => {
      if (a.hash === "#" + id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    $$(".tab").forEach((section) => section.classList.toggle("on", section.id === id));
    if (id === "mapa") atlas.refresh();
    hideHits();
    setFilters(false);
    if (id === "arbol") initView();
    else setWide(false);
    document.title =
      (id === "inicio" ? "El árbol de los primos" : $("#" + id + " h2").textContent + " · El árbol de los primos");
    window.scrollTo(0, 0);
  }
  function go(id) {
    if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    showTab(id);
  }
  $$(".mast a, .actions a").forEach(
    (a) =>
      (a.onclick = (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        go(a.hash.slice(1));
        if (a.closest(".actions")) $('[data-view="tree"]').click();
        $("#main").focus({ preventScroll: true });
      }),
  );
  $(".skip").onclick = (e) => {
    e.preventDefault();
    $("#main").focus();
  };
  $("#journey").onclick = () => {
    go("mapa");
    atlas.play();
  };

  // Portada
  const stats = [
    ["users-round", PEOPLE.length, "Personas", "arbol"],
    ["network", Math.max(...PEOPLE.map((p) => p.g)), "Generaciones", "arbol"],
    ["earth", new Set(Object.values(PLACES).map((p) => p.p)).size, "Países", "mapa"],
    ["git-fork", Object.keys(BRANCHES).length - 1, "Ramas", "arbol"],
    ["scroll-text", DOCS.filter((d) => d.u).length, "Documentos", "archivo"],
  ];
  $("#stats").innerHTML = stats
    .map(
      ([i, n, label, tab]) =>
        '<button class="stat" data-to="' +
        tab +
        '">' +
        icon(i) +
        "<span><b>" +
        n +
        "</b>" +
        label +
        "</span></button>",
    )
    .join("");
  $("#stats").onclick = (e) => {
    const b = e.target.closest("[data-to]");
    if (!b) return;
    go(b.dataset.to);
    if (b.dataset.to === "arbol") {
      $('[data-view="' + (b === b.parentNode.firstChild ? "list" : "tree") + '"]').click();
      if (b === b.parentNode.children[3]) setTimeout(() => setFilters(true), 0);
    }
  };
  const stories = [
    [
      "manuel",
      "León, España",
      "Un polizón rumbo a la Argentina",
      "Manuel Álvarez se escondió en un barco cuando era adolescente. Años después abrió el almacén La Paz en El Triunfo.",
    ],
    [
      "antonio",
      "Centuripe, Sicilia",
      "Una boda a distancia",
      "En 1918, mientras Antonino Crimi estaba en el frente, otra persona ocupó su lugar en la boda con Francesca Lo Presti.",
    ],
    [
      "juan",
      "Altare, Liguria",
      "De Altare a los campos de Sauce",
      "El acta de 1867 dice Giovanni Giuseppe. Al otro lado del Atlántico, en Uruguay, lo conocieron como Juan.",
    ],
    [
      "noe",
      "Samarate, Lombardía",
      "Los Scampini cruzan el océano",
      "Noè Scampini y Carolina Macchi se casaron en 1867 cerca de Milán. Poco después partieron rumbo a Canelones.",
    ],
    [
      "olindo",
      "Buenos Aires, Argentina",
      "El taller de Olindo",
      "En 1955, Olindo Alvarez y Juan Carlos Battista abrieron un taller de repuestos para la industria textil.",
    ],
    [
      "sol",
      "Montpellier, Francia",
      "Alfajores en Montpellier",
      "Sol llevó algo del Río de la Plata al sur de Francia. En su pastelería sin gluten hizo alfajores y chipá.",
    ],
  ];
  const shelf = $("#stories");
  shelf.innerHTML = stories
    .map(
      ([id, place, title, desc], i) =>
        '<button class="story" data-person="' +
        id +
        '"><span class="illustration" style="--x:' +
        (i % 2) * 100 +
        "%;--y:" +
        Math.floor(i / 2) * 50 +
        '%"></span><span class="place">' +
        icon("map-pin") +
        esc(place) +
        '</span><span class="storytitle">' +
        esc(title) +
        icon("arrow-up-right") +
        "</span><span>" +
        esc(desc) +
        "</span></button>",
    )
    .join("");
  function step(dir) {
    const stride = shelf.children[1].offsetLeft - shelf.children[0].offsetLeft;
    const max = shelf.scrollWidth - shelf.clientWidth;
    const left =
      dir > 0 && shelf.scrollLeft >= max - 2
        ? 0
        : dir < 0 && shelf.scrollLeft < 2
          ? max
          : shelf.scrollLeft + dir * stride;
    shelf.scrollTo({ left, behavior: reduced.matches ? "instant" : "smooth" });
  }
  $("#next").onclick = () => step(1);
  $("#prev").onclick = () => step(-1);
  const trivia = PEOPLE.flatMap((p) => p.facts.filter((f) => f.length < 170).map((f) => [p, f]));
  let ti = Math.floor(Math.random() * trivia.length);
  function nextTrivia() {
    if (!trivia.length) return;
    const [p, f] = trivia[ti++ % trivia.length];
    $("#didyou").innerHTML = '<button data-person="' + p.id + '">' + esc(p.n) + "</button> · " + esc(f);
  }
  $("#more").onclick = nextTrivia;
  nextTrivia();

  // Índice de personas, lugares y documentos
  const registry = [
    ...PEOPLE.map((p) => [
      "person",
      p.id,
      p.n,
      "Generación " + p.g,
      [p.bp, p.born, p.dp, p.died, p.tag].join(" "),
      "user-round",
    ]),
    ...Object.entries(PLACES).map(([id, p]) => ["goplace", id, p.n, p.p, "", "map-pin"]),
    ...DOCS.map((d) => ["doc", d.id, d.t, d.date, d.arch, "file-text"]),
  ];
  const lookup = $("#lookup");
  function find() {
    const query = norm(lookup.value.trim());
    const hits = query
      ? registry
          .filter(([, id, n, desc, extra]) => norm([n, desc, extra].join(" ")).includes(query))
          .sort((a, b) => Number(norm(b[2]).includes(query)) - Number(norm(a[2]).includes(query)))
      : registry.filter(([, id]) => ["manuel", "antonio", "centuripe", "bsas", "antenati1867"].includes(id));
    $("#results").innerHTML =
      '<div class="result-count" role="status">' +
      (query ? (hits.length === 1 ? "1 resultado" : hits.length + " resultados") : "Para empezar") +
      "</div>" +
      (hits.length
        ? hits
            .map(
              ([attr, id, n, desc, , i]) =>
                "<button data-" +
                attr +
                '="' +
                id +
                '">' +
                icon(i) +
                "<span>" +
                esc(n) +
                "<small>" +
                esc(desc) +
                "</small></span>" +
                icon("chevron-right") +
                "</button>",
            )
            .join("")
        : "<p>Probá con otro apellido, lugar o año.</p>");
    $("#results").scrollTop = 0;
  }
  $("#find").onclick = () => {
    journey.stop(false);
    atlas.pause();
    setMenu(false);
    lookup.value = "";
    find();
    finder.showModal();
    lookup.focus();
  };
  lookup.oninput = find;
  lookup.onkeydown = (e) => {
    if (e.key === "Enter") $("#results button")?.click();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      $("#results button")?.focus();
    }
  };
  $("#results").onclick = (e) => {
    if (e.target.closest("button")) finder.close();
  };
  $("#cancel").onclick = () => finder.close();
  finder.onclick = (e) => {
    if (e.target === finder) finder.close();
  };
  function setFilters(on) {
    $("#filters").hidden = !on;
    $("#filter").setAttribute("aria-expanded", on);
  }
  $("#filter").onclick = () => setFilters($("#filters").hidden);
  /* ---------- Árbol: lista + lienzo navegable ---------- */
  let fBranch = "all",
    fStatus = "all",
    q = "",
    focus = null,
    view = "tree";
  $("#bfilters").innerHTML =
    '<button class="fchip on" data-b="all" style="--c:#12233b">Todas</button>' +
    Object.entries(BRANCHES)
      .filter(([k]) => k !== "nucleo")
      .map(
        ([k, b]) =>
          '<button class="fchip" data-b="' + k + '" style="--c:' + b.c + '">' + esc(b.n) + "</button>",
      )
      .join("");
  $("#sfilters").innerHTML =
    '<button class="fchip on" data-s="all" style="--c:#6b5a45">Toda la evidencia</button>' +
    Object.entries(STATUS)
      .map(
        ([k, s]) =>
          '<button class="fchip" data-s="' +
          k +
          '" style="--c:' +
          (k === "c" ? "#2f6b3a" : k === "p" ? "#9c7424" : "#6b5a45") +
          '">' +
          s.n +
          "</button>",
      )
      .join("");
  $("#bfilters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-b]");
    if (!b) return;
    if (view === "tree") save();
    fBranch = b.dataset.b;
    filterTree();
  });
  $("#sfilters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-s]");
    if (!b) return;
    if (view === "tree") save();
    fStatus = b.dataset.s;
    filterTree();
  });
  const hay = (p) =>
    norm([p.n, p.born, p.died, p.bp, p.dp, p.m, p.tag, p.bio, p.facts.join(" "), BRANCHES[p.b].n].join(" "));
  function matches(p) {
    const value = hay(p);
    return q.split(/\s+/).every((word) => value.includes(word));
  }
  function rank(p) {
    const name = norm(p.n);
    return name === q
      ? 5
      : name.startsWith(q)
        ? 4
        : name.includes(q)
          ? 3
          : q.split(/\s+/).every((word) => name.includes(word))
            ? 2
            : 0;
  }
  const passF = (p) => (fBranch === "all" || p.b === fBranch) && (fStatus === "all" || p.st === fStatus);
  function lineage(id) {
    const s = new Set([id]);
    const up = (x) => {
      const p = byId[x];
      p.par.concat(p.parAlt || []).forEach((y) => {
        if (byId[y] && !s.has(y)) {
          s.add(y);
          up(y);
        }
      });
    };
    const down = (x) =>
      (kids[x] || []).forEach((y) => {
        if (!s.has(y)) {
          s.add(y);
          down(y);
        }
      });
    up(id);
    down(id);
    return s;
  }
  function renderList() {
    const lin = route ? new Set(route) : focus ? lineage(focus) : null;
    let html = "";
    for (let g = 1; g <= 13; g++) {
      const ps = PEOPLE.filter((p) => p.g === g && passF(p) && (!q || matches(p)));
      if (!ps.length) continue;
      html +=
        '<div class="gen"><div class="genlab"><small>Generación</small><b>' +
        g +
        "</b><small>" +
        genName(g) +
        '</small></div><div class="cards">' +
        ps
          .map(
            (p) =>
              '<button class="card st-' +
              p.st +
              (lin ? (lin.has(p.id) ? " hl" : " dim") : "") +
              '" data-person="' +
              p.id +
              '" style="--c:' +
              BRANCHES[p.b].c +
              '"><span class="badge ' +
              p.st +
              '">' +
              STATUS[p.st].n +
              '</span><div class="nm">' +
              esc(p.n) +
              '</div><div class="yr">' +
              esc(years(p)) +
              '</div><div class="tg">' +
              esc(p.tag || "") +
              "</div></button>",
          )
          .join("") +
        "</div></div>";
    }
    $("#tree").innerHTML =
      html ||
      '<p class="empty">No encontramos a nadie con ese criterio. Probá con otro nombre, lugar o año.</p>';
  }
  function renderFocusBar() {
    const lin = route ? new Set(route) : focus ? lineage(focus) : null;
    $("#focusbar").style.display = focus ? "flex" : "none";
    if (focus)
      $("#focustxt").textContent = "Línea directa de " + byId[focus].n + " (" + lin.size + " personas)";
  }
  function renderAll() {
    syncFilters();
    if (view === "list") renderList();
    else {
      paintTree();
      renderExplorer();
    }
  }
  $("#unfocus").addEventListener("click", () => {
    if (view === "tree") save();
    focus = null;
    renderAll();
  });
  $$("[data-view]").forEach((b) =>
    b.addEventListener("click", () => {
      if (view !== b.dataset.view) clearSearch();
      view = b.dataset.view;
      if (view === "list") setWide(false);
      $("#wide").hidden = view === "list";
      $$("[data-view]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      $$("[data-view]").forEach((x) => x.classList.toggle("on", x === b));
      $("#treewrap").hidden = view !== "tree";
      $("#tree").hidden = view !== "list";
      if (view === "tree") {
        layoutTree();
        if (!viewInit) initView();
        if (pendingFilter) {
          pendingFilter = false;
          filterTree();
        }
        window.scrollTo(0, 0);
      }
      renderAll();
    }),
  );

  /* --- estructura familiar --- */
  const parentsAll = (id) => {
    const p = byId[id];
    return (p.parAlt || []).concat(p.par).filter((x) => byId[x]);
  };
  const hasParents = (id) => parentsAll(id).length > 0;
  const sibOfMap = {};
  PEOPLE.forEach((p) => {
    if (p.sibOf) (sibOfMap[p.sibOf] = sibOfMap[p.sibOf] || []).push(p.id);
  });
  const kidsOfSet = (ids) =>
    PEOPLE.filter((p) => parentsAll(p.id).some((x) => ids.includes(x))).map((p) => p.id);
  const isSp = (a, b) => byId[a].sp.includes(b) || byId[b].sp.includes(a);
  const NW = 200,
    NH = 102,
    CG = 48,
    ROWH = 180,
    PADX = 50,
    PADY = 70;
  function build(E, expanded = true) {
    const blocks = [],
      where = {},
      via = {};
    const mk = (members, g, lo, hi, kind, vv) => {
      const b = { i: blocks.length, members, g, lo, hi, key: (lo + hi) / 2, kind };
      blocks.push(b);
      members.forEach((m) => {
        where[m] = b;
        via[m] = vv;
      });
      return b;
    };
    const withSp = (id, side) => {
      const sp = spouses(id).filter((x) => !where[x] && x !== id);
      return side === "L" ? sp.concat([id]) : [id].concat(sp);
    };
    function addDesc(b, lo, hi, vv) {
      const ks = kidsOfSet(b.members).filter((k) => !where[k]);
      if (!ks.length) return;
      const st = (hi - lo) / ks.length;
      ks.forEach((k, i) => {
        const kb = mk(withSp(k, "R"), byId[k].g, lo + i * st, lo + (i + 1) * st, "desc", vv);
        addDesc(kb, kb.lo, kb.hi, vv);
      });
    }
    function expandUp(b) {
      const k = b.members.length;
      b.members.forEach((m, idx) => {
        const li = b.lo + ((b.hi - b.lo) * idx) / k,
          hi = b.lo + ((b.hi - b.lo) * (idx + 1)) / k,
          mid = (li + hi) / 2,
          left = idx < k / 2;
        const outer = left ? [li, mid] : [mid, hi],
          inner = left ? [mid, hi] : [li, mid];
        const show = E.has(m) && hasParents(m);
        const par = parentsAll(m);
        const sibs = [];
        if (show && expanded)
          PEOPLE.forEach((p) => {
            if (p.id !== m && !where[p.id] && parentsAll(p.id).some((x) => par.includes(x)))
              sibs.push([p.id, m]);
          });
        if (expanded)
          (sibOfMap[m] || []).forEach((x) => {
            if (!where[x] && !sibs.some(([id]) => id === x)) sibs.push([x, via[m]]);
          });
        if (sibs.length) {
          const st = (inner[1] - inner[0]) / sibs.length;
          sibs.forEach(([s, vv], i) => {
            const sb = mk(
              withSp(s, left ? "L" : "R"),
              byId[s].g,
              inner[0] + i * st,
              inner[0] + (i + 1) * st,
              "col",
              vv,
            );
            if (byId[s].sibOf) sb.sibOf = m;
            addDesc(sb, sb.lo, sb.hi, vv);
            // antepasados de hermanos y de sus parejas (p. ej. la familia de Tamara)
            expandUp(sb);
          });
        }
        if (show) {
          const pp = par.filter((x) => !where[x]);
          if (pp.length) {
            let mem = [];
            pp.forEach((x, j) => {
              const ex = expanded ? spouses(x).filter((y) => !where[y] && !pp.includes(y)) : [];
              mem = j === 0 ? mem.concat(ex, [x]) : mem.concat([x], ex);
            });
            const pb = mk(mem, byId[pp[0]].g, outer[0], outer[1], "anc", m);
            expandUp(pb);
          }
        }
      });
    }
    const root = mk(["mariano", "sol"], 2, 0, 1, "root", null);
    addDesc(root, 0.49, 0.51, null);
    expandUp(root);
    return { blocks, where, via };
  }
  const FULL = build(new Set(PEOPLE.map((p) => p.id)));
  const chainOf = (id) => {
    const c = [];
    let v = FULL.via[id];
    while (v) {
      c.push(v);
      v = FULL.via[v];
    }
    return c;
  };
  const DIRECT = new Set(Object.keys(build(new Set(PEOPLE.map((p) => p.id)), false).where));
  const CORE = () => new Set(matchMedia("(max-width: 620px)").matches ? [] : ["mariano", "sol"]);
  // Vista inicial: familia ampliada (hermanos y sus familias), con Mariano y Sol desplegados.
  let extended = true,
    EXP = new Set(["mariano", "sol"]),
    LAY = null;
  const offOf = (b, i) => -b.w / 2 + NW / 2 + i * (NW + CG);
  function layoutTree() {
    const L = build(EXP, extended);
    const { blocks, where } = L;
    const rows = {};
    blocks.forEach((b) => {
      b.w = b.members.length * NW + (b.members.length - 1) * CG;
      b.x = b.key * 4000;
      (rows[b.g] = rows[b.g] || []).push(b);
    });
    const gens = Object.keys(rows)
      .map(Number)
      .sort((a, b) => a - b);
    gens.forEach((g) => rows[g].sort((a, b) => a.key - b.key));
    const px = (id) => {
      const b = where[id];
      return b.x + offOf(b, b.members.indexOf(id));
    };
    const pMid = (ids) => {
      const v = ids.filter((x) => where[x]);
      if (!v.length) return null;
      return v.reduce((s, x) => s + px(x), 0) / v.length;
    };
    const famMid = (k) => {
      const p = byId[k];
      const alt = (p.parAlt || []).filter((x) => where[x]),
        pr = p.par.filter((x) => where[x]);
      if (alt.length && pr.length) return (pMid(alt) + pMid(pr)) / 2;
      return pMid(alt.concat(pr));
    };
    const kidsVis = (b) => kidsOfSet(b.members).filter((k) => where[k]);
    const gapOf = (a, b) => {
      const pa = a.members.map((m) => parentsAll(m).join()).join("|"),
        pb = b.members.map((m) => parentsAll(m).join()).join("|");
      return (a.kind === "col" || b.kind === "col") &&
        pa.split("|").some((x) => x && pb.split("|").includes(x))
        ? 34
        : 64;
    };
    function iso(row) {
      const n = row.length,
        o = [0];
      for (let i = 1; i < n; i++) o[i] = o[i - 1] + (row[i - 1].w + row[i].w) / 2 + gapOf(row[i - 1], row[i]);
      const st = [];
      row.forEach((b, i) => {
        st.push({ v: b.t - o[i], w: 1, n: 1 });
        while (st.length > 1 && st[st.length - 2].v > st[st.length - 1].v) {
          const a = st.pop(),
            c = st.pop();
          st.push({ v: (c.v * c.w + a.v * a.w) / (c.w + a.w), w: c.w + a.w, n: c.n + a.n });
        }
      });
      let i = 0;
      st.forEach((s) => {
        for (let j = 0; j < s.n; j++, i++) row[i].x = s.v + o[i];
      });
    }
    // Give collateral siblings their own slot. Stacking them all one slot
    // from the same person forces entire branches apart on every iteration.
    for (const row of Object.values(rows)) {
      const span = row.reduce((s, b, i) => s + b.w + (i ? gapOf(row[i - 1], b) : 0), 0);
      let x = 2000 - span / 2;
      for (const [i, b] of row.entries()) {
        if (i) x += gapOf(row[i - 1], b);
        b.base = x + b.w / 2;
        x += b.w;
      }
    }
    const target = (b) => {
      const ts = [];
      b.members.forEach((m, i) => {
        if (parentsAll(m).some((x) => where[x])) {
          const fm = famMid(m);
          if (fm != null) ts.push(fm - offOf(b, i));
        }
      });
      const kv = kidsVis(b);
      if (kv.length) {
        const kx = kv.reduce((s, k) => s + px(k), 0) / kv.length;
        const pi = b.members.filter((m) => kv.some((k) => parentsAll(k).includes(m)));
        const mo = pi.reduce((s, m) => s + offOf(b, b.members.indexOf(m)), 0) / pi.length;
        ts.push(kx - mo);
        ts.push(kx - mo);
      }
      if (b.sibOf && where[b.sibOf]) {
        const relative = where[b.sibOf];
        ts.push(relative.x + b.base - relative.base);
      }
      if (blocks.length > 8) {
        const weight = 0.85;
        return (ts.reduce((a, c) => a + c, 0) + weight * b.base) / (ts.length + weight);
      }
      return ts.length ? ts.reduce((a, c) => a + c, 0) / ts.length : b.x;
    };
    for (let it = 0; it < 60; it++) {
      const ord = it % 2 ? gens.slice().reverse() : gens;
      ord.forEach((g) => {
        rows[g].forEach((b) => (b.t = target(b)));
        iso(rows[g]);
      });
    }
    let minX = 1e9,
      maxX = -1e9;
    blocks.forEach((b) => {
      minX = Math.min(minX, b.x - b.w / 2);
      maxX = Math.max(maxX, b.x + b.w / 2);
    });
    const maxG = gens[gens.length - 1],
      pos = {};
    blocks.forEach((b) =>
      b.members.forEach((m, i) => {
        pos[m] = { x: b.x + offOf(b, i) - NW / 2 - minX + PADX, y: (maxG - b.g) * ROWH + PADY, b };
      }),
    );
    LAY = {
      blocks,
      where,
      pos,
      gens,
      maxG,
      w: maxX - minX + PADX * 2,
      h: (maxG - 1) * ROWH + NH + PADY * 2,
      famMid: (k) => famMid(k) - minX + PADX,
    };
  }
  /* --- pintar --- */
  const tv = $("#tv"),
    tc = $("#tc"),
    tl = $("#tl"),
    nodeEls = {};
  const motion = createBranchMotion({ tv, tc, tl, reduced });
  const camera = createTreeCamera({ tv, tc, horizon: $("#horizon"), reduced });
  const yearOf = (date) => (date ? String(date).match(/\d{4}/)?.[0] || "" : "");
  function nodeHTML(p) {
    const birth = yearOf(p.born),
      death = yearOf(p.died);
    const label = birth
      ? (/^c\.|aprox/i.test(p.born) ? "c. " : "") + birth + (death ? " – " + death : "")
      : death
        ? "† " + death
        : "";
    const canExpand =
      hasParents(p.id) &&
      (["root", "anc"].includes(LAY.pos[p.id].b.kind) ||
        !parentsAll(p.id).some((x) => LAY.pos[x]));
    const open = EXP.has(p.id);
    const action = (open ? "Ocultar antepasados de " : "Mostrar antepasados de ") + esc(p.n);
    const toggle = canExpand
      ? '<button class="tgl" aria-expanded="' +
        open +
        '" aria-label="' +
        action +
        '" title="' +
        action +
        '" data-tx="' +
        p.id +
        '">' +
        icon(open ? "minus" : "plus") +
        "</button>"
      : "";
    return (
      '<button class="person-node" title="' +
      esc(p.n) +
      '" aria-pressed="' +
      (p.id === selected) +
      '">' +
      '<span class="tn-n">' +
      esc(p.n) +
      '</span><span class="tn-y">' +
      (label ? esc(label) + "<i></i>" : "") +
      '<span class="status ' +
      p.st +
      '">' +
      STATUS[p.st].n +
      "</span></span></button>" +
      toggle
    );
  }
  function paintTree() {
    motion.before();
    if (!LAY) layoutTree();
    const lin = route ? new Set(route) : focus ? lineage(focus) : null;
    tc.style.width = LAY.w + "px";
    tc.style.height = LAY.h + "px";
    tl.setAttribute("width", LAY.w);
    tl.setAttribute("height", LAY.h);
    const seen = new Set();
    Object.entries(LAY.pos).forEach(([id, pp]) => {
      const p = byId[id];
      seen.add(id);
      let el = nodeEls[id];
      if (!el) {
        el = document.createElement("div");
        el.className = "tnode";
        el.dataset.tn = id;
        const v = FULL.via[id] && nodeEls[FULL.via[id]];
        el.style.left = v ? v.style.left : pp.x + "px";
        el.style.top = v ? v.style.top : pp.y + "px";
        el.style.opacity = 0;
        tc.appendChild(el);
        nodeEls[id] = el;
      }
      el.innerHTML = nodeHTML(p);
      if (journey.active) {
        const button = el.querySelector(".person-node");
        if (id === selected) {
          button.insertAdjacentHTML(
            "beforeend",
            '<span class="explore-stop">Explorar rama ' + icon("arrow-up-right") + "</span>",
          );
        } else {
          button.tabIndex = -1;
          button.title = "Viajar a " + p.n;
        }
      }
      el.style.setProperty("--c", BRANCHES[p.b].c);
      el.className =
        "tnode st-" +
        p.st +
        (!passF(p) ? " dim" : "") +
        (lin ? (lin.has(id) ? " hl" : " dim") : "") +
        (id === selected ? " current" : "");
      el.style.left = pp.x + "px";
      el.style.top = pp.y + "px";
      el.style.opacity = "";
    });
    Object.keys(nodeEls).forEach((id) => {
      if (!seen.has(id)) {
        const el = nodeEls[id];
        delete nodeEls[id];
        el.remove();
      }
    });
    drawLinks(lin);
    motion.after({ selected, route, journey: journey.active, positions: LAY.pos, parents: parentsAll });
    drawMini();
  }
  function drawLinks(lin) {
    if (journey.active) {
      tl.innerHTML = travelLinks();
      return;
    }
    const P = LAY.pos,
      NSs = "http://www.w3.org/2000/svg";
    let h = "";
    const cx = (id) => P[id].x + NW / 2,
      cy = (id) => P[id].y + NH / 2;
    // pareja
    LAY.blocks.forEach((b) => {
      for (let i = 0; i < b.members.length - 1; i++) {
        const a = b.members[i],
          c = b.members[i + 1];
        const x1 = P[a].x + NW,
          x2 = P[c].x,
          y = cy(a),
          mx = (x1 + x2) / 2;
        if (isSp(a, c)) {
          const pa = byId[a],
            pc = byId[c];
          const m = (pa.sp.includes(c) && pa.m) || (pc.sp.includes(a) && pc.m) || "";
          const yr = (String(m).match(/\d{4}/) || [""])[0];
          const second = a === "azucena" || c === "azucena";
          h +=
            `<path data-pair="${a} ${c}" class="lk sp` +
            (second ? " dash" : "") +
            '" d="M' +
            x1 +
            " " +
            y +
            "H" +
            x2 +
            '"/>';
          h +=
            '<g class="ring"><circle cx="' +
            mx +
            '" cy="' +
            y +
            '" r="' +
            (yr ? 17 : 9) +
            '"/>' +
            (yr ? '<text x="' + mx + '" y="' + (y + 4) + '">' + yr + "</text>" : "") +
            "</g>";
          if (second) h += '<text class="lbl" x="' + mx + '" y="' + (y - 24) + '">2.º matrimonio</text>';
        } else {
          const alt = byId[a].id && PEOPLE.some((p) => (p.parAlt || []).includes(a));
          if (alt) {
            h +=
              `<path data-pair="${a} ${c}" class="lk sp dash" d="M` +
              x1 +
              " " +
              y +
              "H" +
              x2 +
              '"/><g class="ring q"><circle cx="' +
              mx +
              '" cy="' +
              y +
              '" r="13"/><text x="' +
              mx +
              '" y="' +
              (y + 5) +
              '">' +
              (PEOPLE.some((p) => (p.parAlt || []).includes(c)) ? "o" : "?") +
              "</text></g>";
          }
        }
      }
    });
    // padres → hijos
    const fams = {};
    Object.keys(P).forEach((k) => {
      const ps = parentsAll(k).filter((x) => P[x]);
      if (ps.length)
        (fams[ps.slice().sort().join()] = fams[ps.slice().sort().join()] || { ps, kids: [] }).kids.push(k);
    });
    Object.values(fams).forEach((f) => {
      const k0 = f.kids[0];
      const mxp = LAY.famMid(k0);
      const pyTop = P[f.ps[0]].y;
      const single = f.ps.length === 1;
      const y0 = single ? pyTop + NH : pyTop + NH / 2;
      const ky = P[k0].y,
        barY = ky - 40;
      const xs = f.kids.map(cx).concat([mxp]);
      const dash = f.kids.some((k) => (byId[k].parAlt || []).length || byId[k].parQ);
      const hl = lin && f.kids.some((k) => lin.has(k)) && f.ps.some((x) => lin.has(x));
      let d =
        "M" +
        mxp +
        " " +
        (single ? y0 : y0 + (f.ps.length > 1 ? 0 : 0)) +
        "V" +
        barY +
        "M" +
        Math.min(...xs) +
        " " +
        barY +
        "H" +
        Math.max(...xs);
      f.kids.forEach((k) => {
        d += "M" + cx(k) + " " + barY + "V" + P[k].y;
      });
      h +=
        `<path data-parents="${f.ps.join(" ")}" data-children="${f.kids.join(" ")}" data-mid="${mxp}" data-bar="${barY}" class="lk pc` +
        (dash ? " dash" : "") +
        (hl ? " hl" : "") +
        '" d="' +
        d +
        '"/>';
    });
    // hermanos probables (sibOf)
    Object.keys(P).forEach((k) => {
      const s = byId[k].sibOf;
      if (s && P[s]) {
        const x1 = cx(k),
          x2 = cx(s),
          y = P[k].y;
        h +=
          `<path data-pair="${k} ${s}" class="lk sib dash" d="M` +
          x1 +
          " " +
          y +
          "C" +
          x1 +
          " " +
          (y - 46) +
          " " +
          x2 +
          " " +
          (y - 46) +
          " " +
          x2 +
          " " +
          y +
          '"/><text class="lbl" x="' +
          (x1 + x2) / 2 +
          '" y="' +
          (y - 40) +
          '">¿hermanos?</text>';
      }
    });
    tl.innerHTML = h;
    tl.querySelectorAll(".ring").forEach((r) => tl.append(r));
    tl.classList.add("show");
  }
  /* --- pan / zoom --- */
  // Tree navigation state. A history entry includes the frame as well as expanded branches.
  const shell = $("#treewrap"),
    explorer = $("#explorer"),
    qres = $("#qres"),
    input = $("#q");
  const mobile = () => matchMedia("(max-width: 1040px)").matches;
  const allIds = PEOPLE.map((p) => p.id);
  const previous = [],
    next = [];
  let pendingFilter = false,
    selected = null,
    gen = null,
    route = null,
    viewInit = false,
    framed = true,
    overview = false;
  const zoomLabel = $('[data-tc="actual"]');
  function snapshot() {
    return {
      sheet: shell.classList.contains("sheet"),
      selected,
      gen,
      focus,
      extended,
      framed,
      overview,
      route,
      fBranch,
      fStatus,
      exp: [...EXP],
      x: (tv.clientWidth / 2 - T.x) / T.s,
      y: (tv.clientHeight / 2 - T.y) / T.s,
      s: T.s,
    };
  }
  function syncHistory() {
    $('[data-tc="back"]').disabled = !previous.length;
    $('[data-tc="forward"]').disabled = !next.length;
  }
  function save() {
    previous.push(snapshot());
    if (previous.length > 75) previous.shift();
    next.length = 0;
    syncHistory();
  }
  function restore(stack, other) {
    if (!stack.length) return;
    other.push(snapshot());
    const item = stack.pop();
    ({ selected, gen, focus, extended, framed, overview, route, fBranch, fStatus } = item);
    EXP = new Set(item.exp);
    clearSearch();
    syncFilters();
    shell.classList.remove("sheet");
    rebuild();
    shell.classList.toggle("sheet", item.sheet);
    if (framed) fit(true);
    else {
      T = { x: tv.clientWidth / 2 - item.x * item.s, y: tv.clientHeight / 2 - item.y * item.s, s: item.s };
      applyT(true);
    }
    syncHistory();
  }
  function syncFilters() {
    $$(".fchip").forEach((b) => {
      const on = b.dataset.b === fBranch || b.dataset.s === fStatus;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on);
    });
    $("#filterCount").textContent = Number(fBranch !== "all") + Number(fStatus !== "all") || "";
    renderFocusBar();
  }
  function filterTree() {
    syncFilters();
    if (view === "list") {
      pendingFilter = true;
      renderList();
      return;
    }
    clearSearch();
    selected = gen = route = null;
    focus = null;
    const active = fBranch !== "all" || fStatus !== "all";
    extended = active;
    EXP = active ? new Set(allIds) : CORE();
    rebuild();
    const first = PEOPLE.find((p) => passF(p));
    if (active && first) centerOn(first.id, 1, true);
    else fit(true);
    if (mobile()) shell.classList.toggle("sheet", active);
  }
  $("#clearFilter").onclick = () => {
    if (view === "tree") save();
    fStatus = fBranch = "all";
    filterTree();
  };
  $("#closeFilter").onclick = () => setFilters(false);
  function rebuild() {
    layoutTree();
    syncFilters();
    paintTree();
    renderExplorer();
    $("#familyMode").setAttribute("aria-pressed", extended);
  }
  function resetTree() {
    clearSearch();
    setFilters(false);
    fBranch = fStatus = "all";
    focus = selected = gen = route = null;
    extended = false;
    EXP = CORE();
    shell.classList.remove("sheet");
    rebuild();
    fit(true);
  }
  const generationCount = Math.max(...PEOPLE.map((p) => p.g));
  function relevant() {
    const line = focus ? lineage(focus) : null;
    return PEOPLE.filter((p) => passF(p) && (!line || line.has(p.id)));
  }
  function peopleRows(ids, relation = "") {
    return ids
      .filter((id) => byId[id])
      .map((id) => {
        const p = byId[id];
        const date = yearOf(p.born);
        return (
          '<button class="kin-row' +
          (selected === id ? " chosen" : "") +
          '" data-jump="' +
          id +
          '">' +
          '<span class="dot" style="background:' +
          BRANCHES[p.b].c +
          '"></span><span>' +
          esc(p.n) +
          (relation ? "<small>" + relation + "</small>" : "") +
          "</span><small>" +
          esc(date) +
          "</small>" +
          icon("chevron-right") +
          "</button>"
        );
      })
      .join("");
  }
  function group(label, ids) {
    if (!ids.length) return "";
    return "<h4>" + label + "</h4>" + peopleRows(ids);
  }
  // Find a path through recorded relationships. A proposed sibling link stays explicitly tentative.
  function familyPath(start, end = "lea") {
    const queue = [[start]],
      seen = new Set([start]);
    while (queue.length) {
      const path = queue.shift(),
        id = path.at(-1);
      if (id === end) return path;
      const neighbors = [
        ...(kids[id] || []),
        ...parentsAll(id),
        ...spouses(id),
        byId[id].sibOf,
        ...(sibOfMap[id] || []),
      ];
      for (const k of neighbors)
        if (k && byId[k] && !seen.has(k)) {
          seen.add(k);
          queue.push([...path, k]);
        }
    }
    return [];
  }
  function relation(a, b) {
    if (byId[a].sibOf === b || byId[b].sibOf === a) return "Posible vínculo entre hermanos";
    if (spouses(a).includes(b)) return "Pareja";
    const up = parentsAll(a).includes(b),
      child = byId[up ? a : b];
    return (
      (up ? "Madre o padre" : "Hijo o hija") + (child.parQ || child.parAlt?.length ? " · por confirmar" : "")
    );
  }
  function renderExplorer() {
    const filtered = fBranch !== "all" || fStatus !== "all" || focus;
    const data = relevant();
    const person = byId[selected];

    const close =
      '<button class="dismiss" aria-label="Cerrar panel" data-action="dismiss">' + icon("x") + "</button>";
    let html = "";
    shell.classList.toggle("has-person", !!person);
    shell.classList.toggle("has-route", !!route);
    if (route) {
      const step = route.indexOf(selected);
      const controls =
        '<div class="route-controls"><button class="round" data-jump="' +
        (route[step - 1] || "") +
        '" aria-label="Paso anterior" ' +
        (step === 0 ? "disabled" : "") +
        ">" +
        icon("chevron-left") +
        "</button>" +
        '<button data-action="sheet"><small>Camino a Léa · ' +
        (step + 1) +
        " de " +
        route.length +
        "</small><b>" +
        esc(person.n) +
        "</b></button>" +
        '<button class="round" data-jump="' +
        (route[step + 1] || "") +
        '" aria-label="Paso siguiente" ' +
        (step === route.length - 1 ? "disabled" : "") +
        ">" +
        icon("chevron-right") +
        "</button>" +
        '<button data-action="return" aria-label="Salir del recorrido">' +
        icon("x") +
        "</button></div>";
      html =
        controls +
        '<div class="explorer-heading"><button data-action="return">' +
        icon("arrow-left") +
        " Familia</button>" +
        close +
        '</div><div class="explorer-content"><h3>Camino a Léa</h3><p>Los vínculos siguen las fichas familiares. Revisá la evidencia de cada paso.</p><button class="trace" data-action="travel">' +
        icon("circle-play") +
        " Reproducir viaje</button>";
      route.forEach((id, i) => {
        const p = byId[id];
        html +=
          (i ? '<div class="step-label">' + icon("arrow-down") + relation(route[i - 1], id) + "</div>" : "") +
          '<button data-jump="' +
          id +
          '" class="path-step' +
          (selected === id ? " chosen" : "") +
          '"><b>' +
          esc(p.n) +
          "</b><small>Generación " +
          p.g +
          " · " +
          STATUS[p.st].n +
          "</small></button>";
      });
      html +=
        '</div><button class="profile-btn" data-person="' +
        selected +
        '">' +
        icon("book-open") +
        " Leer ficha de " +
        esc(person.n.split(" ")[0]) +
        "</button>";
    } else if (person) {
      const p = person;
      html =
        '<div class="explorer-heading"><button data-action="index">' +
        icon("layers") +
        " Generaciones</button>" +
        close +
        "</div>" +
        '<div class="who"><button class="who-name" data-action="center" title="Centrar en esta persona"><small>Generación ' +
        p.g +
        " · " +
        STATUS[p.st].n +
        "</small><b>" +
        esc(p.n) +
        "</b></button>" +
        '<button class="dismiss" aria-label="Cerrar selección" data-action="dismiss">' +
        icon("x") +
        "</button></div>" +
        '<div class="person-tools"><button class="profile-btn" data-person="' +
        p.id +
        '">' +
        icon("book-open") +
        " Ver ficha</button>" +
        '<button class="sheet-toggle" data-action="sheet">' +
        icon("users-round") +
        " Familia " +
        icon("chevron-up") +
        "</button>" +
        '<button data-action="line" aria-pressed="' +
        (focus === p.id) +
        '" title="Resaltar línea directa">' +
        icon("network") +
        " " +
        (focus === p.id ? "Quitar línea" : "Ver línea") +
        "</button></div>" +
        '<div class="explorer-content">' +
        (p.id !== "lea"
          ? '<button class="trace" data-action="path">' +
            icon("waypoints") +
            " Camino a Léa " +
            icon("chevron-right") +
            "</button>"
          : "") +
        group(p.parQ ? "Padres por confirmar" : "Padres", p.par) +
        group("Posibles padres", p.parAlt || []) +
        group("Pareja", spouses(p.id)) +
        group("Hijos", kids[p.id] || []) +
        group("Hermanos", siblings(p.id)) +
        group("Posibles hermanos", [p.sibOf, ...(sibOfMap[p.id] || [])].filter(Boolean)) +
        "</div>";
    } else if (gen !== null) {
      html =
        '<div class="explorer-heading"><button data-action="index">' +
        icon("arrow-left") +
        " Generaciones</button>" +
        close +
        "</div>" +
        '<div class="explorer-content"><h3>Generación ' +
        gen +
        "</h3><p>" +
        esc(genName(gen)) +
        "</p>" +
        peopleRows(data.filter((p) => p.g === gen).map((p) => p.id)) +
        "</div>";
    } else {
      html =
        '<div class="explorer-heading"><h3>' +
        (filtered ? "Resultados" : "Generaciones") +
        "</h3><span>" +
        data.length +
        " personas</span>" +
        close +
        "</div>" +
        '<div class="explorer-content">';
      if (filtered)
        html += '<button class="reset-results" data-action="clear">Quitar filtros ' + icon("x") + "</button>";
      if (!data.length) html += "<p>No hay coincidencias. Probá con otra rama o nivel de evidencia.</p>";
      if (filtered && data.length <= 40) html += peopleRows(data.map((p) => p.id));
      else
        for (let g = 1; g <= generationCount; g++) {
          const members = data.filter((p) => p.g === g);
          if (!members.length) continue;
          html +=
            '<button class="generation-row" data-gen="' +
            g +
            '"><span>' +
            String(g).padStart(2, "0") +
            "</span><b>" +
            esc(genName(g)) +
            "</b><small>" +
            members.length +
            "</small>" +
            icon("chevron-right") +
            "</button>";
        }
      html += "</div>";
    }
    explorer.innerHTML = html;
    if (person) shell.classList.remove("sheet");
    if (route) scrollRoute();
    $("#treeStatus").textContent = person
      ? person.n + ", generación " + person.g
      : Object.keys(LAY.pos).length + " personas en el árbol";
  }
  function reveal(id, { history = true, line = false, keepRoute = false } = {}) {
    if (!byId[id]) return;
    if (history) save();
    clearSearch();
    setFilters(false);
    if (!keepRoute) route = null;
    if (!passF(byId[id]) || line || keepRoute) fBranch = fStatus = "all";
    if (line) focus = id;
    else if (focus && !lineage(focus).has(id)) focus = null;
    selected = id;
    gen = null;
    const ids = line ? [...lineage(id)] : route || [id];
    for (const k of ids) {
      if (!DIRECT.has(k)) extended = true;
      chainOf(k).forEach((v) => EXP.add(v));
      const sib = byId[k].sibOf;
      if (sib && hasParents(k)) EXP.add(sib);
    }
    if (hasParents(id) && ["anc", "root"].includes(FULL.where[id]?.kind)) EXP.add(id);
    // ramas laterales: antepasados de hermanos y de sus parejas (p. ej. la familia de Tamara).
    // Abrir a cada persona del camino que baja desde id hasta alguien del árbol principal.
    else if (hasParents(id) || (kids[id] || []).length) {
      const mainTree = (x) =>
        ["anc", "root", "desc"].includes(FULL.where[x]?.kind) ||
        spouses(x).some((y) => ["anc", "root", "desc"].includes(FULL.where[y]?.kind));
      const down = (x, seen) => {
        if (mainTree(x)) return [x];
        for (const c of kids[x] || []) {
          if (seen.has(c)) continue;
          seen.add(c);
          const r = down(c, seen);
          if (r) return [x, ...r];
        }
        return null;
      };
      const path = down(id, new Set([id]));
      if (path) path.slice(0, -1).forEach((x) => EXP.add(x));
      if (path && hasParents(id)) EXP.add(id);
    }
    rebuild();
    centerOn(id, null, true);
  }
  function scrollRoute() {
    const item = explorer.querySelector(".path-step.chosen"),
      content = explorer.querySelector(".explorer-content");
    if (item)
      content.scrollTop = Math.max(
        0,
        item.offsetTop - content.offsetTop - content.clientHeight / 2 + item.clientHeight / 2,
      );
  }
  function showIndex() {
    gen = selected = route = null;
    renderExplorer();
    paintTree();
    shell.classList.toggle("sheet", mobile());
    applyT(false);
  }
  explorer.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.gen) {
      save();
      gen = Number(b.dataset.gen);
      renderExplorer();
      const p = relevant().find((p) => p.g === gen);
      if (!p) return;
      if (!DIRECT.has(p.id)) extended = true;
      chainOf(p.id).forEach((v) => EXP.add(v));
      rebuild();
      centerOn(p.id, 1, true);
      return;
    }
    if (b.dataset.jump) {
      reveal(b.dataset.jump, { keepRoute: !!route });
      return;
    }
    const act = b.dataset.action;
    if (!act) return;
    if (act === "sheet") {
      shell.classList.toggle("sheet");
      if (route) scrollRoute();
      return;
    }
    if (act === "center") {
      shell.classList.remove("sheet");
      centerOn(selected, null, true);
      return;
    }
    if (act === "clear") {
      $("#clearFilter").click();
      return;
    }
    if (act === "line") {
      if (focus !== selected) reveal(selected, { line: true });
      else {
        save();
        focus = null;
        renderAll();
      }
      return;
    }
    if (act === "travel") return travel(route[0]);
    if (act === "path") {
      save();
      route = familyPath(selected);
      focus = null;
      reveal(selected, { history: false, keepRoute: true });
      if (!mobile()) scrollRoute();
      return;
    }
    if (act === "return") {
      save();
      route = null;
      renderExplorer();
      paintTree();
      centerOn(selected, null, true);
      return;
    }
    if (route && act === "dismiss" && mobile()) {
      shell.classList.remove("sheet");
      return;
    }
    if (act === "index" || act === "dismiss") {
      if (selected || gen) save();
      showIndex();
      if (act === "dismiss") shell.classList.remove("sheet");
    }
  };
  function setWide(on) {
    $("#arbol").classList.toggle("wide", on);
    $("#wide").innerHTML = icon(on ? "shrink" : "expand");
    $("#wide").setAttribute("aria-pressed", on);
    $("#wide").title = on ? "Salir de pantalla completa" : "Pantalla completa";
    $("#wide").setAttribute("aria-label", $("#wide").title);
  }
  $("#wide").onclick = () => setWide(!$("#arbol").classList.contains("wide"));
  $("#familyMode").onclick = () => {
    save();
    extended = !extended;
    if (!extended) {
      if (!DIRECT.has(selected)) selected = null;
      focus = route = null;
    }
    const seed = extended && !EXP.has("mariano") && !EXP.has("sol");
    if (seed) {
      EXP.add("mariano");
      EXP.add("sol");
    }
    rebuild();
    if (selected) centerOn(selected, null, true);
    else if (seed && mobile()) centerOn("mariano", 0.82, true);
    else fit(true);
  };
  let T = { x: 0, y: 0, s: 1 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function frameScale() {
    return Math.min(
      (tv.clientWidth - 28) / (LAY.w - 2 * PADX),
      (tv.clientHeight - 60) / (LAY.h - 2 * PADY),
      1.15,
    );
  }
  function applyT(anim) {
    const w = tv.clientWidth,
      h = tv.clientHeight;
    if (!w || !h) return;
    prevW = w;
    prevH = h;
    const padX = Math.min(105, w * 0.29),
      padY = Math.min(75, h * 0.24);
    T.x = clamp(T.x, padX - (LAY.w - PADX) * T.s, w - padX - PADX * T.s);
    T.y = clamp(T.y, padY - (LAY.h - PADY) * T.s, h - padY - PADY * T.s);
    camera.move(T, anim, journey.active);
    zoomLabel.textContent = Math.round(T.s * 100) + " %";
    overview = T.s < 0.53;
    tv.classList.toggle("overview", overview);
    tv.classList.toggle("tiny", T.s < 0.29);
    tv.classList.toggle("compact", T.s < 0.87);
    tv.classList.toggle("start", !selected && !gen && EXP.size === 0 && framed && mobile());
    $("#mapHint").hidden = !overview;
    $('[data-tc="in"]').disabled = T.s >= 2.2;
    $('[data-tc="out"]').disabled = T.s <= Math.min(0.4, frameScale()) + 0.001;
    drawMini();
  }
  function goToPoint(x, y, s, anim = true) {
    framed = false;
    T = { x: tv.clientWidth / 2 - x * s, y: tv.clientHeight / 2 - y * s, s };
    applyT(anim);
  }
  function zoomAt(mx, my, k, anim, dx = 0, dy = 0) {
    const s = clamp(T.s * k, Math.min(0.4, frameScale()), 2.2),
      ratio = s / T.s;
    framed = false;
    T.x = mx - (mx - T.x) * ratio + dx;
    T.y = my - (my - T.y) * ratio + dy;
    T.s = s;
    applyT(anim);
  }
  function fit(anim) {
    if (!tv.clientWidth) return;
    framed = true;
    T.s = Math.max(0.01, frameScale());
    T.x = (tv.clientWidth - LAY.w * T.s) / 2;
    T.y = (tv.clientHeight - LAY.h * T.s) / 2;
    applyT(anim);
  }
  function centerOn(id, s, anim) {
    const p = LAY.pos[id];
    if (!p) return;
    const scale = s || clamp(T.s, 1, 1.3);
    const padding = Math.max(0, Math.min(85, tv.clientHeight / 2 - (NH / 2 + 46) * scale));
    const offset = p.b.g === LAY.maxG ? padding : p.b.g === 1 ? -padding : 0;
    goToPoint(p.x + NW / 2, p.y + NH / 2 + offset / scale, scale, anim);
  }
  function inspectAt(e) {
    const r = tv.getBoundingClientRect();
    const x = (e.clientX - r.left - T.x) / T.s,
      y = (e.clientY - r.top - T.y) / T.s;
    const near = closestTo(x, y);
    save();
    centerOn(near, 1, true);
  }
  function closestTo(x, y) {
    let best = Infinity,
      near;
    for (const [id, p] of Object.entries(LAY.pos)) {
      const d = (p.x + NW / 2 - x) ** 2 + (p.y + NH / 2 - y) ** 2;
      if (d < best) {
        best = d;
        near = id;
      }
    }
    return near;
  }
  function settle() {
    // Pull the closest family back into reach after a long drag across empty space.
    const w = tv.clientWidth,
      h = tv.clientHeight;
    if (
      !w ||
      Object.values(LAY.pos).some(
        (p) =>
          T.x + (p.x + NW) * T.s > 28 &&
          T.x + p.x * T.s < w - 28 &&
          T.y + (p.y + NH) * T.s > 24 &&
          T.y + p.y * T.s < h - 24,
      )
    )
      return;
    centerOn(closestTo((w / 2 - T.x) / T.s, (h / 2 - T.y) / T.s), T.s, true);
  }
  let wheelTimer;
  tv.addEventListener(
    "wheel",
    (e) => {
      if (journey.active) {
        if (e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        journey.wheel(e);
        return;
      }
      const r = tv.getBoundingClientRect();
      if (
        !e.ctrlKey &&
        !e.metaKey &&
        !$("#arbol").classList.contains("wide") &&
        (r.bottom > innerHeight + 4 || r.top < 60)
      )
        return;
      e.preventDefault();
      T = camera.interrupt() || T;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? tv.clientHeight : 1;
      if (e.ctrlKey || e.metaKey || e.deltaMode || (Math.abs(e.deltaY) >= 80 && e.deltaX === 0))
        zoomAt(
          e.clientX - r.left,
          e.clientY - r.top,
          Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.008 : 0.002)),
        );
      else {
        T.x -= e.deltaX;
        T.y -= e.deltaY;
        framed = false;
        applyT(false);
      }
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(settle, 200);
    },
    { passive: false },
  );
  const ptr = new Map();
  let moved = false,
    origin;
  const gesture = () => {
    const [a, b] = [...ptr.values()];
    return b
      ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }
      : { ...a, d: 0 };
  };
  tv.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest(".tgl,.mini") || ptr.size >= 2) return;
    if (!ptr.size) {
      moved = false;
      origin = { x: e.clientX, y: e.clientY };
    }
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.size === 2) moved = true;
  });
  window.addEventListener("pointermove", (e) => {
    if (!ptr.has(e.pointerId)) return;
    if (!moved && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 5) return;
    if (journey.active) {
      moved = true;
      return;
    }
    T = camera.interrupt() || T;
    const a = gesture();
    moved = true;
    tv.classList.add("grab");
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const b = gesture(),
      r = tv.getBoundingClientRect();
    zoomAt(a.x - r.left, a.y - r.top, a.d && b.d ? b.d / a.d : 1, false, b.x - a.x, b.y - a.y);
  });
  function endPtr(e) {
    if (ptr.delete(e.pointerId) && !ptr.size) {
      tv.classList.remove("grab");
      if (journey.active) {
        if (moved && e.type === "pointerup") {
          const x = origin.x - e.clientX,
            y = origin.y - e.clientY;
          const delta = Math.abs(y) > Math.abs(x) ? y : x;
          if (Math.abs(delta) > 38) journey.step(Math.sign(delta));
        }
      } else if (moved) settle();
    }
  }
  window.addEventListener("pointerup", endPtr);
  window.addEventListener("pointercancel", endPtr);
  tv.addEventListener("click", (e) => {
    if (e.target.closest(".mini")) return;
    const toggle = e.target.closest("[data-tx]");
    if (toggle) {
      toggleExp(toggle.dataset.tx);
      return;
    }
    if (moved && e.detail) return;
    if (journey.active) {
      const id = e.target.closest("[data-tn]")?.dataset.tn;
      if (!id) return;
      if (id === selected) {
        journey.stop(false);
        reveal(id);
        nodeEls[id]?.querySelector(".person-node").focus({ preventScroll: true });
      } else journey.jump(id);
      return;
    }
    if (overview && e.detail) {
      inspectAt(e);
      return;
    }
    const n = e.target.closest("[data-tn]");
    if (n) {
      const id = n.dataset.tn;
      if (id === selected) openPerson(id);
      else reveal(id, { keepRoute: !!route?.includes(id) });
    } else if (selected || shell.classList.contains("sheet")) {
      if (selected) save();
      showIndex();
      shell.classList.remove("sheet");
    }
  });
  tv.addEventListener("keydown", (e) => {
    if (journey.active) {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        journey.step(["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1);
      }
      return;
    }
    const steps = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] };
    if (steps[e.key]) {
      const [dx, dy] = steps[e.key];
      T.x += dx;
      T.y += dy;
      framed = false;
      applyT(false);
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(settle, 250);
    } else if (["+", "=", "-", "0", "Home"].includes(e.key)) {
      control(e.key === "Home" ? "core" : e.key === "0" ? "fit" : e.key === "-" ? "out" : "in");
    } else return;
    e.preventDefault();
  });
  tv.addEventListener("focusin", (e) => {
    if (journey.active) return;
    const id = e.target.closest("[data-tn]")?.dataset.tn;
    if (!id || !LAY.pos[id] || !e.target.matches(":focus-visible")) return;
    const r = nodeEls[id].getBoundingClientRect(),
      v = tv.getBoundingClientRect();
    if (overview || r.left < v.left || r.right > v.right || r.top < v.top + 15 || r.bottom > v.bottom)
      centerOn(id, null, false);
  });
  function toggleExp(id) {
    save();
    const growing = !EXP.has(id);
    if (growing) EXP.add(id);
    else for (const key of [...EXP]) if (key === id || chainOf(key).includes(id)) EXP.delete(key);
    if (!growing && selected && chainOf(selected).includes(id)) selected = id;
    if (!growing) {
      route = null;
      focus = null;
    }
    const anchor = LAY.pos[id];
    const old = { x: T.x + (anchor.x + NW / 2) * T.s, y: T.y + (anchor.y + NH / 2) * T.s };
    rebuild();
    const parentPositions = parentsAll(id)
      .map((k) => LAY.pos[k])
      .filter(Boolean);
    if (growing && parentPositions.length) {
      const family = [LAY.pos[id], ...parentPositions];
      const x = Math.min(...family.map((p) => p.x)),
        right = Math.max(...family.map((p) => p.x)) + NW;
      const top = Math.min(...family.map((p) => p.y)),
        bottom = LAY.pos[id].y + NH;
      const s = clamp(
        Math.min((tv.clientWidth - 32) / (right - x), (tv.clientHeight - 70) / (bottom - top)),
        0.7,
        1.1,
      );
      goToPoint((x + right) / 2, (top + bottom) / 2, s);
    } else {
      T.x = old.x - (LAY.pos[id].x + NW / 2) * T.s;
      T.y = old.y - (LAY.pos[id].y + NH / 2) * T.s;
      framed = false;
      applyT(true);
    }
  }
  // Only redraw the overview's viewport while panning; the underlying nodes stay put.
  const mini = $("#mini");
  let miniLayout, miniSelected;
  function drawMini() {
    if (journey.active || !LAY || !tv.clientWidth) return;
    mini.hidden = overview || T.s <= frameScale() + 0.01 || tv.clientWidth < 590 || tv.clientHeight < 320;
    if (mini.hidden) return;
    const w = mini.clientWidth,
      h = mini.clientHeight;
    const k = Math.min(w / LAY.w, h / LAY.h),
      ox = (w - LAY.w * k) / 2,
      oy = (h - LAY.h * k) / 2;
    if (LAY !== miniLayout || selected !== miniSelected || mini._m?.w !== w) {
      miniLayout = LAY;
      miniSelected = selected;
      mini.innerHTML =
        '<svg width="' +
        w +
        '" height="' +
        h +
        '">' +
        Object.entries(LAY.pos)
          .map(
            ([id, p]) =>
              '<rect x="' +
              (ox + p.x * k) +
              '" y="' +
              (oy + p.y * k) +
              '" width="' +
              Math.max(2, NW * k) +
              '" height="' +
              Math.max(2, NH * k) +
              '" fill="' +
              (id === selected ? "#102921" : BRANCHES[byId[id].b].c) +
              '"/>',
          )
          .join("") +
        '<rect class="vp"/></svg>';
      mini._m = { k, ox, oy, w };
    }
    const vp = mini.querySelector(".vp");
    for (const [a, v] of Object.entries({
      x: ox - (T.x * k) / T.s,
      y: oy - (T.y * k) / T.s,
      width: (tv.clientWidth * k) / T.s,
      height: (tv.clientHeight * k) / T.s,
    }))
      vp.setAttribute(a, v);
  }
  function miniPan(e) {
    const r = mini.getBoundingClientRect(),
      m = mini._m;
    goToPoint((e.clientX - r.left - m.ox) / m.k, (e.clientY - r.top - m.oy) / m.k, T.s, false);
  }
  mini.onpointerdown = (e) => {
    mini.setPointerCapture(e.pointerId);
    miniPan(e);
  };
  mini.onpointermove = (e) => {
    if (mini.hasPointerCapture(e.pointerId)) miniPan(e);
  };
  mini.onpointerup = settle;
  function control(act) {
    const x = tv.clientWidth / 2,
      y = tv.clientHeight / 2;
    if (act === "back") return restore(previous, next);
    if (act === "forward") return restore(next, previous);
    if (["in", "out", "actual"].includes(act)) {
      zoomAt(x, y, act === "in" ? 1.24 : act === "out" ? 1 / 1.24 : 1 / T.s, true);
      settle();
      return;
    }
    save();
    if (act === "fit") fit(true);
    if (act === "core") resetTree();
    if (act === "index") {
      if (mobile() && shell.classList.contains("sheet") && !selected && gen === null)
        shell.classList.remove("sheet");
      else showIndex();
    }
    if (act === "all") {
      clearSearch();
      extended = true;
      EXP = new Set(allIds);
      focus = route = gen = selected = null;
      fBranch = fStatus = "all";
      shell.classList.remove("sheet");
      rebuild();
      fit(true);
    }
  }
  $(".canvas").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tc]");
    if (b) control(b.dataset.tc);
  });
  // Find people by full names, nicknames, or combinations of place and year.
  let choice = -1;
  function hideHits() {
    qres.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    choice = -1;
  }
  function clearSearch() {
    q = input.value = "";
    hideHits();
  }
  function filterHits() {
    q = norm(input.value.trim());
    hideHits();
    if (view === "list") {
      renderList();
      return;
    }
    if (!q) return;
    const hits = PEOPLE.filter(matches).sort((a, b) => rank(b) - rank(a));
    qres.innerHTML =
      hits
        .map(
          (p, i) =>
            '<button role="option" aria-selected="false" id="hit-' +
            i +
            '" data-qr="' +
            p.id +
            '"><span class="dot" style="background:' +
            BRANCHES[p.b].c +
            '"></span><span>' +
            esc(p.n) +
            "</span><small>Gen. " +
            p.g +
            (p.born ? " · " + esc(yearOf(p.born)) : "") +
            "</small></button>",
        )
        .join("") || "<p>Sin resultados. Probá con otro nombre, lugar o año.</p>";
    qres.hidden = false;
    input.setAttribute("aria-expanded", "true");
    qres.scrollTop = 0;
  }
  function chooseHit(b) {
    if (!b) return;
    input.blur();
    reveal(b.dataset.qr);
  }
  input.addEventListener("input", filterHits);
  input.addEventListener("focus", filterHits);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      clearSearch();
      if (view === "list") renderList();
      return;
    }
    if (qres.hidden) return;
    const opts = $$("#qres button");
    if (e.key === "Enter") {
      e.preventDefault();
      chooseHit(opts[Math.max(choice, 0)]);
      return;
    }
    if (!opts.length || !["ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    choice =
      choice < 0
        ? e.key === "ArrowUp"
          ? opts.length - 1
          : 0
        : (choice + (e.key === "ArrowUp" ? -1 : 1) + opts.length) % opts.length;
    opts.forEach((b, i) => b.setAttribute("aria-selected", choice === i));
    input.setAttribute("aria-activedescendant", opts[choice].id);
    opts[choice].scrollIntoView({ block: "nearest" });
  });
  qres.onclick = (e) => chooseHit(e.target.closest("[data-qr]"));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".sbox")) hideHits();
    if (!e.target.closest("#filters,#filter")) setFilters(false);
  });
  function showInTree(id, withLine) {
    go("arbol");
    if (view !== "tree") $('[data-view="tree"]').click();
    initView();
    reveal(id, { line: withLine });
  }
  function initView() {
    if (viewInit || !tv.clientWidth) return;
    viewInit = true;
    rebuild();
    fit(false);
  }
  // Playback borrows the viewport. Keep the previous expansion, selection,
  // filter and camera together so it can return without changing Back/Forward.
  const treeInstructions = tv.getAttribute("aria-label");
  let departure;
  function travel(start = "andrea", end = "lea") {
    const path = familyPath(start, end);
    if (!path.length) return;
    clearTimeout(wheelTimer);
    departure = snapshot();
    route = path;
    focus = gen = null;
    fBranch = fStatus = "all";
    shell.classList.remove("sheet", "has-person", "has-route");
    tv.setAttribute("aria-label", "Recorrido familiar. Usá las flechas para cambiar de persona.");
    tv.tabIndex = -1;
    moved = false;
    journey.start(start);
    history.replaceState(null, "", "#viaje/" + start + "/" + end);
  }
  function travelFrame(animate) {
    const amplitude = Math.min(155, tv.clientWidth * 0.19);
    const pitch = clamp((tv.clientHeight / 0.8 - NH - 30) / 2, 132, ROWH);
    const pos = {};
    route.forEach((id, i) => {
      pos[id] = {
        x: PADX + amplitude * (1 + Math.sin((i * Math.PI) / 2)),
        y: PADY + i * pitch,
        b: { kind: "journey", g: byId[id].g },
      };
    });
    LAY = { pos, w: 2 * (PADX + amplitude) + NW, h: 2 * PADY + NH + (route.length - 1) * pitch };
    paintTree();
    const p = pos[selected];
    const scale = clamp(
      Math.min(tv.clientHeight / (pitch * 2 + NH + 36), (tv.clientWidth - 22) / (2 * amplitude + NW)),
      0.6,
      1.55,
    );
    goToPoint(p.x + NW / 2, p.y + NH / 2, scale, animate);
  }
  function travelLinks() {
    return route
      .slice(1)
      .map((id, i) => {
        const from = route[i],
          a = LAY.pos[from],
          b = LAY.pos[id];
        const x = a.x + NW / 2,
          y = a.y + NH,
          xx = b.x + NW / 2,
          yy = b.y;
        const type = relation(from, id);
        const tentative = /Posible|por confirmar/.test(type);
        const d = `M${x} ${y} C${x} ${yy - 15} ${xx} ${y + 15} ${xx} ${yy}`;
        const label =
          type === "Pareja"
            ? "Pareja"
            : type.startsWith("Posible")
              ? "Posibles hermanos"
              : parentsAll(from).includes(id)
                ? "Madre o padre"
                : "";
        return (
          `<path class="lk${tentative ? " dash" : ""}" data-pair="${from} ${id}" d="${d}"><title>${esc(type)}</title></path>` +
          (label ? `<text class="lbl" x="${(x + xx) / 2}" y="${(y + yy) / 2 + 4}">${label}</text>` : "")
        );
      })
      .join("");
  }
  const journey = createFamilyJourney({
    getPeople: () => byId,
    getPath: () => route,
    icon,
    esc,
    yearOf,
    reduced,
    visit(id, ids, i) {
      const returnFocus = tv.contains(document.activeElement);
      selected = id;
      travelFrame(i !== 0 || LAY.pos[id]?.b.kind === "journey");
      if (returnFocus) nodeEls[id].querySelector(".person-node").focus({ preventScroll: true });
    },
    exit(restoreFocus) {
      tv.setAttribute("aria-label", treeInstructions);
      tv.tabIndex = 0;
      if (location.hash === "#viaje/" + route[0] + "/" + route.at(-1))
        history.replaceState(null, "", "#arbol");
      restore([departure], []);
      departure = null;
      if (restoreFocus && document.activeElement === document.body)
        $("#travel").focus({ preventScroll: true });
    },
  });
  const picker = createConnectionPicker({
    people: PEOPLE,
    getPath: familyPath,
    start: travel,
    icon,
    esc,
    norm,
    yearOf,
  });
  $("#travel").onclick = () => travel();
  $("#connect").onclick = () => picker.open(selected);
  let prevW = 0,
    prevH = 0;
  new ResizeObserver(() => {
    const w = tv.clientWidth,
      h = tv.clientHeight;
    if (!w || !h) return;
    if (journey.active) {
      if (w !== prevW || h !== prevH) travelFrame(false);
      return;
    }
    if (!viewInit) initView();
    else if (framed) fit(false);
    else if (prevW) {
      T.x += (w - prevW) / 2;
      T.y += (h - prevH) / 2;
      applyT(false);
    }
    prevW = w;
    prevH = h;
  }).observe(tv);
  rebuild();
  /* ---------- Drawer ---------- */
  let beforePerson,
    beforeDoc,
    profileTrail = [],
    currentProfile;
  const drawer = $("#drawer"),
    scrim = $("#scrim");
  function openPerson(id) {
    const p = byId[id];
    if (!p) return;
    const br = BRANCHES[p.b];
    if (!drawer.classList.contains("on")) {
      beforePerson = document.activeElement;
      profileTrail = [];
    } else if (currentProfile !== id)
      profileTrail.push({ id: currentProfile, offset: $("#dbody").scrollTop });
    currentProfile = id;
    atlas.pause();
    drawer.style.setProperty("--c", br.c);
    $("#dhead").innerHTML =
      '<button class="close" id="dclose" aria-label="Cerrar">✕</button><div class="kicker" style="font-size:.7rem">Generación ' +
      p.g +
      " · " +
      esc(genName(p.g)) +
      '</div><h2 id="personName">' +
      esc(p.n) +
      '</h2><div class="tg">' +
      esc(p.tag || "") +
      '</div><div style="margin-top:8px"><span class="badge ' +
      p.st +
      '">' +
      STATUS[p.st].n +
      '</span> <span class="badge" style="background:' +
      br.c +
      ';color:#fff">' +
      esc(br.n) +
      "</span></div>";
    if (profileTrail.length)
      $("#dhead").insertAdjacentHTML(
        "afterbegin",
        '<button id="profileBack">' +
          icon("arrow-left") +
          " " +
          esc(byId[profileTrail.at(-1).id].n) +
          "</button>",
      );
    const meta = [
      ["Nació", p.born],
      ["Lugar", p.bp],
      ["Falleció", p.died],
      ["Lugar", p.dp],
      ["Casamiento", p.m],
      ["Lugar", p.m ? p.mp : ""],
      ["Evidencia", STATUS[p.st].n + " — " + STATUS[p.st].d],
    ].filter((x) => x[1]);
    const rel = (lab, ids) =>
      ids.length
        ? '<div class="rel"><span>' +
          lab +
          '</span><div class="chips">' +
          ids.map(chip).join("") +
          "</div></div>"
        : "";
    const places = Object.entries(PLACES).filter(([k, v]) => v.people.includes(id));
    const docs = DOCS.filter((d) => d.people.includes(id));
    const srcs = p.src.map((k) => S[k]).filter(Boolean);
    let h =
      '<dl class="meta">' +
      meta.map((m) => "<dt>" + m[0] + "</dt><dd>" + esc(m[1]) + "</dd>").join("") +
      "</dl>";
    h += '<h4>Historia</h4><p class="bio">' + esc(p.bio) + "</p>";
    h +=
      "<h4>Relaciones familiares</h4>" +
      rel(
        p.parQ ? "Padres (probables, por confirmar)" : "Padres",
        p.par.filter((x) => byId[x]),
      ) +
      rel("Padre (uno de estos dos hermanos — misterio abierto)", p.parAlt || []) +
      rel("Pareja", spouses(id)) +
      rel("Hijos", kids[id] || []) +
      rel("Hermanos", siblings(id));
    if (!p.par.length && !(p.parAlt || []).length)
      h +=
        '<p style="font-size:.9rem;color:var(--muted)"><i>Padres todavía desconocidos: ¡la próxima generación por descubrir!</i></p>';
    if (p.facts.length)
      h +=
        '<h4>Datos curiosos</h4><ul class="facts">' +
        p.facts.map((f) => "<li>" + esc(f) + "</li>").join("") +
        "</ul>";
    if (places.length)
      h +=
        '<h4>En el mapa</h4><div class="chips">' +
        places
          .map(
            ([k, v]) =>
              '<button class="chip" data-goplace="' +
              k +
              '">' +
              icon("map-pin") +
              " " +
              esc(v.n) +
              "</button>",
          )
          .join("") +
        "</div>";
    if (docs.length)
      h +=
        '<h4>Documentos</h4><div class="docthumbs">' +
        docs
          .map(
            (d) =>
              '<button data-doc="' +
              d.id +
              '" title="' +
              esc(d.t) +
              '"><img src="' +
              d.img +
              '" alt="' +
              esc(d.t) +
              '" loading="lazy"></button>',
          )
          .join("") +
        "</div>";
    if (srcs.length)
      h +=
        '<h4>Fuentes oficiales</h4><div class="src">' +
        srcs
          .map((s) => '<a href="' + esc(s.u) + '" target="_blank" rel="noopener">↗ ' + esc(s.t) + "</a>")
          .join("") +
        "</div>";
    const mys = (p.mys || []).slice();
    if (p.st === "a") mys.push("Esta ficha es una pista: falta un registro original que la confirme.");
    if (mys.length)
      h +=
        '<h4>Misterios abiertos — ¿qué falta descubrir?</h4><ul class="facts mys">' +
        mys.map((m) => "<li>" + esc(m) + "</li>").join("") +
        "</ul>";
    const quickLinks =
      '<div class="quick-links" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn gold" data-showtree="' +
      id +
      '">' +
      icon("network") +
      ' Ver en el árbol</button><button class="btn" data-focus="' +
      id +
      '">✦ Resaltar su línea</button></div>';
    $("#dbody").innerHTML = quickLinks + h;

    $("#dhead").scrollTop = 0;
    $("#dbody").scrollTop = 0;
    drawer.classList.add("on");
    scrim.classList.add("on");
    drawer.setAttribute("aria-hidden", "false");
    drawer.inert = false;
    $("#dclose").focus({ preventScroll: true });
    history.replaceState(null, "", "#p-" + id);
  }
  function closeDrawer(reset = true) {
    if (!drawer.classList.contains("on")) return;
    drawer.inert = true;
    beforePerson?.focus({ preventScroll: true });
    drawer.classList.remove("on");
    scrim.classList.remove("on");
    drawer.setAttribute("aria-hidden", "true");
    if (reset) history.replaceState(null, "", "#" + $(".tab.on").id);
  }
  scrim.addEventListener("click", closeDrawer);
  document.addEventListener("click", (e) => {
    if (e.target.closest("#profileBack")) {
      const prev = profileTrail.pop();
      currentProfile = prev.id;
      openPerson(prev.id);
      $("#dbody").scrollTop = prev.offset;
      return;
    }
    const c = e.target.closest("#dclose");
    if (c) {
      closeDrawer();
      return;
    }
    const pb = e.target.closest("[data-person]");
    if (pb) {
      openPerson(pb.dataset.person);
      return;
    }
    const gp = e.target.closest("[data-goplace]");
    if (gp) {
      closeDrawer();
      go("mapa");
      atlas.locate(gp.dataset.goplace);
      return;
    }
    const st = e.target.closest("[data-showtree]");
    if (st) {
      closeDrawer();
      showInTree(st.dataset.showtree, false);
      return;
    }
    const fd = e.target.closest("[data-focus]");
    if (fd) {
      closeDrawer();
      showInTree(fd.dataset.focus, true);
      return;
    }
    const db = e.target.closest("[data-doc]");
    if (db) {
      openDoc(db.dataset.doc);
      return;
    }
  });

  /* ---------- Archive ---------- */
  $("#docs").innerHTML = DOCS.map(
    (d) =>
      '<button class="doc" data-doc="' +
      d.id +
      '"><span class="im"><img src="' +
      d.img +
      '" alt="" loading="lazy">' +
      icon("zoom-in") +
      '</span><span class="tx"><span class="dt">' +
      esc(d.date) +
      '</span><span class="storytitle">' +
      esc(d.t) +
      "</span><small>" +
      esc(d.arch) +
      "</small></span></button>",
  ).join("");
  const lb = $("#lb"),
    lbimg = $("#lbimg");
  function openDoc(id) {
    const d = docById[id];
    if (!d) return;
    lbimg.classList.remove("z");
    lbimg.querySelector("img").src = d.img;
    lbimg.querySelector("img").alt = d.t;
    $("#lbtxt").innerHTML =
      '<div class="pais" style="font-size:.75rem;letter-spacing:.2em;color:var(--gold2);font-weight:600">' +
      esc(d.date) +
      '</div><h3 class="cinzel">' +
      esc(d.t) +
      '</h3><p style="font-size:.88rem;color:var(--muted)">' +
      esc(d.arch) +
      "</p>" +
      (d.u
        ? '<p><a href="' + esc(d.u) + '" target="_blank" rel="noopener">↗ Ver en el archivo original</a></p>'
        : "") +
      (d.tr
        ? '<h4 class="cinzel" style="font-size:.85rem">Transcripción (original)</h4><p class="quote it">' +
          esc(d.tr) +
          "</p>"
        : "") +
      '<h4 class="cinzel" style="font-size:.85rem">' +
      (d.tr ? "Traducción al español" : "Qué dice") +
      '</h4><p class="quote">' +
      esc(d.es) +
      "</p>" +
      (d.proves && d.proves.length
        ? '<h4 class="cinzel" style="font-size:.85rem">Qué prueba</h4><ul class="facts">' +
          d.proves.map((x) => "<li>" + esc(x) + "</li>").join("") +
          "</ul>"
        : "") +
      (d.people.length
        ? '<h4 class="cinzel" style="font-size:.85rem">Personas</h4><div class="chips">' +
          d.people.map(chip).join("") +
          "</div>"
        : "") +
      '<p style="font-size:.8rem;color:var(--muted)">Tocá la imagen para hacer zoom.</p>';
    beforeDoc = document.activeElement;
    lb.classList.add("on");
    $("#lbclose").focus();
    lbimg.scrollTo(0, 0);
    $("#lbtxt").scrollTop = 0;
  }
  function closeDoc() {
    lb.classList.remove("on");
    beforeDoc?.focus({ preventScroll: true });
  }
  lbimg.addEventListener("click", () => lbimg.classList.toggle("z"));
  $("#lbclose").addEventListener("click", closeDoc);
  $("#lbtxt").addEventListener(
    "click",
    (e) => {
      if (e.target.closest("[data-person]")) closeDoc();
    },
    true,
  );
  document.addEventListener("keydown", (e) => {
    if (finder.open || picker.active || journey.active) return;
    const modal = lb.classList.contains("on") ? lb : drawer.classList.contains("on") ? drawer : null;
    if (e.key === "Escape") {
      if (modal === lb) closeDoc();
      else if (modal) closeDrawer();
      else {
        setMenu(false);
        hideHits();
        if (!$("#filters").hidden) setFilters(false);
        else if (shell.classList.contains("sheet")) shell.classList.remove("sheet");
        else if ($("#arbol").classList.contains("wide")) setWide(false);
        else if ($("#arbol.on") && selected) {
          save();
          showIndex();
          shell.classList.remove("sheet");
        }
      }
    }
    if (e.key === "Tab" && modal) {
      const items = modal.querySelectorAll('button,a[href],[tabindex="0"]'),
        first = items[0],
        last = items[items.length - 1];
      if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
    if (!modal && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      $("#find").click();
    }
    if (e.key === "Enter" && e.target === lbimg) lbimg.click();
  });

  /* ---------- Mysteries ---------- */
  $("#mgrid").innerHTML = MYSTERIES.map(
    (m, i) =>
      '<div class="myst"><div class="ico">' +
      String(i + 1).padStart(2, "0") +
      "</div><h3>" +
      esc(m.q) +
      "</h3><p>" +
      esc(m.d) +
      "</p>" +
      (m.sl
        ? '<p class="msl">Fuentes: ' +
          m.sl
            .map((x) => '<a href="' + x[1] + '" target="_blank" rel="noopener">' + esc(x[0]) + "</a>")
            .join(" · ") +
          "</p>"
        : "") +
      '<div class="chips">' +
      m.who.map(chip).join("") +
      "</div></div>",
  ).join("");

  /* ---------- Deep link ---------- */
  function fromURL() {
    const hash = location.hash.slice(1);
    if (drawer.classList.contains("on")) closeDrawer(false);
    if (lb.classList.contains("on")) closeDoc();
    if (hash.startsWith("viaje/")) {
      const [, start, end] = hash.split("/");
      showTab("arbol");
      if (view !== "tree") $('[data-view="tree"]').click();
      if (start !== end && allIds.includes(start) && allIds.includes(end)) travel(start, end);
      else history.replaceState(null, "", "#arbol");
    } else if (hash.startsWith("p-") && allIds.includes(hash.slice(2))) {
      showInTree(hash.slice(2), false);
      openPerson(hash.slice(2));
    } else showTab($$(".tab").some((s) => s.id === hash) ? hash : "inicio");
  }
  window.onpopstate = fromURL;
  fromURL();
})();
