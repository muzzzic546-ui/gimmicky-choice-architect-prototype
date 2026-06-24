/* The Choice Architect — data + live API layer
   Mirrors the real backend product shape:
   { id, name, price, link, image_url, tags: {
       color:[...], material, pattern, occasion:[...], gender,
       design: { fit, length, sleeve_length, neckline, rise }
   }}
   Live search uses the CLIP/FAISS server; if unreachable we fall back to a
   curated local catalogue so the prototype always renders.
*/
window.TCA_API_BASE = "https://choice-architect-server-production.up.railway.app";

// ---- attribute fields surfaced as lockable tag rows (label + path) ----
window.TCA_TAG_FIELDS = [
  { field: "color",         label: "Color" },
  { field: "material",      label: "Material" },
  { field: "design.fit",    label: "Fit" },
  { field: "design.length", label: "Length" },
  { field: "design.neckline", label: "Neckline" },
  { field: "pattern",       label: "Pattern" },
  { field: "occasion",      label: "Occasion" },
];

// ---- editorial tone (placeholder fill when no real image is loaded) ----
const TONE = {
  Cream:"#E8DCC0", Rust:"#B65A36", Sage:"#9CAD86", Navy:"#20264D", Butter:"#F2D272",
  Lavender:"#C2B6E0", Oat:"#E2D6B8", Cobalt:"#33508C", Clay:"#C08457", Pistachio:"#B9C99A",
  Marigold:"#E8A33D", Plum:"#5E3A5C", Chambray:"#7E96B5", Ecru:"#E6DCC6", Saffron:"#E0A52E",
  Forest:"#3C5240", Petal:"#E7BFC4", Bordeaux:"#6E2233", Black:"#23232A", White:"#EFEAE0",
};

function mk(id, name, price, brand, color, material, design, pattern, occasion, gender) {
  return {
    id: "f" + id, name, price, brand, link: "#", image_url: null,
    tone: TONE[color] || "#C9C0E3",
    tags: { color: [color], material, design, pattern, occasion: [occasion], gender },
  };
}

window.TCA_FALLBACK = [
  mk(1,"Cropped Linen Midi Dress",178,"Reformation","Cream","Linen",{fit:"Relaxed",length:"Midi",neckline:"Square"},"Solid","Daytime","women"),
  mk(2,"Tiered Linen Midi Dress",248,"Dôen","Rust","Linen",{fit:"Relaxed",length:"Midi",neckline:"V-neck"},"Solid","Daytime","women"),
  mk(3,"Cotton Poplin Midi Dress",128,"Aritzia","Sage","Cotton",{fit:"A-line",length:"Midi",neckline:"Halter"},"Solid","Daytime","women"),
  mk(4,"Silk Wrap Dress",295,"Ganni","Navy","Silk",{fit:"Wrap",length:"Midi",neckline:"Surplice"},"Solid","Evening","women"),
  mk(5,"Satin Slip Dress",168,"Reformation","Butter","Satin",{fit:"Bias",length:"Maxi",neckline:"Cowl"},"Solid","Evening","women"),
  mk(6,"Silk Slip Dress",320,"Sleeper","Lavender","Silk",{fit:"Bias",length:"Maxi",neckline:"Spaghetti"},"Solid","Evening","women"),
  mk(7,"Boxy Linen Shirt",99,"COS","Oat","Linen",{fit:"Boxy",length:"Cropped",neckline:"Collar"},"Solid","Daytime","unisex"),
  mk(8,"Cotton Poplin Shirt",89,"Arket","Cobalt","Cotton",{fit:"Relaxed",length:"Regular",neckline:"Collar"},"Solid","Workwear","unisex"),
  mk(9,"Ribbed Knit Tank",78,"Agolde","Clay","Knit",{fit:"Slim",length:"Cropped",neckline:"Scoop"},"Solid","Daytime","women"),
  mk(10,"Ribbed Knit Tank",78,"Agolde","Pistachio","Knit",{fit:"Slim",length:"Cropped",neckline:"Scoop"},"Solid","Daytime","women"),
  mk(11,"Tiered Cotton Maxi",215,"Farm Rio","Marigold","Cotton",{fit:"A-line",length:"Maxi",neckline:"V-neck"},"Floral","Daytime","women"),
  mk(12,"Satin Slip Maxi",310,"Ganni","Plum","Satin",{fit:"Bias",length:"Maxi",neckline:"Cowl"},"Solid","Evening","women"),
  mk(13,"Chambray Shift Dress",110,"Everlane","Chambray","Denim",{fit:"Shift",length:"Mini",neckline:"Crew"},"Solid","Daytime","women"),
  mk(14,"Ecru Denim Shift",168,"Citizens","Ecru","Denim",{fit:"Shift",length:"Mini",neckline:"Square"},"Solid","Daytime","women"),
  mk(15,"Saffron Silk Wrap",268,"Dôen","Saffron","Silk",{fit:"Wrap",length:"Midi",neckline:"Surplice"},"Solid","Evening","women"),
  mk(16,"Forest Linen Mini",195,"Staud","Forest","Linen",{fit:"A-line",length:"Mini",neckline:"Halter"},"Solid","Daytime","women"),
  mk(17,"Petal Cotton Mini",175,"Staud","Petal","Cotton",{fit:"A-line",length:"Mini",neckline:"Sweetheart"},"Solid","Evening","women"),
  mk(18,"Bordeaux Silk Wrap",285,"Ganni","Bordeaux","Silk",{fit:"Wrap",length:"Midi",neckline:"Surplice"},"Solid","Evening","women"),
  mk(19,"Pleated Satin Skirt",145,"Arket","Butter","Satin",{fit:"A-line",length:"Midi"},"Solid","Workwear","women"),
  mk(20,"Wide Linen Trouser",135,"COS","Oat","Linen",{fit:"Wide",length:"Full"},"Solid","Workwear","unisex"),
  mk(21,"Cropped Wool Blazer",240,"Aritzia","Navy","Wool",{fit:"Cropped",length:"Regular",neckline:"Lapel"},"Solid","Workwear","women"),
  mk(22,"Knit Polo Top",92,"COS","Sage","Knit",{fit:"Slim",length:"Regular",neckline:"Polo"},"Solid","Daytime","unisex"),
  mk(23,"Bias Floral Midi",198,"Reformation","Plum","Silk",{fit:"Bias",length:"Midi",neckline:"V-neck"},"Floral","Evening","women"),
  mk(24,"Linen Shirt Dress",185,"Everlane","Cream","Linen",{fit:"Relaxed",length:"Midi",neckline:"Collar"},"Solid","Daytime","women"),
];

// ---- tag helpers (mirror the real getTagFieldValues) ----
window.TCA_getTagValues = function (tags, field) {
  if (!tags) return [];
  if (field.startsWith("design.")) {
    const d = tags.design; if (!d || typeof d !== "object") return [];
    const v = d[field.slice(7)]; return Array.isArray(v) ? v : (v ? [v] : []);
  }
  const v = tags[field];
  return Array.isArray(v) ? v : (v ? [v] : []);
};

// ---- live API with fallback ----
async function tcaFetch(url, ms = 6000) {
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}

window.TCA_search = async function (query) {
  try {
    const data = await tcaFetch(`${window.TCA_API_BASE}/search?q=${encodeURIComponent(query)}&k=200`);
    if (Array.isArray(data) && data.length) return { live: true, items: data };
  } catch (e) { /* fall through */ }
  // fallback: naive keyword match over the local catalogue
  const q = (query || "").toLowerCase();
  const scored = window.TCA_FALLBACK.map(p => {
    const hay = (p.name + " " + p.brand + " " + JSON.stringify(p.tags)).toLowerCase();
    let s = 0; q.split(/\s+/).filter(Boolean).forEach(t => { if (hay.includes(t)) s++; });
    return { p, s };
  }).sort((a, b) => b.s - a.s);
  const any = scored.some(x => x.s > 0);
  return { live: false, items: (any ? scored.filter(x => x.s > 0) : scored).map(x => x.p) };
};

// similarity for a locked product (live image search, else local tag overlap)
window.TCA_similar = async function (product, pool) {
  if (product.image_url && !String(product.id).startsWith("f")) {
    try {
      const data = await tcaFetch(`${window.TCA_API_BASE}/search_by_image?url=${encodeURIComponent(product.image_url)}&k=200`);
      if (Array.isArray(data) && data.length) return data;
    } catch (e) { /* fall through */ }
  }
  // local: rank pool by shared tag values with the locked product
  const sig = (p) => {
    const parts = [];
    window.TCA_TAG_FIELDS.forEach(({ field }) => window.TCA_getTagValues(p.tags, field).forEach(v => parts.push(field + ":" + v)));
    return new Set(parts);
  };
  const a = sig(product);
  return pool.map(p => {
    const b = sig(p); let shared = 0; a.forEach(v => { if (b.has(v)) shared++; });
    return { p, shared };
  }).sort((x, y) => y.shared - x.shared).map(x => x.p);
};

// ---- community lookbook posts (anchor on a fallback item id) ----
window.TCA_POSTS = [
  { id:"p1", user:"margaux.fold", loc:"Lisbon", kicker:"FILED UNDER", topic:"Sunday Linen",
    note:"the rust one. that's the whole post.", anchor:"f2", spread:["#F4C13C","#B65A36"],
    pull:"Wore it to a market and three people asked." },
  { id:"p2", user:"io.studies", loc:"Brooklyn", kicker:"A CASE FOR", topic:"Navy After Dark",
    note:"silk wrap > everything. fight me.", anchor:"f4", spread:["#20264D","#C9C0E3"],
    pull:"Locked the silhouette, rolled twice, found my person." },
  { id:"p3", user:"thery.wears", loc:"Copenhagen", kicker:"STILL THINKING ABOUT", topic:"Butter Yellow",
    note:"the slip in butter. soft launch of summer.", anchor:"f5", spread:["#F2D272","#20264D"],
    pull:"A color that makes you look like you slept eight hours." },
  { id:"p4", user:"salt.and.staud", loc:"Los Angeles", kicker:"OUTFIT DIARY", topic:"Pistachio Hours",
    note:"rib tank, high jeans, done by 8am.", anchor:"f10", spread:["#B9C99A","#20264D"],
    pull:"The knit nobody else will be wearing." },
];
