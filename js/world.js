/*
 * CookFactory — le restaurant en pixel art, vue 3/4.
 * Plan (30 × 18 cases de 16 px), zones, chemins, et rendu de tout ce qui se
 * voit : sols, murs, postes, tables, déco, personnages, bulles, lumière du soir.
 */
window.CFWorld = (() => {
  "use strict";
  const T = 16, COLS = 30, ROWS = 18, W = COLS * T, H = ROWS * T;
  const D = window.CF_DATA;
  const FUR = Object.fromEntries(D.FURNITURE.map((f) => [f.id, f]));

  /* ---------- plan ---------- */
  const DOOR = [14, 15];
  const PASS_SLOTS = [3, 4, 5, 6, 7];           // comptoir de la passe : x = 10
  const BAR_X0 = 21, BAR_X1 = 28;                // comptoir du bar : y = 4
  const BAR_PICK = { x: 28, y: 5 };              // où le serveur prend les boissons
  const HOST = { x: 14, y: 15 };                 // où les clients attendent

  function zoneAt(x, y) {
    if (x <= 0 || x >= COLS - 1 || y <= 1 || y >= ROWS - 1) return "wall";
    if (x <= 9 && y <= 8) return "kitchen";
    if (x <= 9 && y === 9) return "wall";
    if (x === 10 && y <= 9) return y >= 3 && y <= 7 ? "pass" : "wall";
    if (x >= 20 && y <= 4) {
      if (x === 20) return "wall";
      return y === 4 ? "barcounter" : "barback";
    }
    if (y === 5 && x >= BAR_X0 && x <= BAR_X1 - 1) return "barseat";
    return "dining";
  }
  // cases réservées au passage (pas de construction)
  function reserved(x, y) {
    if (x === 11 && y >= 2 && y <= 8) return true;          // devant la passe
    if (y >= 15 && x >= 12 && x <= 17) return true;         // entrée
    if (x === BAR_PICK.x && y === BAR_PICK.y) return true;
    if (y === 6 && x >= BAR_X0 && x <= BAR_X1) return true;  // derrière les tabourets
    return false;
  }

  /* occupation des cases par le mobilier */
  function footprint(f) {
    const def = FUR[f.type];
    const cells = [];
    for (let dy = 0; dy < def.h; dy++) for (let dx = 0; dx < def.w; dx++) cells.push([f.x + dx, f.y + dy]);
    return cells;
  }
  function seatsOf(f) {
    if (f.type === "table2") return [{ x: f.x, y: f.y, face: "right" }, { x: f.x + 2, y: f.y, face: "left" }];
    if (f.type === "table4") return [{ x: f.x, y: f.y, face: "down" }, { x: f.x + 1, y: f.y, face: "down" }, { x: f.x, y: f.y + 2, face: "up" }, { x: f.x + 1, y: f.y + 2, face: "up" }];
    if (f.type === "tabouret") return [{ x: f.x, y: f.y, face: "up" }];
    return [];
  }
  function tableCells(f) {
    if (f.type === "table2") return [[f.x + 1, f.y]];
    if (f.type === "table4") return [[f.x, f.y + 1], [f.x + 1, f.y + 1]];
    return [];
  }
  function serviceSpots(f) {
    if (f.type === "table2") return [[f.x + 1, f.y + 1], [f.x + 1, f.y - 1]];
    if (f.type === "table4") return [[f.x - 1, f.y + 1], [f.x + 2, f.y + 1]];
    return [];
  }
  function stationSpot(f) { return [f.x, f.y + 1]; }

  function buildGrid(furniture) {
    const g = new Uint8Array(COLS * ROWS); // 1 = bloqué
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const z = zoneAt(x, y);
      if (z === "wall" || z === "pass" || z === "barcounter") g[y * COLS + x] = 1;
    }
    DOOR.forEach((x) => { g[(ROWS - 1) * COLS + x] = 0; });
    furniture.forEach((f) => {
      const def = FUR[f.type];
      if (!def || def.zone === "wall") return;
      if (f.type === "table2" || f.type === "table4") tableCells(f).forEach(([x, y]) => { g[y * COLS + x] = 1; });
      else if (f.type === "tabouret") { /* on peut s'y asseoir */ }
      else footprint(f).forEach(([x, y]) => { g[y * COLS + x] = 1; });
    });
    return g;
  }

  function canPlace(type, x, y, furniture) {
    const def = FUR[type];
    if (!def) return false;
    const taken = new Set();
    furniture.forEach((f) => footprint(f).forEach(([a, b]) => taken.add(a + "," + b)));
    if (def.zone === "wall") {
      if (y !== 1 || x < 11 || x > 19) return false;
      return !taken.has(x + "," + y);
    }
    for (let dy = 0; dy < def.h; dy++) for (let dx = 0; dx < def.w; dx++) {
      const cx = x + dx, cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return false;
      const z = zoneAt(cx, cy);
      if (def.zone === "kitchen" && z !== "kitchen") return false;
      if (def.zone === "dining" && z !== "dining") return false;
      if (def.zone === "barseat" && z !== "barseat") return false;
      if (reserved(cx, cy)) return false;
      if (taken.has(cx + "," + cy)) return false;
    }
    if (def.station) {
      // le cuisinier doit pouvoir se tenir devant
      const sx = x, sy = y + 1;
      if (zoneAt(sx, sy) !== "kitchen" || taken.has(sx + "," + sy)) return false;
      if (furniture.some((f) => FUR[f.type].station && f.x === sx && f.y + 1 === sy)) return false;
    }
    // les autres postes ne doivent pas bloquer l'accès d'un poste existant
    const blocks = new Set();
    for (let dy = 0; dy < def.h; dy++) for (let dx = 0; dx < def.w; dx++) blocks.add(x + dx + "," + (y + dy));
    if (furniture.some((f) => FUR[f.type].station && blocks.has(f.x + "," + (f.y + 1)))) return false;
    return true;
  }

  /* chemin le plus court (largeur d'abord) */
  function path(grid, sx, sy, tx, ty, allowTarget = true) {
    sx = Math.round(sx); sy = Math.round(sy);
    if (sx === tx && sy === ty) return [];
    const prev = new Int16Array(COLS * ROWS).fill(-1);
    const start = sy * COLS + sx, goal = ty * COLS + tx;
    const q = [start];
    prev[start] = start;
    while (q.length) {
      const c = q.shift();
      if (c === goal) break;
      const cx = c % COLS, cy = (c / COLS) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const n = ny * COLS + nx;
        if (prev[n] !== -1) continue;
        if (grid[n] && !(allowTarget && n === goal)) continue;
        prev[n] = c;
        q.push(n);
      }
    }
    if (prev[goal] === -1) return null;
    const out = [];
    for (let c = goal; c !== start; c = prev[c]) out.push([c % COLS, (c / COLS) | 0]);
    return out.reverse();
  }

  /* ================== SPRITES (générés avec pixel-art-mcp) ================== */
  const SPR = { ready: false, img: {}, meta: null };
  function loadSprites(base = "assets/sprites/") {
    return fetch(base + "sprites.json").then((r) => r.json()).then((meta) => {
      SPR.meta = meta;
      const names = [...Object.keys(meta.characters), ...Object.keys(meta.furniture)];
      return Promise.all(names.map((n) => new Promise((ok) => {
        const im = new Image();
        im.onload = () => { SPR.img[n] = im; ok(); };
        im.onerror = () => ok();
        im.src = base + n + ".png";
      })));
    }).then(() => { SPR.ready = true; }).catch(() => { SPR.ready = false; });
  }
  function spr(x, name, frame, dx, dy, flip) {
    const im = SPR.img[name];
    if (!im) return false;
    const m = SPR.meta.furniture[name];
    const w = m ? m.w : im.width, h = m ? m.h : im.height;
    if (flip) { x.save(); x.translate(Math.round(dx) + w, Math.round(dy)); x.scale(-1, 1); x.drawImage(im, frame * w, 0, w, h, 0, 0, w, h); x.restore(); }
    else x.drawImage(im, frame * w, 0, w, h, Math.round(dx), Math.round(dy), w, h);
    return true;
  }
  function spriteFor(look) {
    if (look.sprite && SPR.img[look.sprite]) return look.sprite;
    // anciennes sauvegardes : on choisit un sprite stable selon le rôle et le teint
    const k = SKINS.indexOf(look.skin);
    const i = (k < 0 ? 0 : k) % 4;
    if (look.role === "cook") return "cook" + i;
    if (look.role === "waiter") return "waiter" + i;
    if (look.role === "bar") return "bar" + i;
    let h = 0;
    for (const ch of (look.shirt || "") + (look.hair || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return "client" + (h % 16);
  }

  /* ================== RENDU ================== */
  const R = (x, c, X, Y, w, h) => { x.fillStyle = c; x.fillRect(X | 0, Y | 0, w, h); };
  function noise(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  /* ---------- couche fixe : sols et murs ---------- */
  function renderStatic(furnitureKey) {
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const x = cv.getContext("2d");
    const rnd = noise(42);
    for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
      const z = zoneAt(tx, ty), X = tx * T, Y = ty * T;
      if (z === "kitchen" || z === "pass") {
        const a = (tx + ty) % 2 ? "#e9eef0" : "#d6dde1";
        R(x, a, X, Y, T, T);
        R(x, "rgba(120,140,150,0.25)", X, Y, T, 1); R(x, "rgba(120,140,150,0.25)", X, Y, 1, T);
      } else if (z === "barback" || z === "barcounter") {
        R(x, (tx + ty) % 2 ? "#3a2a26" : "#33241f", X, Y, T, T);
      } else if (z === "dining" || z === "barseat" || (z === "wall" && ty === ROWS - 1)) {
        // parquet chaud
        const row = ty * 2;
        for (let k = 0; k < 2; k++) {
          const off = ((ty * 2 + k) * 7) % 16;
          const base = ["#b9794a", "#b07043", "#c08251", "#a96a3e"][(tx + row + k) % 4];
          R(x, base, X, Y + k * 8, T, 8);
          R(x, "rgba(70,35,15,0.35)", X, Y + k * 8 + 7, T, 1);
          R(x, "rgba(70,35,15,0.3)", X + off % 16, Y + k * 8, 1, 7);
          if (rnd() < 0.3) R(x, "rgba(255,220,180,0.12)", X + rnd() * 12, Y + k * 8 + 2, 4, 1);
        }
      }
    }
    // tapis devant l'entrée
    R(x, "#7a2230", 13 * T + 4, 15 * T + 2, 2 * T + 24, T + 12);
    R(x, "#9c3040", 13 * T + 6, 15 * T + 4, 2 * T + 20, T + 8);
    for (let i = 0; i < 8; i++) R(x, "#c9a24a", 13 * T + 10 + i * 6, 15 * T + 7, 2, 2);

    // mur du fond (2 rangées) : cuisine en faïence, salle en papier peint, bar en bois
    for (let tx = 0; tx < COLS; tx++) {
      const X = tx * T;
      if (tx <= 10) {
        R(x, "#f4f6f7", X, 0, T, 2 * T);
        for (let yy = 0; yy < 2 * T; yy += 6) for (let xx = (yy / 6) % 2 ? 0 : 4; xx < T; xx += 8) R(x, "rgba(150,170,180,0.35)", X + xx, yy, 7, 5);
        R(x, "#c9d2d6", X, 2 * T - 3, T, 3);
      } else if (tx <= 19) {
        R(x, "#7b2d3a", X, 0, T, 2 * T);
        for (let yy = 0; yy < 20; yy += 2) R(x, tx % 2 ? "#843443" : "#73283a", X + 4, yy, 2, 1);
        R(x, "#5a1f2a", X, 0, T, 2);
        R(x, "#8b5a34", X, 20, T, 12);
        R(x, "#a06a3e", X, 20, T, 2);
        R(x, "#6b4226", X, 31, T, 1);
      } else {
        R(x, "#2b1d18", X, 0, T, 2 * T);
        if (tx >= 21 && tx <= 28) {
          // étagères à bouteilles
          for (let sh = 0; sh < 2; sh++) {
            R(x, "#6b4226", X, 9 + sh * 12, T, 2);
            for (let b = 0; b < 3; b++) {
              const c = ["#3a7d44", "#c8842b", "#8e2d3a", "#e8e2c8", "#2c5aa0", "#c9a24a"][(tx * 3 + b + sh) % 6];
              R(x, c, X + 2 + b * 5, 2 + sh * 12, 3, 7);
              R(x, "rgba(255,255,255,0.5)", X + 2 + b * 5, 3 + sh * 12, 1, 3);
              R(x, "#111", X + 3 + b * 5, sh * 12, 1, 2);
            }
          }
        }
      }
    }
    // fenêtres dans la salle
    [12, 16].forEach((wx) => {
      const X = wx * T + 4;
      R(x, "#3b2418", X - 2, 2, 2 * T - 4, 18);
      R(x, "#9fd0ea", X, 4, 2 * T - 8, 14);
      R(x, "#c9e7f5", X, 4, 2 * T - 8, 5);
      R(x, "#3b2418", X + T - 5, 4, 2, 14);
    });
    // murs latéraux et bas
    for (let ty = 0; ty < ROWS; ty++) { R(x, "#3d2b25", 0, ty * T, 5, T); R(x, "#3d2b25", W - 5, ty * T, 5, T); }
    // cloison cuisine / salle
    for (let tx = 0; tx <= 9; tx++) {
      R(x, "#cfd7db", tx * T, 9 * T, T, 6);
      R(x, "#9aa7ad", tx * T, 9 * T + 6, T, 10);
      R(x, "#87959b", tx * T, 9 * T + 15, T, 1);
    }
    R(x, "#cfd7db", 10 * T, 2 * T, T, 6); R(x, "#9aa7ad", 10 * T, 2 * T + 6, T, 10);
    R(x, "#cfd7db", 10 * T, 8 * T, T, 6); R(x, "#9aa7ad", 10 * T, 8 * T + 6, T, 10);
    R(x, "#cfd7db", 10 * T, 9 * T, T, 6); R(x, "#9aa7ad", 10 * T, 9 * T + 6, T, 10);
    // passe en inox
    for (const sy of PASS_SLOTS) {
      R(x, "#dfe6ea", 10 * T, sy * T, T, 10);
      R(x, "#b9c4ca", 10 * T, sy * T + 10, T, 6);
      R(x, "rgba(255,255,255,0.7)", 10 * T + 1, sy * T + 1, T - 2, 1);
    }
    // cloison et comptoir du bar
    for (let ty = 2; ty <= 4; ty++) { R(x, "#5a3a2a", 20 * T, ty * T, T, 6); R(x, "#4a2e22", 20 * T, ty * T + 6, T, 10); }
    for (let tx = BAR_X0; tx <= BAR_X1; tx++) {
      R(x, "#8a5232", tx * T, 4 * T, T, 9);
      R(x, "#a8683e", tx * T, 4 * T, T, 2);
      R(x, "#5c321d", tx * T, 4 * T + 9, T, 7);
      R(x, "#c9a24a", tx * T, 4 * T + 11, T, 1);
    }
    // occlusion ambiante : ombre douce au pied des murs et des comptoirs
    const ao = (x0, y0, w, h, dir) => {
      const g = dir === "down" ? x.createLinearGradient(0, y0, 0, y0 + h) : dir === "right" ? x.createLinearGradient(x0, 0, x0 + w, 0) : x.createLinearGradient(x0 + w, 0, x0, 0);
      g.addColorStop(0, "rgba(30,12,8,0.42)");
      g.addColorStop(1, "rgba(30,12,8,0)");
      x.fillStyle = g;
      x.fillRect(x0, y0, w, h);
    };
    ao(0, 2 * T, W, 12, "down");                 // mur du fond
    ao(0, 10 * T, 10 * T, 10, "down");          // cloison de la cuisine
    ao(11 * T, 2 * T, 8, 8 * T, "right");       // passe
    ao(BAR_X0 * T, 5 * T, (BAR_X1 - BAR_X0 + 1) * T, 9, "down"); // comptoir du bar
    ao(5, 0, 8, H, "right");                     // mur gauche
    ao(W - 13, 0, 8, H, "left");                 // mur droit
    // reflet du jour sur le parquet sous les fenêtres
    [12, 16].forEach((wx) => {
      const g = x.createRadialGradient(wx * T + 16, 2 * T + 6, 2, wx * T + 16, 2 * T + 6, 40);
      g.addColorStop(0, "rgba(255,240,210,0.16)");
      g.addColorStop(1, "rgba(255,240,210,0)");
      x.fillStyle = g;
      x.fillRect(wx * T - 24, 2 * T, 80, 44);
    });

    // mur du bas avec la porte
    for (let tx = 0; tx < COLS; tx++) {
      if (DOOR.includes(tx)) continue;
      R(x, "#5a3a2a", tx * T, (ROWS - 1) * T, T, 5);
      R(x, "#4a2e22", tx * T, (ROWS - 1) * T + 5, T, 11);
    }
    return cv;
  }

  /* ---------- mobilier ---------- */
  function drawStation(x, f, t, active) {
    const X = f.x * T, Y = f.y * T;
    if (SPR.ready && spr(x, f.type, active ? 1 + (((t * 6) | 0) % 2) : 0, X, Y - 10)) return;
    const body = (top, front) => {
      R(x, "rgba(0,0,0,0.18)", X + 1, Y + 15, 15, 2);
      R(x, front, X, Y + 6, T, 10);
      R(x, top, X, Y - 2, T, 9);
      R(x, "rgba(255,255,255,0.45)", X, Y - 2, T, 1);
    };
    switch (f.type) {
      case "fourneau": {
        body("#4a4f55", "#2f3338");
        for (let i = 0; i < 4; i++) {
          const bx = X + 2 + (i % 2) * 7, by = Y + (i < 2 ? -1 : 3);
          R(x, "#1c1f22", bx, by, 5, 3);
          if (active && (i === 0 || i === 3)) { R(x, (t * 10 | 0) % 2 ? "#ff7a1a" : "#ffb43a", bx + 1, by + 1, 3, 1); R(x, "#3a7cff", bx + 2, by + 2, 1, 1); }
        }
        if (active) { R(x, "#7a7f86", X + 3, Y - 4, 8, 3); R(x, "#2a2d31", X + 11, Y - 3, 4, 1); }
        R(x, "#c0c6cc", X + 2, Y + 9, 12, 1); R(x, "#c0c6cc", X + 2, Y + 12, 12, 1);
        break;
      }
      case "grill": {
        body("#3a3a3a", "#2a2a2a");
        for (let i = 0; i < 5; i++) R(x, active ? ((t * 6 + i) | 0) % 2 ? "#ff4a1a" : "#ff8a2a" : "#552a1a", X + 2 + i * 3, Y, 2, 5);
        for (let i = 0; i < 4; i++) R(x, "#777", X + 1, Y - 1 + i * 2, 14, 1);
        break;
      }
      case "friteuse": {
        body("#aeb6bc", "#7d868d");
        R(x, active ? "#f2c14e" : "#d8b54a", X + 2, Y - 1, 12, 6);
        if (active) for (let i = 0; i < 3; i++) R(x, "#fff2b0", X + 3 + ((t * 5 + i * 4) % 10), Y + ((t * 7 + i) | 0) % 4, 1, 1);
        R(x, "#555", X + 4, Y - 4, 8, 2); R(x, "#555", X + 7, Y - 6, 2, 3);
        break;
      }
      case "four": {
        body("#5b6168", "#3f454b");
        R(x, "#1b1d20", X + 2, Y + 7, 12, 7);
        R(x, active ? ((t * 3) | 0) % 2 ? "#ff8c2a" : "#ffa94a" : "#4a3020", X + 3, Y + 8, 10, 5);
        R(x, "#c0c6cc", X + 3, Y + 6, 10, 1);
        for (let i = 0; i < 3; i++) R(x, "#222", X + 3 + i * 4, Y + 1, 2, 2);
        break;
      }
      case "vapeur": {
        body("#9aa3aa", "#6e777e");
        for (let i = 0; i < 2; i++) { R(x, "#c8a46a", X + 3, Y - 3 - i * 4, 10, 4); R(x, "#a8844a", X + 3, Y - i * 4, 10, 1); }
        R(x, "#d9bc84", X + 4, Y - 11, 8, 2);
        if (active) for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i * 0.33) % 1; R(x, `rgba(255,255,255,${0.7 - ph * 0.7})`, X + 5 + i * 3, Y - 13 - ph * 10, 2, 2); }
        break;
      }
      case "plan": {
        body("#c9d0d5", "#9aa3aa");
        R(x, "#c98e52", X + 2, Y - 1, 12, 6);
        R(x, "#a8723e", X + 2, Y + 4, 12, 1);
        R(x, "#d9dfe3", X + 9, Y, 5, 1); R(x, "#3a2a1a", X + 7, Y, 2, 1);
        R(x, "#e3342f", X + 3, Y, 2, 2); R(x, "#5fae3c", X + 5, Y + 2, 2, 2);
        if (active) R(x, "#fff", X + 8 + ((t * 8) | 0) % 2, Y - 2, 1, 2);
        break;
      }
    }
  }

  function drawTable(x, f, dirty, tc) {
    const cloth = tc || "#f4efe6";
    if (SPR.ready && SPR.img[f.type]) {
      if (f.type === "table2") spr(x, "table2", 0, (f.x + 1) * T, f.y * T - 1);
      else spr(x, "table4", 0, f.x * T, (f.y + 1) * T - 2);
    } else if (f.type === "table2") {
      const X = (f.x + 1) * T, Y = f.y * T;
      R(x, "rgba(0,0,0,0.2)", X + 1, Y + 13, 14, 3);
      R(x, "#6b3f22", X + 2, Y + 8, 2, 7); R(x, "#6b3f22", X + 12, Y + 8, 2, 7);
      R(x, cloth, X, Y + 1, T, 9);
      R(x, CFDish.shade(cloth.startsWith("#") ? cloth : "#f4efe6", -0.15), X, Y + 9, T, 3);
      R(x, "rgba(255,255,255,0.6)", X, Y + 1, T, 1);
    } else if (f.type === "table4") {
      const X = f.x * T, Y = (f.y + 1) * T;
      R(x, "rgba(0,0,0,0.2)", X + 1, Y + 13, 30, 3);
      R(x, "#6b3f22", X + 2, Y + 8, 2, 7); R(x, "#6b3f22", X + 28, Y + 8, 2, 7);
      R(x, cloth, X, Y - 1, 2 * T, 11);
      R(x, CFDish.shade(cloth, -0.15), X, Y + 10, 2 * T, 3);
      R(x, "rgba(255,255,255,0.6)", X, Y - 1, 2 * T, 1);
      R(x, "#c9a24a", X + 14, Y + 2, 4, 4); R(x, "#fff4c0", X + 15, Y + 1, 2, 2);
    }
    if (dirty) {
      const cells = tableCells(f);
      cells.forEach(([cx, cy]) => {
        R(x, "#e9e4da", cx * T + 3, cy * T + 2, 7, 4);
        R(x, "#b8a68a", cx * T + 5, cy * T + 3, 3, 2);
        R(x, "#8a6a4a", cx * T + 11, cy * T + 4, 2, 1);
        R(x, "#8a6a4a", cx * T + 9, cy * T + 6, 1, 1);
      });
    }
  }
  function drawTableFront(x, f) {
    // chaises du bas (devant les clients assis) pour la table à quatre
    if (f.type === "table4") { chair(x, f.x * T, (f.y + 2) * T, "up"); chair(x, (f.x + 1) * T, (f.y + 2) * T, "up"); }
  }
  function chair(x, X, Y, face) {
    if (SPR.ready && SPR.img.chair_left) {
      if (face === "down") return spr(x, "chair_down", 0, X, Y - 4);
      if (face === "up") return spr(x, "chair_up", 0, X, Y - 4);
      return spr(x, "chair_left", 0, X, Y - 4, face === "right");
    }
    const wood = "#8a5232", dark = "#5c321d";
    R(x, "rgba(0,0,0,0.18)", X + 3, Y + 13, 10, 2);
    if (face === "down") { R(x, dark, X + 3, Y - 2, 10, 6); R(x, wood, X + 3, Y + 4, 10, 5); R(x, dark, X + 4, Y + 9, 2, 5); R(x, dark, X + 10, Y + 9, 2, 5); }
    else if (face === "up") { R(x, wood, X + 3, Y + 5, 10, 4); R(x, dark, X + 4, Y + 9, 2, 5); R(x, dark, X + 10, Y + 9, 2, 5); R(x, dark, X + 3, Y + 9, 10, 2); }
    else {
      const bx = face === "right" ? X + 3 : X + 11;
      R(x, dark, bx, Y - 2, 2, 12);
      R(x, wood, X + 3, Y + 6, 10, 4);
      R(x, dark, X + 4, Y + 10, 2, 4); R(x, dark, X + 10, Y + 10, 2, 4);
    }
  }
  function drawStool(x, f) {
    const X = f.x * T, Y = f.y * T;
    if (SPR.ready && spr(x, "tabouret", 0, X, Y - 2)) return;
    R(x, "rgba(0,0,0,0.2)", X + 4, Y + 13, 8, 2);
    R(x, "#888", X + 7, Y + 6, 2, 8);
    R(x, "#555", X + 4, Y + 12, 8, 1);
    R(x, "#a8323e", X + 3, Y + 3, 10, 4);
    R(x, "#c9505a", X + 3, Y + 3, 10, 1);
  }
  function drawDeco(x, f, t, night) {
    const X = f.x * T, Y = f.y * T;
    if (SPR.ready && SPR.img[f.type]) {
      const fr = { lampe: night ? 1 : 0, lanterne: night ? 1 : 0, aquarium: ((t * 2) | 0) % 4, tableau: (f.x + f.y) % 3 }[f.type] || 0;
      const dy = { plante: -10, lampe: -18, lanterne: -18, aquarium: -10, tableau: 0 }[f.type] || 0;
      spr(x, f.type, fr, X, Y + dy);
      return;
    }
    switch (f.type) {
      case "plante":
        R(x, "rgba(0,0,0,0.2)", X + 3, Y + 13, 10, 3);
        R(x, "#b5603a", X + 4, Y + 7, 8, 7); R(x, "#8f4528", X + 4, Y + 12, 8, 2);
        [[2, 0, "#2f7d2f"], [6, -5, "#3f9b3a"], [9, -1, "#2f7d2f"], [4, -3, "#5cb85c"], [8, -8, "#3f9b3a"], [1, -6, "#2f7d2f"]].forEach(([dx, dy, c]) => R(x, c, X + dx + 1, Y + dy + 3, 5, 4));
        break;
      case "lampe":
        R(x, "rgba(0,0,0,0.2)", X + 4, Y + 13, 8, 2);
        R(x, "#333", X + 7, Y - 6, 2, 20); R(x, "#333", X + 4, Y + 13, 8, 1);
        R(x, night ? "#ffe3a0" : "#e7c98a", X + 3, Y - 12, 10, 7); R(x, "#c99a52", X + 3, Y - 6, 10, 1);
        break;
      case "lanterne":
        R(x, "#3a2a1a", X + 7, Y - 14, 2, 26); R(x, "#3a2a1a", X + 3, Y + 12, 10, 2);
        R(x, night ? "#ff5a3a" : "#d9383a", X + 3, Y - 10, 10, 10); R(x, "#ffcf6b", X + 3, Y - 10, 10, 1); R(x, "#ffcf6b", X + 3, Y - 1, 10, 1);
        R(x, "rgba(255,255,255,0.25)", X + 4, Y - 8, 2, 6);
        break;
      case "aquarium": {
        R(x, "#3a2a1a", X, Y + 8, 2 * T, 8);
        R(x, "#5aa9d6", X + 1, Y - 6, 2 * T - 2, 14);
        R(x, "#7cc4ea", X + 1, Y - 6, 2 * T - 2, 3);
        R(x, "#c9b27a", X + 1, Y + 5, 2 * T - 2, 3);
        R(x, "#2f8a4a", X + 5, Y - 1, 2, 6); R(x, "#2f8a4a", X + 24, Y - 3, 2, 8);
        for (let i = 0; i < 3; i++) {
          const fx = X + 3 + ((t * (6 + i * 3) + i * 9) % 24), fy = Y - 3 + i * 3;
          R(x, ["#ff8a2a", "#ffd23f", "#ff4f8b"][i], fx, fy, 3, 2);
        }
        R(x, "rgba(255,255,255,0.4)", X + 2, Y - 5, 1, 10);
        break;
      }
      case "tableau": {
        R(x, "#c9a24a", X + 1, Y + 1, 14, 11);
        const pal = [["#9fd0ea", "#5fae3c", "#2f7d2f"], ["#ffcf9b", "#e0394b", "#5a1d3a"], ["#c9e7f5", "#3d6bd6", "#f3e99a"]][(f.x + f.y) % 3];
        R(x, pal[0], X + 3, Y + 3, 10, 7); R(x, pal[1], X + 3, Y + 7, 10, 3); R(x, pal[2], X + 7, Y + 5, 3, 3);
        break;
      }
    }
  }

  /* ---------- personnages ---------- */
  const SKINS = ["#f6d0b1", "#e8b48a", "#c98d5e", "#a0663e", "#6e4428", "#4a2c19"];
  const HAIRC = ["#1d1410", "#3b2416", "#6b4226", "#c98e3c", "#e8c25a", "#9a9aa2", "#b5502e", "#2a1d15"];
  const SHIRTS = ["#3d6bd6", "#2f9e57", "#e0394b", "#d9a21b", "#8e4cd6", "#1f9c8f", "#f08a24", "#555b66", "#d6336c", "#2b2b38", "#e9e9ef"];

  function drawPerson(x, p, t) {
    const L = p.look;
    const px = Math.round(p.x * T), py = Math.round(p.y * T);
    if (SPR.ready) {
      const name = spriteFor(L);
      const im = SPR.img[name];
      if (im) {
        const dirs = ["down", "up", "left", "right"];
        const row = Math.max(0, dirs.indexOf(p.dir || "down"));
        let col = 0;
        if (p.seated) col = 3;
        else if (p.working) col = ((t * 6 + p.phase) | 0) % 2 ? 4 : 0;
        else if (p.moving) col = ((t * 8 + p.phase) | 0) % 2 ? 1 : 2;
        if (!p.seated) R(x, "rgba(0,0,0,0.25)", px + 3, py + 13, 10, 3);
        x.drawImage(im, col * 16, row * 24, 16, 24, px, py - 9 + (p.seated ? -1 : 0), 16, 24);
        if (p.carry && p.carry.icon) { R(x, "#f8f6f1", px + 8, py + 1, 10, 3); x.drawImage(p.carry.icon, px + 8, py - 7, 10, 10); }
        else if (p.carry && p.carry.drink) x.drawImage(p.carry.drink, px + 9, py - 4, 8, 8);
        else if (p.carry === "tray") R(x, "#c0c6cc", px + 9, py + 2, 8, 2);
        return;
      }
    }
    const seated = p.seated;
    const walking = p.moving;
    const step = walking ? ((t * 8 + p.phase) | 0) % 2 : 0;
    const dir = p.dir || "down";
    const bob = walking ? step : 0;
    const X = px + 2, Y = py - 6 + (seated ? 3 : 0) - bob;

    if (!seated) R(x, "rgba(0,0,0,0.25)", px + 3, py + 13, 10, 3);
    // jambes
    if (!seated) {
      const pants = L.pants;
      R(x, pants, X + 3, Y + 13, 2, 5 - (step ? 1 : 0));
      R(x, pants, X + 7, Y + 13, 2, 5 - (step ? 0 : 1));
      R(x, "#222", X + 3, Y + 17 - (step ? 1 : 0), 2, 1);
      R(x, "#222", X + 7, Y + 17 - (step ? 0 : 1), 2, 1);
    }
    // corps
    R(x, L.shirt, X + 2, Y + 7, 8, 7);
    if (L.role === "cook") { R(x, "#e9eef0", X + 2, Y + 7, 8, 7); R(x, "#c9d2d6", X + 5, Y + 8, 1, 5); R(x, "#c9d2d6", X + 7, Y + 9, 1, 1); R(x, "#c9d2d6", X + 7, Y + 11, 1, 1); }
    if (L.role === "waiter") { R(x, "#f4f4f4", X + 4, Y + 7, 4, 7); R(x, "#1d1d24", X + 2, Y + 7, 2, 7); R(x, "#1d1d24", X + 8, Y + 7, 2, 7); R(x, "#1d1d24", X + 5, Y + 7, 2, 1); R(x, "#fff", X + 2, Y + 12, 8, 2); }
    if (L.role === "bar") { R(x, "#2b2b38", X + 2, Y + 7, 8, 7); R(x, "#c8323f", X + 5, Y + 7, 2, 2); }
    // bras
    const armUp = p.working ? ((t * 6) | 0) % 2 : 0;
    if (dir !== "up") {
      R(x, L.role === "cook" ? "#e9eef0" : L.shirt, X + 1, Y + 8 - armUp, 1, 5);
      R(x, L.role === "cook" ? "#e9eef0" : L.shirt, X + 10, Y + 8 - (p.carry ? 2 : 0), 1, 5);
      R(x, L.skin, X + 1, Y + 12 - armUp, 1, 1);
      R(x, L.skin, X + 10, Y + 12 - (p.carry ? 3 : 0), 1, 1);
    }
    // tête
    R(x, L.skin, X + 3, Y + 1, 6, 6);
    if (dir === "up") {
      R(x, L.hair, X + 3, Y, 6, 6);
    } else {
      R(x, L.hair, X + 3, Y, 6, 2);
      if (L.long) { R(x, L.hair, X + 2, Y + 1, 1, 6); R(x, L.hair, X + 9, Y + 1, 1, 6); }
      const eye = "#1b1b1b";
      if (dir === "down") { R(x, eye, X + 4, Y + 3, 1, 1); R(x, eye, X + 7, Y + 3, 1, 1); if (p.mood === "happy") R(x, "#b5503a", X + 5, Y + 5, 2, 1); }
      else if (dir === "left") { R(x, eye, X + 3, Y + 3, 1, 1); R(x, L.hair, X + 8, Y + 1, 1, 3); }
      else { R(x, eye, X + 8, Y + 3, 1, 1); R(x, L.hair, X + 3, Y + 1, 1, 3); }
    }
    if (L.role === "cook") { R(x, "#ffffff", X + 3, Y - 4, 6, 4); R(x, "#ffffff", X + 2, Y - 6, 8, 3); R(x, "#dfe6ea", X + 3, Y - 1, 6, 1); }
    if (L.cap) R(x, L.cap, X + 2, Y - 1, 8, 2);
    // ce qu'il porte
    if (p.carry && p.carry.icon) {
      R(x, "#f8f6f1", X + 7, Y + 3, 10, 3);
      x.drawImage(p.carry.icon, X + 7, Y - 5, 10, 10);
    } else if (p.carry && p.carry.drink) {
      x.drawImage(p.carry.drink, X + 8, Y - 2, 8, 8);
    } else if (p.carry === "tray") {
      R(x, "#c0c6cc", X + 7, Y + 4, 9, 2);
    }
  }

  /* ---------- bulles, barres, étiquettes ---------- */
  function bubble(x, X, Y, kind, t) {
    const bx = X + 2, by = Y - 18 + Math.sin(t * 4) * 1;
    R(x, "#1b1b1b", bx - 1, by - 1, 14, 12);
    R(x, "#ffffff", bx, by, 12, 10);
    R(x, "#ffffff", bx + 3, by + 10, 3, 2);
    const ICONS = {
      hand: () => { R(x, "#e0394b", bx + 5, by + 2, 2, 5); R(x, "#e0394b", bx + 5, by + 8, 2, 1); },
      wait: () => { R(x, "#555", bx + 2, by + 4, 2, 2); R(x, "#555", bx + 5, by + 4, 2, 2); R(x, "#555", bx + 8, by + 4, 2, 2); },
      heart: () => { R(x, "#e0394b", bx + 2, by + 2, 3, 3); R(x, "#e0394b", bx + 7, by + 2, 3, 3); R(x, "#e0394b", bx + 3, by + 5, 6, 2); R(x, "#e0394b", bx + 5, by + 7, 2, 1); },
      happy: () => { R(x, "#2f9e57", bx + 3, by + 3, 1, 1); R(x, "#2f9e57", bx + 8, by + 3, 1, 1); R(x, "#2f9e57", bx + 3, by + 6, 6, 1); R(x, "#2f9e57", bx + 2, by + 5, 1, 1); R(x, "#2f9e57", bx + 9, by + 5, 1, 1); },
      meh: () => { R(x, "#d9a21b", bx + 3, by + 3, 1, 1); R(x, "#d9a21b", bx + 8, by + 3, 1, 1); R(x, "#d9a21b", bx + 3, by + 6, 6, 1); },
      angry: () => { R(x, "#e0394b", bx + 2, by + 2, 3, 1); R(x, "#e0394b", bx + 7, by + 2, 3, 1); R(x, "#e0394b", bx + 3, by + 6, 6, 1); R(x, "#e0394b", bx + 2, by + 7, 1, 1); R(x, "#e0394b", bx + 9, by + 7, 1, 1); },
      money: () => { R(x, "#2f9e57", bx + 5, by + 1, 2, 8); R(x, "#2f9e57", bx + 3, by + 2, 6, 1); R(x, "#2f9e57", bx + 3, by + 5, 6, 1); R(x, "#2f9e57", bx + 3, by + 8, 6, 1); },
      zzz: () => { R(x, "#3d6bd6", bx + 2, by + 2, 4, 1); R(x, "#3d6bd6", bx + 4, by + 3, 1, 1); R(x, "#3d6bd6", bx + 3, by + 4, 1, 1); R(x, "#3d6bd6", bx + 2, by + 5, 4, 1); R(x, "#3d6bd6", bx + 7, by + 5, 3, 1); R(x, "#3d6bd6", bx + 8, by + 6, 1, 1); R(x, "#3d6bd6", bx + 7, by + 7, 3, 1); },
    };
    (ICONS[kind] || ICONS.wait)();
  }
  function bar(x, X, Y, w, v, col) {
    R(x, "#1b1b1b", X - 1, Y - 1, w + 2, 4);
    R(x, "#3a3a3a", X, Y, w, 2);
    R(x, col, X, Y, Math.max(0, Math.round(w * v)), 2);
  }

  /* ---------- lumière selon l'heure ---------- */
  function lighting(x, hour, lights) {
    // 11h jour, 18h doré, 21h nuit
    let tint = null, a = 0;
    if (hour >= 17 && hour < 20) { tint = "255,140,60"; a = ((hour - 17) / 3) * 0.18; }
    else if (hour >= 20) { tint = "20,25,70"; a = Math.min(0.42, 0.18 + (hour - 20) * 0.1); }
    if (!tint) return;
    x.save();
    x.fillStyle = `rgba(${tint},${a})`;
    x.fillRect(0, 0, W, H);
    // cuisine éclairée au néon
    x.globalCompositeOperation = "lighter";
    x.fillStyle = `rgba(200,230,255,${a * 0.35})`;
    x.fillRect(0, 0, 10 * T, 9 * T);
    if (hour >= 18.5) {
      lights.forEach((l) => {
        const g = x.createRadialGradient(l.x, l.y, 1, l.x, l.y, l.r);
        g.addColorStop(0, `rgba(255,200,120,${0.35 * Math.min(1, (hour - 18.5) / 1.5)})`);
        g.addColorStop(1, "rgba(255,200,120,0)");
        x.fillStyle = g;
        x.beginPath(); x.arc(l.x, l.y, l.r, 0, Math.PI * 2); x.fill();
      });
    }
    x.restore();
  }

  return {
    T, COLS, ROWS, W, H, DOOR, PASS_SLOTS, BAR_X0, BAR_X1, BAR_PICK, HOST,
    zoneAt, reserved, footprint, seatsOf, tableCells, serviceSpots, stationSpot, buildGrid, canPlace, path,
    renderStatic, drawStation, drawTable, drawTableFront, chair, drawStool, drawDeco, drawPerson, bubble, bar, lighting,
    SKINS, HAIRC, SHIRTS, R, loadSprites, SPR,
  };
})();
