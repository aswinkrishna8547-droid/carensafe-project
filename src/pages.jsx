import React, { useEffect, useState } from "react";
import { api, jsonBody } from "./api.js";

export function ProductListingPage({ title, description, products, renderProduct }) {
  return (
    <section className="store-page listing-page">
      <header className="info-page-header">
        <span className="eyebrow">CARENSAFE PRODUCTS</span>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </header>
      {products.length
        ? <div className="product-grid">{products.map(renderProduct)}</div>
        : <p>No products match this selection.</p>}
    </section>
  );
}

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
  const [address, setAddress] = useState({ fullName: "", phone: "", email: "", house: "", street: "", city: "", district: "", state: "", pin: "", landmark: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const change = event => setAddress(current => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async event => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { order, payment, accessToken } = await api("/api/payments/orders", {
        method: "POST",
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
      <h1>Secure checkout</h1>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="checkout-layout">
        <form id="checkout-address" className="address-form" onSubmit={submit}>
          <h2>Delivery address</h2>
          {[
            ["fullName", "Full name"], ["phone", "Phone number"], ["email", "Email (optional)"], ["house", "House / building name"],
            ["street", "Street / locality"], ["city", "City / town"], ["district", "District"],
            ["state", "State"], ["pin", "PIN code"], ["landmark", "Landmark (optional)"]
          ].map(([name, label]) => <input key={name} name={name} type={name === "email" ? "email" : "text"} autoComplete={name === "fullName" ? "name" : name === "phone" ? "tel" : name === "email" ? "email" : "off"} value={address[name] || ""} onChange={change} placeholder={label} required={!["email", "landmark"].includes(name)} />)}
        </form>
        <aside className="order-summary">
          <h2>Order summary</h2>
          {cart.map(item => <div className="summary-item" key={item.key}>
            <span>{item.product.name} — {item.product.size}<small>Qty {item.quantity}{item.distribution ? ` · L:${item.distribution.L} XL:${item.distribution.XL} XXL:${item.distribution.XXL}` : ""}</small></span>
            <b>₹{item.product.price * item.quantity}</b>
          </div>)}
          <div className="summary-total"><span>Subtotal</span><strong>₹{cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0)}</strong></div>
          <p>Shipping is calculated securely when your order is created.</p>
          <button className="btn primary checkout-button" form="checkout-address" type="submit" disabled={busy || !cart.length}>{busy ? "Processing…" : "Pay securely with Razorpay"}</button>
        </aside>
      </div>
    </div>
  );
}

export function AdminPage() {
  const [key, setKey] = useState("");
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const adminRequest = (path, options = {}) => api(path, { ...options, headers: { ...options.headers, "X-Admin-Key": key } });
  const refresh = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const [orderResult, reviewResult] = await Promise.all([
        adminRequest("/api/admin/orders"), adminRequest("/api/admin/reviews")
      ]);
      setOrders(orderResult.orders);
      setReviews(reviewResult.reviews);
      setReady(true);
    } catch (requestError) {
      setError(requestError.message);
      setReady(false);
    } finally {
      setBusy(false);
    }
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
      await refresh();
    } catch (requestError) { setError(requestError.message); }
  };

  const moderate = async (review, status) => {
    try {
      await adminRequest(`/api/admin/reviews/${review.id}`, { method: "PATCH", body: jsonBody({ status }) });
      setReviews(current => current.filter(item => item.id !== review.id));
      setMessage(`Review ${status}.`);
    } catch (requestError) { setError(requestError.message); }
  };

  return (
    <section className="store-page admin-page">
      <h1>Store administration</h1>
      <p>Restrict this page to trusted staff. The admin key is sent to the server for each request and is not saved by this page.</p>
      <form className="admin-key-form" onSubmit={event => { event.preventDefault(); refresh(); }}>
        <input type="password" value={key} onChange={event => setKey(event.target.value)} placeholder="Admin API key" autoComplete="off" required />
        <button className="btn primary" disabled={busy}>{busy ? "Loading…" : "Load orders and reviews"}</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {ready && <>
        <h2>Orders ({orders.length})</h2>
        {orders.map(order => <article className="admin-order" key={order.id}>
          <h3>{order.orderNumber} · {order.customer?.email || `Guest · ${order.address.fullName}`}</h3>
          <p>₹{order.total} · Payment: {order.paymentStatus} · {order.fulfillmentStatus}</p>
          <form className="admin-fulfillment-form" onSubmit={event => { event.preventDefault(); updateOrder(order, event); }}>
            <select name="status" defaultValue={order.fulfillmentStatus === "payment_pending" ? "processing" : order.fulfillmentStatus}>
              {["processing", "shipped", "out_for_delivery", "delivered", "cancelled"].map(status => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
            </select>
            <input name="carrier" placeholder="Carrier" defaultValue={order.carrier} />
            <input name="trackingNumber" placeholder="Tracking number" defaultValue={order.trackingNumber} />
            <input name="trackingUrl" type="url" placeholder="HTTPS tracking URL" defaultValue={order.trackingUrl} />
            <button className="btn outline" disabled={order.paymentStatus !== "paid"}>Save shipment update</button>
          </form>
        </article>)}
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
