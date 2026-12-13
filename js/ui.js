/*
 * CookFactory — interface : barre du haut, tickets, panneaux, labo de recettes,
 * encyclopédie animée, aménagement, bilan de journée, écran d'accueil.
 */
(() => {
  "use strict";
  const D = window.CF_DATA, G = window.CFGame, Dish = window.CFDish, Wd = window.CFWorld;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const money = (v) => `${Math.round(v).toLocaleString("fr-FR")} €`;
  const starsHTML = (v) => { const n = Math.round(v * 2) / 2; let s = ""; for (let i = 1; i <= 5; i++) s += n >= i ? "★" : n >= i - 0.5 ? "⯪" : "<i>★</i>"; return `<span class="stars">${s}</span>`; };
  const flag = (c) => c && D.CUISINES[c] ? `<span class="flag" style="--c:${D.CUISINES[c].color}">${D.CUISINES[c].name}</span>` : "";
  const dots = (n) => `<span class="dots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;
  const ROLE = { cook: "Cuisinier", waiter: "Serveur", bar: "Barman" };
  const CAT = { base: "Base", proteine: "Protéine", tech: "Technique", legume: "Légumes", sauce: "Sauce", garniture: "Garnitures" };

  /* ---------- toile animée réutilisable ---------- */
  const animated = new Set();
  function dishCanvas(recipe, size, still, silhouette) {
    const c = el("canvas");
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + "px";
    c._draw = (t) => {
      const x = c.getContext("2d");
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, size, size);
      Dish.draw(x, recipe, size, t, { dpr, still });
      if (silhouette) {
        // silhouette dorée, comme une gravure
        x.globalCompositeOperation = "source-in";
        const g = x.createLinearGradient(0, 0, 0, size);
        g.addColorStop(0, "rgba(246,223,160,0.55)"); g.addColorStop(1, "rgba(140,106,34,0.45)");
        x.fillStyle = g; x.fillRect(0, 0, size, size);
        x.globalCompositeOperation = "source-over";
        x.fillStyle = "rgba(255,240,200,0.9)"; x.font = `italic 800 ${size * 0.26}px Fraunces, Georgia, serif`; x.textAlign = "center"; x.textBaseline = "middle";
        x.fillText("?", size / 2, size * 0.5);
      }
    };
    c._draw(0);
    if (!still) animated.add(c);
    return c;
  }
  function ingCanvas(id, size) {
    const c = el("canvas");
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + "px";
    const x = c.getContext("2d");
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    Dish.drawIngredient(x, id, size, 0);
    return c;
  }
  function drinkCanvas(id, size, anim) {
    const c = el("canvas");
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + "px";
    c._draw = (t) => { const x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, size, size); Dish.drawDrink(x, id, size, t); };
    c._draw(0);
    if (anim) animated.add(c);
    return c;
  }
  function personCanvas(look, size = 48) {
    const c = el("canvas", "portrait");
    c.width = 16; c.height = 22;
    const x = c.getContext("2d");
    Wd.drawPerson(x, { x: 0, y: 0.56, look, dir: "down", phase: 0, mood: "happy" }, 0);
    c.style.width = size + "px"; c.style.height = size * 1.25 + "px";
    return c;
  }
  function furnitureCanvas(type) {
    const def = G.FUR[type];
    const c = el("canvas");
    c.width = c.height = 48;
    const x = c.getContext("2d");
    const f = { type, x: 0, y: 0 };
    x.save();
    const scale = 48 / (Math.max(def.w, def.h) * 16 + 16);
    x.scale(scale, scale);
    x.translate(8, 14);
    if (def.station) Wd.drawStation(x, f, 1, true);
    else if (type === "table2" || type === "table4") { Wd.drawTable(x, f, false); Wd.seatsOf(f).forEach((s) => Wd.chair(x, s.x * 16, s.y * 16, s.face)); }
    else if (type === "tabouret") Wd.drawStool(x, f);
    else Wd.drawDeco(x, f, 1, false);
    x.restore();
    return c;
  }

  /* ---------- notifications ---------- */
  function toast(msg) {
    const t = el("div", "toast", esc(msg));
    $("#toasts").append(t);
    setTimeout(() => t.remove(), 3300);
  }

  /* ================= ÉCRAN D'ACCUEIL ================= */
  let startShow = null, startTimer = 0;
  function legendRecipe(l) {
    const ING = G.ING;
    return { base: l.need.base, proteine: l.need.proteine, tech: l.need.tech, sauce: l.need.sauce, legumes: l.need.items.filter((i) => ING[i].cat === "legume"), garnitures: l.need.items.filter((i) => ING[i].cat === "garniture") };
  }
  function classicHint(c) {
    const ING = G.ING;
    const p = c.need.proteine !== "aucune" ? `, ${ING[c.need.proteine].name.toLowerCase()}` : "";
    return `${ING[c.need.base].name}${p}, ${G.TECH[c.need.tech].name.toLowerCase()}… et ${c.need.items.length + (c.need.sauce !== "nosauce" ? 1 : 0)} ingrédient(s) à deviner.`;
  }
  function showStart() {
    $("#start").hidden = false;
    $("#btn-continue").hidden = !G.hasSave();
    startShow = CFShowcase.create($("#start-bg"));
    let i = Math.floor(Math.random() * D.LEGENDS.length);
    const next = () => {
      const l = D.LEGENDS[i++ % D.LEGENDS.length];
      startShow.play({ recipe: legendRecipe(l), title: l.name, cuisine: l.c, legendary: true, kicker: D.CUISINES[l.c].name });
    };
    next();
    startTimer = setInterval(next, 7000);
  }
  function leaveStart() {
    clearInterval(startTimer);
    startShow && startShow.stop();
    $("#start").hidden = true;
    $("#app").hidden = false;
    boot();
  }
  $("#btn-new").addEventListener("click", () => { G.newGame(); leaveStart(); setTimeout(() => helpModal(), 300); });
  $("#btn-continue").addEventListener("click", () => { if (G.load()) leaveStart(); else { G.newGame(); leaveStart(); } });

  /* ================= BOUCLE ================= */
  const world = $("#world");
  const wctx = world.getContext("2d");
  let last = performance.now(), tab = "service", build = null, hover = null, hudAcc = 0;

  function boot() {
    renderPanel();
    renderHud();
    renderRail();
    requestAnimationFrame(loop);
  }
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    G.update(dt);
    G.render(wctx, dt, drawBuildGhost);
    hudAcc += dt;
    if (hudAcc > 0.25) { hudAcc = 0; renderHud(); updateRail(); if (tab === "service") updateServicePanel(); }
    const t = now / 1000;
    animated.forEach((c) => { if (!c.isConnected) animated.delete(c); else c._draw(t); });
    requestAnimationFrame(loop);
  }

  /* ---------- barre du haut ---------- */
  function renderHud() {
    const S = G.S, L = G.live;
    $("#hud-day").textContent = `Jour ${S.day}`;
    const h = L && L.open ? L.hour : null;
    $("#hud-clock").textContent = h == null ? "Fermé" : `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
    $("#hud-money").textContent = money(S.money);
    $("#hud-money").style.color = S.money < 0 ? "var(--red)" : "";
    $("#hud-stars").innerHTML = starsHTML(G.starsOf(S.rep)).replace('class="stars"', "");
    const open = L && L.open;
    $("#btn-open").hidden = !!open;
    $("#btn-boost").hidden = !open;
    $(".speed").style.visibility = open ? "visible" : "hidden";
    if (open) {
      $("#btn-boost").classList.toggle("is-cd", L.boostCd > 0);
      $("#btn-boost").textContent = L.boost > 0 ? `Coup de fouet ${Math.ceil(L.boost)} s` : L.boostCd > 0 ? `Prêt dans ${Math.ceil(L.boostCd)} s` : "Coup de fouet";
      $$(".speed button").forEach((b) => b.classList.toggle("is-on", L.paused ? b.dataset.speed === "0" : +b.dataset.speed === L.speed));
    }
  }
  $$(".speed button").forEach((b) => b.addEventListener("click", () => setSpeed(+b.dataset.speed)));
  function setSpeed(v) {
    const L = G.live;
    if (!L) return;
    if (v === 0) L.paused = !L.paused; else { L.paused = false; L.speed = v; }
    renderHud();
  }
  addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea")) return;
    if (e.code === "Space" && G.live && G.live.open) { e.preventDefault(); setSpeed(0); }
    if (e.key === "Escape") { if (!$("#modal").hidden) closeModal(); else if (build) setBuild(null); hidePop(); }
  });
  $("#btn-boost").addEventListener("click", () => { if (G.boost()) toast("Toute l'équipe accélère pendant 15 secondes !"); });
  $("#btn-open").addEventListener("click", () => {
    const S = G.S;
    if (!S.menu.length) { toast("Ta carte est vide : ajoute au moins un plat."); switchTab("carte"); return; }
    if (!S.staff.some((s) => s.role === "cook")) { toast("Il te faut au moins un cuisinier."); switchTab("equipe"); return; }
    if (!S.staff.some((s) => s.role === "waiter")) { toast("Il te faut au moins un serveur."); switchTab("equipe"); return; }
    const miss = G.missingStations();
    if (miss.length) toast(`Attention : il manque ${miss.map(stationName).join(", ")} pour certains plats.`);
    setBuild(null);
    G.startDay();
    switchTab("service");
    toast(`Jour ${S.day} : le restaurant est ouvert !`);
  });
  const stationName = (st) => (D.FURNITURE.find((f) => f.station === st) || {}).name || st;

  G.on((type, data) => {
    if (type === "money") renderHud();
    if (type === "tickets") renderRail();
    if (type === "end") setTimeout(() => endModal(data), 400);
    if (type === "day") { renderRail(); renderPanel(); }
  });

  /* ---------- tickets ---------- */
  function renderRail() {
    const L = G.live;
    const box = $("#rail");
    box.innerHTML = "";
    if (!L || !L.open) { box.append(el("div", "rail__empty", "Le restaurant est fermé. Prépare ta carte et ton équipe, puis clique sur « Ouvrir le restaurant ».")); $("#rail-count").textContent = ""; return; }
    const list = [...L.tickets].sort((a, b) => (b.prio || 0) - (a.prio || 0) || a.t - b.t);
    list.forEach((tk) => {
      const b = el("button", "ticket");
      b._tk = tk;
      const c = dishCanvas(tk.recipe, 44, true);
      b.append(c);
      b.insertAdjacentHTML("beforeend", `<b>${esc(tk.recipe.name)}</b><small data-st></small><div class="bar"><i></i></div>`);
      b.addEventListener("click", () => { G.prioritize(tk); toast(`« ${tk.recipe.name} » passe en priorité.`); });
      box.append(b);
    });
    L.drinks.forEach((d) => {
      const b = el("div", "ticket is-drink");
      b._dk = d;
      b.append(drinkCanvas(d.drink, 40, false));
      b.insertAdjacentHTML("beforeend", `<b>${esc(G.DRK[d.drink].name)}</b><small data-st></small>`);
      box.append(b);
    });
    if (!box.children.length) box.append(el("div", "rail__empty", "Aucune commande pour l'instant."));
    updateRail();
  }
  function updateRail() {
    const L = G.live;
    if (!L) return;
    $("#rail-count").textContent = L.open ? `${L.tickets.length} plat${L.tickets.length > 1 ? "s" : ""} · ${L.drinks.length} boisson${L.drinks.length > 1 ? "s" : ""}` : "";
    $$("#rail .ticket").forEach((b) => {
      if (b._tk) {
        const tk = b._tk;
        const st = G.TECH[tk.recipe.tech].station;
        const blocked = tk.status === "queued" && !G.stationsOf(st).length;
        b.classList.toggle("is-ready", tk.status === "ready");
        b.classList.toggle("is-prio", (tk.prio || 0) > 0);
        b.classList.toggle("is-blocked", blocked);
        const txt = blocked ? `Il manque : ${stationName(st)}` : { queued: "En attente", cooking: "En cuisine", plating: "Dressage", ready: "Prêt, à servir", carried: "En route" }[tk.status];
        b.querySelector("[data-st]").textContent = txt;
        b.querySelector(".bar i").style.width = (tk.status === "cooking" ? tk.progress * 100 : tk.status === "queued" ? 0 : 100) + "%";
      } else if (b._dk) {
        b.querySelector("[data-st]").textContent = { queued: "En attente", making: "Au bar", ready: "Prête" }[b._dk.status] || "";
      }
    });
  }

  /* ================= PANNEAUX ================= */
  $$(".tabs button").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  function switchTab(t) {
    if (t === "labo") { openLab(); return; }
    if (t === "encyclo") { openEncyclo(); return; }
    tab = t;
    $$(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
    if (t !== "amenager") setBuild(null);
    renderPanel();
  }
  function renderPanel() {
    const p = $("#panel");
    p.innerHTML = "";
    ({ service: panelService, carte: panelCarte, equipe: panelEquipe, amenager: panelAmenager }[tab] || panelService)(p);
  }

  /* ----- service ----- */
  function panelService(p) {
    const S = G.S, L = G.live;
    p.innerHTML = `<h2>${L && L.open ? "Service en cours" : "Préparation"}</h2>
      <p class="lead">${L && L.open ? "Clique sur un client pour lui offrir un verre s'il s'impatiente, ou sur un ticket pour le passer en priorité." : "Le restaurant est fermé : c'est le moment d'ajuster ta carte, d'embaucher et d'aménager."}</p>
      <div id="svc-warn"></div>
      <div class="card"><div class="row"><div class="grow"><b>Réputation</b><div class="tiny">Elle attire plus de clients et débloque de nouveaux ingrédients.</div></div>${starsHTML(G.starsOf(S.rep))}</div>
        <div class="meter" style="margin-top:8px"><i id="rep-meter" style="width:${(G.starsOf(S.rep) % 1) * 100}%"></i></div></div>
      <h3>L'équipe</h3><div id="svc-staff"></div>
      <h3>Salle</h3><div class="card" id="svc-room"></div>
      <h3>Avis du jour</h3><div class="reviews" id="svc-reviews"></div>`;
    updateServicePanel(true);
  }
  function updateServicePanel(full) {
    const S = G.S, L = G.live;
    const warn = $("#svc-warn");
    if (!warn) return;
    const w = [];
    G.missingStations().forEach((st) => w.push(`Un plat de ta carte demande un poste « ${stationName(st)} ». Achète-le dans Aménager.`));
    if (!S.menu.length) w.push("Ta carte est vide.");
    if (!S.staff.some((s) => s.role === "bar")) w.push("Sans barman, les clients ne commandent pas de boissons et le comptoir reste vide.");
    if (S.money < 0) w.push("Tu es dans le rouge : réduis tes dépenses ou augmente tes prix.");
    warn.innerHTML = w.map((t) => `<div class="warn">${esc(t)}</div>`).join("");
    const staffBox = $("#svc-staff");
    if (full || staffBox.children.length !== S.staff.length) {
      staffBox.innerHTML = "";
      S.staff.forEach((s) => {
        const c = el("div", "card row");
        c.dataset.sid = s.id;
        c.append(personCanvas(s.look, 32));
        c.insertAdjacentHTML("beforeend", `<div class="grow"><b>${esc(s.name)}</b> <span class="tiny">${ROLE[s.role]}</span><div class="tiny" data-doing>—</div><div class="meter" title="Fatigue"><i data-fat style="width:0%;background:#8e7cff"></i></div></div>`);
        staffBox.append(c);
      });
    }
    S.staff.forEach((s) => {
      const c = staffBox.querySelector(`[data-sid="${s.id}"]`);
      if (!c) return;
      const a = L && L.open ? L.agents.find((x) => x.id === s.id) : null;
      const doing = !a ? "Au repos" : !a.task ? "Disponible" : { cook: `Cuisine : ${a.task.ticket?.recipe.name || ""}`, deliver: "Apporte un plat", drinkdeliver: "Apporte une boisson", order: "Prend une commande", clean: "Débarrasse une table", drink: "Prépare une boisson" }[a.task.kind] || "Occupé";
      c.querySelector("[data-doing]").textContent = doing;
      c.querySelector("[data-fat]").style.width = (a ? Math.min(100, a.fatigue) : 0) + "%";
    });
    const room = $("#svc-room");
    if (L && L.open) {
      const waiting = L.groups.filter((g) => g.state === "waitingTable").length;
      const seated = L.groups.filter((g) => g.table && g.state !== "leaving").reduce((s, g) => s + g.size, 0);
      room.innerHTML = `<div class="row"><div class="grow">Clients installés</div><b>${seated} / ${G.seatsTotal()}</b></div><div class="row"><div class="grow">Groupes qui attendent une table</div><b>${waiting}</b></div><div class="row"><div class="grow">Servis aujourd'hui</div><b>${L.day.served}</b></div><div class="row"><div class="grow">Partis mécontents</div><b style="color:${L.day.lost ? "var(--red)" : ""}">${L.day.lost}</b></div><div class="row"><div class="grow">Recette du jour</div><b style="color:var(--gold)">${money(L.day.revenue + L.day.tips)}</b></div>`;
      const rv = $("#svc-reviews");
      if (rv.children.length !== L.day.reviews.length) rv.innerHTML = L.day.reviews.slice().reverse().map((r) => `<div class="review ${r.critic ? "is-critic" : ""}">${esc(r.text)}</div>`).join("");
    } else {
      room.innerHTML = `<div class="row"><div class="grow">Places assises</div><b>${G.seatsTotal()}</b></div><div class="row"><div class="grow">Plats à la carte</div><b>${S.menu.length} / ${G.MAX_MENU}</b></div><div class="row"><div class="grow">Ambiance (déco)</div><b>${G.decoScore()}</b></div>`;
      const rv = $("#svc-reviews");
      if (!rv.children.length) rv.innerHTML = `<div class="tiny">Les avis des clients apparaîtront ici pendant le service.</div>`;
    }
  }

  /* ----- carte ----- */
  function panelCarte(p) {
    const S = G.S;
    p.innerHTML = `<h2>La carte</h2><p class="lead">Jusqu'à ${G.MAX_MENU} plats. Les clients choisissent selon leurs goûts, leur budget et la qualité. Invente de nouveaux plats dans le Labo.</p><div id="carte-list"></div><h3>Boissons du bar</h3><div id="carte-drinks"></div>`;
    const list = $("#carte-list", p);
    if (!S.recipes.length) list.innerHTML = `<div class="tiny">Aucune recette. Ouvre le Labo pour en créer une.</div>`;
    S.recipes.slice().reverse().forEach((r) => {
      const on = S.menu.includes(r.id);
      const st = G.TECH[r.tech].station;
      const miss = !G.stationsOf(st).length;
      const card = el("div", "card menuitem");
      card.append(dishCanvas(r, 56, true));
      card.insertAdjacentHTML("beforeend", `<div><b>${esc(r.name)}</b><div class="row" style="gap:6px;margin-top:3px">${starsHTML(r.quality / 20)} ${flag(r.cuisine)}</div>
        <div class="tiny">Coût ${r.cost.toFixed(1)} € · ${G.TECH[r.tech].name}${miss ? ` · <span style="color:var(--red)">manque : ${esc(stationName(st))}</span>` : ""}</div></div>
        <div style="display:grid;gap:6px;justify-items:end"><button class="switch" role="switch" aria-checked="${on}" aria-label="À la carte"></button>
        <div class="price"><button data-d="-1" aria-label="Baisser le prix">−</button><span>${r.price} €</span><button data-d="1" aria-label="Monter le prix">+</button></div></div>`);
      card.addEventListener("click", (e) => {
        if (e.target.closest(".switch")) {
          if (on) S.menu = S.menu.filter((x) => x !== r.id);
          else if (S.menu.length >= G.MAX_MENU) { toast(`La carte est pleine (${G.MAX_MENU} plats). Retire un plat d'abord.`); return; }
          else S.menu.push(r.id);
          G.save(); renderPanel();
        }
        const d = e.target.closest("[data-d]");
        if (d) { r.price = Math.max(1, r.price + +d.dataset.d); G.save(); card.querySelector(".price span").textContent = r.price + " €"; }
      });
      list.append(card);
    });
    const dl = $("#carte-drinks", p);
    const lvl = G.unlockedLevel();
    D.DRINKS.forEach((d) => {
      const locked = d.lvl > lvl;
      const on = S.drinksMenu.includes(d.id);
      const c = el("div", "card row");
      c.append(drinkCanvas(d.id, 40, false));
      c.insertAdjacentHTML("beforeend", `<div class="grow"><b>${esc(d.name)}</b><div class="tiny">${locked ? `Débloqué à ${d.lvl + 1} étoiles` : `${d.price} € · coût ${d.cost} €`}</div></div>`);
      if (!locked) {
        const sw = el("button", "switch");
        sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(on)); sw.setAttribute("aria-label", d.name);
        sw.addEventListener("click", () => { S.drinksMenu = on ? S.drinksMenu.filter((x) => x !== d.id) : [...S.drinksMenu, d.id]; G.save(); renderPanel(); });
        c.append(sw);
      } else c.style.opacity = 0.5;
      dl.append(c);
    });
  }

  /* ----- équipe ----- */
  function panelEquipe(p) {
    const S = G.S, open = G.live && G.live.open;
    const total = S.staff.reduce((s, x) => s + x.salary, 0);
    p.innerHTML = `<h2>L'équipe</h2><p class="lead">Salaires : <b>${money(total)}</b> par jour, payés le soir. La vitesse, le talent et l'endurance de chacun comptent pendant le service.</p><div id="eq-list"></div>
      <h3>Candidats</h3><p class="tiny" style="margin-bottom:8px">De nouveaux candidats se présentent chaque jour. L'embauche coûte une journée de salaire.</p><div id="eq-cand"></div>
      <button class="btn btn--sm" id="eq-refresh" style="margin-top:8px">Voir d'autres candidats (50 €)</button>`;
    const card = (s, cand) => {
      const c = el("div", "card");
      const head = el("div", "row");
      head.append(personCanvas(s.look, 40));
      head.insertAdjacentHTML("beforeend", `<div class="grow"><b>${esc(s.name)}</b> <span class="tiny">${ROLE[s.role]}</span>${s.specialty ? `<div style="margin-top:3px">${flag(s.specialty)}</div>` : ""}</div><b style="color:var(--gold)">${s.salary} €/j</b>`);
      c.append(head);
      c.insertAdjacentHTML("beforeend", `<div class="stats"><span>Vitesse</span>${dots(s.speed)}<span>Talent</span>${dots(s.skill)}<span>Endurance</span>${dots(s.stamina)}</div>`);
      const act = el("div", "row");
      act.style.marginTop = "8px";
      if (cand) {
        const b = el("button", "btn btn--sm btn--primary", `Embaucher (${s.salary} €)`);
        b.disabled = S.money < s.salary;
        b.addEventListener("click", () => {
          if (S.staff.length >= 12) { toast("Ton équipe est au complet (12 personnes)."); return; }
          S.money -= s.salary;
          S.staff.push(s);
          S.candidates = S.candidates.filter((x) => x !== s);
          if (open) G.live.agents.push({ id: s.id, kind: "staff", staff: s, x: s.role === "cook" ? 5 : s.role === "bar" ? 25 : 14, y: s.role === "cook" ? 6 : s.role === "bar" ? 3 : 14, path: [], dir: "down", look: s.look, phase: 0, fatigue: 0, task: null });
          G.save(); renderPanel(); renderHud();
          toast(`${s.name} rejoint l'équipe !`);
        });
        act.append(b);
      } else {
        const b = el("button", "btn btn--sm btn--danger", "Renvoyer");
        b.disabled = open || S.staff.filter((x) => x.role === s.role).length <= (s.role === "bar" ? 0 : 1);
        b.title = open ? "Impossible pendant le service" : "";
        b.addEventListener("click", () => { S.staff = S.staff.filter((x) => x !== s); G.save(); renderPanel(); });
        act.append(b);
        act.insertAdjacentHTML("beforeend", `<span class="tiny grow" style="text-align:right">Expérience ${s.xp}</span>`);
      }
      c.append(act);
      return c;
    };
    S.staff.forEach((s) => $("#eq-list", p).append(card(s, false)));
    S.candidates.forEach((s) => $("#eq-cand", p).append(card(s, true)));
    $("#eq-refresh", p).addEventListener("click", () => { if (S.money < 50) return; S.money -= 50; G.rollCandidates(); G.save(); renderPanel(); renderHud(); });
  }

  /* ----- aménagement ----- */
  function panelAmenager(p) {
    const S = G.S;
    p.innerHTML = `<h2>Aménager</h2><p class="lead">Choisis un élément puis clique dans le restaurant pour le poser. Les postes vont en cuisine, les tables en salle, les tabourets devant le bar, les tableaux sur le mur du fond.</p>
      <div class="row" style="margin-bottom:10px"><button class="btn btn--sm ${build === "sell" ? "btn--primary" : ""}" id="am-sell">Vendre un élément (50 % remboursés)</button></div>
      <h3>Cuisine</h3><div class="cat" id="am-k"></div><h3>Salle et bar</h3><div class="cat" id="am-d"></div><h3>Décoration</h3><div class="cat" id="am-x"></div>`;
    D.FURNITURE.forEach((f) => {
      const b = el("button", "catitem" + (build === f.id ? " is-on" : ""));
      b.append(furnitureCanvas(f.id));
      b.insertAdjacentHTML("beforeend", `<b>${esc(f.name)}</b><small>${esc(f.desc)}</small><small style="color:var(--gold)">${f.cost} €</small>`);
      b.disabled = S.money < f.cost;
      b.addEventListener("click", () => { setBuild(build === f.id ? null : f.id); renderPanel(); });
      $(f.station ? "#am-k" : f.deco ? "#am-x" : "#am-d", p).append(b);
    });
    $("#am-sell", p).addEventListener("click", () => { setBuild(build === "sell" ? null : "sell"); renderPanel(); });
  }
  function setBuild(v) {
    build = v;
    $("#view").classList.toggle("is-build", !!v);
    const bar = $("#buildbar");
    if (!v) { bar.hidden = true; return; }
    bar.hidden = false;
    bar.innerHTML = v === "sell" ? `Clique sur un élément pour le vendre <button class="btn btn--sm" id="bb-x">Terminer</button>` : `Pose : <b>${esc(G.FUR[v].name)}</b> · ${G.FUR[v].cost} € <button class="btn btn--sm" id="bb-x">Terminer</button>`;
    $("#bb-x").addEventListener("click", () => { setBuild(null); renderPanel(); });
  }
  function worldPos(e) {
    const r = world.getBoundingClientRect();
    // la toile garde son ratio dans sa boîte (object-fit: contain)
    const ratio = 480 / 288, boxR = r.width / r.height;
    let w = r.width, h = r.height, ox = 0, oy = 0;
    if (boxR > ratio) { w = h * ratio; ox = (r.width - w) / 2; } else { h = w / ratio; oy = (r.height - h) / 2; }
    return { x: ((e.clientX - r.left - ox) / w) * 480, y: ((e.clientY - r.top - oy) / h) * 288 };
  }
  world.addEventListener("pointermove", (e) => { hover = worldPos(e); });
  world.addEventListener("pointerleave", () => { hover = null; });
  world.addEventListener("click", (e) => {
    const p = worldPos(e);
    const tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16);
    if (build === "sell") {
      const f = G.furnitureAt(tx, ty);
      if (f && G.sell(f)) { toast(`${G.FUR[f.type].name} vendu.`); renderPanel(); }
      return;
    }
    if (build) {
      const def = G.FUR[build];
      const ok = G.place(build, tx, ty);
      if (ok) { toast(`${def.name} installé.`); renderPanel(); }
      else toast(G.S.money < def.cost ? "Pas assez d'argent." : "Impossible de le poser ici.");
      return;
    }
    const h = G.hit(p.x, p.y);
    if (h) showPop(h, e); else hidePop();
  });
  function drawBuildGhost(x) {
    if (!build || !hover || build === "sell") {
      if (build === "sell" && hover) {
        const f = G.furnitureAt(Math.floor(hover.x / 16), Math.floor(hover.y / 16));
        if (f) { x.fillStyle = "rgba(255,90,95,0.35)"; Wd.footprint(f).forEach(([a, b]) => x.fillRect(a * 16, b * 16, 16, 16)); }
      }
      return;
    }
    const def = G.FUR[build];
    const tx = Math.floor(hover.x / 16), ty = Math.floor(hover.y / 16);
    const ok = Wd.canPlace(build, tx, ty, G.S.furniture);
    x.save();
    x.globalAlpha = 0.65;
    const f = { type: build, x: tx, y: ty };
    if (def.station) Wd.drawStation(x, f, 0, false);
    else if (build === "table2" || build === "table4") { Wd.drawTable(x, f, false); Wd.seatsOf(f).forEach((s) => Wd.chair(x, s.x * 16, s.y * 16, s.face)); }
    else if (build === "tabouret") Wd.drawStool(x, f);
    else Wd.drawDeco(x, f, 0, false);
    x.globalAlpha = 1;
    x.fillStyle = ok ? "rgba(76,210,122,0.28)" : "rgba(255,90,95,0.35)";
    Wd.footprint(f).forEach(([a, b]) => x.fillRect(a * 16, b * 16, 16, 16));
    if (def.station) { x.strokeStyle = ok ? "rgba(76,210,122,0.8)" : "rgba(255,90,95,0.8)"; x.strokeRect(tx * 16 + 0.5, (ty + 1) * 16 + 0.5, 15, 15); }
    x.restore();
  }

  /* ----- bulle d'info sur un client ou un employé ----- */
  function showPop(h, e) {
    const pop = $("#pop");
    const r = $("#view").getBoundingClientRect();
    pop.style.left = Math.min(r.width - 250, Math.max(8, e.clientX - r.left + 12)) + "px";
    pop.style.top = Math.min(r.height - 180, Math.max(8, e.clientY - r.top - 20)) + "px";
    if (h.kind === "group") {
      const g = h.g;
      const st = { arriving: "Arrive", waitingTable: "Attend une table", walking: "S'installe", reading: "Lit la carte", waitingOrder: "Attend qu'on prenne la commande", waitingFood: "Attend ses plats", waitingDrink: "Attend sa boisson", eating: "Mange", drinking: "Boit un verre", leaving: "S'en va" }[g.state];
      const favs = [...new Set(g.favs)].map(flag).join(" ");
      pop.innerHTML = `<h4>${esc(g.type.name)}${g.size > 1 ? ` · ${g.size} pers.` : ""}</h4><div class="tiny">${st}</div><div class="tiny" style="margin-top:4px">Aime : ${favs}</div><div class="tiny">Budget : ${g.type.budget} € par plat</div>
        <div class="meter"><i style="width:${Math.max(0, g.patience)}%;background:${g.patience > 50 ? "var(--green)" : g.patience > 25 ? "var(--gold)" : "var(--red)"}"></i></div>`;
      if (!g.offered && ["waitingTable", "waitingOrder", "waitingFood", "waitingDrink"].includes(g.state)) {
        const b = el("button", "btn btn--sm btn--primary", "Offrir un verre (8 €)");
        b.addEventListener("click", () => { if (G.offerDrink(g)) { toast("Un verre offert : ils patienteront plus longtemps."); hidePop(); } });
        pop.append(b);
      }
    } else {
      const s = h.a.staff;
      pop.innerHTML = `<h4>${esc(s.name)} · ${ROLE[s.role]}</h4><div class="stats"><span>Vitesse</span>${dots(s.speed)}<span>Talent</span>${dots(s.skill)}<span>Endurance</span>${dots(s.stamina)}</div><div class="tiny" style="margin-top:8px">Fatigue</div><div class="meter"><i style="width:${Math.min(100, h.a.fatigue)}%;background:#8e7cff"></i></div>`;
    }
    pop.hidden = false;
  }
  function hidePop() { $("#pop").hidden = true; }

  /* ================= FENÊTRES ================= */
  function openModal(html, narrow) {
    $("#modal-body").innerHTML = "";
    if (typeof html === "string") $("#modal-body").innerHTML = html; else $("#modal-body").append(html);
    $(".modal__box").classList.toggle("is-narrow", !!narrow);
    $("#modal").hidden = false;
    if (G.live && G.live.open && !G.live.paused) { G.live.paused = true; G.live._autoPaused = true; renderHud(); }
  }
  function closeModal() {
    $("#modal").hidden = true;
    $("#modal-body").innerHTML = "";
    if (G.live && G.live._autoPaused) { G.live.paused = false; G.live._autoPaused = false; renderHud(); }
  }
  $("#modal-close").addEventListener("click", closeModal);
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });

  /* ----- présentation plein écran ----- */
  let show = null;
  function playShow(o, actions = []) {
    const box = $("#show");
    box.hidden = false;
    if (!show) show = CFShowcase.create($("#show-canvas"));
    show.play(o);
    const act = $("#show-actions");
    act.innerHTML = "";
    [...actions, { label: "Continuer", primary: !actions.length, fn: () => {} }].forEach((a) => {
      const b = el("button", "btn btn--big" + (a.primary ? " btn--primary" : ""), esc(a.label));
      b.addEventListener("click", () => { box.hidden = true; show.stop(); a.fn(); });
      act.append(b);
    });
    if (G.live && G.live.open && !G.live.paused) { G.live.paused = true; G.live._showPaused = true; }
    const resume = () => { if (G.live && G.live._showPaused) { G.live.paused = false; G.live._showPaused = false; } };
    $$("button", act).forEach((b) => b.addEventListener("click", resume));
  }
  addEventListener("resize", () => { if (show && !$("#show").hidden) show.resize(); });

  /* ----- labo de recettes ----- */
  const draft = { base: "riz", proteine: "poulet", tech: "saute", legumes: [], sauce: "soja", garnitures: [] };
  let labStep = "base", labName = "", labNameEdited = false;
  function openLab() {
    const box = el("div");
    box.innerHTML = `<h2>Labo de recettes</h2><p class="muted">Compose ton plat étape par étape. L'aperçu, la note et le nom changent en direct. Certaines combinaisons cachent des recettes légendaires.</p><span class="divider"></span>
      <div class="lab"><div><div class="lab__steps" id="lab-steps"></div><div class="ings" id="lab-ings"></div></div>
      <div class="lab__preview"><div class="lab__stage" id="lab-stage"></div><input class="lab__name" id="lab-name" maxlength="48" aria-label="Nom du plat">
      <div class="row">${"<span id='lab-stars'></span>"}<span id="lab-flag"></span><span class="grow"></span><span class="tiny" id="lab-cost"></span></div>
      <div class="notes" id="lab-notes"></div><div id="lab-hint"></div>
      <button class="btn btn--big btn--primary" id="lab-create">Créer la recette</button></div></div>`;
    openModal(box);
    const stage = $("#lab-stage");
    const c = el("canvas");
    stage.append(c);
    const sizeC = () => { const w = stage.clientWidth - 12; const dpr = Math.min(2, devicePixelRatio || 1); c.width = c.height = Math.round(w * dpr); c.style.width = c.style.height = w + "px"; c._size = w; c._dpr = dpr; };
    sizeC();
    c._draw = (t) => { const x = c.getContext("2d"); x.setTransform(c._dpr, 0, 0, c._dpr, 0, 0); x.clearRect(0, 0, c._size, c._size); Dish.draw(x, draft, c._size, t, { dpr: c._dpr }); };
    animated.add(c);
    $("#lab-name").addEventListener("input", (e) => { labName = e.target.value; labNameEdited = true; });
    $("#lab-create").addEventListener("click", createRecipe);
    renderLab();
  }
  function renderLab() {
    const lvl = G.unlockedLevel();
    const steps = ["base", "proteine", "tech", "legume", "sauce", "garniture"];
    const stepsBox = $("#lab-steps");
    if (!stepsBox) return;
    stepsBox.innerHTML = "";
    steps.forEach((s) => {
      const b = el("button", (labStep === s ? "is-on " : "") + "is-done", CAT[s] + (s === "legume" ? ` ${draft.legumes.length}/3` : s === "garniture" ? ` ${draft.garnitures.length}/3` : ""));
      b.addEventListener("click", () => { labStep = s; renderLab(); });
      stepsBox.append(b);
    });
    const box = $("#lab-ings");
    box.innerHTML = "";
    if (labStep === "tech") {
      D.TECHNIQUES.forEach((t) => {
        const on = draft.tech === t.id;
        const has = G.stationsOf(t.station).length > 0;
        const b = el("button", "ing" + (on ? " is-on" : ""));
        b.append(furnitureCanvas(D.FURNITURE.find((f) => f.station === t.station).id));
        b.firstChild.style.width = b.firstChild.style.height = "64px";
        b.insertAdjacentHTML("beforeend", `<b>${esc(t.name)}</b><small>${esc(t.desc)}</small><small style="color:${has ? "var(--green)" : "var(--red)"}">${has ? "Poste installé" : "Poste à acheter"}</small>`);
        b.addEventListener("click", () => { draft.tech = t.id; refreshLab(); renderLab(); });
        box.append(b);
      });
    } else {
      D.INGREDIENTS.filter((i) => i.cat === labStep).forEach((i) => {
        const multi = labStep === "legume" || labStep === "garniture";
        const arr = labStep === "legume" ? draft.legumes : draft.garnitures;
        const key = { base: "base", proteine: "proteine", sauce: "sauce" }[labStep];
        const on = multi ? arr.includes(i.id) : draft[key] === i.id;
        const locked = i.lvl > lvl;
        const b = el("button", "ing" + (on ? " is-on" : "") + (locked ? " is-locked" : ""));
        b.append(ingCanvas(i.id, 72));
        b.insertAdjacentHTML("beforeend", `<b>${esc(i.name)}</b><small>${i.c.slice(0, 2).map((c) => D.CUISINES[c].name).join(", ") || "—"}</small>${locked ? `<span class="lock">★${i.lvl + 1}</span>` : ""}`);
        b.title = locked ? `Débloqué à ${i.lvl + 1} étoiles de réputation` : "";
        b.addEventListener("click", () => {
          if (locked) { toast(`${i.name} se débloque à ${i.lvl + 1} étoiles de réputation.`); return; }
          if (multi) {
            if (on) arr.splice(arr.indexOf(i.id), 1);
            else if (arr.length >= 3) { toast("Trois au maximum."); return; }
            else arr.push(i.id);
          } else draft[key] = i.id;
          refreshLab();
          renderLab();
        });
        box.append(b);
      });
    }
    refreshLab();
  }
  function refreshLab() {
    const ev = G.evaluate(draft);
    if (!labNameEdited) labName = ev.legend && G.S.legends.includes(ev.legend.id) ? ev.legend.name : ev.classic ? ev.classic.name : G.autoName(draft);
    const nameInput = $("#lab-name");
    if (!nameInput) return;
    if (document.activeElement !== nameInput) nameInput.value = labName;
    $("#lab-stars").innerHTML = starsHTML(ev.stars) + ` <b>${ev.quality}</b><span class="tiny">/100</span>`;
    $("#lab-flag").innerHTML = flag(ev.cuisine);
    $("#lab-cost").textContent = `coût ${ev.cost.toFixed(1)} € · prix conseillé ${ev.price} €`;
    $("#lab-notes").innerHTML = ev.notes.map((n) => `<div class="${n.good ? "good" : "bad"}">${n.good ? "＋" : "−"} ${esc(n.text)}</div>`).join("") || `<div class="tiny">Harmonie ${ev.parts.harmony} · technique ${ev.parts.techPts} · équilibre ${ev.parts.balance}</div>`;
    const close = G.legendCloseness(draft);
    const known = close.legend && G.S.legends.includes(close.legend.id);
    $("#lab-hint").innerHTML = ev.legend ? `<div class="hint">✦ Ce plat est une recette légendaire${G.S.legends.includes(ev.legend.id) ? " déjà découverte" : " !"}</div>`
      : close.score >= 0.6 && !known ? `<div class="hint">✦ Ça sent la recette légendaire… ${esc(close.legend.hint)}</div>`
      : ev.classic ? `<div class="hint">📖 ${esc(ev.classic.name)} : un classique du répertoire${(G.S.classics || []).includes(ev.classic.id) ? " déjà découvert" : " !"}</div>`
      : (() => { const cc = G.classicCloseness(draft); return cc.score >= 0.7 ? `<div class="hint">📖 On s'approche d'un classique : « ${esc(cc.classic.name)} »</div>` : ""; })();
    const has = G.stationsOf(G.TECH[draft.tech].station).length > 0;
    $("#lab-create").textContent = has ? "Créer la recette" : `Créer (il faudra un poste « ${stationName(G.TECH[draft.tech].station)} »)`;
  }
  function createRecipe() {
    const S = G.S;
    const dup = S.recipes.find((r) => JSON.stringify([r.base, r.proteine, r.tech, [...r.legumes].sort(), r.sauce, [...r.garnitures].sort()]) === JSON.stringify([draft.base, draft.proteine, draft.tech, [...draft.legumes].sort(), draft.sauce, [...draft.garnitures].sort()]));
    if (dup) { toast(`Tu as déjà cette recette : « ${dup.name} ».`); return; }
    const { rec, newLegend, newClassic, ev } = G.addRecipe(draft, labName.trim() || null);
    labNameEdited = false;
    closeModal();
    const addToMenu = () => { if (S.menu.length < G.MAX_MENU && !S.menu.includes(rec.id)) { S.menu.push(rec.id); G.save(); toast(`« ${rec.name} » est à la carte.`); } else toast("La carte est pleine : retire un plat dans l'onglet Carte."); if (tab === "carte") renderPanel(); };
    playShow({
      recipe: rec, title: rec.name, cuisine: rec.cuisine, legendary: newLegend || !!ev.legend, stars: rec.quality / 20,
      kicker: newLegend ? "Recette légendaire découverte !" : newClassic ? `Classique découvert · ${(S.classics || []).length}/${D.CLASSICS.length}` : "Nouvelle recette",
      subtitle: `${D.CUISINES[rec.cuisine].name} · qualité ${rec.quality}/100 · prix conseillé ${rec.price} €`,
    }, [{ label: "Ajouter à la carte", primary: true, fn: addToMenu }]);
    if (newLegend) renderHud();
  }

  /* ----- encyclopédie ----- */
  let encTab = "legend";
  function openEncyclo() {
    const box = el("div");
    box.innerHTML = `<h2>Encyclopédie des plats</h2><p class="muted">Tous les plats, ingrédients et boissons, animés. Clique sur un plat pour le voir en grand.</p><span class="divider"></span><div class="encyclo__tabs" id="enc-tabs"></div><div class="grid" id="enc-grid"></div>`;
    openModal(box);
    renderEncyclo();
  }
  function renderEncyclo() {
    const S = G.S;
    const tabs = $("#enc-tabs");
    if (!tabs) return;
    tabs.innerHTML = "";
    [["legend", `Légendaires ${S.legends.length}/${D.LEGENDS.length}`], ["classic", `Répertoire ${(S.classics || []).length}/${D.CLASSICS.length}`], ["mine", `Mes plats ${S.recipes.length}`], ["ing", "Ingrédients"], ["drinks", "Boissons"]].forEach(([k, label]) => {
      const b = el("button", encTab === k ? "is-on" : "", esc(label));
      b.addEventListener("click", () => { encTab = k; renderEncyclo(); });
      tabs.append(b);
    });
    const grid = $("#enc-grid");
    grid.innerHTML = "";
    if (encTab === "legend") {
      D.LEGENDS.forEach((l) => {
        const found = S.legends.includes(l.id);
        const b = el("button", "entry" + (found ? " is-legend" : " is-locked"));
        b.append(dishCanvas(legendRecipe(l), 160, !found, !found));
        b.insertAdjacentHTML("beforeend", `<b>${found ? esc(l.name) : "Recette secrète"}</b>${flag(l.c)}<small>${found ? esc(l.story) : "Indice : " + esc(l.hint)}</small>`);
        if (found) b.addEventListener("click", () => playShow({ recipe: legendRecipe(l), title: l.name, cuisine: l.c, legendary: true, stars: 5, kicker: "Recette légendaire", subtitle: l.story }));
        grid.append(b);
      });
    } else if (encTab === "classic") {
      const found = new Set(S.classics || []);
      Object.keys(D.CUISINES).forEach((ck) => {
        const list = D.CLASSICS.filter((c) => c.c === ck);
        if (!list.length) return;
        grid.insertAdjacentHTML("beforeend", `<h3 style="grid-column:1/-1;margin:8px 0 0;font:800 18px var(--title)">${flag(ck)} ${esc(D.CUISINES[ck].name)} <small class="tiny">${list.filter((c) => found.has(c.id)).length}/${list.length}</small></h3>`);
        list.forEach((c) => {
          const ok = found.has(c.id);
          const b = el("button", "entry" + (ok ? "" : " is-locked"));
          b.append(dishCanvas(legendRecipe(c), 160, !ok, !ok));
          b.insertAdjacentHTML("beforeend", `<b>${esc(c.name)}</b><small>${ok ? "Découvert : il est dans « Mes plats »." : "Indice : " + esc(classicHint(c))}</small>`);
          if (ok) b.addEventListener("click", () => playShow({ recipe: legendRecipe(c), title: c.name, cuisine: c.c, legendary: false, stars: 4, kicker: "Classique du répertoire", subtitle: D.CUISINES[c.c].name }));
          grid.append(b);
        });
      });
    } else if (encTab === "mine") {
      if (!S.recipes.length) grid.innerHTML = `<p class="tiny">Aucune recette pour l'instant.</p>`;
      S.recipes.slice().reverse().forEach((r) => {
        const b = el("button", "entry" + (r.legend ? " is-legend" : ""));
        b.append(dishCanvas(r, 160));
        b.insertAdjacentHTML("beforeend", `<b>${esc(r.name)}</b><div class="row" style="gap:6px">${starsHTML(r.quality / 20)}${flag(r.cuisine)}</div><small>${esc(G.TECH[r.tech].name)} · ${r.price} € · créé le jour ${r.created}</small>`);
        b.addEventListener("click", () => playShow({ recipe: r, title: r.name, cuisine: r.cuisine, legendary: !!r.legend, stars: r.quality / 20, kicker: r.legend ? "Recette légendaire" : "Ta recette", subtitle: `${D.CUISINES[r.cuisine].name} · qualité ${r.quality}/100` }));
        grid.append(b);
      });
    } else if (encTab === "ing") {
      const lvl = G.unlockedLevel();
      ["base", "proteine", "legume", "sauce", "garniture"].forEach((cat) => {
        grid.insertAdjacentHTML("beforeend", `<h3 style="grid-column:1/-1;margin:8px 0 0;font:800 18px var(--title)">${CAT[cat]}</h3>`);
        D.INGREDIENTS.filter((i) => i.cat === cat && i.look.kind !== "none").forEach((i) => {
          const b = el("div", "entry" + (i.lvl > lvl ? " is-locked" : ""));
          const c = ingCanvas(i.id, 160);
          b.append(c);
          const p = i.p;
          b.insertAdjacentHTML("beforeend", `<b>${esc(i.name)}</b><small>${i.c.map((c) => D.CUISINES[c].name).join(" · ") || "—"}</small><small>${i.lvl > lvl ? `Débloqué à ${i.lvl + 1} étoiles` : `Coût ${i.cost} €`}</small>
            <div class="stats" style="grid-template-columns:52px 1fr"><span>Umami</span><div class="meter"><i style="width:${p.um * 33}%"></i></div><span>Épicé</span><div class="meter"><i style="width:${p.ep * 33}%;background:var(--red)"></i></div><span>Fraîcheur</span><div class="meter"><i style="width:${p.fr * 33}%;background:var(--green)"></i></div></div>`);
          grid.append(b);
        });
      });
    } else {
      const lvl = G.unlockedLevel();
      D.DRINKS.forEach((d) => {
        const b = el("div", "entry" + (d.lvl > lvl ? " is-locked" : ""));
        b.append(drinkCanvas(d.id, 160, true));
        b.insertAdjacentHTML("beforeend", `<b>${esc(d.name)}</b><small>${d.lvl > lvl ? `Débloquée à ${d.lvl + 1} étoiles` : `${d.price} € · coût ${d.cost} €`}</small>`);
        grid.append(b);
      });
    }
  }

  /* ----- bilan de fin de journée ----- */
  function endModal(r) {
    const box = el("div");
    const sign = (v) => (v >= 0 ? "+" : "−") + money(Math.abs(v));
    const line = (label, v) => `<div class="line"><span>${label}</span><i></i><span>${v}</span></div>`;
    box.innerHTML = `<h2>Bilan du jour ${r.day}</h2><p>Le restaurant a fermé ses portes. Voici l'addition de la journée.</p><span class="divider"></span>
      <div class="end-grid">
        <div class="receipt">
          <h4>CookFactory</h4><div class="sub">Jour ${r.day} · ${r.served} couvert${r.served > 1 ? "s" : ""}</div>
          ${line("Recettes", money(r.revenue))}
          ${line("Pourboires", money(r.tips))}
          ${line("Ingrédients", "−" + money(r.costs))}
          ${line("Salaires", "−" + money(r.salaries))}
          <div class="line total"><span>Bénéfice</span><i></i><span>${sign(r.profit)}</span></div>
          <div class="stamp ${r.profit >= 0 ? "is-pos" : "is-neg"}">${r.profit >= 0 ? "Payé" : "Dans le rouge"}</div>
          <div class="line" style="margin-top:14px"><span>Clients servis</span><i></i><span>${r.served} / ${r.served + r.lost}</span></div>
          ${r.sat ? line("Satisfaction", Math.round(r.sat) + " / 100") : ""}
          <div class="line"><span>Réputation</span><i></i>${starsHTML(r.stars)}</div>
        </div>
        <div>
          ${r.ups.length ? `<h3>L'équipe progresse</h3>${r.ups.map((u) => `<div class="ok">${esc(u)}</div>`).join("")}` : ""}
          <h3>Avis des clients</h3>
          <div class="reviews">${r.reviews.map((v) => `<div class="review ${v.critic ? "is-critic" : ""}">${esc(v.text)}</div>`).join("") || '<div class="tiny">Aucun avis aujourd\'hui.</div>'}</div>
          <div class="row" style="margin-top:20px;justify-content:flex-end"><button class="btn btn--big btn--primary" id="end-ok">Préparer le jour ${r.day + 1}</button></div>
        </div>
      </div>`;
    openModal(box, false);
    $("#end-ok").addEventListener("click", () => { closeModal(); renderPanel(); renderRail(); renderHud(); });
  }

  /* ----- aide ----- */
  function helpModal() {
    openModal(`<h2>Bienvenue dans CookFactory</h2>
      <p>Tu reprends un petit restaurant de cuisine du monde. Une journée de service dure de 11 h à 23 h, soit environ 4 minutes.</p><span class="divider"></span>
      <div class="card"><b>1. Prépare</b><div class="tiny">La carte contient déjà 3 plats. Crée-en d'autres dans le <b>Labo</b>, règle les prix dans <b>Carte</b>, embauche dans <b>Équipe</b>, ajoute tables et postes dans <b>Aménager</b>.</div></div>
      <div class="card"><b>2. Ouvre le restaurant</b><div class="tiny">Les clients arrivent, s'installent et lèvent la main. Les serveurs prennent les commandes, les cuisiniers cuisinent sur le bon poste, puis les plats sont servis.</div></div>
      <div class="card"><b>3. Interviens</b><div class="tiny">Change la vitesse, clique sur un ticket pour le passer en priorité, lance un <b>Coup de fouet</b>, ou clique sur un client impatient pour lui offrir un verre.</div></div>
      <div class="card"><b>4. Progresse</b><div class="tiny">Des clients heureux font monter ta réputation. Chaque étoile débloque des ingrédients et des boissons. Douze recettes légendaires sont cachées : l'Encyclopédie donne des indices.</div></div>
      <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn btn--big btn--primary" id="help-ok">C'est parti</button></div>`, true);
    $("#help-ok").addEventListener("click", closeModal);
  }

  /* ---------- démarrage ---------- */
  window.CFUI = { toast, playShow, openLab, openEncyclo };
  Wd.loadSprites().finally(showStart);
})();
