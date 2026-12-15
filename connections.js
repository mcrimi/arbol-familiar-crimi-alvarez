function createConnectionPicker({ people, getPath, start, icon, esc, norm, yearOf }) {
  const byId = new Map(people.map((p) => [p.id, p]));
  const alphabetical = [...people].sort((a, b) => a.n.localeCompare(b.n, "es"));
  const dialog = document.createElement("dialog");
  dialog.className = "connection-picker";
  dialog.setAttribute("aria-labelledby", "connection-title");
  dialog.innerHTML = `
    <header>
      <span class="eyebrow">${icon("route")} Lazos familiares</span>
      <button class="round" aria-label="Cerrar" data-close>${icon("x")}</button>
    </header>
    <h2 id="connection-title">Conectar a dos personas</h2>
    <div class="connection-plan">
      <div class="connection-pair">
        <button class="connection-stop" autofocus></button>
        <button class="round connection-swap" aria-label="Invertir el camino" title="Invertir el camino">
          <svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
            <path d="M3 8l4-4 4 4M7 4v16M13 16l4 4 4-4M17 20V4"/>
          </svg>
        </button>
        <button class="connection-stop"></button>
      </div>
      <div class="connection-actions">
        <span class="connection-count" role="status"></span>
        <button class="btn" data-start>Recorrer el camino ${icon("arrow-right")}</button>
      </div>
    </div>
    <div class="connection-search" hidden>
      <div class="connection-query">
        <button class="round" aria-label="Volver" data-back>${icon("arrow-left")}</button>
        <input class="search" type="search" aria-label="Buscar por nombre o apellido" placeholder="Nombre o apellido" autocomplete="off">
      </div>
      <div class="connection-results" role="status"></div>
      <div class="connection-list"></div>
    </div>`;
  document.body.append(dialog);

  const find = (s) => dialog.querySelector(s);
  const title = find("h2"),
    plan = find(".connection-plan"),
    search = find(".connection-search"),
    stops = [...dialog.querySelectorAll(".connection-stop")],
    reverse = find(".connection-swap"),
    submit = find("[data-start]"),
    input = find("input"),
    list = find(".connection-list");
  let pair, editing;

  function person(p) {
    const born = yearOf(p.born),
      died = yearOf(p.died);
    const dates = born && died ? born + " – " + died : born || (died && "† " + died);
    const detail = [`Generación ${p.g}`, dates, p.bp || (!dates && p.tag)].filter(Boolean).join(" · ");
    return `<span class="connection-person"><b>${esc(p.n)}</b><small>${esc(detail)}</small></span>`;
  }

  function render() {
    reverse.setAttribute(
      "aria-label",
      `Invertir el camino. Ahora va de ${byId.get(pair[0]).n} a ${byId.get(pair[1]).n}`,
    );
    stops.forEach((button, i) => {
      const p = byId.get(pair[i]);
      button.innerHTML = `<span><span class="connection-label">${i ? "Hasta" : "Desde"}</span>
        ${person(p)}</span>${icon("search")}`;
      button.title = i ? "Cambiar destino" : "Cambiar origen";
    });
    const count = getPath(...pair).length - 1;
    submit.disabled = count < 1;
    find(".connection-count").innerHTML =
      `${icon("waypoints")} ${count > 0 ? count + (count === 1 ? " vínculo" : " vínculos") : "Sin camino conocido"}`;
  }

  function results() {
    const tokens = norm(input.value.trim()).split(/\s+/);
    const matches = alphabetical.filter((p) => tokens.every((t) => norm(p.n).includes(t)));
    find(".connection-results").textContent = matches.length
      ? matches.length + (matches.length === 1 ? " persona" : " personas")
      : "No encontramos a nadie con ese nombre.";
    list.innerHTML = matches
      .map(
        (p) => `<button data-id="${esc(p.id)}" aria-pressed="${p.id === pair[editing]}">
      ${person(p)}${
        p.id === pair[1 - editing]
          ? '<span class="connection-invert">Invertir</span>'
          : icon(p.id === pair[editing] ? "check" : "chevron-right")
      }</button>`,
      )
      .join("");
    list.scrollTop = 0;
  }
  function showPlan() {
    title.textContent = "Conectar a dos personas";
    search.hidden = true;
    plan.hidden = false;
    render();
    dialog.scrollTop = 0;
    if (dialog.open) stops[editing].focus();
  }
  stops.forEach((button, i) => {
    button.onclick = () => {
      editing = i;
      title.textContent = i ? "Elegir destino" : "Elegir origen";
      plan.hidden = true;
      search.hidden = false;
      input.value = "";
      results();
      dialog.scrollTop = 0;
      input.focus();
    };
  });
  input.oninput = results;
  input.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter") list.firstElementChild?.click();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      list.firstElementChild?.focus();
    }
  };
  list.onkeydown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (e.key === "ArrowDown") e.target.nextElementSibling?.focus();
      else (e.target.previousElementSibling || input).focus();
    }
  };
  list.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.dataset.id === pair[1 - editing]) pair.reverse();
    else pair[editing] = button.dataset.id;
    showPlan();
  };
  find("[data-back]").onclick = showPlan;
  find("[data-close]").onclick = () => dialog.close();
  dialog.oncancel = (e) => {
    if (search.hidden) return;
    e.preventDefault();
    showPlan();
  };
  dialog.onclick = (e) => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      dialog.close();
  };
  reverse.onclick = () => {
    pair.reverse();
    render();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      reverse.firstElementChild.animate?.(
        [{ transform: "rotate(180deg)" }, { transform: "rotate(0)" }],
        330,
      );
      stops.forEach((button, i) => {
        const content = button.querySelector(".connection-person");
        content.animate?.(
          [
            { transform: `translateY(${i ? -16 : 16}px)`, opacity: 0 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 300, easing: "ease-out" },
        );
      });
    }
  };
  submit.onclick = () => {
    dialog.close();
    start(...pair);
  };
  return {
    open(selectedId) {
      const from = byId.has(selectedId) ? selectedId : "andrea";
      pair = [from, from === "lea" ? "andrea" : "lea"];
      showPlan();
      dialog.showModal();
    },
    get active() {
      return dialog.open;
    },
  };
}
