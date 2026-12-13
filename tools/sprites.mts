/*
 * CookFactory — génération des sprites avec le moteur de pixel-art-mcp
 * (https://github.com/davidkim9/pixel-art-mcp, licence MIT).
 *
 * On utilise directement son moteur de dessin (palette indexée, formes au pixel
 * près, ombrage par rampes de couleur, contours, export PNG indexé) sans passer
 * par le serveur MCP.
 *
 *   PIXEL_ART_MCP=/chemin/vers/pixel-art-mcp npx tsx tools/sprites.mts
 *
 * Sortie : assets/sprites/*.png + assets/sprites/sprites.json
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ENGINE = process.env.PIXEL_ART_MCP || "/tmp/ext/pixel-art-mcp";
const imp = (p: string) => import(pathToFileURL(path.join(ENGINE, "src", p)).href);
const { ellipsePoints, rectPoints, polygonPoints, linePoints } = await imp("raster.ts");
const { shadeWrites, outlineWrites } = await imp("shading.ts");
const { encodeIndexedPng } = await imp("png.ts");
const { parseHexColor } = await imp("color.ts");

const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "assets", "sprites");
fs.mkdirSync(OUT, { recursive: true });

/* ---------------- palette à rampes (du plus sombre au plus clair) ---------------- */
const COLORS: string[] = ["#000000"]; // 0 = transparent
const RAMPS: Record<string, number[]> = {};
function ramp(name: string, hexes: string[]) {
  RAMPS[name] = hexes.map((h) => { COLORS.push(h); return COLORS.length - 1; });
}
ramp("skin0", ["#7a4a35", "#c98a68", "#f2c2a0", "#ffe0c8"]);
ramp("skin1", ["#5e3422", "#a86a45", "#d79a6c", "#f0c39a"]);
ramp("skin2", ["#3e2216", "#76462a", "#a96d45", "#cf9468"]);
ramp("skin3", ["#24130b", "#4a2a19", "#6e4428", "#8f603d"]);
ramp("hairK", ["#0d0a0a", "#1d1512", "#33261f", "#4a3a30"]);
ramp("hairB", ["#2a160c", "#4b2c18", "#6e4426", "#8f5e38"]);
ramp("hairY", ["#7a5418", "#c08a2e", "#e8c25a", "#fbe49a"]);
ramp("hairR", ["#4a160c", "#7e2d16", "#b5502e", "#d9774c"]);
ramp("hairG", ["#3a3a42", "#62626c", "#9a9aa2", "#cfcfd6"]);
ramp("white", ["#8f98a3", "#c4ccd4", "#e8eef2", "#ffffff"]);
ramp("black", ["#0a0a0e", "#16161c", "#24242e", "#383846"]);
ramp("red", ["#5a0f18", "#9b1d2a", "#d43a46", "#ff7a7f"]);
ramp("blue", ["#14234f", "#253f8a", "#3d6bd6", "#7fa4ff"]);
ramp("green", ["#0f3a22", "#1d6b3e", "#2f9e57", "#6fd38f"]);
ramp("yellow", ["#6b4a08", "#b38512", "#e8b923", "#ffe27a"]);
ramp("purple", ["#2c124f", "#4f2590", "#7c4cd6", "#b28cff"]);
ramp("teal", ["#0b3a37", "#136e66", "#1f9c8f", "#5fd3c5"]);
ramp("orange", ["#6b2a08", "#b5501a", "#f08a24", "#ffbb6b"]);
ramp("grey", ["#2a2c32", "#4b4f58", "#767c88", "#a9afba"]);
ramp("denim", ["#141c30", "#243352", "#34507a", "#4f6fa0"]);
ramp("wood", ["#3a1f0e", "#6b3f22", "#8a5232", "#b07a4e", "#d0a070"]);
ramp("steel", ["#2a3036", "#4f5860", "#7d878f", "#b3bcc3", "#e6ecef"]);
ramp("brass", ["#5c3c0c", "#9a6e1e", "#c9a24a", "#f2d68a"]);
ramp("leaf", ["#0f3016", "#1f5a24", "#2f8a35", "#5cb85c", "#9be08a"]);
ramp("clay", ["#4a1f10", "#7a3a1e", "#b5603a", "#d98a5c"]);
ramp("fire", ["#7a1406", "#d9381a", "#ff7a1a", "#ffc23a", "#fff2a0"]);
ramp("water", ["#0f2f4a", "#1f5a86", "#3a86b8", "#5aa9d6", "#a8e0f5"]);
ramp("paper", ["#7a1a12", "#b52a1e", "#e0442e", "#ff7a4a", "#ffc28a"]);
ramp("cloth", ["#a89a86", "#d8cdbb", "#efe8db", "#fbf8f1"]);
ramp("bamboo", ["#5c4320", "#8f6b34", "#c8a46a", "#e8cf98"]);
ramp("oil", ["#7a5410", "#c09020", "#f2c14e", "#fff0a0"]);
ramp("coal", ["#1a0e08", "#3a1a0e", "#552a1a"]);
const PAL = COLORS.map((h) => parseHexColor(h));
const rampOf = new Map<number, number[]>();
Object.values(RAMPS).forEach((r) => r.forEach((c) => rampOf.set(c, r)));

/* ---------------- calque de dessin ---------------- */
class Canvas {
  px: Uint8Array;
  constructor(public w: number, public h: number) { this.px = new Uint8Array(w * h); }
  set(x: number, y: number, c: number) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  get(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y * this.w + x] : 0; }
  /* forme ombrée : on trace le masque puis on l'ombre avec la rampe (lumière en haut à gauche) */
  shade(points: Array<[number, number]>, r: number[], light = "top-left") {
    const mask = new Uint8Array(this.w * this.h);
    points.forEach(([x, y]) => { if (x >= 0 && y >= 0 && x < this.w && y < this.h) mask[y * this.w + x] = 1; });
    const writes: Map<number, number> = shadeWrites(mask, this.w, this.h, r, light);
    writes.forEach((c, p) => { this.px[p] = c; });
  }
  ellipse(x0: number, y0: number, x1: number, y1: number, r: number[]) { this.shade(ellipsePoints(x0, y0, x1, y1, true), r); }
  rect(x: number, y: number, w: number, h: number, r: number[]) { this.shade(rectPoints(x, y, w, h, true), r); }
  flat(x: number, y: number, w: number, h: number, c: number) { rectPoints(x, y, w, h, true).forEach(([a, b]: [number, number]) => this.set(a, b, c)); }
  poly(pts: Array<[number, number]>, r: number[]) { const { outline, fill } = polygonPoints(pts, true); this.shade([...outline, ...fill], r); }
  line(x0: number, y0: number, x1: number, y1: number, c: number) { linePoints(x0, y0, x1, y1).forEach(([a, b]: [number, number]) => this.set(a, b, c)); }
  /* contour extérieur : le pas le plus sombre de la rampe voisine */
  outline() {
    const writes: Map<number, number> = outlineWrites(this.px, this.w, this.h, { mode: "outside", connectivity: 4, wrap: false }, (fills: number[]) => {
      const counts = new Map<number, number>();
      fills.forEach((f) => counts.set(f, (counts.get(f) || 0) + 1));
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
      return (rampOf.get(top) || [top])[0];
    });
    writes.forEach((c, p) => { this.px[p] = c; });
  }
  blit(dst: Canvas, ox: number, oy: number, flip = false) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const c = this.px[y * this.w + (flip ? this.w - 1 - x : x)];
      if (c) dst.set(ox + x, oy + y, c);
    }
  }
}

function save(name: string, c: Canvas) {
  const png = encodeIndexedPng({ width: c.w, height: c.h, indices: c.px, palette: PAL, transparentIndex: 0 });
  fs.writeFileSync(path.join(OUT, name + ".png"), png);
}

/* ================= PERSONNAGES ================= */
type Look = { skin: string; hair: string; style: "short" | "long" | "bun" | "cap" | "bald"; shirt: string; pants: string; role: "cook" | "waiter" | "bar" | "customer"; cap?: string };
const CW = 16, CH = 24;
const FRAMES = ["idle", "walkA", "walkB", "sit", "work"];
const DIRS = ["down", "up", "left"]; // la droite est le miroir de la gauche

function drawChar(L: Look, dir: string, frame: string): Canvas {
  const c = new Canvas(CW, CH);
  const sk = RAMPS[L.skin], hr = RAMPS[L.hair], sh = RAMPS[L.shirt], pa = RAMPS[L.pants];
  const walk = frame === "walkA" ? 1 : frame === "walkB" ? -1 : 0;
  const sit = frame === "sit";
  const bob = walk ? 1 : 0;
  const top = 1 + bob + (sit ? 2 : 0);
  const side = dir === "left";
  const shirt = L.role === "cook" ? RAMPS.white : L.role === "bar" ? RAMPS.black : L.role === "waiter" ? RAMPS.white : sh;

  // jambes
  if (!sit) {
    const lA = walk === 1 ? -1 : walk === -1 ? 1 : 0;
    if (side) {
      c.rect(6 + lA, 17 + top - 1, 2, 5, pa); c.rect(8 - lA, 17 + top - 1, 2, 5, pa);
      c.flat(5 + lA, 21 + top - 1, 3, 1, RAMPS.black[1]); c.flat(7 - lA, 21 + top - 1, 3, 1, RAMPS.black[1]);
    } else {
      c.rect(5, 17 + top - 1, 2, 5 - Math.max(0, lA), pa); c.rect(9, 17 + top - 1, 2, 5 - Math.max(0, -lA), pa);
      c.flat(5, 21 + top - 1 - Math.max(0, lA), 2, 1, RAMPS.black[1]); c.flat(9, 21 + top - 1 - Math.max(0, -lA), 2, 1, RAMPS.black[1]);
    }
  } else if (dir === "down") {
    c.rect(5, 17 + top - 1, 6, 2, pa);
    c.rect(5, 19 + top - 1, 2, 2, pa); c.rect(9, 19 + top - 1, 2, 2, pa);
  } else if (side) {
    c.rect(4, 17 + top - 1, 6, 2, pa);
  }

  // buste
  c.rect(4, 10 + top, 8, 8, shirt);
  if (L.role === "waiter") { c.rect(4, 10 + top, 2, 8, RAMPS.black); c.rect(10, 10 + top, 2, 8, RAMPS.black); if (dir === "down") { c.flat(7, 10 + top, 2, 1, RAMPS.black[1]); c.rect(4, 15 + top, 8, 3, RAMPS.white); } }
  if (L.role === "bar" && dir === "down") { c.flat(7, 10 + top, 2, 2, RAMPS.red[2]); c.rect(5, 12 + top, 6, 6, RAMPS.grey); }
  if (L.role === "cook" && dir === "down") { c.flat(7, 11 + top, 1, 6, RAMPS.white[1]); c.flat(9, 12 + top, 1, 1, RAMPS.white[0]); c.flat(9, 14 + top, 1, 1, RAMPS.white[0]); }

  // bras
  const up = frame === "work";
  if (dir !== "up") {
    if (side) {
      c.rect(7, (up ? 9 : 11) + top, 3, 5, shirt);
      c.flat(9, (up ? 13 : 15) + top, 2, 2, sk[2]);
    } else {
      c.rect(2, (up ? 8 : 11) + top, 2, 6, shirt); c.rect(12, (up ? 9 : 11) + top, 2, 6, shirt);
      c.flat(2, (up ? 13 : 16) + top, 2, 1, sk[2]); c.flat(12, (up ? 14 : 16) + top, 2, 1, sk[2]);
    }
  } else {
    c.rect(2, 11 + top, 2, 5, shirt); c.rect(12, 11 + top, 2, 5, shirt);
  }

  // tête
  c.ellipse(4, 2 + top, 11, 10 + top, sk);
  if (dir === "up") {
    c.ellipse(4, 2 + top, 11, 10 + top, hr);
  } else {
    // cheveux
    if (L.style !== "bald") c.ellipse(4, 1 + top, 11, 5 + top, hr);
    if (L.style === "long") { c.rect(3, 4 + top, 2, 8, hr); if (!side) c.rect(11, 4 + top, 2, 8, hr); }
    if (L.style === "bun") c.ellipse(6, -1 + top, 9, 2 + top, hr);
    if (side) c.rect(8, 3 + top, 3, 4, hr);
    // visage
    const eye = RAMPS.black[0];
    if (dir === "down") { c.set(6, 6 + top, eye); c.set(9, 6 + top, eye); c.set(6, 5 + top, sk[3]); c.flat(7, 8 + top, 2, 1, sk[0]); }
    else { c.set(5, 6 + top, eye); c.flat(4, 8 + top, 2, 1, sk[0]); }
  }
  if (L.style === "cap" && L.cap) { c.ellipse(4, 1 + top, 11, 4 + top, RAMPS[L.cap]); if (dir !== "up") c.flat(side ? 2 : 4, 4 + top, side ? 4 : 8, 1, RAMPS[L.cap][1]); }
  if (L.role === "cook") { c.rect(5, -2 + top, 6, 4, RAMPS.white); c.ellipse(3, -6 + top, 12, -1 + top, RAMPS.white); }
  c.outline();
  return c;
}

function sheet(name: string, L: Look) {
  const S = new Canvas(CW * FRAMES.length, CH * 4);
  ["down", "up", "left", "right"].forEach((d, row) => {
    FRAMES.forEach((f, col) => {
      const src = drawChar(L, d === "right" ? "left" : d, f);
      src.blit(S, col * CW, row * CH, d === "right");
    });
  });
  save(name, S);
}

const meta: any = { cell: [CW, CH], frames: FRAMES, dirs: ["down", "up", "left", "right"], characters: {}, furniture: {} };

const staff: Array<[string, Look]> = [];
["skin0", "skin1", "skin2", "skin3"].forEach((skin, i) => {
  staff.push([`cook${i}`, { skin, hair: ["hairK", "hairB", "hairY", "hairR"][i], style: "short", shirt: "white", pants: "black", role: "cook" }]);
  staff.push([`waiter${i}`, { skin, hair: ["hairB", "hairK", "hairR", "hairY"][i], style: i % 2 ? "long" : "short", shirt: "white", pants: "black", role: "waiter" }]);
  staff.push([`bar${i}`, { skin, hair: ["hairK", "hairY", "hairB", "hairG"][i], style: i === 2 ? "bun" : "short", shirt: "black", pants: "black", role: "bar" }]);
});
const SHIRTS = ["red", "blue", "green", "yellow", "purple", "teal", "orange", "grey"];
const HAIRS = ["hairK", "hairB", "hairY", "hairR", "hairG"];
const STYLES: Look["style"][] = ["short", "long", "bun", "cap", "short", "long", "bald", "short"];
for (let i = 0; i < 16; i++) {
  staff.push([`client${i}`, { skin: `skin${i % 4}`, hair: HAIRS[(i * 3) % 5], style: STYLES[i % 8], shirt: SHIRTS[(i * 5) % 8], pants: i % 3 ? "denim" : "grey", role: "customer", cap: SHIRTS[(i + 3) % 8] }]);
}
staff.forEach(([n, L]) => { sheet(n, L); meta.characters[n] = { role: L.role }; });

/* ================= MOBILIER ================= */
function furniture(name: string, w: number, h: number, frames: number, draw: (c: Canvas, f: number) => void, outline = true) {
  const S = new Canvas(w * frames, h);
  for (let f = 0; f < frames; f++) {
    const c = new Canvas(w, h);
    draw(c, f);
    if (outline) c.outline();
    c.blit(S, f * w, 0);
  }
  save(name, S);
  meta.furniture[name] = { w, h, frames };
}
const R = RAMPS;
// les postes font 16 × 26 : 10 px dépassent au-dessus de leur case
function stationBody(c: Canvas, top: number[], front: number[]) {
  c.rect(1, 9, 14, 7, top);
  c.rect(1, 16, 14, 9, front);
  c.flat(1, 9, 14, 1, top[top.length - 1]);
}
furniture("fourneau", 16, 26, 3, (c, f) => {
  stationBody(c, R.steel, R.grey);
  [[2, 10], [9, 10], [2, 13], [9, 13]].forEach(([x, y], i) => { c.flat(x, y, 5, 2, R.black[0]); if (f && (i === 0 || i === 3)) { c.flat(x + 1, y, 3, 1, R.fire[f === 1 ? 2 : 3]); c.set(x + 2, y + 1, R.blue[3]); } });
  if (f) { c.ellipse(2, 5, 8, 9, R.grey); c.flat(9, 7, 4, 1, R.black[1]); for (let i = 0; i < 3; i++) c.set(3 + i * 2, 4 - ((f + i) % 2), R.white[3]); }
  c.flat(3, 19, 10, 1, R.steel[3]); c.flat(3, 22, 10, 1, R.steel[3]);
});
furniture("grill", 16, 26, 3, (c, f) => {
  stationBody(c, R.black, R.grey);
  for (let i = 0; i < 6; i++) c.flat(2 + i * 2, 10, 1, 5, f ? R.fire[(i + f) % 2 ? 2 : 3] : R.coal[2]);
  for (let i = 0; i < 3; i++) c.flat(2, 10 + i * 2, 12, 1, R.steel[2]);
  if (f) for (let i = 0; i < 3; i++) c.set(4 + i * 4, 7 - ((f + i) % 3), R.grey[3]);
});
furniture("friteuse", 16, 26, 3, (c, f) => {
  stationBody(c, R.steel, R.steel);
  c.rect(3, 10, 10, 5, R.oil);
  if (f) for (let i = 0; i < 4; i++) c.set(4 + ((i * 3 + f) % 8), 11 + ((i + f) % 3), R.oil[3]);
  c.rect(4, 5, 8, 3, R.grey); c.flat(7, 2, 2, 3, R.grey[1]);
});
furniture("four", 16, 26, 3, (c, f) => {
  stationBody(c, R.grey, R.grey);
  c.rect(3, 16, 10, 8, R.black);
  c.rect(4, 17, 8, 6, f ? R.fire : R.coal);
  c.flat(3, 15, 10, 1, R.steel[3]);
  [3, 7, 11].forEach((x) => c.flat(x, 11, 2, 2, R.black[1]));
});
furniture("vapeur", 16, 26, 3, (c, f) => {
  stationBody(c, R.steel, R.grey);
  c.rect(3, 6, 10, 4, R.bamboo); c.rect(3, 2, 10, 4, R.bamboo); c.ellipse(3, 0, 12, 3, R.bamboo);
  c.flat(3, 5, 10, 1, R.bamboo[0]); c.flat(3, 9, 10, 1, R.bamboo[0]);
}, true);
furniture("plan", 16, 26, 3, (c, f) => {
  stationBody(c, R.steel, R.steel);
  c.rect(2, 9, 12, 6, R.wood);
  c.flat(10, 10, 4, 1, R.steel[4]); c.flat(8, 10, 2, 1, R.wood[0]);
  c.ellipse(3, 10, 5, 12, R.red); c.ellipse(5, 12, 7, 14, R.green);
  if (f) c.flat(9 + (f % 2), 7, 1, 3, R.steel[4]);
});
furniture("table2", 16, 18, 1, (c) => {
  c.flat(3, 11, 2, 6, R.wood[1]); c.flat(11, 11, 2, 6, R.wood[1]);
  c.rect(0, 2, 16, 9, R.cloth); c.rect(0, 10, 16, 3, R.cloth);
  c.flat(0, 2, 16, 1, R.cloth[3]);
});
furniture("table4", 32, 18, 1, (c) => {
  c.flat(3, 11, 2, 6, R.wood[1]); c.flat(27, 11, 2, 6, R.wood[1]);
  c.rect(0, 0, 32, 11, R.cloth); c.rect(0, 10, 32, 3, R.cloth);
  c.ellipse(14, 3, 17, 6, R.brass);
});
furniture("chair_down", 16, 20, 1, (c) => { c.rect(3, 0, 10, 7, R.wood); c.rect(3, 7, 10, 5, R.wood); c.flat(4, 12, 2, 6, R.wood[0]); c.flat(10, 12, 2, 6, R.wood[0]); });
furniture("chair_up", 16, 20, 1, (c) => { c.rect(3, 6, 10, 4, R.wood); c.flat(4, 10, 2, 6, R.wood[0]); c.flat(10, 10, 2, 6, R.wood[0]); c.rect(3, 10, 10, 3, R.wood); });
furniture("chair_left", 16, 20, 1, (c) => { c.rect(10, 0, 3, 13, R.wood); c.rect(3, 8, 10, 4, R.wood); c.flat(4, 12, 2, 6, R.wood[0]); c.flat(10, 12, 2, 6, R.wood[0]); });
furniture("tabouret", 16, 18, 1, (c) => { c.flat(7, 8, 2, 8, R.steel[2]); c.flat(4, 15, 8, 1, R.steel[1]); c.ellipse(3, 3, 12, 8, R.red); });
furniture("plante", 16, 26, 1, (c) => {
  c.rect(4, 17, 8, 8, R.clay); c.flat(4, 17, 8, 1, R.clay[3]);
  [[1, 6, 7, 13], [8, 4, 14, 12], [4, 0, 11, 9], [2, 10, 8, 17], [8, 9, 14, 17]].forEach(([a, b, x, y]) => c.ellipse(a, b, x, y, R.leaf));
});
furniture("lampe", 16, 34, 2, (c, f) => {
  c.flat(7, 8, 2, 24, R.black[2]); c.flat(4, 32, 8, 1, R.black[2]);
  c.poly([[3, 7], [12, 7], [10, 0], [5, 0]], f ? R.yellow : R.cloth);
}, true);
furniture("lanterne", 16, 34, 2, (c, f) => {
  c.flat(7, 0, 2, 32, R.wood[0]); c.flat(3, 32, 10, 2, R.wood[1]);
  c.ellipse(2, 4, 13, 16, f ? R.paper : R.red);
  c.flat(3, 4, 10, 1, R.brass[2]); c.flat(3, 16, 10, 1, R.brass[2]);
});
furniture("aquarium", 32, 26, 4, (c, f) => {
  c.rect(0, 18, 32, 8, R.wood);
  c.rect(1, 2, 30, 16, R.water);
  c.rect(1, 14, 30, 4, R.bamboo);
  c.flat(5, 8, 2, 7, R.leaf[2]); c.flat(24, 6, 2, 9, R.leaf[3]);
  [[R.orange, 4 + f * 5, 6], [R.yellow, 20 - f * 4, 9], [R.red, 10 + f * 3, 11]].forEach(([r, x, y]: any) => c.ellipse(x, y, x + 3, y + 2, r));
  c.flat(2, 3, 1, 10, R.water[4]);
});
furniture("tableau", 16, 16, 3, (c, f) => {
  c.rect(1, 1, 14, 12, R.brass);
  const pals = [[R.water, R.leaf, R.green], [R.orange, R.red, R.purple], [R.blue, R.yellow, R.white]][f];
  c.rect(3, 3, 10, 5, pals[0]); c.rect(3, 7, 10, 4, pals[1]); c.ellipse(8, 4, 10, 6, pals[2]);
});

fs.writeFileSync(path.join(OUT, "sprites.json"), JSON.stringify(meta, null, 1));
console.log(`sprites : ${Object.keys(meta.characters).length} personnages, ${Object.keys(meta.furniture).length} meubles → ${OUT}`);
