/* The Choice Architect — app */
const { useState, useEffect, useRef, useCallback } = React;

const FALLBACK = window.TCA_FALLBACK;
const TAG_FIELDS = window.TCA_TAG_FIELDS;
const POSTS = window.TCA_POSTS;
const getVals = window.TCA_getTagValues;
const fallById = (id) => FALLBACK.find(p => p.id === id);

/* ---------- icons ---------- */
function PadIcon({ closed }) {
  return (
    <svg className="pad" width="15" height="16" viewBox="0 0 15 18" fill="none" aria-hidden="true">
      <rect x="0.75" y="7.5" width="13.5" height="9.5" rx="1.4" fill="currentColor"/>
      {closed
        ? <path d="M3 8 V5.2 A4.5 4.5 0 0 1 12 5.2 L12 7.6" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
        : <path d="M3 4 A4.5 4.5 0 0 1 12 5 L12 7.6" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round"/>}
    </svg>
  );
}
const XIcon = () => <svg width="11" height="11" viewBox="0 0 12 12"><line x1="1.5" y1="1.5" x2="10.5" y2="10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><line x1="10.5" y1="1.5" x2="1.5" y2="10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>;
const BookmarkIcon = ({ filled }) => <svg width="15" height="15" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>;

/* ---------- corner ornament ---------- */
function Corner({ cls }) {
  return (
    <svg className={"corner " + cls} viewBox="0 0 46 46" fill="none" aria-hidden="true">
      <path d="M2 18 V4 a2 2 0 0 1 2-2 H18" stroke="currentColor" strokeWidth="2.5"/>
      <circle cx="9" cy="9" r="2.4" fill="currentColor"/><circle cx="16" cy="6" r="1.5" fill="currentColor"/>
      <circle cx="6" cy="16" r="1.5" fill="currentColor"/>
      <path d="M13 13 l6 6 M19 13 l-6 6" stroke="currentColor" strokeWidth="1.4"/>
    </svg>
  );
}

/* ---------- attribute rows shown on a card ---------- */
function attrRowsFor(product) {
  const out = [];
  TAG_FIELDS.forEach(({ field, label }) => {
    const vals = getVals(product.tags, field);
    if (vals.length) out.push({ field, label, value: vals.join(", ") });
  });
  return out;
}

/* ---------- slot card ---------- */
function toneFromId(id) {
  const TONES = ["#C9C0E3","#E8DCC0","#9CAD86","#E2D6B8","#B9C99A","#E7BFC4","#7E96B5","#E8A33D"];
  let h = 0; const s = String(id); for (let i=0;i<s.length;i++) h = (h*31 + s.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
}
function SlotCard({ product, idx, locked, tagLocks, fade, onSlotLock, onTagLock, onDismiss, onSave, saved }) {
  const [imgOk, setImgOk] = useState(true);
  useEffect(() => { setImgOk(true); }, [product && product.id]);
  if (!product) return <div className="slot empty"><span>rolled away…</span></div>;
  const rows = attrRowsFor(product);
  const showImg = product.image_url && imgOk;
  return (
    <article className={"slot" + (locked ? " locked" : "") + (fade ? " fade" : "")}>
      {locked && <div className="ribbon">Locked</div>}
      <div className="matte">
        {showImg
          ? <img src={product.image_url} alt="" loading="lazy" onError={() => setImgOk(false)} />
          : <div className="tone" style={{ background: product.tone || toneFromId(product.id) }}></div>}
        <span className="brandstamp">{product.brand || "TCA"}</span>
        <button className="icon-btn dismiss" title="Dismiss" onClick={() => onDismiss(idx)}><XIcon /></button>
        <button className={"icon-btn slot-lock" + (locked ? " on" : "")} title={locked ? "Unlock" : "Keep while I roll"} onClick={() => onSlotLock(idx)}>
          <PadIcon closed={locked} />
        </button>
      </div>
      <div className="slot-meta">
        <div className="slot-name">{product.name}</div>
        <div className="slot-sub">
          <span className="slot-brand">{product.brand || "—"}</span>
          <span className="slot-price">{product.price != null ? "$" + Number(product.price).toFixed(0) : ""}</span>
        </div>
      </div>
      <div className="attr-rows">
        {rows.map(r => {
          const on = !!(tagLocks && tagLocks[r.field]);
          return (
            <div key={r.field} className={"attr-row" + (on ? " on" : "")} onClick={() => onTagLock(idx, r.field)} title={on ? "Unlock attribute" : "Keep this attribute, roll the rest"}>
              <span className="ar-text"><b>{r.label}</b> · {r.value}</span>
              <span className="ar-lock"><PadIcon closed={on} /></span>
            </div>
          );
        })}
      </div>
      <div className="slot-foot">
        <a className="webbtn" href={product.link || "#"} target="_blank" rel="noopener">Shop</a>
        <button className={"savebtn" + (saved ? " saved" : "")} title="Save to outfit / wishlist" onClick={() => onSave(product)}><BookmarkIcon filled={saved} /></button>
      </div>
    </article>
  );
}

/* ---------- save modal ---------- */
const LS = {
  outfits: () => JSON.parse(localStorage.getItem("tca_outfits") || "[]"),
  wishlists: () => JSON.parse(localStorage.getItem("tca_wishlists") || "[]"),
  setOutfits: (v) => localStorage.setItem("tca_outfits", JSON.stringify(v)),
  setWishlists: (v) => localStorage.setItem("tca_wishlists", JSON.stringify(v)),
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

function SaveModal({ product, onClose, onChanged }) {
  const [tab, setTab] = useState("outfit");
  const [outfits, setOutfits] = useState(LS.outfits());
  const [wishlists, setWishlists] = useState(LS.wishlists());
  const [name, setName] = useState("");

  const list = tab === "outfit" ? outfits : wishlists;
  const has = (coll) => coll.products.some(p => p.id === product.id);

  const toggle = (coll) => {
    const next = (tab === "outfit" ? outfits : wishlists).map(c => {
      if (c.id !== coll.id) return c;
      return has(c) ? { ...c, products: c.products.filter(p => p.id !== product.id) } : { ...c, products: [...c.products, product] };
    });
    tab === "outfit" ? (LS.setOutfits(next), setOutfits(next)) : (LS.setWishlists(next), setWishlists(next));
    onChanged && onChanged();
  };
  const create = () => {
    const nm = name.trim(); if (!nm) return;
    const item = { id: uid(), name: nm, products: [product] };
    if (tab === "outfit") { const n = [item, ...outfits]; LS.setOutfits(n); setOutfits(n); }
    else { const n = [item, ...wishlists]; LS.setWishlists(n); setWishlists(n); }
    setName(""); onChanged && onChanged();
  };

  return (
    <div className="modal-ov" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <h2>Save it</h2>
        <div className="modal-tabs">
          <button aria-selected={tab === "outfit"} onClick={() => setTab("outfit")}>Outfit</button>
          <button aria-selected={tab === "wishlist"} onClick={() => setTab("wishlist")}>Wishlist</button>
        </div>
        <div className="modal-body">
          <div className="modal-add">
            <input placeholder={tab === "outfit" ? "New outfit name" : "New wishlist name"} value={name}
              onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") create(); }} />
            <button onClick={create}>+</button>
          </div>
          <div className="modal-list">
            {list.length === 0 && <div className="modal-empty">none yet — name one above.</div>}
            {list.map(c => (
              <div key={c.id} className={"mi" + (has(c) ? " on" : "")} onClick={() => toggle(c)}>
                {c.products[0] && c.products[0].image_url
                  ? <img className="thumb" src={c.products[0].image_url} alt="" />
                  : <div className="thumb" style={{ background: (c.products[0] && c.products[0].tone) || "var(--lavender)" }}></div>}
                <span className="nm">{c.name}</span>
                <span className="ck">{has(c) ? "✓" : "+"}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="modal-foot">
          <button className="cancel" onClick={onClose}>Cancel</button>
          <button className="confirm" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- community spread ---------- */
function PostSpread({ post, onLockFromLook }) {
  const item = fallById(post.anchor);
  return (
    <article className="post">
      <div className="post-plate" style={{ background: post.spread[1] }}>
        <div className="post-garment" style={{ background: item.tone }}></div>
        <div className="post-garment ghost" style={{ background: post.spread[0] }}></div>
        <span className="post-handle">@{post.user}</span>
      </div>
      <div className="post-copy">
        <span className="post-kicker">{post.kicker} · {post.loc}</span>
        <h3 className="post-topic">{post.topic}</h3>
        <p className="post-pull">“{post.pull}”</p>
        <p className="post-note">{post.note}</p>
        <div className="post-feature">
          <div className="pf-chip" style={{ background: item.tone }}></div>
          <div><span className="pf-name">{item.name}</span><span className="pf-brand">{item.brand} · ${item.price}</span></div>
        </div>
        <div className="post-actions">
          <span className="pa-lead">Bring this into the rail →</span>
          <div className="pa-row">
            <button className="pa-roll" onClick={() => onLockFromLook(item)}>Roll from this look</button>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ---------- collection grid (outfits / wishlists) ---------- */
function CollectionGrid({ items, emptyTitle, emptyLine }) {
  if (!items.length) return <div className="editorial-empty"><h2>{emptyTitle}</h2><p>{emptyLine}</p></div>;
  return (
    <div className="coll-grid">
      {items.map(c => (
        <div className="coll-card" key={c.id}>
          <div className="coll-thumbs">
            {[0,1,2,3].map(i => {
              const p = c.products[i];
              return <div key={i}>{p && p.image_url ? <img src={p.image_url} alt="" /> : p ? <div style={{ background: p.tone, width:"100%", height:"100%" }}></div> : null}</div>;
            })}
          </div>
          <div className="coll-name">{c.name || "Untitled"}</div>
          <div className="coll-count">{c.products.length} {c.products.length === 1 ? "piece" : "pieces"}</div>
        </div>
      ))}
    </div>
  );
}

/* ===================== APP ===================== */
function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [view, setView] = useState("home");
  const [query, setQuery] = useState("");
  const [pendingQ, setPendingQ] = useState("");
  const [live, setLive] = useState(null);          // true=live API, false=fallback
  const [results, setResults] = useState([]);      // filteredResults baseline
  const [slots, setSlots] = useState([null,null,null,null,null]);
  const [locked, setLocked] = useState([false,false,false,false,false]);
  const [tagLocks, setTagLocks] = useState([{},{},{},{},{}]);
  const [fadeSet, setFadeSet] = useState(new Set([0,1,2,3,4]));
  const [hist, setHist] = useState([]);
  const [redo, setRedo] = useState([]);
  const [busy, setBusy] = useState(false);
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [cats, setCats] = useState(new Set());
  const [saveProd, setSaveProd] = useState(null);
  const [collTick, setCollTick] = useState(0);     // refresh collections after save

  const initFrom = (items) => {
    setResults(items);
    setSlots(Array.from({ length: 5 }, (_, i) => items[i] || null));
    setLocked([false,false,false,false,false]);
    setTagLocks([{},{},{},{},{}]);
    setHist([]); setRedo([]);
    setFadeSet(new Set([0,1,2,3,4]));
  };

  const search = async (q) => {
    setBusy(true); setQuery(q); setView("browse");
    const res = await window.TCA_search(q);
    setLive(res.live);
    initFrom(res.items);
    setBusy(false);
  };

  const submitHome = (e) => { e && e.preventDefault(); const q = pendingQ.trim() || "linen dress"; search(q); };

  /* constraints from tag locks */
  const constraintsFrom = (slotsArr, tlArr) => {
    const c = {};
    slotsArr.forEach((p, i) => {
      if (!p) return;
      Object.entries(tlArr[i] || {}).forEach(([field, on]) => {
        if (!on) return;
        getVals(p.tags, field).forEach(v => { (c[field] = c[field] || new Set()).add(v); });
      });
    });
    return c;
  };
  const satisfies = (p, c) => Object.entries(c).every(([f, allowed]) => getVals(p.tags, f).some(v => allowed.has(v)));

  const doRoll = useCallback(async () => {
    if (busy) return;
    const toReplace = slots.map((p, i) => (!locked[i] ? i : -1)).filter(i => i >= 0);
    if (!toReplace.length) return;
    setBusy(true);
    setHist(h => [...h.slice(-40), { slots:[...slots], locked:[...locked], tagLocks: tagLocks.map(o=>({...o})) }]);
    setRedo([]);

    const lockedProds = slots.filter((p, i) => locked[i] && p);
    const c = constraintsFrom(slots, tagLocks);
    const lockedIds = new Set(lockedProds.map(p => p.id));
    const currentIds = new Set(slots.filter(Boolean).map(p => p.id));

    let candidates = results;
    if (lockedProds.length) {
      const seen = new Set(); const union = [];
      for (const p of lockedProds) {
        const sim = await window.TCA_similar(p, results);
        sim.forEach(r => { if (!seen.has(r.id)) { seen.add(r.id); union.push(r); } });
      }
      const baseIds = new Set(results.map(p => p.id));
      const restricted = union.filter(p => baseIds.has(p.id));
      candidates = restricted.length ? restricted : union;
    }

    const apply = (pool, exclCurrent) => pool.filter(p =>
      !lockedIds.has(p.id) && (!exclCurrent || !currentIds.has(p.id)) && satisfies(p, c));
    let pool = apply(candidates, true);
    if (pool.length < toReplace.length) pool = apply(candidates, false);
    if (pool.length < toReplace.length && Object.keys(c).length)
      pool = candidates.filter(p => !lockedIds.has(p.id) && !currentIds.has(p.id));
    if (pool.length < toReplace.length)
      pool = candidates.filter(p => !lockedIds.has(p.id));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]]; }

    let pi = 0;
    const next = slots.map((p, i) => (toReplace.includes(i) && pi < pool.length) ? pool[pi++] : p);
    setSlots(next);
    setFadeSet(new Set(toReplace));
    setTimeout(() => setBusy(false), 500);
  }, [busy, slots, locked, tagLocks, results]);

  const restore = (snap) => { setSlots(snap.slots); setLocked(snap.locked); setTagLocks(snap.tagLocks); setFadeSet(new Set([0,1,2,3,4])); };
  const doUndo = () => { if (!hist.length || busy) return; const snap = hist[hist.length-1]; setRedo(r => [...r, { slots:[...slots], locked:[...locked], tagLocks: tagLocks.map(o=>({...o})) }]); setHist(h => h.slice(0,-1)); restore(snap); };
  const doRedo = () => { if (!redo.length || busy) return; const snap = redo[redo.length-1]; setHist(h => [...h, { slots:[...slots], locked:[...locked], tagLocks: tagLocks.map(o=>({...o})) }]); setRedo(r => r.slice(0,-1)); restore(snap); };

  const slotLock = (i) => setLocked(l => { const n=[...l]; n[i]=!n[i]; if(!n[i]) setTagLocks(tl=>{const m=[...tl]; m[i]={}; return m;}); return n; });
  const tagLock = (i, field) => {
    setTagLocks(tl => { const m = tl.map(o=>({...o})); m[i][field] = !m[i][field]; return m; });
    setLocked(l => { const n=[...l]; const willOn = !(tagLocks[i] && tagLocks[i][field]); if (willOn) n[i]=true; return n; });
  };
  const dismiss = (i) => {
    const prod = slots[i]; if (!prod) return;
    const remaining = results.filter(p => p.id !== prod.id);
    setResults(remaining);
    setSlots(s => { const n = [...s]; n[i] = null; return n; });
    setLocked(l => { const n=[...l]; n[i]=false; return n; });
    setTagLocks(tl => { const m=[...tl]; m[i]={}; return m; });
  };

  const lockFromLook = (item) => {
    // ensure the look's item is in the catalogue baseline, seed the rail and lock it
    const base = results.length ? results : FALLBACK;
    const pool = [item, ...base.filter(p => p.id !== item.id)];
    setView("browse"); setQuery(item.tags.color[0] + " " + (item.tags.material||"")); 
    setResults(pool);
    setSlots(Array.from({length:5}, (_,i)=> pool[i] || null));
    setLocked([true,false,false,false,false]);
    setTagLocks([{},{},{},{},{}]);
    setHist([]); setRedo([]); setFadeSet(new Set([0,1,2,3,4]));
    if (live === null) setLive(false);
  };

  const toggleCat = (v) => setCats(c => { const n = new Set(c); n.has(v) ? n.delete(v) : n.add(v); return n; });
  const applyFilters = () => {
    const mn = parseFloat(priceMin), mx = parseFloat(priceMax);
    // re-derive from the full search again would need original; filter current results
    const base = results;
    const filtered = base.filter(p => {
      const price = p.price != null ? Number(p.price) : null;
      if (price != null) { if (!isNaN(mn) && price < mn) return false; if (!isNaN(mx) && price > mx) return false; }
      if (cats.size) { const g = (p.tags && p.tags.gender || "").toLowerCase(); return [...cats].some(c => g.includes(c)); }
      return true;
    });
    initFrom(filtered.length ? filtered : base);
  };

  /* keyboard: space = roll */
  useEffect(() => {
    const h = (e) => { if (view==="browse" && e.code==="Space" && !e.target.matches("input,textarea")) { e.preventDefault(); doRoll(); } };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [view, doRoll]);

  const savedIds = (() => { const s = new Set(); [...LS.outfits(), ...LS.wishlists()].forEach(c => c.products.forEach(p => s.add(p.id))); return s; })();

  /* tweaks -> css vars */
  const palettes = {
    "The Pastel Issue": { field: "var(--lavender)", field2: "var(--yellow)" },
    "Dusk Edition":     { field: "var(--ink)", field2: "var(--lavender)" },
    "Marmalade":        { field: "var(--yellow)", field2: "var(--rust)" },
  };
  const pal = palettes[t.palette] || palettes["The Pastel Issue"];
  const rootStyle = { "--field": pal.field, "--field-2": pal.field2, "--f-display": t.displayFont === "Playful" ? '"Fraunces", Georgia, serif' : '"Bodoni Moda", Georgia, serif' };

  const goTo = (k) => {
    if (k === "browse" && results.length === 0) { search(query || "linen dress"); return; }
    setView(k);
  };
  const NAV = [["home","The Lookbook"],["browse","Browse"],["community","Community"],["outfits","My Outfits"],["wishlists","My Wishlists"],["purchases","My Purchases"]];
  const anyLock = locked.some(Boolean) || tagLocks.some(o => Object.values(o).some(Boolean));

  return (
    <div className="stage" data-pattern={t.pattern} style={rootStyle}>
      <div className="mag" data-border={t.border}>
        <Corner cls="tl" /><Corner cls="tr" /><Corner cls="bl" /><Corner cls="br" />
        <div className="inner">
          <header className="masthead">
            <div>
              <p className="issue-line">The ‘Discovery’ Edit</p>
              <h1 className="wordmark" onClick={() => setView("home")}><span className="lede">THE</span>Choice Architect</h1>
            </div>
            <div className="colophon">Lock · Roll · Commit<span className="vol">Vol. 1, No. 3</span>June 2026</div>
          </header>

          <nav className="nav">
            {NAV.map(([k, label]) => <button key={k} aria-selected={view === k} onClick={() => goTo(k)}>{label}</button>)}
          </nav>

          {/* ---------- HOME ---------- */}
          {view === "home" && <>
            <section className="hero">
              <h2>What are you imagining today?</h2>
              <p className="kick">describe it — then lock what you love and roll the rest</p>
              <form className="searchbar" onSubmit={submitHome}>
                <input placeholder="cream linen midi dress…" value={pendingQ} onChange={e => setPendingQ(e.target.value)} />
                <button type="submit">Imagine</button>
              </form>
              <p className="hero-hint">or <b onClick={() => search("linen dress")}>browse the rail</b> · try “silk slip”, “wide trouser”, “wool blazer”</p>
            </section>
            <section className="community-inline">
              <div className="strip"><span className="tag">from the community</span><span className="sub">looks worth locking — see all in Community</span></div>
              <div className="posts">{POSTS.slice(0,2).map(p => <PostSpread key={p.id} post={p} onLockFromLook={lockFromLook} />)}</div>
            </section>
          </>}

          {/* ---------- BROWSE / RAIL ---------- */}
          {view === "browse" && <>
            <div className="filters">
              <span className="fl">Price</span>
              <div className="price-inputs">
                <input type="number" placeholder="min" value={priceMin} onChange={e=>setPriceMin(e.target.value)} />
                <input type="number" placeholder="max" value={priceMax} onChange={e=>setPriceMax(e.target.value)} />
              </div>
              <span className="fl">For</span>
              <div className="cats">
                {["women","men","unisex"].map(c => <button key={c} className="cat" aria-pressed={cats.has(c)} onClick={()=>toggleCat(c)}>{c}</button>)}
              </div>
              <button className="apply" onClick={applyFilters}>Apply</button>
              <span className="source-flag">{live === false ? "demo catalogue" : live ? "live · CLIP search" : ""}</span>
            </div>

            <div className="rail-head strip">
              <span className="tag">{query ? `“${query}”` : "your rail"}</span>
              <span className="sub">lock a piece or one attribute · then roll</span>
            </div>

            {busy && slots.every(s=>!s)
              ? <div className="editorial-empty"><h2>Searching…</h2><p>pulling the rail together</p></div>
              : <div className="rail">
                  {slots.map((p, i) => (
                    <SlotCard key={(p && p.id) + "-" + i} product={p} idx={i} locked={locked[i]} tagLocks={tagLocks[i]}
                      fade={fadeSet.has(i)} saved={p && savedIds.has(p.id)}
                      onSlotLock={slotLock} onTagLock={tagLock} onDismiss={dismiss} onSave={setSaveProd} />
                  ))}
                </div>}

            <div className="roll-row">
              <button className="arrowbtn" title="Undo" onClick={doUndo} disabled={!hist.length}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <button className="rollbtn" onClick={doRoll}>Roll</button>
              <button className="arrowbtn" title="Redo" onClick={doRedo} disabled={!redo.length}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
            <p className="roll-note">{anyLock ? "rolling within what you locked — visually similar pieces" : "lock something, then roll · or hit space"}</p>
          </>}

          {/* ---------- COMMUNITY ---------- */}
          {view === "community" && <>
            <div className="strip"><span className="tag">the lookbook</span><span className="sub">reader-submitted spreads · lock straight from a look</span></div>
            <div className="posts community-full">{POSTS.map(p => <PostSpread key={p.id} post={p} onLockFromLook={lockFromLook} />)}</div>
          </>}

          {/* ---------- COLLECTIONS ---------- */}
          {view === "outfits" && <><div className="strip"><span className="tag">my outfits</span><span className="sub">pieces you styled together</span></div>
            <CollectionGrid items={LS.outfits()} emptyTitle="No outfits yet" emptyLine="save pieces from the rail to start an outfit." /></>}
          {view === "wishlists" && <><div className="strip"><span className="tag">my wishlists</span><span className="sub">earned, not accumulated</span></div>
            <CollectionGrid items={LS.wishlists()} emptyTitle="Your wishlist is waiting" emptyLine="everything you save lands here." /></>}
          {view === "purchases" && <div className="editorial-empty"><h2>Nothing purchased yet</h2><p>when you commit, your receipts read like a masthead.</p></div>}
        </div>
      </div>

      {saveProd && <SaveModal product={saveProd} onClose={() => setSaveProd(null)} onChanged={() => setCollTick(x=>x+1)} />}

      <TweaksPanel>
        <TweakSection label="The Issue (visual direction)" />
        <TweakRadio label="Palette" value={t.palette} options={["The Pastel Issue","Dusk Edition","Marmalade"]} onChange={v=>setTweak("palette",v)} />
        <TweakRadio label="Background" value={t.pattern} options={["stripes","check","blocks","plain"]} onChange={v=>setTweak("pattern",v)} />
        <TweakRadio label="Frame" value={t.border} options={["double","single"]} onChange={v=>setTweak("border",v)} />
        <TweakRadio label="Display type" value={t.displayFont} options={["Bodoni","Playful"]} onChange={v=>setTweak("displayFont",v)} />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
