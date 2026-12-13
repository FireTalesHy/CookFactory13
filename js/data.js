/*
 * CookFactory — données du jeu.
 * Tout le contenu (ingrédients, techniques, recettes légendaires, boissons,
 * mobilier, clients, noms du personnel) se règle ici.
 *
 * Profil de goût d'un ingrédient (0 à 3) :
 *   sa salé · su sucré · ac acide · um umami · ep épicé · gr gras · fr frais
 * `look` décrit comment le moteur de rendu dessine l'ingrédient.
 * `lvl` = nombre d'étoiles de réputation nécessaire pour le débloquer.
 */
window.CF_DATA = (() => {
  const CUISINES = {
    fr: { name: "France", color: "#3d6bd6" },
    it: { name: "Italie", color: "#2f9e57" },
    jp: { name: "Japon", color: "#e0394b" },
    cn: { name: "Chine", color: "#d9a21b" },
    in: { name: "Inde", color: "#f08a24" },
    mx: { name: "Mexique", color: "#1f9c8f" },
    th: { name: "Thaïlande", color: "#8e4cd6" },
    lb: { name: "Liban", color: "#b5651d" },
    kr: { name: "Corée", color: "#d6336c" },
  };

  const P = (sa, su, ac, um, ep, gr, fr) => ({ sa, su, ac, um, ep, gr, fr });

  const INGREDIENTS = [
    /* ---------- bases ---------- */
    { id: "riz", cat: "base", name: "Riz blanc", c: ["jp", "cn", "in", "th", "kr"], cost: 1, lvl: 0, p: P(0, 0, 0, 1, 0, 0, 0), look: { kind: "rice", color: "#f6f2e8" } },
    { id: "ramen", cat: "base", name: "Nouilles ramen", c: ["jp", "cn"], cost: 2, lvl: 0, p: P(1, 0, 0, 1, 0, 0, 0), look: { kind: "noodles", color: "#f1d37a", broth: true } },
    { id: "spaghetti", cat: "base", name: "Spaghetti", c: ["it"], cost: 1, lvl: 0, p: P(0, 0, 0, 0, 0, 0, 0), look: { kind: "spaghetti", color: "#f0d37f" } },
    { id: "tortilla", cat: "base", name: "Tortillas de maïs", c: ["mx"], cost: 1, lvl: 0, p: P(1, 0, 0, 0, 0, 0, 0), look: { kind: "tortilla", color: "#f3d79a" } },
    { id: "pita", cat: "base", name: "Pain pita", c: ["lb"], cost: 1, lvl: 1, p: P(1, 0, 0, 0, 0, 0, 0), look: { kind: "flatbread", color: "#e9c88f" } },
    { id: "naan", cat: "base", name: "Naan", c: ["in"], cost: 1, lvl: 1, p: P(1, 0, 0, 0, 0, 1, 0), look: { kind: "flatbread", color: "#efd2a0", char: true } },
    { id: "pdt", cat: "base", name: "Pommes de terre", c: ["fr"], cost: 1, lvl: 0, p: P(1, 0, 0, 0, 0, 1, 0), look: { kind: "potatoes", color: "#e8c46a" } },
    { id: "arborio", cat: "base", name: "Riz arborio", c: ["it"], cost: 2, lvl: 2, p: P(1, 0, 0, 1, 0, 2, 0), look: { kind: "risotto", color: "#f3e7c4" } },
    { id: "nouillesriz", cat: "base", name: "Nouilles de riz", c: ["th", "cn"], cost: 1, lvl: 1, p: P(0, 0, 0, 0, 0, 0, 0), look: { kind: "flatnoodles", color: "#f4ead2" } },
    { id: "salade", cat: "base", name: "Jeunes pousses", c: ["fr", "lb", "it"], cost: 1, lvl: 0, p: P(0, 0, 0, 0, 0, 0, 3), look: { kind: "leaves", color: "#5fae3c" } },
    { id: "polenta", cat: "base", name: "Polenta", c: ["it"], cost: 1, lvl: 3, p: P(1, 0, 0, 0, 0, 2, 0), look: { kind: "polenta", color: "#f2c94c" } },
    { id: "crepes", cat: "base", name: "Crêpes fines", c: ["cn", "fr"], cost: 2, lvl: 3, p: P(0, 1, 0, 0, 0, 1, 0), look: { kind: "pancakes", color: "#f3e2b8" } },

    /* ---------- protéines ---------- */
    { id: "aucune", cat: "proteine", name: "Sans protéine", c: [], cost: 0, lvl: 0, p: P(0, 0, 0, 0, 0, 0, 0), look: { kind: "none" } },
    { id: "poulet", cat: "proteine", name: "Poulet", c: ["fr", "in", "th", "mx", "cn"], cost: 3, lvl: 0, p: P(1, 0, 0, 2, 0, 1, 0), look: { kind: "chunks", raw: "#f2b9a8", cooked: "#e7b07a" } },
    { id: "boeuf", cat: "proteine", name: "Bœuf", c: ["fr", "kr", "mx", "it"], cost: 5, lvl: 0, p: P(1, 0, 0, 3, 0, 2, 0), look: { kind: "slices", raw: "#b8323a", cooked: "#7a4128", inside: "#c9545a" } },
    { id: "porc", cat: "proteine", name: "Porc", c: ["cn", "jp", "mx", "kr"], cost: 3, lvl: 0, p: P(1, 1, 0, 2, 0, 2, 0), look: { kind: "chashu", raw: "#ef9c96", cooked: "#c98552" } },
    { id: "saumon", cat: "proteine", name: "Saumon", c: ["jp", "fr"], cost: 6, lvl: 1, p: P(1, 0, 0, 2, 0, 2, 1), look: { kind: "fish", raw: "#ff8a5c", cooked: "#f0a77b", stripe: "#ffe1cf" } },
    { id: "crevettes", cat: "proteine", name: "Crevettes", c: ["th", "cn", "jp", "mx"], cost: 5, lvl: 1, p: P(2, 1, 0, 2, 0, 0, 1), look: { kind: "shrimp", raw: "#c9b8b8", cooked: "#ff7b52" } },
    { id: "tofu", cat: "proteine", name: "Tofu", c: ["jp", "cn", "kr", "th"], cost: 2, lvl: 0, p: P(0, 0, 0, 1, 0, 0, 1), look: { kind: "cubes", raw: "#f7f1e1", cooked: "#e7b766" } },
    { id: "oeuf", cat: "proteine", name: "Œuf", c: ["fr", "jp", "kr", "cn"], cost: 1, lvl: 0, p: P(1, 0, 0, 2, 0, 1, 0), look: { kind: "egg" } },
    { id: "agneau", cat: "proteine", name: "Agneau", c: ["lb", "in", "fr"], cost: 6, lvl: 2, p: P(1, 0, 0, 3, 0, 3, 0), look: { kind: "chops", raw: "#c2414a", cooked: "#8a4a2c" } },
    { id: "poischiches", cat: "proteine", name: "Pois chiches", c: ["lb", "in"], cost: 1, lvl: 1, p: P(1, 0, 0, 1, 0, 0, 0), look: { kind: "chickpeas", raw: "#e3c48a", cooked: "#c98a3c" } },
    { id: "canard", cat: "proteine", name: "Canard", c: ["cn", "fr"], cost: 7, lvl: 3, p: P(1, 1, 0, 3, 0, 3, 0), look: { kind: "duck", raw: "#b04650", cooked: "#9b4a25", skin: "#5e2a12" } },
    { id: "thon", cat: "proteine", name: "Thon", c: ["jp"], cost: 7, lvl: 2, p: P(1, 0, 0, 3, 0, 1, 1), look: { kind: "tuna", raw: "#c2243b", cooked: "#a77a6a" } },

    /* ---------- légumes et fruits ---------- */
    { id: "tomate", cat: "legume", name: "Tomate", c: ["it", "mx", "fr", "lb", "in"], cost: 1, lvl: 0, p: P(0, 1, 2, 1, 0, 0, 2), look: { kind: "tomato", color: "#e3342f" } },
    { id: "oignon", cat: "legume", name: "Oignon rouge", c: ["fr", "in", "mx", "lb"], cost: 1, lvl: 0, p: P(0, 1, 1, 1, 1, 0, 1), look: { kind: "rings", color: "#b0457e" } },
    { id: "poivron", cat: "legume", name: "Poivron", c: ["mx", "cn", "it", "th"], cost: 1, lvl: 0, p: P(0, 1, 0, 0, 0, 0, 2), look: { kind: "strips", color: "#f2b705", alt: "#e5383b" } },
    { id: "champignon", cat: "legume", name: "Champignons", c: ["fr", "it", "jp", "cn"], cost: 2, lvl: 0, p: P(0, 0, 0, 3, 0, 0, 0), look: { kind: "mushroom", color: "#b08968" } },
    { id: "courgette", cat: "legume", name: "Courgette", c: ["fr", "it"], cost: 1, lvl: 1, p: P(0, 0, 0, 0, 0, 0, 2), look: { kind: "rounds", color: "#3f7d3a", inner: "#dfe8b5" } },
    { id: "aubergine", cat: "legume", name: "Aubergine", c: ["lb", "it", "in", "fr"], cost: 1, lvl: 1, p: P(0, 0, 0, 1, 0, 1, 0), look: { kind: "rounds", color: "#4b2658", inner: "#efe2c2" } },
    { id: "avocat", cat: "legume", name: "Avocat", c: ["mx"], cost: 3, lvl: 1, p: P(0, 0, 0, 0, 0, 3, 2), look: { kind: "avocado", color: "#9cc55a" } },
    { id: "carotte", cat: "legume", name: "Carotte", c: ["fr", "kr", "cn"], cost: 1, lvl: 0, p: P(0, 2, 0, 0, 0, 0, 2), look: { kind: "julienne", color: "#f3842b" } },
    { id: "brocoli", cat: "legume", name: "Brocoli", c: ["cn", "it"], cost: 1, lvl: 0, p: P(0, 0, 0, 1, 0, 0, 1), look: { kind: "broccoli", color: "#3a8f3a" } },
    { id: "epinards", cat: "legume", name: "Épinards", c: ["kr", "in", "fr"], cost: 1, lvl: 1, p: P(0, 0, 0, 1, 0, 0, 1), look: { kind: "wilted", color: "#2e6b2a" } },
    { id: "mais", cat: "legume", name: "Maïs", c: ["mx"], cost: 1, lvl: 0, p: P(0, 2, 0, 0, 0, 0, 1), look: { kind: "kernels", color: "#f5c518" } },
    { id: "concombre", cat: "legume", name: "Concombre", c: ["lb", "jp", "kr", "cn"], cost: 1, lvl: 0, p: P(0, 0, 0, 0, 0, 0, 3), look: { kind: "rounds", color: "#3b8b3e", inner: "#d9f0c5" } },
    { id: "chou", cat: "legume", name: "Chou rouge", c: ["kr", "mx", "fr"], cost: 1, lvl: 1, p: P(0, 1, 1, 0, 0, 0, 2), look: { kind: "shreds", color: "#7b2d6f" } },
    { id: "haricots", cat: "legume", name: "Haricots noirs", c: ["mx"], cost: 1, lvl: 2, p: P(1, 0, 0, 1, 0, 0, 0), look: { kind: "beans", color: "#2b2024" } },
    { id: "mangue", cat: "legume", name: "Mangue", c: ["th", "in", "mx"], cost: 2, lvl: 2, p: P(0, 3, 1, 0, 0, 0, 2), look: { kind: "cubes2", color: "#ffb21f" } },
    { id: "ananas", cat: "legume", name: "Ananas", c: ["mx", "th"], cost: 2, lvl: 2, p: P(0, 3, 2, 0, 0, 0, 2), look: { kind: "cubes2", color: "#ffd84d" } },

    /* ---------- sauces ---------- */
    { id: "nosauce", cat: "sauce", name: "Sans sauce", c: [], cost: 0, lvl: 0, p: P(0, 0, 0, 0, 0, 0, 0), look: { kind: "none" } },
    { id: "soja", cat: "sauce", name: "Sauce soja", c: ["jp", "cn", "kr"], cost: 1, lvl: 0, p: P(3, 0, 0, 3, 0, 0, 0), look: { color: "#3b1f12", gloss: 0.6, thin: true } },
    { id: "miso", cat: "sauce", name: "Bouillon miso", c: ["jp"], cost: 1, lvl: 0, p: P(2, 0, 0, 3, 0, 1, 0), look: { color: "#c98b3c", gloss: 0.4, broth: true } },
    { id: "curryrouge", cat: "sauce", name: "Curry rouge coco", c: ["th"], cost: 2, lvl: 1, p: P(1, 1, 0, 1, 3, 2, 0), look: { color: "#d9542b", gloss: 0.5, oily: true } },
    { id: "tikka", cat: "sauce", name: "Sauce tikka masala", c: ["in"], cost: 2, lvl: 1, p: P(1, 1, 1, 1, 2, 2, 0), look: { color: "#d4632a", gloss: 0.5, creamy: true } },
    { id: "tomatebasilic", cat: "sauce", name: "Tomate basilic", c: ["it", "fr"], cost: 1, lvl: 0, p: P(1, 1, 2, 2, 0, 0, 1), look: { color: "#c62828", gloss: 0.5 } },
    { id: "creme", cat: "sauce", name: "Crème et parmesan", c: ["it", "fr"], cost: 2, lvl: 0, p: P(1, 0, 0, 1, 0, 3, 0), look: { color: "#f5ecd5", gloss: 0.3, creamy: true } },
    { id: "pesto", cat: "sauce", name: "Pesto", c: ["it"], cost: 2, lvl: 1, p: P(1, 0, 0, 1, 0, 2, 2), look: { color: "#4f8a2c", gloss: 0.4, flecks: "#2c5a17" } },
    { id: "salsa", cat: "sauce", name: "Salsa roja", c: ["mx"], cost: 1, lvl: 0, p: P(1, 0, 2, 0, 2, 0, 2), look: { color: "#c8321e", gloss: 0.3, chunky: true } },
    { id: "tahini", cat: "sauce", name: "Tahini citron", c: ["lb"], cost: 2, lvl: 1, p: P(1, 0, 1, 1, 0, 2, 1), look: { color: "#e9d3a8", gloss: 0.3, creamy: true } },
    { id: "teriyaki", cat: "sauce", name: "Teriyaki", c: ["jp"], cost: 1, lvl: 0, p: P(2, 2, 0, 2, 0, 0, 0), look: { color: "#5a2a10", gloss: 0.9 } },
    { id: "gochujang", cat: "sauce", name: "Gochujang", c: ["kr"], cost: 2, lvl: 2, p: P(1, 1, 0, 2, 3, 0, 0), look: { color: "#b3261e", gloss: 0.7 } },
    { id: "cacahuete", cat: "sauce", name: "Sauce cacahuète", c: ["th"], cost: 2, lvl: 1, p: P(1, 2, 1, 1, 1, 2, 0), look: { color: "#b9783a", gloss: 0.5, creamy: true } },
    { id: "vinrouge", cat: "sauce", name: "Sauce au vin rouge", c: ["fr"], cost: 3, lvl: 2, p: P(1, 0, 1, 3, 0, 1, 0), look: { color: "#4a0f1c", gloss: 0.8 } },
    { id: "hoisin", cat: "sauce", name: "Sauce hoisin", c: ["cn"], cost: 2, lvl: 3, p: P(1, 3, 0, 2, 0, 0, 0), look: { color: "#3a140c", gloss: 0.9 } },

    /* ---------- garnitures ---------- */
    { id: "coriandre", cat: "garniture", name: "Coriandre", c: ["mx", "th", "in", "cn"], cost: 0.5, lvl: 0, p: P(0, 0, 0, 0, 0, 0, 3), look: { kind: "herb", color: "#3f9b3a" } },
    { id: "basilic", cat: "garniture", name: "Basilic", c: ["it", "th"], cost: 0.5, lvl: 0, p: P(0, 0, 0, 0, 0, 0, 3), look: { kind: "bigleaf", color: "#2f8a2f" } },
    { id: "persil", cat: "garniture", name: "Persil", c: ["fr", "lb"], cost: 0.5, lvl: 0, p: P(0, 0, 0, 0, 0, 0, 2), look: { kind: "herb", color: "#2f7d2f" } },
    { id: "sesame", cat: "garniture", name: "Sésame", c: ["jp", "kr", "cn"], cost: 0.5, lvl: 0, p: P(0, 0, 0, 1, 0, 1, 0), look: { kind: "seeds", color: "#f3e6c4" } },
    { id: "piment", cat: "garniture", name: "Piment frais", c: ["th", "mx", "in", "kr", "cn"], cost: 0.5, lvl: 0, p: P(0, 0, 0, 0, 3, 0, 1), look: { kind: "chili", color: "#d7261e" } },
    { id: "citronvert", cat: "garniture", name: "Citron vert", c: ["mx", "th", "lb"], cost: 0.5, lvl: 0, p: P(0, 0, 3, 0, 0, 0, 2), look: { kind: "lime", color: "#7bc043" } },
    { id: "ciboule", cat: "garniture", name: "Oignon nouveau", c: ["jp", "cn", "kr"], cost: 0.5, lvl: 0, p: P(0, 0, 0, 1, 1, 0, 2), look: { kind: "scallion", color: "#5cb85c" } },
    { id: "parmesan", cat: "garniture", name: "Copeaux de parmesan", c: ["it"], cost: 1, lvl: 0, p: P(2, 0, 0, 3, 0, 1, 0), look: { kind: "shavings", color: "#f3e3a6" } },
    { id: "cacahuetes", cat: "garniture", name: "Cacahuètes", c: ["th", "cn"], cost: 0.5, lvl: 1, p: P(1, 0, 0, 1, 0, 2, 0), look: { kind: "nuts", color: "#c68a46" } },
    { id: "fromage", cat: "garniture", name: "Fromage râpé", c: ["mx", "fr", "it"], cost: 1, lvl: 0, p: P(2, 0, 0, 2, 0, 2, 0), look: { kind: "grated", color: "#f5d36b" } },
    { id: "nori", cat: "garniture", name: "Nori", c: ["jp", "kr"], cost: 0.5, lvl: 1, p: P(1, 0, 0, 2, 0, 0, 0), look: { kind: "nori", color: "#1d2b1c" } },
    { id: "oeufmollet", cat: "garniture", name: "Œuf mollet", c: ["jp", "kr", "fr"], cost: 1, lvl: 1, p: P(1, 0, 0, 2, 0, 1, 0), look: { kind: "softegg" } },
    { id: "grenade", cat: "garniture", name: "Grenade", c: ["lb", "in"], cost: 1, lvl: 2, p: P(0, 2, 2, 0, 0, 0, 2), look: { kind: "pomegranate", color: "#c2185b" } },
  ];

  /* Techniques : elles s'appliquent à la protéine (ou aux légumes s'il n'y en a pas). */
  const TECHNIQUES = [
    { id: "cru", name: "Cru / tranché", station: "plan", time: 5, hot: false, desc: "Découpe fine, servi frais." },
    { id: "grille", name: "Grillé", station: "grill", time: 8, hot: true, desc: "Marques de grill, goût fumé." },
    { id: "saute", name: "Sauté au wok", station: "fourneau", time: 6, hot: true, desc: "Saisi vite et fort." },
    { id: "frit", name: "Frit", station: "friteuse", time: 7, hot: true, desc: "Doré et croustillant." },
    { id: "mijote", name: "Mijoté", station: "fourneau", time: 11, hot: true, desc: "Cuit longtemps dans la sauce." },
    { id: "roti", name: "Rôti au four", station: "four", time: 10, hot: true, desc: "Bords caramélisés." },
    { id: "vapeur", name: "Vapeur", station: "vapeur", time: 7, hot: true, desc: "Tendre et brillant." },
    { id: "flambe", name: "Flambé", station: "fourneau", time: 8, hot: true, desc: "Caramélisé à la flamme." },
  ];

  /* Compatibilité technique × protéine (−3 dangereux … +3 idéal) */
  const TECH_FIT = {
    poulet: { cru: -9, grille: 3, saute: 2, frit: 3, mijote: 2, roti: 3, vapeur: 1, flambe: 1 },
    boeuf: { cru: 1, grille: 3, saute: 2, frit: 0, mijote: 3, roti: 2, vapeur: -1, flambe: 3 },
    porc: { cru: -9, grille: 3, saute: 2, frit: 2, mijote: 3, roti: 3, vapeur: 1, flambe: 1 },
    saumon: { cru: 3, grille: 2, saute: 1, frit: 0, mijote: -1, roti: 2, vapeur: 3, flambe: 1 },
    crevettes: { cru: -1, grille: 3, saute: 3, frit: 3, mijote: 2, roti: 1, vapeur: 2, flambe: 3 },
    tofu: { cru: 1, grille: 1, saute: 3, frit: 3, mijote: 2, roti: 0, vapeur: 2, flambe: -1 },
    oeuf: { cru: -2, grille: -1, saute: 3, frit: 2, mijote: 1, roti: 0, vapeur: 2, flambe: -2 },
    agneau: { cru: -2, grille: 3, saute: 1, frit: -1, mijote: 3, roti: 3, vapeur: -1, flambe: 1 },
    poischiches: { cru: -2, grille: 0, saute: 1, frit: 3, mijote: 3, roti: 2, vapeur: 0, flambe: -2 },
    canard: { cru: -3, grille: 2, saute: 1, frit: 0, mijote: 2, roti: 3, vapeur: 0, flambe: 2 },
    thon: { cru: 3, grille: 2, saute: 1, frit: -1, mijote: -2, roti: 0, vapeur: 0, flambe: 0 },
    aucune: { cru: 2, grille: 2, saute: 2, frit: 1, mijote: 2, roti: 2, vapeur: 2, flambe: 0 },
  };

  /* Recettes légendaires : un plat les découvre s'il contient tous les éléments demandés. */
  const LEGENDS = [
    { id: "padthai", name: "Pad thaï", c: "th", need: { base: "nouillesriz", proteine: "crevettes", tech: "saute", sauce: "cacahuete", items: ["cacahuetes", "citronvert"] },
      hint: "Des nouilles de riz sautées au wok, quelque chose qui croque et un trait d'acidité.", story: "Le plat de rue thaïlandais par excellence, sauté en quelques secondes dans un wok brûlant." },
    { id: "ramen", name: "Ramen au porc chashu", c: "jp", need: { base: "ramen", proteine: "porc", tech: "mijote", sauce: "miso", items: ["oeufmollet", "ciboule"] },
      hint: "Un bol fumant de nouilles, une viande fondante et un œuf au jaune coulant.", story: "Un bouillon travaillé des heures, des tranches de porc fondantes et l'œuf mariné indispensable." },
    { id: "butterchicken", name: "Butter chicken", c: "in", need: { base: "naan", proteine: "poulet", tech: "mijote", sauce: "tikka", items: ["coriandre"] },
      hint: "Une volaille mijotée dans une sauce orangée, avec un pain du four tandoor.", story: "Né à Delhi, ce poulet mijoté dans une sauce tomate, beurre et épices est devenu un classique mondial." },
    { id: "tacos", name: "Tacos al pastor", c: "mx", need: { base: "tortilla", proteine: "porc", tech: "grille", sauce: "salsa", items: ["ananas", "coriandre"] },
      hint: "Une viande grillée, un fruit tropical et des galettes de maïs.", story: "Héritage des immigrés libanais au Mexique : porc mariné, grillé à la broche, et un éclat d'ananas." },
    { id: "risotto", name: "Risotto aux champignons", c: "it", need: { base: "arborio", proteine: "aucune", tech: "mijote", sauce: "creme", items: ["champignon", "parmesan"] },
      hint: "Un riz crémeux de Lombardie, des champignons et un fromage affiné.", story: "Remué patiemment, louche après louche, jusqu'à devenir onctueux." },
    { id: "maki", name: "Assiette de sushi saumon", c: "jp", need: { base: "riz", proteine: "saumon", tech: "cru", sauce: "soja", items: ["nori", "sesame"] },
      hint: "Un poisson orange, cru, posé sur du riz, avec une algue.", story: "La précision japonaise : un riz vinaigré, un poisson d'une fraîcheur absolue." },
    { id: "bibimbap", name: "Bibimbap", c: "kr", need: { base: "riz", proteine: "boeuf", tech: "saute", sauce: "gochujang", items: ["oeufmollet", "epinards", "carotte"] },
      hint: "Un bol de riz coréen, des légumes en couronne, un œuf et une pâte de piment.", story: "« Riz mélangé » : chaque ingrédient a sa place dans le bol, puis on mélange tout." },
    { id: "falafel", name: "Falafels et houmous", c: "lb", need: { base: "pita", proteine: "poischiches", tech: "frit", sauce: "tahini", items: ["persil"] },
      hint: "Des boulettes de légumineuses frites, une sauce au sésame et un pain plat.", story: "Croustillants dehors, verts et tendres dedans, servis avec une sauce tahini citronnée." },
    { id: "bolo", name: "Spaghetti alla bolognese", c: "it", need: { base: "spaghetti", proteine: "boeuf", tech: "mijote", sauce: "tomatebasilic", items: ["parmesan"] },
      hint: "Des pâtes longues, une viande mijotée longtemps dans la tomate.", story: "Le ragù de Bologne : une sauce qui mijote tout l'après-midi." },
    { id: "bourguignon", name: "Bœuf bourguignon", c: "fr", need: { base: "pdt", proteine: "boeuf", tech: "mijote", sauce: "vinrouge", items: ["champignon", "carotte"] },
      hint: "Une pièce de viande mijotée dans le vin, avec carottes et champignons.", story: "Le grand plat de Bourgogne, mijoté des heures dans un vin rouge corsé." },
    { id: "canardlaque", name: "Canard laqué", c: "cn", need: { base: "crepes", proteine: "canard", tech: "roti", sauce: "hoisin", items: ["ciboule", "concombre"] },
      hint: "Une peau laquée et brillante, des crêpes fines et une sauce sombre et sucrée.", story: "La peau croustillante et laquée de Pékin, roulée dans une crêpe avec concombre et oignon nouveau." },
    { id: "poke", name: "Poke bowl au thon", c: "jp", need: { base: "riz", proteine: "thon", tech: "cru", sauce: "soja", items: ["avocat", "mangue"] },
      hint: "Un poisson rouge et cru en cubes, un fruit sucré et un fruit crémeux sur du riz.", story: "Venu d'Hawaï : du poisson cru mariné, du riz et des garnitures colorées." },
  ];

  /* Boissons du bar */
  const DRINKS = [
    { id: "the", name: "Thé glacé pêche", price: 4, cost: 1, lvl: 0, look: { glass: "tall", color: "#d9822b", ice: true, garnish: "peach" } },
    { id: "limonade", name: "Limonade maison", price: 4, cost: 1, lvl: 0, look: { glass: "tall", color: "#f3e99a", ice: true, garnish: "lemon", bubbles: true } },
    { id: "lassi", name: "Lassi mangue", price: 5, cost: 1.5, lvl: 1, look: { glass: "tumbler", color: "#ffc04d", creamy: true, garnish: "mint" } },
    { id: "horchata", name: "Horchata", price: 5, cost: 1.5, lvl: 1, look: { glass: "tall", color: "#f4ecdc", creamy: true, ice: true, garnish: "cinnamon" } },
    { id: "matcha", name: "Matcha latte", price: 5, cost: 1.5, lvl: 2, look: { glass: "cup", color: "#9cc46a", creamy: true, foam: true } },
    { id: "mojito", name: "Mojito", price: 8, cost: 2, lvl: 1, look: { glass: "tumbler", color: "#e6f4d0", ice: true, garnish: "mint", bubbles: true } },
    { id: "spritz", name: "Spritz", price: 8, cost: 2, lvl: 2, look: { glass: "wine", color: "#ff6a2b", ice: true, garnish: "orange", bubbles: true } },
    { id: "vin", name: "Verre de vin rouge", price: 7, cost: 2, lvl: 0, look: { glass: "wine", color: "#6b0f1a" } },
    { id: "biere", name: "Bière artisanale", price: 6, cost: 1.5, lvl: 0, look: { glass: "pint", color: "#e8a628", foam: true, bubbles: true } },
    { id: "sake", name: "Saké chaud", price: 7, cost: 2, lvl: 3, look: { glass: "ochoko", color: "#f7f3e3", hot: true } },
  ];

  /* Mobilier. zone = où on peut le poser. w/h en cases. */
  const FURNITURE = [
    { id: "fourneau", name: "Fourneau", zone: "kitchen", w: 1, h: 1, cost: 400, station: "fourneau", desc: "Sauté, mijoté, flambé." },
    { id: "grill", name: "Grill", zone: "kitchen", w: 1, h: 1, cost: 450, station: "grill", desc: "Pour tout ce qui est grillé." },
    { id: "friteuse", name: "Friteuse", zone: "kitchen", w: 1, h: 1, cost: 350, station: "friteuse", desc: "Frit et croustillant." },
    { id: "four", name: "Four", zone: "kitchen", w: 1, h: 1, cost: 500, station: "four", desc: "Rôtis et laqués." },
    { id: "vapeur", name: "Cuiseur vapeur", zone: "kitchen", w: 1, h: 1, cost: 300, station: "vapeur", desc: "Paniers en bambou." },
    { id: "plan", name: "Plan de découpe", zone: "kitchen", w: 1, h: 1, cost: 200, station: "plan", desc: "Cru, tranché, dressage." },
    { id: "table2", name: "Table pour deux", zone: "dining", w: 3, h: 1, cost: 250, seats: 2, desc: "Une table et deux chaises." },
    { id: "table4", name: "Table pour quatre", zone: "dining", w: 2, h: 3, cost: 450, seats: 4, desc: "Une grande table, quatre chaises." },
    { id: "tabouret", name: "Tabouret de bar", zone: "barseat", w: 1, h: 1, cost: 120, desc: "Une place au comptoir." },
    { id: "plante", name: "Plante verte", zone: "dining", w: 1, h: 1, cost: 90, deco: 3, desc: "+ ambiance." },
    { id: "lampe", name: "Lampadaire", zone: "dining", w: 1, h: 1, cost: 140, deco: 4, light: true, desc: "+ ambiance, éclaire le soir." },
    { id: "lanterne", name: "Lanterne en papier", zone: "dining", w: 1, h: 1, cost: 160, deco: 5, light: true, desc: "+ ambiance, éclaire le soir." },
    { id: "aquarium", name: "Aquarium", zone: "dining", w: 2, h: 1, cost: 600, deco: 12, desc: "++ ambiance." },
    { id: "tableau", name: "Tableau", zone: "wall", w: 1, h: 1, cost: 150, deco: 4, desc: "Se pose sur le mur du fond." },
  ];

  /* Types de clients */
  const CUSTOMERS = [
    { id: "etudiant", name: "Étudiant", budget: 14, patience: 1.0, weight: 4, picky: 0.6 },
    { id: "famille", name: "Famille", budget: 22, patience: 0.85, weight: 3, picky: 0.8, group: [3, 4] },
    { id: "couple", name: "Couple", budget: 28, patience: 1.0, weight: 4, picky: 1.0, group: [2, 2] },
    { id: "touriste", name: "Touriste", budget: 24, patience: 1.1, weight: 3, picky: 0.9 },
    { id: "gourmet", name: "Gourmet", budget: 40, patience: 1.2, weight: 1.5, picky: 1.5, minStars: 2 },
    { id: "critique", name: "Critique gastronomique", budget: 60, patience: 1.0, weight: 0.4, picky: 2.2, minStars: 3, solo: true },
  ];

  const FIRST = ["Aiko", "Bruno", "Chloé", "Diego", "Emma", "Farid", "Grace", "Hugo", "Inès", "Jun", "Karim", "Léa", "Malik", "Nora", "Oscar", "Priya", "Quentin", "Rosa", "Sami", "Tao", "Ugo", "Valentina", "Wen", "Yasmine", "Zoé", "Mateo", "Hana", "Lucas", "Aya", "Noah", "Sofia", "Kenji", "Amara", "Luca", "Mei", "Omar"];

  return { CUISINES, INGREDIENTS, TECHNIQUES, TECH_FIT, LEGENDS, DRINKS, FURNITURE, CUSTOMERS, FIRST };
})();
