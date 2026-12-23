import React, { useEffect, useRef, useState } from "react";
import { api, jsonBody } from "./api.js";

export function ReviewsOverviewPage({ products }) {
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all(products.map(product => api(`/api/products/${encodeURIComponent(product.id)}/reviews`)))
      .then(results => setReviews(results.flatMap((result, index) =>
        result.reviews.map(review => ({ ...review, product: products[index] }))
      )))
      .catch(reason => setError(reason.message));
  }, [products]);
  return (
    <section className="store-page reviews-page">
      <h1>Verified customer reviews</h1>
      <p>Reviews are shown only for delivered, paid orders and after moderation.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {reviews.length ? reviews.map(review => <article className="customer-review" key={review.id}>
        <h2>{review.product.name} — {review.product.size}</h2>
        <strong>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)} {review.title}</strong>
        <p>{review.body}</p><small>{review.name} · Verified purchase · {new Date(review.createdAt).toLocaleDateString()}</small>
      </article>) : !error && <p>No approved customer reviews yet.</p>}
    </section>
  );
}

function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Razorpay Checkout. Check your connection and try again."));
    document.head.appendChild(script);
  });
}

export function CheckoutPage({ cart, onPaid }) {
  const idempotencyKeyRef = useRef(null);
  const [address, setAddress] = useState({ fullName: "", phone: "", email: "", house: "", street: "", city: "", district: "", state: "", pin: "", landmark: "" });
  const [error, setError] = useState("");
  const [pinLookupMessage, setPinLookupMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("address");
  const change = event => setAddress(current => ({ ...current, [event.target.name]: event.target.value }));
  const lookupPin = async () => {
    const pin = address.pin.trim();
    if (!/^\d{6}$/.test(pin)) {
      setPinLookupMessage("Enter a 6-digit PIN code to look up your location.");
      return;
    }
    setPinLookupMessage("Looking up your city and state…");
    try {
      const response = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pin)}`);
      if (!response.ok) throw new Error("PIN lookup is unavailable.");
      const [result] = await response.json();
      const location = result?.Status === "Success" ? result.PostOffice?.[0] : null;
      if (!location) throw new Error("No location was found for this PIN.");
      const city = [location.Block, location.Division, location.District]
        .find(value => typeof value === "string" && value.trim() && value.toLowerCase() !== "na") || "";
      setAddress(current => current.pin.trim() === pin
        ? { ...current, city, district: location.District || "", state: location.State || "" }
        : current);
      setPinLookupMessage("Location filled from your PIN. Please check the address details.");
    } catch (lookupError) {
      setPinLookupMessage(`${lookupError.message} Enter your city, district, and state manually.`);
    }
  };

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      idempotencyKeyRef.current ||= window.crypto.randomUUID();
      const { order, payment, accessToken } = await api("/api/payments/orders", {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKeyRef.current },
        body: jsonBody({
          address,
          items: cart.map(item => ({
            productId: item.product.id,
            quantity: item.quantity,
            ...(item.distribution ? { distribution: item.distribution } : {})
          }))
        })
      });
      await loadRazorpayCheckout();
      const checkout = new window.Razorpay({
        key: payment.keyId,
        order_id: payment.orderId,
        amount: payment.amount,
        currency: payment.currency,
        name: payment.name,
        description: payment.description,
        prefill: payment.prefill,
        theme: payment.theme,
        handler: async result => {
          try {
            const verified = await api("/api/payments/verify", {
              method: "POST",
              headers: { "X-Order-Access-Token": accessToken },
              body: jsonBody({ orderNumber: order.orderNumber, ...result })
            });
            onPaid(verified.order, accessToken);
          } catch (verificationError) {
            setError(`Payment verification failed: ${verificationError.message} If money was deducted, contact support with order ${order.orderNumber}.`);
          } finally {
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) }
      });
      checkout.on("payment.failed", response => {
        setError(response.error?.description || "Payment did not complete. You can try checkout again.");
        setBusy(false);
      });
      checkout.open();
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  };

  return (
    <div className="store-page checkout-page">
      <ol className="checkout-steps" aria-label="Checkout steps">
        <li className={step === "address" ? "current" : "complete"} aria-current={step === "address" ? "step" : undefined}><span>1</span>Address</li>
        <li className={step === "payment" ? "current" : ""} aria-current={step === "payment" ? "step" : undefined}><span>2</span>Payment</li>
        <li><span>3</span>Confirmation</li>
      </ol>
      {error && <p className="form-error" role="alert">{error}</p>}
      {step === "address" ? <form id="checkout-address" className="address-form checkout-address-step" onSubmit={event => { event.preventDefault(); setStep("payment"); }}>
          <h2>Delivery address</h2>
          <div className="checkout-address-fields">
            <label className="checkout-field checkout-field-wide">Full name
              <input name="fullName" autoComplete="name" value={address.fullName} onChange={change} required />
            </label>
            <label className="checkout-field">Mobile number
              <input name="phone" type="tel" autoComplete="tel" value={address.phone} onChange={change} required />
            </label>
            <label className="checkout-field">PIN code
              <input name="pin" inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{6}" maxLength="6" value={address.pin} onChange={change} onBlur={lookupPin} required />
              <small className="pin-lookup-disclosure">Your PIN is sent to an address lookup service to fill city, district, and state.</small>
            </label>
            <p className="pin-lookup-message" role="status">{pinLookupMessage}</p>
            <label className="checkout-field checkout-field-wide">House name / number
              <input name="house" autoComplete="address-line1" value={address.house} onChange={change} required />
            </label>
            <label className="checkout-field checkout-field-wide">Street / locality
              <input name="street" autoComplete="address-line2" value={address.street} onChange={change} required />
            </label>
            <label className="checkout-field">City / town
              <input name="city" autoComplete="address-level2" value={address.city} onChange={change} required />
            </label>
            <label className="checkout-field">District
              <input name="district" value={address.district} onChange={change} required />
            </label>
            <label className="checkout-field">State
              <input name="state" autoComplete="address-level1" value={address.state} onChange={change} required />
            </label>
            <label className="checkout-field checkout-field-wide">Landmark (optional)
              <input name="landmark" value={address.landmark} onChange={change} />
            </label>
          </div>
          <button className="btn primary deliver-address-button" type="submit" disabled={!cart.length}>Deliver to this address</button>
        </form> : <section className="checkout-payment-step">
        <div className="checkout-delivery-card">
          <div>
            <strong>Delivery address</strong>
            <p>{address.fullName} · {address.phone}</p>
            <p>{[address.house, address.street, address.landmark, address.city, address.district, address.state, address.pin].filter(Boolean).join(", ")}</p>
          </div>
          <button className="checkout-edit-address" type="button" onClick={() => { idempotencyKeyRef.current = null; setStep("address"); }}>Change delivery address</button>
        </div>
        <h2>Payment</h2>
        <div className="checkout-layout">
        <aside className="order-summary">
          <h2>Order summary</h2>
          {cart.map(item => <div className="summary-item" key={item.key}>
            <span>{item.distribution ? "Custom Value Pack" : `${item.product.size} · ${item.product.padCount} pads`}<small>Qty {item.quantity}{item.distribution ? ` · L:${item.distribution.L} XL:${item.distribution.XL} XXL:${item.distribution.XXL}` : ""}</small></span>
            <b>₹{item.product.price * item.quantity}</b>
          </div>)}
          {(() => {
            const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
            const shipping = subtotal > 390 ? 0 : 25;
            return <>
              <div className="summary-total"><span>Subtotal</span><strong>₹{subtotal.toLocaleString("en-IN")}.00</strong></div>
              <div className="summary-total"><span>Shipping</span><strong>{shipping === 0 ? "Free" : `₹${shipping}.00`}</strong></div>
              <div className="summary-total checkout-payable"><span>Total payable</span><strong>₹{(subtotal + shipping).toLocaleString("en-IN")}.00</strong></div>
            </>;
          })()}
          <p>Pay online with UPI, cards, and other Razorpay-enabled methods. Cash on Delivery is not available.</p>
          <button className="btn primary checkout-button" type="button" onClick={submit} disabled={busy || !cart.length}>{busy ? "Processing…" : "Pay securely with Razorpay"}</button>
        </aside>
        </div>
      </section>}
    </div>
  );
}

export function AdminPage({ onAuthStateChange = () => {} }) {
  const [key, setKey] = useState("");
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState("all");
  const [specificDate, setSpecificDate] = useState("");
  const [specificMonth, setSpecificMonth] = useState("");
  const [specificYear, setSpecificYear] = useState("");
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [openActionsId, setOpenActionsId] = useState(null);

  const adminRequest = (path, options = {}) => api(path, { ...options, headers: { ...options.headers, "X-Admin-Key": key } });
  const refresh = async ({ clearMessage = true } = {}) => {
    setError("");
    if (clearMessage) setMessage("");
    setBusy(true);
    try {
      const [orderResult, reviewResult] = await Promise.all([
        adminRequest("/api/admin/orders"), adminRequest("/api/admin/reviews")
      ]);
      setOrders(orderResult.orders);
      setReviews(reviewResult.reviews);
      setReady(true);
      onAuthStateChange(true);
    } catch (requestError) {
      setError(requestError.message);
      setReady(false);
      onAuthStateChange(false);
    } finally {
      setBusy(false);
    }
  };

  const toggleOrder = order => {
    setExpandedOrderId(current => current === order.id ? null : order.id);
    setEditingOrderId(null);
    setOpenActionsId(null);
  };

  const updateOrder = async (order, event) => {
    const form = new FormData(event.currentTarget);
    setError(""); setMessage("");
    try {
      await adminRequest(`/api/admin/orders/${encodeURIComponent(order.orderNumber)}/fulfillment`, {
        method: "PATCH",
        body: jsonBody({
          status: form.get("status"),
          carrier: form.get("carrier"),
          trackingNumber: form.get("trackingNumber"),
          trackingUrl: form.get("trackingUrl")
        })
      });
      setMessage(`Updated ${order.orderNumber}.`);
      setEditingOrderId(null);
      await refresh({ clearMessage: false });
    } catch (requestError) { setError(requestError.message); }
  };

  const deleteOrder = async order => {
    if (!window.confirm(`Permanently delete order ${order.orderNumber} and its linked reviews? This cannot be undone. This will not remove payment records from Razorpay.`)) return;
    setError(""); setMessage("");
    try {
      await adminRequest(`/api/admin/orders/${encodeURIComponent(order.orderNumber)}`, { method: "DELETE" });
      setOrders(current => current.filter(item => item.id !== order.id));
      setExpandedOrderId(null);
      setEditingOrderId(null);
      setOpenActionsId(null);
      setMessage(`Deleted order ${order.orderNumber}.`);
    } catch (requestError) { setError(requestError.message); }
  };

  const moderate = async (review, status) => {
    try {
      await adminRequest(`/api/admin/reviews/${review.id}`, { method: "PATCH", body: jsonBody({ status }) });
      setReviews(current => current.filter(item => item.id !== review.id));
      setMessage(`Review ${status}.`);
    } catch (requestError) { setError(requestError.message); }
  };

  const matchesDateRange = order => {
    const date = new Date(order.createdAt);
    if (Number.isNaN(date.getTime())) return false;
    const now = new Date();
    if (dateRange === "day") {
      return date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate();
    }
    if (dateRange === "week") {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      return date >= start && date < end;
    }
    if (dateRange === "month") {
      return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
    }
    if (dateRange === "custom") {
      const localDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      if (specificDate && localDate !== specificDate) return false;
      if (specificMonth && date.getMonth() + 1 !== Number(specificMonth)) return false;
      if (specificYear && date.getFullYear() !== Number(specificYear)) return false;
    }
    return true;
  };
  const filteredOrders = orders.filter(order =>
    JSON.stringify(order).toLowerCase().includes(search.trim().toLowerCase()) &&
    matchesDateRange(order)
  );
  const totalOrderQuantity = filteredOrders.reduce((total, order) =>
    total + order.items.reduce((quantity, item) => quantity + item.quantity, 0), 0
  );
  const availableYears = [...new Set([
    new Date().getFullYear(),
    ...orders.map(order => new Date(order.createdAt).getFullYear()).filter(Number.isFinite)
  ])].sort((a, b) => b - a);
  const monthNames = Array.from({ length: 12 }, (_, month) =>
    new Date(2000, month, 1).toLocaleString("en", { month: "long" })
  );

  return (
    <section className="store-page admin-page">
      <h1>Store administration</h1>
      {!ready && <p>Restrict this page to trusted staff. The admin key is sent to the server for each request and is not saved by this page.</p>}
      {!ready && <form className="admin-key-form" onSubmit={event => { event.preventDefault(); refresh(); }}>
          <label className="admin-key-input-wrap">
            <input type={showKey ? "text" : "password"} value={key} onChange={event => setKey(event.target.value)} placeholder="Admin API key" autoComplete="off" required />
            <button type="button" className="admin-key-toggle" aria-label={showKey ? "Hide admin key" : "Show admin key"} onClick={() => setShowKey(value => !value)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          </label>
          <button className="btn primary" disabled={busy}>{busy ? "Loading…" : "Load orders and reviews"}</button>
        </form>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {ready && <>
        <div className="admin-orders-heading">
          <div className="admin-orders-title">
            <h2>Orders ({filteredOrders.length})</h2>
            <span>Total order quantity: {totalOrderQuantity}</span>
          </div>
          <div className="admin-orders-controls">
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search orders, customers, addresses…" aria-label="Search order details" />
            <select value={dateRange} onChange={event => setDateRange(event.target.value)} aria-label="Filter orders by date range">
              <option value="all">All dates</option>
              <option value="day">Today</option>
              <option value="week">This week</option>
              <option value="month">This month</option>
              <option value="custom">Choose day, month, or year</option>
            </select>
            {dateRange === "custom" && <>
              <input type="date" value={specificDate} onChange={event => setSpecificDate(event.target.value)} aria-label="Choose a specific day" />
              <select value={specificMonth} onChange={event => setSpecificMonth(event.target.value)} aria-label="Filter by month">
                <option value="">Any month</option>
                {monthNames.map((name, month) => <option key={name} value={month + 1}>{name}</option>)}
              </select>
              <select value={specificYear} onChange={event => setSpecificYear(event.target.value)} aria-label="Filter by year">
                <option value="">Any year</option>
                {availableYears.map(year => <option key={year} value={year}>{year}</option>)}
              </select>
            </>}
          </div>
        </div>
        <div className="admin-orders-scroll">
          <table className="admin-orders-table">
            <thead><tr>
              <th>Order ID</th><th>Customer ID / name</th><th>Total qty</th><th>Rate</th><th>Order status</th><th><span className="visually-hidden">Actions</span></th>
            </tr></thead>
            <tbody>{filteredOrders.map(order => {
              const expanded = expandedOrderId === order.id;
              const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
              const customerId = order.customer?._id || order.customer?.id;
              const customerName = order.customer?.fullName || order.address.fullName;
              const canEdit = order.paymentStatus === "paid" && !["delivered", "cancelled"].includes(order.fulfillmentStatus);
              return <React.Fragment key={order.id}>
                <tr className="admin-order-row" tabIndex={0} aria-expanded={expanded}
                  onClick={() => toggleOrder(order)}
                  onKeyDown={event => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      toggleOrder(order);
                    }
                  }}>
                  <td><b>{order.orderNumber}</b><small>{new Date(order.createdAt).toLocaleDateString()}</small></td>
                  <td>{customerName}<small>{customerId || "Guest"}{order.customer?.email ? ` · ${order.customer.email}` : ""}</small></td>
                  <td>{totalQuantity}</td>
                  <td>₹{order.total}</td>
                  <td><span className={`admin-order-status ${order.fulfillmentStatus}`}>{order.fulfillmentStatus.replaceAll("_", " ")}</span></td>
                  <td className="admin-order-menu-cell" onClick={event => event.stopPropagation()}>
                    <button className="admin-order-menu-trigger" type="button" aria-label={`Actions for ${order.orderNumber}`} aria-expanded={openActionsId === order.id}
                      onClick={() => setOpenActionsId(current => current === order.id ? null : order.id)}>⋮</button>
                    {openActionsId === order.id && <div className="admin-order-menu">
                      <button type="button" onClick={() => { setExpandedOrderId(order.id); setEditingOrderId(order.id); setOpenActionsId(null); }}>Edit</button>
                      <button type="button" onClick={() => deleteOrder(order)}>Delete</button>
                    </div>}
                  </td>
                </tr>
                {expanded && <tr className="admin-order-detail-row"><td colSpan="6">
                  <div className="admin-order-details">
                    <section><h3>Customer and delivery</h3>
                      <p><b>{customerName}</b>{order.customer?.email && <> · {order.customer.email}</>}</p>
                      <p>{order.address.phone}{order.address.email ? ` · ${order.address.email}` : ""}</p>
                      <p>{order.address.house}, {order.address.street}{order.address.landmark ? `, ${order.address.landmark}` : ""}</p>
                      <p>{[order.address.city, order.address.district, order.address.state, order.address.pin].filter(Boolean).join(", ")}</p>
                    </section>
                    <section><h3>Order and payment</h3>
                      <p>Subtotal: ₹{order.subtotal} · Shipping: ₹{order.shipping} · Total: ₹{order.total}</p>
                      <p>Payment: {order.paymentStatus} · Fulfillment: {order.fulfillmentStatus}</p>
                      <p>Placed: {new Date(order.createdAt).toLocaleString()}</p>
                    </section>
                    <section className="admin-order-items"><h3>Items</h3>
                      {[
                        { type: "S", label: "Single Pack (S)", matches: item => item.productId?.startsWith("single-") },
                        { type: "V", label: "Value Pack (V)", matches: item => item.productId?.startsWith("value-") },
                        { type: "F", label: "Family Pack (F)", matches: item => item.productId === "family" }
                      ].map(group => {
                        const items = order.items.filter(group.matches);
                        return items.length > 0 && <div key={group.type}>
                          <h4>{group.label}</h4>
                          {items.map((item, index) => <p key={`${item.productId}-${index}`}>
                            <b>{item.name}</b> · SKU: {item.sku || "—"} · Qty {item.quantity} · ₹{item.unitPrice} each
                            {item.distribution && ` · L ${item.distribution.L}, XL ${item.distribution.XL}, XXL ${item.distribution.XXL}`}
                          </p>)}
                        </div>;
                      })}
                    </section>
                    <section><h3>Shipping</h3>
                      <p>Carrier: {order.carrier || "—"} · Tracking: {order.trackingNumber || "—"}</p>
                      {order.trackingUrl && <p><a href={order.trackingUrl} target="_blank" rel="noreferrer">Open tracking link</a></p>}
                      {order.shippingUpdates?.map((update, index) => <p key={`${update.status}-${index}`}>{new Date(update.at).toLocaleString()} · {update.status}: {update.message}</p>)}
                    </section>
                  </div>
                  {editingOrderId === order.id && <form className="admin-fulfillment-form" onSubmit={event => { event.preventDefault(); updateOrder(order, event); }}>
                    <select name="status" defaultValue={order.fulfillmentStatus === "payment_pending" ? "processing" : order.fulfillmentStatus} disabled={!canEdit}>
                      {["processing", "shipped", "out_for_delivery", "delivered", "cancelled"].map(status => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
                    </select>
                    <input name="carrier" placeholder="Carrier" defaultValue={order.carrier} disabled={!canEdit} />
                    <input name="trackingNumber" placeholder="Tracking number" defaultValue={order.trackingNumber} disabled={!canEdit} />
                    <input name="trackingUrl" type="url" placeholder="HTTPS tracking URL" defaultValue={order.trackingUrl} disabled={!canEdit} />
                    <button className="btn outline" disabled={!canEdit}>Save fulfillment changes</button>
                    {!canEdit && <small>Only paid, open orders can be edited.</small>}
                  </form>}
                </td></tr>}
              </React.Fragment>;
            })}</tbody>
          </table>
          {!filteredOrders.length && <p className="admin-orders-empty">No orders match your search.</p>}
        </div>
        <h2>Pending reviews ({reviews.length})</h2>
        {reviews.map(review => <article className="admin-review" key={review.id}>
          <h3>{review.productId} · {review.rating}/5 · {review.customer?.email}</h3>
          <p>{review.title}</p><p>{review.body}</p><small>Verified order: {review.orderNumber}</small>
          <div><button className="btn primary" onClick={() => moderate(review, "approved")}>Approve</button> <button className="btn outline" onClick={() => moderate(review, "rejected")}>Reject</button></div>
        </article>)}
      </>}
    </section>
  );
}
