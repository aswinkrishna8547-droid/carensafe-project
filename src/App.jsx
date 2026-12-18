import React, { useEffect, useMemo, useState } from "react";
import { BrowserRouter, useLocation, useNavigate } from "react-router-dom";
import { PRODUCTS } from "./catalog.js";
import { api, jsonBody } from "./api.js";
import { AdminPage, CheckoutPage, LoginPage, OrdersPage, ProductListingPage, ReviewsOverviewPage } from "./pages.jsx";

const INFO_PAGE_NAMES = ["about", "why", "faqs", "contact"];

function getPageFromPath(pathname) {
  if (pathname === "/") return "home";
  if (pathname === "/value-packs") return "value-packs";
  if (pathname === "/single-packs") return "single-packs";
  if (pathname === "/family-pack") return "family-pack";
  if (pathname === "/reviews") return "reviews";
  if (pathname === "/cart") return "cart";
  if (pathname === "/checkout") return "checkout";
  if (pathname === "/login") return "login";
  if (pathname === "/orders") return "orders";
  if (pathname === "/admin") return "admin";
  if (pathname === "/about" || pathname === "/why" || pathname === "/faqs" || pathname === "/contact") return pathname.slice(1);
  if (/^\/products\/[^/]+\/reviews$/.test(pathname)) return "product-reviews";
  if (/^\/products\/[^/]+$/.test(pathname)) return "detail";
  if (/^\/orders\/[^/]+$/.test(pathname)) return "order-detail";
  return "not-found";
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
  const titles = { about: "About CareNSafe", why: "Why CareNSafe?", faqs: "Frequently Asked Questions", contact: "Contact & Support" };
  return (
    <div id={page} className={`store-page info-page info-page-${page}`}>
      <div className="breadcrumbs"><button onClick={onHome}>Home</button><span>›</span><b>{titles[page]}</b></div>
      <header className="info-page-header">
        <span className="eyebrow">{page === "why" ? "WHY CARENSAFE?" : "CARENSAFE"}</span>
        <h1>{page === "about" ? "Comfort and care for every cycle" : page === "why" ? "Protection that feels natural" : titles[page]}</h1>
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
      {page === "contact" && (
        <div className="info-page-panels">
          <section><h2>Customer support</h2><p>For order and product support, use your account’s order history to check payment and shipping updates. For other support channels, add your verified business contact details before publishing.</p></section>
          <section><h2>Order tracking</h2><p>Sign in and open your orders to view carrier details and the latest shipment updates.</p></section>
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
    onNavigate(id);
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
          <button onClick={() => go("reviews")}>Reviews</button>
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

function Storefront() {
  const location = useLocation();
  const navigate = useNavigate();
  const page = getPageFromPath(location.pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cart, setCart] = useState(() => readStored("cns-cart", []));
  const [editingCartKey, setEditingCartKey] = useState(null);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [modal, setModal] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [familyDist, setFamilyDist] = useState({ L: 20, XL: 10, XXL: 10 });
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState(PRODUCTS);
  const [apiError, setApiError] = useState("");
  const productId = location.pathname.split("/")[2];

  const setPageWithRoute = (nextPage, identifier) => {
    const paths = {
      home: "/", "value-packs": "/value-packs", "single-packs": "/single-packs",
      "family-pack": "/family-pack", cart: "/cart", checkout: "/checkout", login: "/login",
      orders: "/orders", admin: "/admin", about: "/about", why: "/why", faqs: "/faqs", reviews: "/reviews",
      contact: "/contact"
    };
    const path = nextPage === "detail" || nextPage === "product-reviews"
      ? `/products/${encodeURIComponent(identifier || selectedProduct?.id || "family")}${nextPage === "product-reviews" ? "/reviews" : ""}`
      : nextPage === "order-detail"
        ? `/orders/${encodeURIComponent(identifier)}`
        : paths[nextPage] || "/";
    navigate(path);
    setModal(null);
  };

  useEffect(() => {
    api("/api/products")
      .then(({ products: catalogue }) => {
        if (!Array.isArray(catalogue)) throw new Error("The product service returned an invalid catalogue.");
        setProducts(catalogue);
        setApiError("");
      })
      .catch(error => setApiError(`Product catalogue could not be refreshed: ${error.message}`));
    api("/api/auth/me")
      .then(({ user: currentUser }) => { setUser(currentUser); setAuthReady(true); })
      .catch(error => {
        setAuthReady(true);
        if (!error.message.startsWith("Sign in") && !error.message.startsWith("Your session has expired")) setApiError(error.message);
      });
  }, []);
  useEffect(() => localStorage.setItem("cns-cart", JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.removeItem("cns-user"), []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const routeProduct = products.find(product => product.id === productId);
    if (routeProduct) setSelectedProduct(routeProduct);
  }, [productId, products]);

  const addToCart = (product, { navigateToCart = true } = {}) => {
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
    if (navigateToCart) setPageWithRoute("cart");
    setModal(null);
  };

  const navigateToCheckout = () => {
    if (!user) navigate("/login", { state: { from: "/checkout" } });
    else navigate("/checkout");
  };

  const buyNow = product => {
    if (product.type === "FAMILY PACK" &&
        (familyDist.L + familyDist.XL + familyDist.XXL !== 40 ||
         Object.values(familyDist).filter(value => value >= 10).length < 2 ||
         Object.values(familyDist).some(value => value !== 0 && (value < 10 || value % 10 !== 0)))) {
      setModal({ type: "family-error" });
      return;
    }
    addToCart(product, { navigateToCart: false });
    navigateToCheckout();
  };

  const returnHome = () => { setEditingCartKey(null); setPageWithRoute("home"); };
  const openDetails = product => { setEditingCartKey(null); setSelectedProduct(product); setPageWithRoute("detail", product.id); };
  const navigateToInfoPage = nextPage => { setEditingCartKey(null); setModal(null); setPageWithRoute(nextPage); };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(p => `${p.name} ${p.size} ${p.flow} ${p.type}`.toLowerCase().includes(q));
  }, [products, search]);

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const displayedProduct = productId
    ? products.find(product => product.id === productId) || (selectedProduct?.id === productId ? selectedProduct : null)
    : products.find(product => product.id === "family");
  const onPaid = order => {
    setCart([]);
    navigate(`/orders/${encodeURIComponent(order.orderNumber)}`, { replace: true });
  };

  const closeModal = () => setModal(null);
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else returnHome();
  };

  return (
    <>
      <Navbar cartCount={cart.reduce((n,i)=>n+i.quantity,0)} menuOpen={menuOpen} setMenuOpen={setMenuOpen} onCart={() => {setEditingCartKey(null);setPageWithRoute("cart");}} onProfile={() => navigate(user ? "/orders" : "/login")} onSearch={() => setModal({type:"search"})} onHome={returnHome} onNavigate={navigateToInfoPage} />

      <main className={`site-main page-${page}`}>
        {page !== "home" && <div className="route-toolbar"><button onClick={goBack}>← Back</button><button onClick={returnHome}>Home</button></div>}
        {apiError && <p className="api-error" role="alert">{apiError}</p>}
        {page === "home" ? <>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">PURE COTTON. REAL COMFORT.</span>
            <h1>Designed for Comfort.<br/><em>Crafted with Pure Cotton.</em></h1>
            <p>Thoughtful protection, breathable comfort, and confidence for every day of your cycle.</p>
            <button className="btn hero-button" onClick={() => setPageWithRoute("value-packs")}>Explore Products <span>→</span></button>
          </div>
          <div className="hero-art"><img src="/landing-page-image.webp" alt="Woman enjoying everyday comfort with CareNSafe" loading="eager" fetchPriority="high" /></div>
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
            <div><h2>Family Pack</h2><b>Customize Your Pack</b><p>40 Pads · Choose L, XL, XXL</p><div className="family-promo-actions"><button className="btn outline" onClick={() => setPageWithRoute("family-pack")}>Customize Pack</button><button className="btn primary" onClick={() => setPageWithRoute("family-pack")}>Book Now</button></div></div>
            <img src="/family_pack_L_XL_XXL.WebP" alt="CareNSafe Family Pack" />
          </article>
        </section>

        <section className="catalog-section extra-products" id="single-listing">
          <div className="section-heading"><div><span>EVERYDAY COMFORT</span><h2>Single Packs</h2></div></div>
          <div className="product-grid">{filtered.filter(p=>p.type==="SINGLE PACK").map(p=><ProductCard key={p.id} product={p} onDetails={openDetails} onAdd={addToCart} onBuy={buyNow}/>)}</div>
        </section>

        <section className="testimonials">
          <div className="testimonial-title"><span>⭐</span><b>What Our Customers Say</b></div>
          <blockquote><p>Only reviews from paid, delivered orders appear after moderation.</p><footer>Verified customer feedback</footer></blockquote>
          <button className="btn outline" onClick={() => setPageWithRoute("reviews")}>Read customer reviews</button>
        </section>

        </> : page === "value-packs" ? <ProductListingPage title="Value Packs" description="40-pad packs for everyday value." products={filtered.filter(product => product.type === "VALUE PACK")} renderProduct={product => <ProductCard key={product.id} product={product} onDetails={openDetails} onAdd={addToCart} onBuy={buyNow} />} />
          : page === "single-packs" ? <ProductListingPage title="Single Packs" description="Choose the size and flow option that suits you." products={filtered.filter(product => product.type === "SINGLE PACK")} renderProduct={product => <ProductCard key={product.id} product={product} onDetails={openDetails} onAdd={addToCart} onBuy={buyNow} />} />
          : page === "family-pack" ? <ProductDetailPage product={products.find(product => product.id === "family")} products={products} familyDist={familyDist} setFamilyDist={setFamilyDist} onAdd={addToCart} onBuy={buyNow} onHome={returnHome} onReviews={() => setPageWithRoute("product-reviews", "family")} editing={editingCartKey !== null} />
          : page === "detail" ? displayedProduct ? <ProductDetailPage product={displayedProduct} products={products} familyDist={familyDist} setFamilyDist={setFamilyDist} onAdd={addToCart} onBuy={buyNow} onHome={returnHome} onReviews={() => setPageWithRoute("product-reviews", displayedProduct.id)} editing={editingCartKey !== null} /> : <section className="store-page"><h1>Product not found</h1></section>
          : page === "product-reviews" ? displayedProduct ? <ProductReviewsPage product={displayedProduct} user={user} onLogin={() => navigate("/login", { state: { from: location.pathname } })} /> : <section className="store-page"><h1>Product not found</h1></section>
          : page === "cart" ? <CartPage cart={cart} setCart={setCart} subtotal={subtotal} onHome={() => setPageWithRoute("value-packs")} onEdit={item=>{setEditingCartKey(item.key);if(item.distribution)setFamilyDist(item.distribution);setSelectedProduct(item.product);setPageWithRoute("detail", item.product.id);}} onCheckout={navigateToCheckout} />
          : page === "checkout" ? !authReady ? <section className="store-page"><p>Checking your account…</p></section> : user ? <CheckoutPage cart={cart} onPaid={onPaid} /> : <LoginPage onLogin={currentUser => { setUser(currentUser); navigate("/checkout", { replace: true }); }} />
          : page === "login" ? <LoginPage onLogin={currentUser => { setUser(currentUser); navigate(location.state?.from || "/orders", { replace: true }); }} />
          : page === "orders" ? !authReady ? <section className="store-page"><p>Checking your account…</p></section> : user ? <OrdersPage onSignOut={async () => { await api("/api/auth/logout", { method: "POST" }); setUser(null); navigate("/"); }} /> : <LoginPage onLogin={currentUser => { setUser(currentUser); navigate("/orders", { replace: true }); }} />
          : page === "order-detail" ? <OrderTrackingPage orderNumber={decodeURIComponent(location.pathname.split("/")[2] || "")} />
          : page === "reviews" ? <ReviewsOverviewPage products={products} />
          : page === "admin" ? <AdminPage />
          : INFO_PAGE_NAMES.includes(page) || page === "contact" ? <InfoPage page={page} onHome={returnHome} />
          : <section className="store-page"><h1>Page not found</h1><button className="btn primary" onClick={returnHome}>Return to CareNSafe</button></section>}
      </main>

      {page === "home" && <footer className="footer" id="contact">
        <div><h3><img src="/caren-safe-logo.png" alt="CareN Safe" /></h3><p>Comfort, confidence, and care for every cycle.</p></div>
        <div><h4>Quick Links</h4><button onClick={()=>navigateToInfoPage("about")}>About</button><button onClick={()=>navigateToInfoPage("why")}>Why CareNSafe?</button><button onClick={()=>navigateToInfoPage("faqs")}>FAQs</button><button onClick={()=>navigateToInfoPage("reviews")}>Reviews</button><button onClick={()=>navigateToInfoPage("contact")}>Contact</button></div>
        <div><h4>Support</h4><button onClick={()=>navigateToInfoPage("contact")}>Contact &amp; Support</button><p>Privacy Policy</p><p>Terms and Conditions</p></div>
        <div><h4>Newsletter</h4><div className="newsletter"><input placeholder="Email address" aria-label="Email address"/><button>→</button></div></div>
        <div className="footer-legal"><span>© 2024 CareNSafe. All rights reserved.</span><span>Privacy Policy &nbsp; | &nbsp; Terms & Conditions</span></div>
      </footer>}

      {modal && (
        <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&closeModal()}>
          <div className={`modal ${modal.type==="cart"?"cart-modal":""}`} role="dialog" aria-modal="true">
            <button className="modal-close" onClick={closeModal} aria-label="Close"><Icon name="close"/></button>
            {modal.type==="search" && <><h2>Search products</h2><input className="search-input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search size, flow or pack..." autoFocus/><div className="search-results">{filtered.map(p=><button key={p.id} onClick={()=>openDetails(p)}><span>{p.type} · {p.size}</span><strong>₹{p.price}</strong></button>)}</div></>}
            {modal.type==="family-error" && <div className="success-modal"><h2>Invalid Family Pack mix</h2><p>Select at least two sizes and distribute exactly 40 pads in multiples of 10.</p><button className="btn primary" onClick={closeModal}>Edit Mix</button></div>}
          </div>
        </div>
      )}
    </>
  );
}

function ProductDetailPage({ product, products, familyDist, setFamilyDist, onAdd, onBuy, onHome, onReviews, editing }) {
  if (!product) return <div className="store-page"><p>Loading product…</p></div>;
  const isFamilyPack = product.type === "FAMILY PACK";
  return (
    <div className="store-page detail-page">
      <div className="breadcrumbs"><button onClick={onHome}>Home</button><span>›</span><button onClick={onHome}>Products</button><span>›</span><b>{isFamilyPack ? "Family Pack" : product.type === "VALUE PACK" ? "Value Pack" : "Single Pack"}</b></div>
      <section className="detail-page-content">
        <div className="detail-gallery">
          <div className="detail-main-image"><img src={product.image} alt={productDisplayName(product)} /></div>
          <div className="detail-thumbnails">
            {[product, ...products.filter(item => item.id !== product.id && item.type === product.type)].slice(0, 4).map((item, index)=><img key={`${item.id}-${index}`} src={item.image} alt={`${item.size} product view`} />)}
          </div>
        </div>
        <div className="detail-purchase">
          <h1>{productDisplayName(product)}</h1>
          <div className="detail-rating"><span>{product.averageRating ? `${"★".repeat(Math.round(product.averageRating))}${"☆".repeat(5 - Math.round(product.averageRating))}` : "☆☆☆☆☆"}</span><b>{product.averageRating ? `${product.averageRating.toFixed(1)}/5 · ${product.reviewCount} approved reviews` : "No ratings yet · 0 reviews"}</b></div>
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
      <div className="detail-tab-content"><h2>Key Features &amp; Benefits</h2><ul className="feature-list">{product.features.map(feature=><li key={feature}>{feature}</li>)}</ul></div>
      <button className="btn outline" onClick={onReviews}>Customer reviews ({product.reviewCount || 0})</button>
    </div>
  );
}

function ProductReviewsPage({ product, user, onLogin }) {
  const [reviews, setReviews] = useState([]);
  const [eligibleOrders, setEligibleOrders] = useState([]);
  const [rating, setRating] = useState(5);
  const [orderNumber, setOrderNumber] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const loadReviews = () => api(`/api/products/${encodeURIComponent(product.id)}/reviews`)
    .then(({ reviews: result }) => setReviews(result))
    .catch(reason => setError(reason.message));
  useEffect(() => {
    setError("");
    loadReviews();
    if (user) {
      api("/api/orders").then(({ orders }) => setEligibleOrders(orders.filter(order =>
        order.paymentStatus === "paid" && order.fulfillmentStatus === "delivered" &&
        order.items.some(item => item.productId === product.id)
      ))).catch(reason => setError(reason.message));
    }
  }, [product.id, user]);

  const submit = async event => {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await api(`/api/products/${encodeURIComponent(product.id)}/reviews`, {
        method: "POST",
        body: jsonBody({ rating, title, body, orderNumber })
      });
      setMessage("Thanks. Your verified-purchase review was submitted for moderation.");
      setTitle(""); setBody(""); setOrderNumber("");
    } catch (reason) { setError(reason.message); }
    finally { setBusy(false); }
  };

  return (
    <section className="store-page reviews-page">
      <h1>Reviews for {product.name} — {product.size}</h1>
      <p>Only reviews from paid, delivered orders are accepted. Submitted reviews appear after moderation.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {reviews.length ? reviews.map(review => <article className="customer-review" key={review.id}>
        <h2>{review.title || "Verified customer"} · {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</h2>
        <p>{review.body}</p><small>{review.name} · Verified purchase · {new Date(review.createdAt).toLocaleDateString()}</small>
      </article>) : <p>No approved customer reviews yet.</p>}
      <section className="review-form-section">
        <h2>Write a review</h2>
        {!user ? <p><button className="btn outline" onClick={onLogin}>Sign in to review</button></p>
          : eligibleOrders.length === 0 ? <p>A paid and delivered order containing this product is required before you can review it.</p>
            : <form className="address-form" onSubmit={submit}>
              <label>Delivered order
                <select value={orderNumber} onChange={event => setOrderNumber(event.target.value)} required>
                  <option value="">Select an order</option>
                  {eligibleOrders.map(order => <option key={order.id} value={order.orderNumber}>{order.orderNumber}</option>)}
                </select>
              </label>
              <label>Rating
                <select value={rating} onChange={event => setRating(Number(event.target.value))}>{[5, 4, 3, 2, 1].map(value => <option key={value} value={value}>{value} / 5</option>)}</select>
              </label>
              <input value={title} onChange={event => setTitle(event.target.value)} maxLength="120" placeholder="Review title (optional)" />
              <textarea value={body} onChange={event => setBody(event.target.value)} minLength="5" maxLength="2000" rows="5" placeholder="Your review" required />
              <button className="btn primary" disabled={busy}>{busy ? "Submitting…" : "Submit for moderation"}</button>
            </form>}
      </section>
    </section>
  );
}

function OrderTrackingPage({ orderNumber }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api(`/api/orders/${encodeURIComponent(orderNumber)}`)
      .then(({ order: result }) => setOrder(result))
      .catch(reason => setError(reason.message));
  }, [orderNumber]);
  if (error) return <section className="store-page"><h1>Order tracking</h1><p className="form-error" role="alert">{error}</p></section>;
  if (!order) return <section className="store-page"><h1>Order tracking</h1><p>Loading order…</p></section>;
  return <section className="store-page tracking-page">
    <h1>Order {order.orderNumber}</h1>
    <p>Payment: {order.paymentStatus} · Fulfillment: {order.fulfillmentStatus.replaceAll("_", " ")}</p>
    {order.carrier && <p>{order.carrier} · {order.trackingNumber} {order.trackingUrl && <a href={order.trackingUrl} target="_blank" rel="noreferrer">Track shipment</a>}</p>}
    <h2>Shipment updates</h2>
    {order.shippingUpdates.length
      ? <ol className="shipping-updates">{order.shippingUpdates.map((update, index) => <li key={`${update.at}-${index}`}>{new Date(update.at).toLocaleString()} — {update.message}</li>)}</ol>
      : <p>Shipment updates will appear here as your order is processed.</p>}
  </section>;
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

export default function App() {
  return <BrowserRouter><Storefront /></BrowserRouter>;
}
