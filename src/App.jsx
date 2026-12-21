import React, { useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, useLocation, useNavigate } from "react-router-dom";
import { PRODUCTS } from "./catalog.js";
import { api, jsonBody } from "./api.js";
import { AdminPage, CheckoutPage, ProductListingPage, ReviewsOverviewPage } from "./pages.jsx";

const INFO_PAGE_NAMES = ["about", "why", "faqs", "contact"];

function getPageFromPath(pathname) {
  if (pathname === "/") return "home";
  if (pathname === "/value-packs") return "value-packs";
  if (pathname === "/single-packs") return "single-packs";
  if (pathname === "/family-pack") return "family-pack";
  if (pathname === "/reviews") return "reviews";
  if (pathname === "/cart") return "cart";
  if (pathname === "/checkout") return "checkout";
  if (pathname === "/orders") return "orders";
  if (pathname === "/admin") return "admin";
  if (pathname === "/about" || pathname === "/why" || pathname === "/faqs" || pathname === "/contact") return pathname.slice(1);
  if (pathname === "/privacy-policy") return "privacy-policy";
  if (pathname === "/terms-and-conditions") return "terms-and-conditions";
  if (/^\/products\/[^/]+\/reviews$/.test(pathname)) return "product-reviews";
  if (/^\/products\/[^/]+$/.test(pathname)) return "detail";
  if (/^\/orders\/[^/]+$/.test(pathname)) return "order-detail";
  return "not-found";
}

function productDisplayName(product) {
  if (product.type === "FAMILY PACK") return `Custom Value Pack · ${product.padCount} pads`;
  const sizeNames = { L: "Large", XL: "Extra Large", XXL: "XXL" };
  const length = (product.length.match(/\d+/) || [])[0];
  const flow = product.flow.toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase());
  return `${sizeNames[product.size] || product.size} · ${flow} · ${length} mm · ${product.padCount} pads`;
}

const FAMILY_PRESETS = [
  { name: "Recommended Mix", distribution: { L: 20, XL: 10, XXL: 10 } },
  { name: "Regular Flow", distribution: { L: 20, XL: 20, XXL: 0 } },
  { name: "Heavy Flow", distribution: { L: 10, XL: 10, XXL: 20 } }
];

function isValidFamilyDistribution(distribution) {
  const values = ["L", "XL", "XXL"].map(size => distribution[size]);
  return values.reduce((sum, value) => sum + value, 0) === 40 &&
    values.filter(value => value >= 10).length >= 2 &&
    values.every(value => value === 0 || (value >= 10 && value % 10 === 0));
}

const Icon = ({ name, size = 20 }) => {
  const paths = {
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

function FamilyCustomizer({ initial, onChange, showInstructions = true, showTotal = true }) {
  const [dist, setDist] = useState(initial || { L: 20, XL: 10, XXL: 10 });
  useEffect(() => setDist(initial || { L: 20, XL: 10, XXL: 10 }), [initial?.L, initial?.XL, initial?.XXL]);
  const total = dist.L + dist.XL + dist.XXL;
  const valid = isValidFamilyDistribution(dist);
  const activePreset = FAMILY_PRESETS.find(preset =>
    ["L", "XL", "XXL"].every(size => preset.distribution[size] === dist[size])
  )?.name;
  const update = next => {
    setDist(next);
    onChange?.(next);
  };

  const change = (size, delta) => {
    const nextTotal = total + delta;
    if (dist[size] + delta < 0 || nextTotal > 40) return;
    update({ ...dist, [size]: dist[size] + delta });
  };

  return (
    <div className="customizer">
      {showInstructions && <>
        <h4>Choose your 40-pad mix</h4>
        <p>Pick a preset or adjust each size. To add pads to one size, remove them from another; the total must stay at 40.</p>
      </>}
      <div className="family-presets" aria-label="Preset size mixes">
        {FAMILY_PRESETS.map(preset => <button
          className={activePreset === preset.name ? "active" : ""}
          type="button"
          key={preset.name}
          aria-pressed={activePreset === preset.name}
          onClick={() => update({ ...preset.distribution })}
        >{preset.name}</button>)}
      </div>
      {["L", "XL", "XXL"].map(size => (
        <div className="size-row" key={size}>
          <span><b>{size === "L" ? "Large" : size === "XL" ? "Extra Large" : "XXL"} ({size})</b> <small>{size === "L" ? "Normal flow · 280 mm" : size === "XL" ? "Medium flow · 320 mm" : "Heavy / night flow · 350 mm"}</small></span>
          <div className="stepper">
            <button type="button" onClick={() => change(size, -10)} aria-label={`Decrease ${size}`} disabled={dist[size] < 10}>−</button>
            <strong>{dist[size]}</strong>
            <button type="button" onClick={() => change(size, 10)} aria-label={`Increase ${size}`} disabled={total >= 40}>+</button>
          </div>
        </div>
      ))}
      {showTotal && <div className={valid ? "total valid" : "total invalid"} aria-live="polite">
        {total} / 40 pads {valid ? "· Ready to add" : `· ${40 - total} left to allocate`}
      </div>}
    </div>
  );
}

function ProductCard({ product, onDetails, onAdd, onBuy }) {
  const singlePackPrice = product.type === "VALUE PACK"
    ? PRODUCTS.find(item => item.type === "SINGLE PACK" && item.size === product.size)?.price
    : undefined;
  const originalPrice = singlePackPrice ? singlePackPrice * 4 : undefined;
  const savings = originalPrice && originalPrice > product.price ? originalPrice - product.price : 0;
  const sizeNames = { L: "Large", XL: "Extra Large", XXL: "XXL" };
  const sizeLabel = product.size === "XXL" ? "XXL" : `${sizeNames[product.size] || product.size} (${product.size})`;
  const length = (product.length.match(/\d+/) || [])[0];
  const flow = product.flow.toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase());
  const reviewCount = product.reviewCount ?? 0;
  const rating = Number(product.averageRating || 0);

  return (
    <article className="product-card">
      <button className="card-media" onClick={() => onDetails(product)} aria-label={`View ${product.size} product details`}>
        <ProductVisual type={product.type} product={product} />
      </button>
      <div className="card-body">
        {product.type === "VALUE PACK" && <span className="tag">BEST VALUE · 40 PADS</span>}
        <h3>{product.type === "FAMILY PACK" ? "Custom Value Pack" : sizeLabel}</h3>
        {product.type !== "FAMILY PACK" && <p className="variant">{flow} · {length} mm · {product.padCount} pads</p>}
        {reviewCount > 0 && <div className="rating" aria-label={`${rating.toFixed(1)} out of 5 from ${reviewCount} approved reviews`}>
          <span>{"★".repeat(Math.round(rating))}{"☆".repeat(5 - Math.round(rating))}</span>
          <small>{rating.toFixed(1)} · {reviewCount}</small>
        </div>}
        <div className="card-bottom">
          <div className="price-row">
            <strong>₹{product.price}</strong>
            {savings > 0 && <span className="saving-amount">Saved ₹{savings}</span>}
          </div>
          <div className="card-actions">
            <button className="btn outline" onClick={() => onAdd(product)}>Add to Cart</button>
            <button className="btn primary" onClick={() => onBuy(product)}>Buy Now</button>
          </div>
        </div>
      </div>
    </article>
  );
}

function CustomValuePack({ product, familyDist, setFamilyDist, onDetails, onAdd, onBuy }) {
  if (!product) return null;
  const valid = isValidFamilyDistribution(familyDist);
  const total = familyDist.L + familyDist.XL + familyDist.XXL;
  return (
    <section className="custom-value-pack" id="custom-value-pack">
      <div className="custom-value-pack-copy">
        <span className="eyebrow">BUILD YOUR OWN MIX</span>
        <h2>Create Your Own Value Pack</h2>
        <p>40 pads · ₹699 · Free delivery</p>
        <FamilyCustomizer initial={familyDist} onChange={setFamilyDist} showInstructions={false} showTotal={false} />
      </div>
      <div className="custom-value-pack-aside">
        <a
          className="custom-value-pack-link"
          href={`/products/${product.id}`}
          aria-label="View custom value pack details"
          onClick={event => { event.preventDefault(); onDetails(product); }}
        />
        <div className={valid ? "total valid" : "total invalid"} aria-live="polite">
          {total} / 40 pads {valid ? "· Ready to add" : `· ${40 - total} left to allocate`}
        </div>
        <img src={product.image} alt="Custom Value Pack of sanitary pads" />
        <strong>₹{product.price}</strong>
        <div className="family-promo-actions">
          <button className="btn outline" disabled={!valid} onClick={() => onAdd(product)}>Add to Cart</button>
          <button className="btn primary" disabled={!valid} onClick={() => onBuy(product)}>Buy Now</button>
        </div>
        <div className="family-promo-instructions">
          <h4>Choose your 40-pad mix</h4>
          <p>Pick a preset or adjust each size. To add pads to one size, remove them from another; the total must stay at 40.</p>
        </div>
      </div>
    </section>
  );
}

function HomeReviews({ products, onViewAll }) {
  const eligible = products.filter(product => (product.reviewCount ?? 0) > 0);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!eligible.length) {
      setReviews([]);
      setError("");
      return;
    }
    let active = true;
    Promise.all(eligible.map(product => api(`/api/products/${encodeURIComponent(product.id)}/reviews`)))
      .then(results => {
        if (active) {
          setReviews(results.flatMap(result => result.reviews));
          setError("");
        }
      })
      .catch(reason => {
        if (active) setError(`Customer reviews could not be loaded: ${reason.message}`);
      });
    return () => { active = false; };
  }, [products]);

  if (!eligible.length || (!reviews.length && !error)) return null;
  return (
    <section className="testimonials">
      <div className="testimonial-title"><b>Customer reviews</b></div>
      {error && <p className="review-load-error" role="status">{error}</p>}
      {reviews.slice(0, 3).map(review => <blockquote key={review.id}>
        <p>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)} · {review.body}</p>
        <footer>{review.name} · Verified purchase</footer>
      </blockquote>)}
      {reviews.length > 0 && <button className="btn outline" onClick={onViewAll}>Read all reviews</button>}
    </section>
  );
}

function LegalDraftPage({ page }) {
  const privacy = page === "privacy-policy";
  return (
    <section className="store-page legal-draft-page">
      <h1>{privacy ? "Privacy Policy" : "Terms and Conditions"}</h1>
      <p className="draft-notice">Draft for owner review — this is not final legal copy and should not be published until reviewed and completed.</p>
      {privacy ? <>
        <h2>Information used for orders</h2>
        <p>When you place an order, CareNSafe processes your name, phone number, delivery address, order contents, and payment and fulfillment status to create and deliver the order. Email is optional.</p>
        <p>When you enter a PIN code during checkout, it is sent to the third-party lookup service at api.postalpincode.in to prefill city, district, and state.</p>
        <h2>Payments</h2>
        <p>Payments are presented through Razorpay Checkout. Review Razorpay’s privacy information for details about data it processes during payment.</p>
        <h2>Storage and service providers</h2>
        <p>Order data is stored to support order processing and tracking. The final policy must identify all service providers, retention periods, data access and deletion procedures, and a verified contact for privacy requests.</p>
        <h2>Before publication</h2>
        <p>Confirm the legal business identity, privacy contact, applicable jurisdiction, data retention rules, and complete list of third parties with the business owner and legal adviser.</p>
      </> : <>
        <h2>Orders and payment</h2>
        <p>Product prices are shown in Indian rupees. Online payment is required; Cash on Delivery is not available. An order is confirmed after payment is successfully verified.</p>
        <h2>Shipping</h2>
        <p>Shipping is free when the cart subtotal is above ₹390. A ₹25 shipping charge applies to subtotals of ₹390 or less. Delivery estimates are not currently published.</p>
        <h2>Changes and returns</h2>
        <p>Cancellation, return, replacement, and refund terms must be supplied and approved by the business before publication.</p>
        <h2>Before publication</h2>
        <p>Confirm the legal business identity, customer support contact, serviceable regions, applicable jurisdiction, and final cancellation and refund process with the business owner and legal adviser.</p>
      </>}
    </section>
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
          <section><h2>Choose the pack that suits you</h2><p>Choose a 10-pad pack, a 40-pad value pack, or build a Custom Value Pack with a mix of sizes.</p></section>
        </div>
      )}

      {page === "why" && (
        <div className="info-page-panels why-panels">
          <section><h2>Find your fit</h2><p>Choose from three pad lengths and flow options to find the coverage that suits your day.</p></section>
          <section><h2>Absorbency and leak-lock layers</h2><p>The catalogue describes Japanese Sumitomo SAP, dual airlaid layers, and a 9-layer protective structure.</p></section>
          <section><h2>Protection for your routine</h2><p>Choose the length and flow option that fits your day, including extra-long coverage for heavy-flow and overnight use.</p></section>
          <section><h2>Skin-conscious materials</h2><p>Product details describe skin-safe materials and a soft, gentle top sheet.</p></section>
        </div>
      )}

      {page === "faqs" && (
        <div className="info-page-faqs">
          <details><summary>How do I customize the Custom Value Pack?</summary><p>Choose a preset mix or adjust L, XL, and XXL quantities. The total must equal 40 pads.</p></details>
          <details><summary>How many pads are in a Value Pack?</summary><p>Each Value Pack in the catalogue contains 40 pads.</p></details>
          <details><summary>When is shipping free?</summary><p>Shipping is free on orders above ₹390.</p></details>
          <details><summary>Can I shop without an account?</summary><p>Yes. You can browse products, add items to your cart, and complete checkout as a guest. No customer account is required.</p></details>
        </div>
      )}
      {page === "contact" && (
        <div className="info-page-panels">
          <section><h2>Customer support</h2><p>For order and product support, keep your order number to check payment and shipping updates. For other support channels, add your verified business contact details before publishing.</p></section>
          <section><h2>Order tracking</h2><p>Your order status and shipment updates appear after checkout. Keep your order number if you need to contact support.</p></section>
        </div>
      )}
      <button className="btn outline info-page-home" onClick={onHome}>Continue Shopping</button>
    </div>
  );
}

function Navbar({ cartCount, menuOpen, setMenuOpen, adminLoggedIn, hideAnnouncement, onAdminLogout, onCart, onNavigate }) {
  const navRef = useRef(null);
  const go = id => {
    setMenuOpen(false);
    onNavigate(id);
  };

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnOutsideClick = event => {
      if (!navRef.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [menuOpen, setMenuOpen]);

  return (
    <header>
      <nav className="navbar" ref={navRef}>
        <button className="brand" onClick={() => go("home")}><img src="/caren-safe-logo.png" alt="CareN Safe" /></button>
        <button className="hamburger" onClick={() => setMenuOpen(v => !v)} aria-label="Toggle navigation"><Icon name={menuOpen ? "close" : "menu"} /></button>
        <div className={`nav-links ${menuOpen ? "open" : ""}`}>
          <button onClick={() => go("about")}>About</button>
          <button onClick={() => go("why")}>Why CareNSafe</button>
          <button onClick={() => go("contact")}>Contact</button>
        </div>
        <div className="nav-icons">
          {adminLoggedIn && <button className="admin-nav-logout" onClick={onAdminLogout}>Log out</button>}
          <button className="cart-button" onClick={onCart} aria-label={`Cart with ${cartCount} items`}><Icon name="cart"/>{cartCount > 0 && <span>{cartCount}</span>}</button>
        </div>
      </nav>
      {!hideAnnouncement && <div className="announcement"><span><Icon name="truck" size={18}/> Free shipping on orders above ₹390</span></div>}
    </header>
  );
}

function Storefront() {
  const location = useLocation();
  const navigate = useNavigate();
  const page = getPageFromPath(location.pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [cart, setCart] = useState(() => readStored("cns-cart", []));
  const [editingCartKey, setEditingCartKey] = useState(null);
  const [user, setUser] = useState(null);
  const [modal, setModal] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [familyDist, setFamilyDist] = useState({ L: 20, XL: 10, XXL: 10 });
  const [packSize, setPackSize] = useState(10);
  const [products, setProducts] = useState(PRODUCTS);
  const [apiError, setApiError] = useState("");
  const productId = location.pathname.split("/")[2];

  useEffect(() => {
    if (page !== "admin" && adminLoggedIn) setAdminLoggedIn(false);
  }, [page, adminLoggedIn]);

  const setPageWithRoute = (nextPage, identifier) => {
    const paths = {
      home: "/", shop: "/#choose-size", "value-packs": "/value-packs", "single-packs": "/single-packs",
      "family-pack": "/family-pack", cart: "/cart", checkout: "/checkout",
      orders: "/orders", admin: "/admin", about: "/about", why: "/why", faqs: "/faqs", reviews: "/reviews",
      contact: "/contact", "privacy-policy": "/privacy-policy", "terms-and-conditions": "/terms-and-conditions"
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
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch(error => {
        if (!error.message.startsWith("Sign in") && !error.message.startsWith("Your session has expired")) setApiError(error.message);
      });
  }, []);
  useEffect(() => localStorage.setItem("cns-cart", JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.removeItem("cns-user"), []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    if (location.hash) {
      requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
    }
  }, [location.hash]);

  useEffect(() => {
    const routeProduct = products.find(product => product.id === productId);
    if (routeProduct) setSelectedProduct(routeProduct);
  }, [productId, products]);

  const addToCart = (product, { navigateToCart = true } = {}) => {
    if (product.type === "FAMILY PACK" && !isValidFamilyDistribution(familyDist)) {
      setModal({ type: "family-error" });
      return;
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

  const navigateToCheckout = () => navigate("/checkout");

  const buyNow = product => {
    if (product.type === "FAMILY PACK" && !isValidFamilyDistribution(familyDist)) {
      setModal({ type: "family-error" });
      return;
    }
    addToCart(product, { navigateToCart: false });
    navigateToCheckout();
  };

  const returnHome = () => { setEditingCartKey(null); setPageWithRoute("home"); };
  const openDetails = product => { setEditingCartKey(null); setSelectedProduct(product); setPageWithRoute("detail", product.id); };
  const navigateToInfoPage = nextPage => { setEditingCartKey(null); setModal(null); setPageWithRoute(nextPage); };

  const homeProducts = useMemo(() => products.filter(product =>
    product.type === (packSize === 10 ? "SINGLE PACK" : "VALUE PACK")
  ), [products, packSize]);
  const navigateToShop = () => {
    setEditingCartKey(null);
    setModal(null);
    if (location.pathname === "/") {
      if (location.hash !== "#choose-size") navigate("/#choose-size");
      document.getElementById("choose-size")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setPageWithRoute("shop");
  };

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const displayedProduct = productId
    ? products.find(product => product.id === productId) || (selectedProduct?.id === productId ? selectedProduct : null)
    : products.find(product => product.id === "family");
  const onPaid = (order, accessToken) => {
    setCart([]);
    navigate(`/orders/${encodeURIComponent(order.orderNumber)}`, { replace: true, state: { accessToken } });
  };

  const closeModal = () => setModal(null);
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else returnHome();
  };
  const logoutAdmin = () => {
    setAdminLoggedIn(false);
    returnHome();
  };

  return (
    <>
      <Navbar cartCount={cart.reduce((n,i)=>n+i.quantity,0)} menuOpen={menuOpen} setMenuOpen={setMenuOpen} adminLoggedIn={page === "admin" && adminLoggedIn} hideAnnouncement={page === "admin" && adminLoggedIn} onAdminLogout={logoutAdmin} onCart={() => {setEditingCartKey(null);setPageWithRoute("cart");}} onNavigate={nextPage => nextPage === "shop" ? navigateToShop() : navigateToInfoPage(nextPage)} />

      <main className={`site-main page-${page}`}>
        {page !== "home" && page !== "admin" && <div className="route-toolbar"><button onClick={goBack}>← Back</button><button onClick={returnHome}>Home</button></div>}
        {apiError && <p className="api-error" role="alert">{apiError}</p>}
        {page === "home" ? <>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">CARENSAFE SANITARY PADS</span>
            <h1><span>Designed for Comfort</span><br/><em>Crafted with Pure Cotton</em></h1>
          </div>
          <div className="hero-art"><img src="/landing-page-image.webp" alt="Woman enjoying everyday comfort with CareNSafe" loading="eager" fetchPriority="high" /></div>
        </section>

        <section className="benefits" aria-label="CareNSafe benefits">
          {[["truck","Free shipping","Above ₹390"],["shield","Guest checkout","No account needed"],["heart","3 simple sizes","L · XL · XXL"],["user","Secure payment","Via Razorpay"]].map(([icon,title,copy]) => <div key={title}><Icon name={icon} size={26}/><span><b>{title}</b><small>{copy}</small></span></div>)}
        </section>

        <section className="catalog-section choose-size-section" id="choose-size">
          <div className="choose-size-heading">
            <div><span className="eyebrow">THREE SIZES. EASY CHOICE.</span><h2>Choose your size</h2></div>
            <div className="pack-size-toggle" role="group" aria-label="Choose pack size">
              <button className={packSize === 10 ? "active" : ""} aria-pressed={packSize === 10} onClick={() => setPackSize(10)}>10 pads</button>
              <button className={packSize === 40 ? "active" : ""} aria-pressed={packSize === 40} onClick={() => setPackSize(40)}>40 pads · Best value</button>
            </div>
          </div>
          <div className="product-grid size-product-grid">
            {homeProducts.map(product => <ProductCard key={product.id} product={product} onDetails={openDetails} onAdd={addToCart} onBuy={buyNow} />)}
          </div>
        </section>

        <CustomValuePack product={products.find(product => product.id === "family")} familyDist={familyDist} setFamilyDist={setFamilyDist} onDetails={openDetails} onAdd={addToCart} onBuy={buyNow} />
        <HomeReviews products={products} onViewAll={() => setPageWithRoute("reviews")} />

        </> : page === "value-packs" ? <ProductListingPage title="Value Packs" description="40-pad packs for everyday value." products={products.filter(product => product.type === "VALUE PACK")} renderProduct={product => <ProductCard key={product.id} product={product} onDetails={openDetails} onAdd={addToCart} onBuy={buyNow} />} />
          : page === "single-packs" ? <ProductListingPage title="Single Packs" description="Choose the size and flow option that suits you." products={products.filter(product => product.type === "SINGLE PACK")} renderProduct={product => <ProductCard key={product.id} product={product} onDetails={openDetails} onAdd={addToCart} onBuy={buyNow} />} />
          : page === "family-pack" ? <ProductDetailPage product={products.find(product => product.id === "family")} familyDist={familyDist} setFamilyDist={setFamilyDist} onAdd={addToCart} onBuy={buyNow} onHome={navigateToShop} onReviews={() => setPageWithRoute("product-reviews", "family")} editing={editingCartKey !== null} />
          : page === "detail" ? displayedProduct ? <ProductDetailPage product={displayedProduct} familyDist={familyDist} setFamilyDist={setFamilyDist} onAdd={addToCart} onBuy={buyNow} onHome={returnHome} onReviews={() => setPageWithRoute("product-reviews", displayedProduct.id)} editing={editingCartKey !== null} /> : <section className="store-page"><h1>Product not found</h1></section>
          : page === "product-reviews" ? displayedProduct ? <ProductReviewsPage product={displayedProduct} user={user} /> : <section className="store-page"><h1>Product not found</h1></section>
          : page === "cart" ? <CartPage cart={cart} setCart={setCart} subtotal={subtotal} onHome={navigateToShop} onEdit={item=>{setEditingCartKey(item.key);if(item.distribution)setFamilyDist(item.distribution);setSelectedProduct(item.product);setPageWithRoute("detail", item.product.id);}} onCheckout={navigateToCheckout} />
          : page === "checkout" ? <CheckoutPage cart={cart} onPaid={onPaid} />
          : page === "orders" ? <section className="store-page"><h1>Order tracking</h1><p>Your order status and shipment updates appear after checkout. Keep your order number if you need to contact support.</p></section>
          : page === "order-detail" ? <OrderTrackingPage orderNumber={decodeURIComponent(location.pathname.split("/")[2] || "")} accessToken={location.state?.accessToken} />
          : page === "reviews" ? <ReviewsOverviewPage products={products} />
          : page === "admin" ? <AdminPage onAuthStateChange={setAdminLoggedIn} />
          : page === "privacy-policy" || page === "terms-and-conditions" ? <LegalDraftPage page={page} />
          : INFO_PAGE_NAMES.includes(page) || page === "contact" ? <InfoPage page={page} onHome={navigateToShop} />
          : <section className="store-page"><h1>Page not found</h1><button className="btn primary" onClick={returnHome}>Return to CareNSafe</button></section>}
      </main>

      {page === "home" && <footer className="footer" id="contact">
        <div><h3><img src="/caren-safe-logo.png" alt="CareN Safe" /></h3><p>Comfort, confidence, and care for every cycle.</p></div>
        <div><h4>Explore</h4><button onClick={navigateToShop}>Shop</button><button onClick={()=>navigateToInfoPage("about")}>About</button><button onClick={()=>navigateToInfoPage("faqs")}>FAQs</button></div>
        <div><h4>Support</h4><button onClick={()=>navigateToInfoPage("contact")}>Contact &amp; Support</button><a href="/privacy-policy" onClick={event => { event.preventDefault(); navigateToInfoPage("privacy-policy"); }}>Privacy Policy <span className="draft-link">(draft)</span></a><a href="/terms-and-conditions" onClick={event => { event.preventDefault(); navigateToInfoPage("terms-and-conditions"); }}>Terms and Conditions <span className="draft-link">(draft)</span></a></div>
        <div className="footer-legal"><span>© {new Date().getFullYear()} CareNSafe. All rights reserved.</span></div>
      </footer>}

      {modal && (
        <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&closeModal()}>
          <div className={`modal ${modal.type==="cart"?"cart-modal":""}`} role="dialog" aria-modal="true">
            <button className="modal-close" onClick={closeModal} aria-label="Close"><Icon name="close"/></button>
            {modal.type==="family-error" && <div className="success-modal"><h2>Complete your 40-pad mix</h2><p>Choose at least two sizes and adjust the quantities until the total is exactly 40 pads.</p><button className="btn primary" onClick={closeModal}>Edit Mix</button></div>}
          </div>
        </div>
      )}
    </>
  );
}

function ProductDetailPage({ product, familyDist, setFamilyDist, onAdd, onBuy, onHome, onReviews, editing }) {
  const [selectedGalleryImage, setSelectedGalleryImage] = useState({ productId: null, index: 0 });
  if (!product) return <div className="store-page"><p>Loading product…</p></div>;
  const isFamilyPack = product.type === "FAMILY PACK";
  const reviewCount = product.reviewCount || 0;
  const detailSummary = isFamilyPack
    ? "Choose a preset mix or build your own combination of L, XL, and XXL pads."
    : `${product.size} · ${product.flow.toLowerCase()} · ${product.length} · ${product.padCount} pads per pack.`;
  const protectionImage = product.type === "SINGLE PACK"
    ? { L: "/protection_normal.WebP", XL: "/protection-medium.WebP", XXL: "/protection_heavy.WebP" }[product.size]
    : product.type === "VALUE PACK" || isFamilyPack ? "/protection_combo.WebP" : null;
  const protectionImageAlt = isFamilyPack
    ? "Protection details for custom value pack"
    : `Protection details for ${product.size} ${product.type.toLowerCase()}`;
  const galleryImages = [
    { src: product.image, alt: productDisplayName(product) },
    ...(protectionImage ? [{ src: protectionImage, alt: protectionImageAlt }] : [])
  ];
  const selectedImageIndex = selectedGalleryImage.productId === product.id ? selectedGalleryImage.index : 0;
  const selectedImage = galleryImages[selectedImageIndex] || galleryImages[0];
  const verifiedFeatures = product.features.filter(feature => !/\bcotton\b/i.test(feature));
  return (
    <div className="store-page detail-page">
      <div className="breadcrumbs"><button onClick={onHome}>Shop</button><span>›</span><b>{isFamilyPack ? "Custom Value Pack" : product.type === "VALUE PACK" ? "40-pad Value Pack" : "10-pad Pack"}</b></div>
      <section className="detail-page-content">
        <div className="detail-gallery">
          <div className="detail-main-image" role="region" aria-label={galleryImages.length > 1 ? "Product image gallery" : "Product image"}>
            <img key={selectedImage.src} src={selectedImage.src} alt={selectedImage.alt} />
          </div>
          <div className="detail-thumbnails" role="group" aria-label="Choose a product image">
            {galleryImages.map((image, index) => (
              <button
                key={image.src}
                type="button"
                className="detail-thumbnail"
                aria-label={`Show image ${index + 1}: ${image.alt}`}
                aria-pressed={selectedImageIndex === index}
                onClick={() => setSelectedGalleryImage({ productId: product.id, index })}
              >
                <img src={image.src} alt="" />
              </button>
            ))}
          </div>
        </div>
        <div className="detail-purchase">
          <h1>{productDisplayName(product)}</h1>
          {reviewCount > 0 && <div className="detail-rating"><span>{"★".repeat(Math.round(product.averageRating || 0))}{"☆".repeat(5 - Math.round(product.averageRating || 0))}</span><b>{Number(product.averageRating || 0).toFixed(1)}/5 · {reviewCount} approved reviews</b></div>}
          <p>{detailSummary}</p>
          <div className="detail-meta"><span>{product.length}</span><span>{product.flow}</span><span>{product.padCount} pads</span></div>
          <strong className="detail-price">₹{product.price}.00 INR</strong>
          {isFamilyPack && <FamilyCustomizer initial={familyDist} onChange={setFamilyDist} />}
          <div className="detail-page-actions">
            <button className="btn primary" disabled={isFamilyPack && !isValidFamilyDistribution(familyDist)} onClick={()=>onAdd(product)}>{editing ? "Update Cart Item" : "Add to Cart"}</button>
            {!editing && <button className="btn primary" disabled={isFamilyPack && !isValidFamilyDistribution(familyDist)} onClick={()=>onBuy(product)}>Buy Now</button>}
          </div>
        </div>
      </section>
      {verifiedFeatures.length > 0 && <details className="product-details-accordion">
        <summary>Product details</summary>
        <ul className="feature-list">{verifiedFeatures.map(feature=><li key={feature}>{feature}</li>)}</ul>
      </details>}
      {reviewCount > 0 && <button className="btn outline" onClick={onReviews}>Customer reviews ({reviewCount})</button>}
    </div>
  );
}

function ProductReviewsPage({ product, user }) {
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
      {user && <section className="review-form-section">
        <h2>Write a review</h2>
        {eligibleOrders.length === 0 ? <p>A paid and delivered order containing this product is required before you can review it.</p>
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
      </section>}
    </section>
  );
}

function OrderTrackingPage({ orderNumber, accessToken }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api(`/api/orders/${encodeURIComponent(orderNumber)}`, {
      headers: accessToken ? { "X-Order-Access-Token": accessToken } : {}
    })
      .then(({ order: result }) => setOrder(result))
      .catch(reason => setError(reason.message));
  }, [orderNumber, accessToken]);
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
            <div className="cart-item-copy"><h2>{productDisplayName(item.product)}</h2><strong>₹{item.product.price}.00</strong>{item.distribution&&<p className="cart-distribution">L: {item.distribution.L} | XL: {item.distribution.XL} | XXL: {item.distribution.XXL}</p>}</div>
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
