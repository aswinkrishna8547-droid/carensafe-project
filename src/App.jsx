import React, { useEffect, useMemo, useState } from "react";

const ABSORPTION_FEATURE = "High-Capacity Absorption (12× More Absorption): Powered by Japanese Sumitomo SAP (Super Absorbent Polymer) and dual airlaid layers to rapidly lock in liquid and prevent wetness.";
const COTTON_FEATURE = "Ultra-Soft Breathable Top Sheet: Made with a soft, fluffy hot-air cotton layer that minimizes friction and keeps skin dry, comfortable, and rash-free.";
const LEAK_FEATURE = "9-Layer Leak-Lock Protection: Multi-layered design with side leakage barriers and secure wings prevents stains and twisting during daily movement.";
const ODOR_FEATURE = "Multi-Benefit Protective Strip & Odor Control: Features an integrated protective strip and odor-control system to neutralize odors and keep you feeling fresh all day.";
const BACKSHEET_FEATURE = "Breathable Back Sheet: Promotes airflow to reduce sweating, itching, and discomfort.";
const SKIN_FEATURE = "Skin-Safe & Chemical-Free: Lab-tested (NABL accredited) and free from harmful dyes or chemicals. Uses skin-safe Henkel soft glue for reliable, irritation-free adhesion.";

const PRODUCTS = [
  {
    id: "single-l", name: "CareNSafe Premium Sanitary Pads", length: "280 MM (28 CM)", size: "L", type: "SINGLE PACK", padCount: 10, price: 199, flow: "NORMAL FLOW", image: "/single_pack_normal.WebP",
    tagline: "Protected by Nature & Perfected by Technology | 11-in-1 Technology | 9-Layer Everyday Protection",
    description: "Enjoy everyday comfort, dryness, and reliable protection with CareN Safe Premium Sanitary Pads (L – 280 mm). Thoughtfully engineered with 11-in-1 advanced technology and a 9-layer protective structure, these 280 mm pads are tailored for normal menstrual flow—delivering rapid absorption, odor control, and gentle, rash-free comfort for sensitive skin.",
    features: ["Comfortable Everyday Fit (L – 280 mm): Contoured 280 mm length provides secure, lightweight coverage for normal menstrual flow days.", ABSORPTION_FEATURE, COTTON_FEATURE, LEAK_FEATURE, ODOR_FEATURE, BACKSHEET_FEATURE, SKIN_FEATURE]
  },
  {
    id: "single-xl", name: "CareNSafe Premium Sanitary Pads", length: "320 MM (32 CM)", size: "XL", type: "SINGLE PACK", padCount: 10, price: 219, flow: "MEDIUM FLOW", image: "/single_pack_medium.webp",
    tagline: "Protected by Nature & Perfected by Technology | 11-in-1 Technology | 9-Layer Protection",
    description: "Experience all-day comfort, hygiene, and leak-proof confidence with CareNSafe Premium Sanitary Pads. Thoughtfully engineered with 11-in-1 advanced technology and a 9-layer protective structure, these extra-large (320 mm) pads offer superior coverage and dryness for medium-flow days without irritating sensitive skin.",
    features: ["Ultra-Soft Breathable Top Sheet: Made with a soft, fluffy hot-air cotton layer that reduces friction and keeps skin dry, comfortable, and rash-free.", ABSORPTION_FEATURE, "9-Layer Leak-Lock Protection: Multi-layered design with side leakage barriers and secure wings prevents stains and twisting during movement.", "Multi-Benefit Protective Strip & Odor Control: Features an integrated protective strip and odor-control system to neutralize odors and keep you feeling fresh.", "Breathable Back Sheet: Promotes airflow to minimize sweating, itching, and discomfort.", "Skin-Safe & Chemical-Free: Lab-tested (NABL accredited) and free from harmful chemicals or dyes. Uses skin-safe Henkel soft glue for reliable, irritation-free adhesion."]
  },
  {
    id: "single-xxl", name: "CareNSafe Premium Sanitary Pads", length: "350 MM (35 CM)", size: "XXL", type: "SINGLE PACK", padCount: 10, price: 229, flow: "HEAVY FLOW", image: "/single_pack_heavy.webp",
    tagline: "Protected by Nature & Perfected by Technology | 11-in-1 Technology | 9-Layer Heavy-Flow Protection",
    description: "Stay worry-free on your heaviest days and nights with CareN Safe Premium XXL Sanitary Pads. Engineered with 11-in-1 advanced technology and a 9-layer protective structure, these extra-long 350 mm pads deliver maximum coverage, rapid absorption, and gentle comfort for heavy menstrual flow without irritating sensitive skin.",
    features: ["Extra-Long XXL Coverage (350 mm): Extended length and wider back coverage designed specifically to prevent leaks during heavy flow and overnight use.", ABSORPTION_FEATURE, COTTON_FEATURE, LEAK_FEATURE, "Multi-Benefit Protective Strip & Odor Control: Features an integrated protective strip and odor-control system to neutralize odors and maintain all-day freshness.", BACKSHEET_FEATURE, SKIN_FEATURE]
  },
  {
    id: "value-l", name: "CareNSafe Premium Sanitary Pads", length: "280 MM (28 CM)", size: "L", type: "VALUE PACK", padCount: 40, price: 699, flow: "NORMAL FLOW", image: "/value_pack_L.WebP",
    tagline: "Best-Value Everyday Protection | Protected by Nature & Perfected by Technology | 9-Layer Leak-Lock Protection",
    description: "Stock up on reliable, everyday comfort with the CareN Safe Premium Sanitary Pads 40-Pad Value Pack (Large – 280 mm). Designed for regular flow days and multi-cycle convenience, this bulk pack includes 40 individually wrapped pads crafted with 11-in-1 advanced technology and a 9-layer protective structure. Featuring an ultra-soft hot-air cotton top sheet and high-capacity Japanese Sumitomo SAP, each pad locks away wetness quickly while keeping sensitive skin dry, breathable, and rash-free all day.",
    features: ["High-Value 40-Pad Bulk Pack: Convenient multi-cycle pack ideal for stocking up at home or sharing with family.", "Everyday Large (L – 280 mm) Fit: Contoured 280 mm length provides comfortable, secure coverage for light-to-regular menstrual flow.", ABSORPTION_FEATURE, "Ultra-Soft Hot-Air Cotton Top Sheet: Gentle, breathable surface minimizes friction and helps prevent rashes and irritation.", LEAK_FEATURE, "Multi-Benefit Protective Strip & Odor Control: Neutralizes odors and promotes lasting freshness throughout the day.", "Breathable Back Sheet & Skin-Safe Glue: Promotes airflow to reduce sweating and uses skin-friendly Henkel soft glue for reliable, irritation-free wear."]
  },
  {
    id: "value-xl", name: "CareNSafe Premium Sanitary Pads", length: "320 MM (32 CM)", size: "XL", type: "VALUE PACK", padCount: 40, price: 699, flow: "MEDIUM FLOW", image: "/value_pack_XL.WebP",
    tagline: "Best-Value All-Day Protection | Protected by Nature & Perfected by Technology | 9-Layer Leak-Lock Protection",
    description: "Stock up on superior all-day comfort and leak-proof confidence with the CareN Safe Premium Sanitary Pads 40-Pad Value Pack (XL – 320 mm). Designed for medium-flow days and multi-cycle convenience, this bulk pack includes 40 individually wrapped extra-large pads engineered with 11-in-1 advanced technology and a 9-layer protective structure. Featuring an ultra-soft hot-air cotton top sheet and high-capacity Japanese Sumitomo SAP, each pad locks away wetness quickly while keeping sensitive skin dry, breathable, and rash-free.",
    features: ["High-Value 40-Pad Bulk Pack: Convenient multi-cycle pack ideal for stocking up at home or sharing with family.", "Extra-Large (XL – 320 mm) Coverage: Extended 320 mm length offers added protection and security for medium menstrual flow.", ABSORPTION_FEATURE, "Ultra-Soft Hot-Air Cotton Top Sheet: Gentle, breathable surface minimizes friction and helps prevent rashes and irritation.", LEAK_FEATURE, "Multi-Benefit Protective Strip & Odor Control: Neutralizes odors and promotes lasting freshness throughout the day.", "Breathable Back Sheet & Skin-Safe Glue: Promotes airflow to reduce sweating and uses skin-friendly Henkel soft glue for reliable, irritation-free wear."]
  },
  {
    id: "value-xxl", name: "CareNSafe Premium Sanitary Pads", length: "350 MM (35 CM)", size: "XXL", type: "VALUE PACK", padCount: 40, price: 699, flow: "HEAVY FLOW", image: "/value_pack_XXL.WebP",
    tagline: "Best-Value Heavy-Flow & Overnight Protection | Protected by Nature & Perfected by Technology | 9-Layer Leak-Lock Protection",
    description: "Stock up on maximum overnight and heavy-flow protection with the CareN Safe Premium Sanitary Pads 40-Pad Value Pack (XXL – 350 mm). Designed for heavy menstrual flow and multi-cycle convenience, this bulk pack includes 40 individually wrapped extra-long pads engineered with 11-in-1 advanced technology and a 9-layer protective structure. Featuring an ultra-soft hot-air cotton top sheet and high-capacity Japanese Sumitomo SAP, each 350 mm pad rapidly locks away heavy flow while keeping sensitive skin dry, breathable, and rash-free all day and night.",
    features: ["High-Value 40-Pad Bulk Pack: Convenient multi-cycle pack ideal for stocking up at home or sharing with family.", "Extra-Long XXL Coverage (350 mm): Extended length and wider back coverage designed specifically to prevent leaks during heavy flow and overnight use.", "High-Capacity Absorption (12× More Absorption): Powered by Japanese Sumitomo SAP (Super Absorbent Polymer) and dual airlaid layers to instantly absorb and lock away heavy flow.", "Ultra-Soft Hot-Air Cotton Top Sheet: Gentle, breathable surface minimizes friction and helps prevent rashes and irritation.", "9-Layer Leak-Lock Protection: Multi-layered design with side leakage barriers and secure wings prevents stains and twisting during movement.", "Multi-Benefit Protective Strip & Odor Control: Neutralizes odors and promotes lasting freshness throughout the day and night.", "Breathable Back Sheet & Skin-Safe Glue: Promotes airflow to reduce sweating and uses skin-friendly Henkel soft glue for reliable, irritation-free wear."]
  },
  {
    id: "family", name: "CareNSafe Premium Sanitary Pads", length: "280 MM / 320 MM / 350 MM", size: "L / XL / XXL", type: "FAMILY PACK", padCount: 40, price: 699, flow: "NORMAL, MEDIUM, HEAVY FLOW", image: "/family_pack_L_XL_XXL.WebP",
    tagline: "Complete Cycle Coverage | Protected by Nature & Perfected by Technology | 9-Layer Protection",
    description: "Get complete, customized protection for every stage of your menstrual cycle with the CareN Safe Premium Sanitary Pads Family Pack. This value pack includes 40 individually wrapped pads across three sizes (L, XL, and XXL)—giving you light-to-regular day comfort, medium-flow protection, and extra-long overnight coverage all in one convenient pack. Engineered with 9-layer leak-lock technology and a soft hot-air cotton top sheet, these pads keep you dry, fresh, and rash-free all day and night.",
    features: ["All-in-One Cycle Convenience: Three versatile pad sizes in a single family pack to match changing flow levels throughout your period.", "High-Capacity Absorption: Powered by Japanese Sumitomo SAP (Super Absorbent Polymer) and dual airlaid layers to rapidly lock in liquid and prevent wetness.", "Ultra-Soft Hot-Air Cotton Top Sheet: Gentle, breathable top layer with side leakage protection minimizes friction and prevents rashes.", "9-Layer Leak-Lock Structure: Multi-layered design with anti-twist airlaid layers and secure wings prevents stains and shifting.", "Multi-Benefit Protective Strip & Breathable Back Sheet: Promotes airflow, reduces sweating and irritation, and helps maintain lasting freshness.", "Skin-Safe & Gentle: Free from harmful chemicals and dyes, crafted with skin-friendly materials for sensitive skin."]
  }
];

const INFO_PAGE_NAMES = ["about", "why", "faqs"];

function getPageFromHash() {
  const route = window.location.hash.slice(1);
  return INFO_PAGE_NAMES.includes(route) ? route : "home";
}

function productDisplayName(product) {
  const sizeCount = product.size.split(" / ").length;
  const lengths = (product.length.match(/\d+/g) || []).slice(0, sizeCount);
  const lengthLabel = `${lengths.join(" / ")} mm`;
  const flowLevels = product.flow.toLowerCase().replace(/\s+flow/g, "").split(/\s*,\s*/);
  const titleCase = value => value.charAt(0).toUpperCase() + value.slice(1);
  const flowLabel = flowLevels.length === 1
    ? `${titleCase(flowLevels[0])} Flow`
    : `${flowLevels.slice(0, -1).map(titleCase).join(", ")} & ${titleCase(flowLevels[flowLevels.length - 1])} Flow`;
  return `CareN Safe Premium Sanitary Pads – ${product.size} (${lengthLabel}), ${flowLabel} (Pack of ${product.padCount})`;
}

const Icon = ({ name, size = 20 }) => {
  const paths = {
    search: <><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3-7 8-7s8 3 8 7"/></>,
    cart: <><path d="M3 4h2l2.5 11h9.5l2-7H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></>,
    truck: <><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></>,
    shield: <><path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z"/><path d="m9 12 2 2 4-4"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    heart: <path d="M12 21s-8-4.5-8-11a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.5-10 11-10 11z"/>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
};

function readStored(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}

function ProductVisual({ type = "SINGLE PACK", product, compact = false }) {
  if (product?.image) {
    return <img className={`product-image ${compact ? "compact" : ""}`} src={product.image} alt={productDisplayName(product)} />;
  }
  return (
    <div className={`product-visual ${type === "FAMILY PACK" ? "family" : ""}`} aria-label="CareNSafe product packaging visual">
      <div className="pack-leaf">CARE<br/>N SAFE</div>
      <div className="pack-copy">
        <span>PREMIUM</span>
        <strong>SANITARY PADS</strong>
        <small>{type}</small>
      </div>
    </div>
  );
}

function FamilyCustomizer({ initial, onChange }) {
  const [dist, setDist] = useState(initial || { L: 20, XL: 10, XXL: 10 });
  const total = dist.L + dist.XL + dist.XXL;
  const validSizes = Object.values(dist).filter(v => v >= 10).length >= 2;
  const valid = total === 40 && validSizes && [dist.L, dist.XL, dist.XXL].every(v => v === 0 || v >= 10) && [dist.L, dist.XL, dist.XXL].every(v => v % 10 === 0);

  const change = (size, delta) => {
    const sizes = ["L", "XL", "XXL"];
    const next = { ...dist };
    if (delta > 0) {
      const donor = sizes.find(other => other !== size && next[other] >= 20);
      if (!donor) return;
      next[size] += 10;
      next[donor] -= 10;
    } else {
      if (next[size] < 10) return;
      next[size] -= 10;
      const recipient = sizes.find(other => other !== size && Object.values({ ...next, [other]: next[other] + 10 }).filter(quantity => quantity >= 10).length >= 2);
      if (!recipient) return;
      next[recipient] += 10;
    }
    setDist(next);
    if (onChange) onChange(next, true);
  };

  return (
    <div className="customizer">
      <h4>Customize 40 pads</h4>
      <p>Select at least two sizes. Quantities must be multiples of 10.</p>
      {["L", "XL", "XXL"].map(size => (
        <div className="size-row" key={size}>
          <span><b>{size}</b> <small>{size === "L" ? "280 mm" : size === "XL" ? "320 mm" : "350 mm"}</small></span>
          <div className="stepper">
            <button type="button" onClick={() => change(size, -10)} aria-label={`Decrease ${size}`} disabled={dist[size] < 10}>−</button>
            <strong>{dist[size]}</strong>
            <button type="button" onClick={() => change(size, 10)} aria-label={`Increase ${size}`} disabled={!["L", "XL", "XXL"].some(other => other !== size && dist[other] >= 20)}>+</button>
          </div>
        </div>
      ))}
      <div className={valid ? "total valid" : "total invalid"}>{total} / 40 pads · {valid ? "Ready to add" : "Choose a valid mix"}</div>
    </div>
  );
}

function ProductCard({ product, onDetails, onAdd, onBuy }) {
  return (
    <article className="product-card">
      <button className="card-media" onClick={() => onDetails(product)} aria-label={`View ${product.size} product details`}>
        <ProductVisual type={product.type} product={product} />
      </button>
      <div className="card-body">
        <span className="tag">{product.type}</span>
        <h3>{productDisplayName(product)}</h3>
        <p className="variant">Size: {product.size} · {product.padCount} pads</p>
        <div className="rating" aria-label="No approved customer reviews yet"><span>☆ ☆ ☆ ☆ ☆</span><small>0 Reviews</small></div>
        <div className="card-bottom">
          <strong>₹{product.price}</strong>
          <div className="card-actions">
            <button className="btn outline" onClick={() => onAdd(product)}>Add to Cart</button>
            <button className="btn primary" onClick={() => onBuy(product)}>Buy Now</button>
          </div>
        </div>
      </div>
    </article>
  );
}

function InfoPage({ page, onHome }) {
  const titles = { about: "About CareNSafe", why: "Why CareNSafe?", faqs: "Frequently Asked Questions" };
  return (
    <div id={page} className={`store-page info-page info-page-${page}`}>
      <div className="breadcrumbs"><button onClick={onHome}>Home</button><span>›</span><b>{titles[page]}</b></div>
      <header className="info-page-header">
        <span className="eyebrow">{page === "why" ? "WHY CARENSAFE?" : "CARENSAFE"}</span>
        <h1>{page === "about" ? "Comfort and care for every cycle" : page === "why" ? "Protection that feels natural" : titles.faqs}</h1>
        {page === "about" && <p>CareN Safe creates comfortable, breathable menstrual protection for everyday, medium-flow, and heavy-flow days.</p>}
        {page === "why" && <p>Explore the materials and protective features listed for CareN Safe sanitary pads.</p>}
      </header>

      {page === "about" && (
        <div className="info-page-panels">
          <section><h2>Comfort for different flow levels</h2><p>The catalogue includes L, XL, and XXL pads in 280 mm, 320 mm, and 350 mm lengths, with options for normal, medium, and heavy flow.</p></section>
          <section><h2>Choose the pack that suits you</h2><p>Shop single packs, 40-pad value packs, or build a Family Pack with a mix of sizes.</p></section>
        </div>
      )}

      {page === "why" && (
        <div className="info-page-panels why-panels">
          <section><h2>Soft, breathable comfort</h2><p>Hot-air cotton top sheet and a breathable back sheet are designed to support comfort and airflow.</p></section>
          <section><h2>Absorbency and leak-lock layers</h2><p>The catalogue describes Japanese Sumitomo SAP, dual airlaid layers, and a 9-layer protective structure.</p></section>
          <section><h2>Protection for your routine</h2><p>Choose the length and flow option that fits your day, including extra-long coverage for heavy-flow and overnight use.</p></section>
          <section><h2>Skin-conscious materials</h2><p>Product details describe skin-safe materials and a soft, gentle top sheet.</p></section>
        </div>
      )}

      {page === "faqs" && (
        <div className="info-page-faqs">
          <details><summary>How do I customize the Family Pack?</summary><p>Choose at least two of L, XL, and XXL. Each selected size must have at least 10 pads and the total must equal 40.</p></details>
          <details><summary>How many pads are in a Value Pack?</summary><p>Each Value Pack in the catalogue contains 40 pads.</p></details>
          <details><summary>When is shipping free?</summary><p>Shipping is free on orders above ₹390.</p></details>
          <details><summary>Can I shop without an account?</summary><p>Yes. You can browse products and add items to your cart as a guest. Sign-in is requested when you proceed to checkout.</p></details>
        </div>
      )}
      <button className="btn outline info-page-home" onClick={onHome}>Continue Shopping</button>
    </div>
  );
}

function Navbar({ cartCount, menuOpen, setMenuOpen, onCart, onProfile, onSearch, onHome, onNavigate }) {
  const [productsOpen, setProductsOpen] = useState(false);
  const go = id => {
    setMenuOpen(false);
    setProductsOpen(false);
    if (INFO_PAGE_NAMES.includes(id)) {
      onNavigate(id);
      return;
    }
    onHome();
    window.setTimeout(() => {
      if (id === "home") window.scrollTo({ top: 0, behavior: "smooth" });
      else document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }, 0);
  };
  return (
    <header>
      <nav className="navbar">
        <button className="brand" onClick={() => go("home")}><img src="/caren-safe-logo.png" alt="CareN Safe" /></button>
        <button className="hamburger" onClick={() => setMenuOpen(v => !v)} aria-label="Toggle navigation"><Icon name={menuOpen ? "close" : "menu"} /></button>
        <div className={`nav-links ${menuOpen ? "open" : ""}`}>
          <button onClick={() => go("home")}>Home</button>
          <div className="dropdown">
            <button onClick={() => setProductsOpen(v => !v)}>Products⌄</button>
            {productsOpen && <div className="dropdown-menu"><button onClick={() => go("value-packs")}>Value Packs</button><button onClick={() => go("family-pack")}>Family Pack</button><button onClick={() => go("single-listing")}>Single Packs</button></div>}
          </div>
          <button onClick={() => go("about")}>About</button>
          <button onClick={() => go("why")}>Why CareNSafe?</button>
          <button onClick={() => go("faqs")}>FAQs</button>
          <button onClick={() => go("contact")}>Contact</button>
        </div>
        <div className="nav-icons">
          <button onClick={onSearch} aria-label="Search"><Icon name="search"/></button>
          <button onClick={onProfile} aria-label="Profile"><Icon name="user"/></button>
          <button className="cart-button" onClick={onCart} aria-label={`Cart with ${cartCount} items`}><Icon name="cart"/>{cartCount > 0 && <span>{cartCount}</span>}</button>
        </div>
      </nav>
      <div className="announcement"><span><Icon name="truck" size={18}/> Free shipping above ₹390</span><span><Icon name="shield" size={18}/> Trusted by millions</span></div>
    </header>
  );
}

export default function App() {
  const [page, setPage] = useState(getPageFromHash);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cart, setCart] = useState(() => readStored("cns-cart", []));
  const [editingCartKey, setEditingCartKey] = useState(null);
  const [user, setUser] = useState(() => readStored("cns-user", null));
  const [modal, setModal] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [familyDist, setFamilyDist] = useState({ L: 20, XL: 10, XXL: 10 });
  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState(() => readStored("cns-orders", []));

  const setPageWithRoute = nextPage => {
    const hash = INFO_PAGE_NAMES.includes(nextPage) ? `#${nextPage}` : "";
    const nextUrl = `${window.location.pathname}${window.location.search}${hash}`;
    if (window.location.hash !== hash) window.history.pushState({ page: nextPage }, "", nextUrl);
    setPage(nextPage);
  };

  useEffect(() => {
    const syncPage = () => setPage(getPageFromHash());
    window.addEventListener("popstate", syncPage);
    return () => window.removeEventListener("popstate", syncPage);
  }, []);

  useEffect(() => localStorage.setItem("cns-cart", JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem("cns-user", JSON.stringify(user)), [user]);
  useEffect(() => localStorage.setItem("cns-orders", JSON.stringify(orders)), [orders]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  const addToCart = product => {
    if (product.type === "FAMILY PACK") {
      const valid = familyDist.L + familyDist.XL + familyDist.XXL === 40 &&
        Object.values(familyDist).filter(v => v >= 10).length >= 2 &&
        Object.values(familyDist).every(v => v === 0 || v >= 10) &&
        Object.values(familyDist).every(v => v % 10 === 0);
      if (!valid) { setModal({ type: "family-error" }); return; }
    }
    setCart(prev => {
      if (editingCartKey) {
        const editingItem = prev.find(item => item.key === editingCartKey);
        if (editingItem) {
          const key = product.type === "FAMILY PACK" ? JSON.stringify(familyDist) : product.id;
          const duplicate = prev.find(item => item.key === key && item.key !== editingCartKey);
          if (duplicate) {
            return prev.filter(item => item.key !== editingCartKey).map(item =>
              item.key === key ? { ...item, quantity: item.quantity + editingItem.quantity } : item
            );
          }
          return prev.map(item => item.key === editingCartKey
            ? { ...item, key, product, distribution: product.type === "FAMILY PACK" ? { ...familyDist } : null }
            : item);
        }
      }
      const key = product.type === "FAMILY PACK" ? JSON.stringify(familyDist) : product.id;
      const existing = prev.find(item => item.key === key);
      if (existing) return prev.map(item => item.key === key ? { ...item, quantity: item.quantity + 1 } : item);
      return [...prev, { key, product, quantity: 1, distribution: product.type === "FAMILY PACK" ? { ...familyDist } : null }];
    });
    setEditingCartKey(null);
    setPageWithRoute("cart");
    setModal(null);
  };

  const buyNow = product => {
    if (product.type === "FAMILY PACK") {
      setSelectedProduct(product);
      setModal({ type: "family-checkout" });
    } else {
      addToCart(product);
      setModal({ type: "auth", action: "checkout" });
    }
  };

  const returnHome = () => { setEditingCartKey(null); setPageWithRoute("home"); };
  const openDetails = product => { setEditingCartKey(null); setSelectedProduct(product); setPageWithRoute("detail"); setModal(null); };
  const navigateToInfoPage = nextPage => { setEditingCartKey(null); setModal(null); setPageWithRoute(nextPage); };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PRODUCTS;
    return PRODUCTS.filter(p => `${p.name} ${p.size} ${p.flow} ${p.type}`.toLowerCase().includes(q));
  }, [search]);

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const placeOrder = address => {
    if (!address.fullName || !address.phone || !address.house || !address.city || !address.state || !address.pin) return false;
    const order = {
      id: `CNS-${Date.now().toString().slice(-8)}`,
      date: new Date().toLocaleDateString("en-IN"),
      items: cart,
      total: subtotal,
      address,
      payment: "Razorpay pending verification",
      status: "Order Placed"
    };
    setOrders(prev => [order, ...prev]);
    setCart([]);
    setModal({ type: "confirmation", order });
    return true;
  };

  const closeModal = () => setModal(null);

  return (
    <>
      <Navbar cartCount={cart.reduce((n,i)=>n+i.quantity,0)} menuOpen={menuOpen} setMenuOpen={setMenuOpen} onCart={() => {setEditingCartKey(null);setPageWithRoute("cart"); setModal(null);}} onProfile={() => setModal({type: user ? "profile" : "auth"})} onSearch={() => setModal({type:"search"})} onHome={returnHome} onNavigate={navigateToInfoPage} />

      <main className={`site-main page-${page}`}>
        {page === "home" ? <>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">PURE COTTON. REAL COMFORT.</span>
            <h1>Designed for Comfort.<br/><em>Crafted with Pure Cotton.</em></h1>
            <p>Thoughtful protection, breathable comfort, and confidence for every day of your cycle.</p>
            <button className="btn hero-button" onClick={() => document.getElementById("value-packs")?.scrollIntoView({behavior:"smooth"})}>Explore Products <span>→</span></button>
          </div>
          <div className="hero-art"><img src="/landing-page-image.webp" alt="Woman enjoying everyday comfort with CareNSafe" /></div>
        </section>

        <section className="benefits" aria-label="CareNSafe benefits">
          {[["truck","Free Shipping","above ₹390"],["shield","Trusted Quality","100% Safe & Reliable"],["heart","Pure Cotton","Gentle on Skin"],["user","Dedicated Support","Here for you"]].map(([icon,title,copy]) => <div key={title}><Icon name={icon} size={26}/><span><b>{title}</b><small>{copy}</small></span></div>)}
        </section>

        <section className="catalog-section" id="value-packs">
          <div className="value-banner"><img src="/background-combo.webp" alt="" /><span>🏷️ Value Pack</span><h2>Value Pack -<br/>Free Shipping</h2><p>Top picks our customers love.</p></div>
          <section className="value-products" aria-labelledby="value-products-title">
            <div className="section-heading"><div><span>BEST VALUE</span><h2 id="value-products-title">Value Packs</h2></div></div>
            <div className="product-grid value-grid">{filtered.filter(p=>p.type==="VALUE PACK").map(p=><ProductCard key={p.id} product={p} onDetails={openDetails} onAdd={addToCart} onBuy={buyNow}/>)}</div>
          </section>
        </section>

        <section className="home-promos">
          <article className="promo-tile family-promo" id="family-pack">
            <div><h2>Family Pack</h2><b>Customize Your Pack</b><p>40 Pads · Choose L, XL, XXL</p><div className="family-promo-actions"><button className="btn outline" onClick={() => openDetails(PRODUCTS.find(p=>p.id==="family"))}>Customize Pack</button><button className="btn primary" onClick={() => buyNow(PRODUCTS.find(p=>p.id==="family"))}>Book Now</button></div></div>
            <img src="/family_pack_L_XL_XXL.WebP" alt="CareNSafe Family Pack" />
          </article>
        </section>

        <section className="catalog-section extra-products" id="single-listing">
          <div className="section-heading"><div><span>EVERYDAY COMFORT</span><h2>Single Packs</h2></div></div>
          <div className="product-grid">{filtered.filter(p=>p.type==="SINGLE PACK").map(p=><ProductCard key={p.id} product={p} onDetails={openDetails} onAdd={addToCart} onBuy={buyNow}/>)}</div>
        </section>

        <section className="testimonials">
          <div className="testimonial-title"><span>⭐</span><b>What Our Customers Say</b></div>
          <blockquote><p>Genuine verified-purchase reviews will appear here as they are approved.</p><footer>Reviews are shown only after purchase verification and moderation.</footer></blockquote>
          <div className="testimonial-controls"><button aria-label="Previous testimonial">‹</button><button aria-label="Next testimonial">›</button></div>
        </section>

        </> : page === "detail" ? <ProductDetailPage product={selectedProduct || PRODUCTS.find(p=>p.id==="family")} familyDist={familyDist} setFamilyDist={setFamilyDist} onAdd={addToCart} onBuy={buyNow} onHome={returnHome} editing={editingCartKey !== null} /> : page === "cart" ? <CartPage cart={cart} setCart={setCart} subtotal={subtotal} onHome={returnHome} onEdit={item=>{setEditingCartKey(item.key);if(item.distribution)setFamilyDist(item.distribution);setSelectedProduct(item.product);setPageWithRoute("detail");}} onCheckout={()=>setModal({type:user?"checkout":"auth",action:"checkout"})} /> : <InfoPage page={page} onHome={returnHome} />}
      </main>

      {page === "home" && <footer className="footer" id="contact">
        <div><h3><img src="/caren-safe-logo.png" alt="CareN Safe" /></h3><p>Comfort, confidence, and care for every cycle.</p></div>
        <div><h4>Quick Links</h4><button onClick={()=>navigateToInfoPage("about")}>About</button><button onClick={()=>navigateToInfoPage("why")}>Why CareNSafe?</button><button onClick={()=>navigateToInfoPage("faqs")}>FAQs</button></div>
        <div><h4>Support</h4><p>Contact</p><p>Privacy Policy</p><p>Terms and Conditions</p></div>
        <div><h4>Newsletter</h4><div className="newsletter"><input placeholder="Email address" aria-label="Email address"/><button>→</button></div></div>
        <div className="footer-legal"><span>© 2024 CareNSafe. All rights reserved.</span><span>Privacy Policy &nbsp; | &nbsp; Terms & Conditions</span></div>
      </footer>}

      {modal && (
        <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&closeModal()}>
          <div className={`modal ${modal.type==="cart"?"cart-modal":""}`} role="dialog" aria-modal="true">
            <button className="modal-close" onClick={closeModal} aria-label="Close"><Icon name="close"/></button>
            {modal.type==="search" && <><h2>Search products</h2><input className="search-input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search size, flow or pack..." autoFocus/><div className="search-results">{filtered.map(p=><button key={p.id} onClick={()=>openDetails(p)}><span>{p.type} · {p.size}</span><strong>₹{p.price}</strong></button>)}</div></>}
            {modal.type==="details" && <div className="detail-layout"><div className="detail-visual"><ProductVisual type={modal.product.type} product={modal.product}/></div><div><span className="tag">{modal.product.type}</span><h2>{productDisplayName(modal.product)}</h2><p className="detail-length">{modal.product.length}</p><p>{modal.product.description}</p><strong className="detail-price">₹{modal.product.price}</strong>{modal.product.type==="FAMILY PACK"&&<FamilyCustomizer initial={familyDist} onChange={setFamilyDist}/>}<div className="detail-actions"><button className="btn outline" onClick={()=>addToCart(modal.product)}>Add to Cart</button><button className="btn primary" onClick={()=>buyNow(modal.product)}>Buy Now</button></div></div></div>}
            {modal.type==="cart" && <><h2>Your Cart</h2>{cart.length===0?<p className="empty">Your cart is empty.</p>:<><div className="cart-items">{cart.map(item=><div className="cart-item" key={item.key}><ProductVisual type={item.product.type} product={item.product} compact/><div><h3>{productDisplayName(item.product)}</h3><p>Qty {item.quantity}</p>{item.distribution&&<small>L: {item.distribution.L} | XL: {item.distribution.XL} | XXL: {item.distribution.XXL}</small>}</div><strong>₹{item.product.price*item.quantity}</strong><button onClick={()=>setCart(prev=>prev.filter(x=>x.key!==item.key))}>Remove</button></div>)}</div><div className="cart-total"><span>Subtotal</span><strong>₹{subtotal}</strong></div><button className="btn primary checkout-button" onClick={()=>setModal({type:user?"checkout":"auth",action:"checkout"})}>Proceed to Checkout</button></>}</>}
            {modal.type==="auth" && <AuthModal user={user} setUser={setUser} onDone={()=>setModal({type:"checkout"})}/>}
            {modal.type==="checkout" && <Checkout cart={cart} subtotal={subtotal} onPlace={placeOrder}/>}
            {modal.type==="profile" && <><h2>My Profile</h2><p><b>{user.fullName}</b></p><p>{user.email}</p><h3>Order History</h3>{orders.length?orders.map(o=><div className="order-card" key={o.id}><b>{o.id}</b><span>{o.date}</span><span>{o.status}</span><strong>₹{o.total}</strong></div>):<p>No orders yet.</p>}</>}
            {modal.type==="added" && <div className="success-modal"><div className="check">✓</div><h2>Added to cart</h2><p>Your item has been added successfully.</p><button className="btn primary" onClick={()=>setModal({type:"cart"})}>View Cart</button></div>}
            {modal.type==="family-error" && <div className="success-modal"><h2>Invalid Family Pack mix</h2><p>Select at least two sizes and distribute exactly 40 pads in multiples of 10.</p><button className="btn primary" onClick={closeModal}>Edit Mix</button></div>}
            {modal.type==="family-checkout" && <><h2>Customize Family Pack</h2><FamilyCustomizer initial={familyDist} onChange={setFamilyDist}/><button className="btn primary checkout-button" onClick={()=>{addToCart(selectedProduct); setModal({type:user?"checkout":"auth",action:"checkout"})}}>Continue</button></>}
            {modal.type==="confirmation" && <div className="success-modal"><div className="check">✓</div><h2>Order confirmed</h2><p>Order ID: <b>{modal.order.id}</b></p><p>Status: {modal.order.status}</p><button className="btn primary" onClick={closeModal}>Continue Shopping</button></div>}
          </div>
        </div>
      )}
    </>
  );
}

function ProductDetailPage({ product, familyDist, setFamilyDist, onAdd, onBuy, onHome, editing }) {
  const [tab, setTab] = useState("description");
  const isFamilyPack = product.type === "FAMILY PACK";
  return (
    <div className="store-page detail-page">
      <div className="breadcrumbs"><button onClick={onHome}>Home</button><span>›</span><button onClick={onHome}>Products</button><span>›</span><b>{isFamilyPack ? "Family Pack" : product.type === "VALUE PACK" ? "Value Pack" : "Single Pack"}</b></div>
      <section className="detail-page-content">
        <div className="detail-gallery">
          <div className="detail-main-image"><img src={product.image} alt={productDisplayName(product)} /></div>
          <div className="detail-thumbnails">
            {[product, PRODUCTS.find(p=>p.id==="single-l"), PRODUCTS.find(p=>p.id==="single-xl"), PRODUCTS.find(p=>p.id==="single-xxl")].map((item, index)=><img key={`${item.id}-${index}`} src={item.image} alt={`${item.size} product view`} />)}
          </div>
        </div>
        <div className="detail-purchase">
          <h1>{productDisplayName(product)}</h1>
          <div className="detail-rating"><span>☆☆☆☆☆</span><b>No ratings yet · 0 reviews</b></div>
          <p>{product.description}</p>
          <div className="detail-meta"><span>{product.length}</span><span>{product.flow}</span><span>{product.padCount} pads</span></div>
          <p className="detail-tagline">{product.tagline}</p>
          <strong className="detail-price">₹{product.price}.00 INR</strong>
          {isFamilyPack && <><h3>Select Your Sizes (Total: 40 Pads)</h3><FamilyCustomizer initial={familyDist} onChange={setFamilyDist} /></>}
          <div className="detail-page-actions">
            <button className="btn primary" onClick={()=>onAdd(product)}>{editing ? "Update Cart Item" : "🛒 Add to Cart"}</button>
            {!editing && <button className="btn primary" onClick={()=>onBuy(product)}>⚡ Buy Now</button>}
          </div>
        </div>
      </section>
      <div className="detail-tabs"><button className={tab==="description"?"active":""} onClick={()=>setTab("description")}>Description</button><button className={tab==="reviews"?"active":""} onClick={()=>setTab("reviews")}>Reviews (0)</button></div>
      <div className="detail-tab-content">{tab==="description"?<><h2>Key Features &amp; Benefits</h2><ul className="feature-list">{product.features.map(feature=><li key={feature}>{feature}</li>)}</ul></>:<p>No verified customer reviews yet.</p>}</div>
    </div>
  );
}

function CartPage({ cart, setCart, subtotal, onHome, onEdit, onCheckout }) {
  const shipping = subtotal > 390 ? 0 : 25;
  return (
    <div className="store-page cart-page">
      <div className="cart-page-heading"><h1>🛒 Your Cart</h1><button onClick={onHome}>Continue Shopping →</button></div>
      {cart.length === 0 ? <div className="empty-cart"><p>Your cart is empty.</p><button className="btn primary" onClick={onHome}>Continue Shopping</button></div> : <>
        <div className="cart-page-grid">
          <div className="cart-page-items">{cart.map(item=><article className="cart-page-item" key={item.key}>
            <img src={item.product.image} alt={productDisplayName(item.product)} />
            <div className="cart-item-copy"><h2>{productDisplayName(item.product)}</h2><strong>₹{item.product.price}.00</strong><div className="cart-item-rating">No ratings yet</div>{item.distribution&&<p className="cart-distribution">L: {item.distribution.L} | XL: {item.distribution.XL} | XXL: {item.distribution.XXL}</p>}</div>
            <div className="cart-item-controls"><div className="stepper"><button aria-label="Decrease quantity" onClick={()=>setCart(prev=>prev.map(x=>x.key===item.key?{...x,quantity:Math.max(1,x.quantity-1)}:x))}>−</button><strong>{item.quantity}</strong><button aria-label="Increase quantity" onClick={()=>setCart(prev=>prev.map(x=>x.key===item.key?{...x,quantity:x.quantity+1}:x))}>+</button></div><b>₹{item.product.price*item.quantity}.00</b><div className="cart-item-actions"><button className="edit-item" onClick={()=>onEdit(item)}>Edit</button><button className="remove-item" onClick={()=>setCart(prev=>prev.filter(x=>x.key!==item.key))} aria-label="Remove item">Remove</button></div></div>
          </article>)}</div>
          <aside className="order-summary"><h2>Order Summary</h2><div><span>Subtotal</span><b>₹{subtotal.toLocaleString("en-IN")}.00</b></div><div><span>Shipping Charges</span><b>₹{shipping.toFixed(2)}</b></div>{shipping===0&&<p className="shipping-applied">✓ Free Shipping Applied</p>}<hr/><div className="summary-grand"><b>Total</b><strong>₹{(subtotal+shipping).toLocaleString("en-IN")}.00</strong></div><button className="btn primary" onClick={onCheckout}>Proceed to Checkout →</button></aside>
        </div>
        <div className="payment-strip"><span>♧ Secure Checkout with Razorpay</span><b>Razorpay</b><b>VISA</b><b>●●</b><b>UPI</b></div>
      </>}
    </div>
  );
}

function AuthModal({ user, setUser, onDone }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ fullName:"", email:"", phone:"", password:"" });
  const change = e => setForm(v=>({...v,[e.target.name]:e.target.value}));
  const submit = e => {
    e.preventDefault();
    if (!form.email || !form.password || (mode==="signup" && (!form.fullName || !form.phone))) return;
    setUser({ fullName: form.fullName || form.email.split("@")[0], email: form.email, phone: form.phone });
    onDone();
  };
  return <div className="auth-layout"><span className="eyebrow">WELCOME TO CARENSAFE</span><h2>{mode==="login"?"Log in":"Create account"}</h2><form onSubmit={submit}>{mode==="signup"&&<input name="fullName" value={form.fullName} onChange={change} placeholder="Full name" required/>}<input name="email" type="email" value={form.email} onChange={change} placeholder="Email address" required/><input name="phone" value={form.phone} onChange={change} placeholder="Phone number" required={mode==="signup"}/><input name="password" type="password" value={form.password} onChange={change} placeholder="Password" required/><button className="btn primary" type="submit">{mode==="login"?"Log in":"Sign up"}</button></form><button className="text-button" onClick={()=>setMode(v=>v==="login"?"signup":"login")}>{mode==="login"?"New customer? Create an account":"Already have an account? Log in"}</button></div>;
}

function Checkout({ cart, subtotal, onPlace }) {
  const [address, setAddress] = useState(readStored("cns-address", { fullName:"", phone:"", house:"", street:"", city:"", district:"", state:"", pin:"", landmark:"" }));
  const change = e => setAddress(v=>({...v,[e.target.name]:e.target.value}));
  const submit = e => { e.preventDefault(); localStorage.setItem("cns-address", JSON.stringify(address)); onPlace(address); };
  return <div className="checkout-layout"><div><h2>Delivery Address</h2><form id="address-form" className="address-form" onSubmit={submit}>{[["fullName","Full name"],["phone","Phone number"],["house","House / building name"],["street","Street / locality"],["city","City / town"],["district","District"],["state","State"],["pin","PIN code"],["landmark","Landmark (optional)"]].map(([name,label])=>name==="landmark"?<input key={name} name={name} value={address[name]} onChange={change} placeholder={label}/>:<input key={name} name={name} value={address[name]} onChange={change} placeholder={label} required/> )}</form></div><aside><h2>Order Summary</h2>{cart.map(item=><div className="summary-item" key={item.key}><span>{productDisplayName(item.product)}<small>Qty {item.quantity}{item.distribution?` · L:${item.distribution.L} XL:${item.distribution.XL} XXL:${item.distribution.XXL}`:""}</small></span><b>₹{item.product.price*item.quantity}</b></div>)}<div className="summary-total"><span>Total</span><strong>₹{subtotal}</strong></div><button className="btn primary checkout-button" form="address-form" type="submit">Proceed to Razorpay</button></aside></div>;
}
