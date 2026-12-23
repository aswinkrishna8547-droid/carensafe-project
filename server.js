import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import mongoose from "mongoose";
import { makeOrderNumber, publicOrder, razorpayOrderSignature, safeHexEqual, validFamilyDistribution, validateAddress, webhookSignature } from "./server/domain.js";
import { Order, Product, Review, seedProducts } from "./server/models.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === "production";
const paymentLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false });
const adminLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: "draft-8", legacyHeaders: false });
let databaseConnection;

function requireConfiguration() {
  const missing = ["MONGO_URI"].filter(key => !process.env[key]);
  if (isProduction) {
    missing.push(...["APP_ORIGIN", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET", "ADMIN_API_KEY"]
      .filter(key => !process.env[key]));
  }
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
}

app.disable("x-powered-by");
app.set("trust proxy", isProduction ? 1 : false);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://checkout.razorpay.com"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://api.razorpay.com", "https://checkout.razorpay.com", "https://api.postalpincode.in"],
      frameSrc: ["'self'", "https://api.razorpay.com", "https://checkout.razorpay.com"],
      fontSrc: ["'self'", "data:"]
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use((req, res, next) => {
  const allowedOrigins = [
    ...(process.env.APP_ORIGIN || "http://localhost:5173,http://localhost:4173,http://localhost:3001")
      .split(",").map(value => value.trim()).filter(Boolean),
    "https://essencewyd.com",
    "https://www.essencewyd.com"
  ];
  const origin = req.get("origin");
  if (origin && !allowedOrigins.includes(origin)) return res.status(403).json({ error: "Origin is not allowed." });
  if (origin) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Access-Control-Allow-Credentials", "true");
    res.set("Vary", "Origin");
  }
  res.set("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type,Idempotency-Key,X-Admin-Key,X-Order-Access-Token");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Avoid rate limiting provider retries; signature checks and conditional state updates make deliveries safe to replay.
app.post("/api/payments/webhook", express.raw({ type: "application/json", limit: "256kb" }), async (req, res, next) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const received = req.get("x-razorpay-signature");
    if (!secret || !Buffer.isBuffer(req.body) ||
        !safeHexEqual(received, webhookSignature(req.body, secret))) {
      return res.status(400).json({ error: "Invalid payment webhook signature." });
    }

    const event = JSON.parse(req.body.toString("utf8"));
    const payment = event.payload?.payment?.entity;
    if (!payment?.order_id) return res.status(200).json({ received: true });

    if (event.event === "payment.captured" || event.event === "order.paid") {
      const order = await Order.findOneAndUpdate(
        { razorpayOrderId: payment.order_id, paymentStatus: "pending" },
        { $set: { paymentStatus: "paid", razorpayPaymentId: payment.id, fulfillmentStatus: "processing" },
          $push: { shippingUpdates: { status: "processing", message: "Payment received. Order processing started." } } },
        { returnDocument: "after" }
      );
      if (order) return res.json({ received: true });
    } else if (event.event === "payment.failed") {
      // A failed attempt can be followed by another payment attempt on the same order.
    }
    res.json({ received: true });
  } catch (error) {
    next(error);
  }
});

app.use(express.json({ limit: "64kb" }));

function hasOrderAccess(req, order) {
  const token = req.get("x-order-access-token");
  if (!token || !order.accessTokenHash) return false;
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  return safeHexEqual(tokenHash, order.accessTokenHash);
}

function requireAdmin(req, res, next) {
  const expected = process.env.ADMIN_API_KEY;
  const received = req.get("x-admin-key");
  if (!expected || !received || !safeHexEqual(
    crypto.createHash("sha256").update(received).digest("hex"),
    crypto.createHash("sha256").update(expected).digest("hex")
  )) return res.status(401).json({ error: "Admin authorization required." });
  req.adminId = "admin";
  next();
}

async function getRazorpay() {
  const { RAZORPAY_KEY_ID: key_id, RAZORPAY_KEY_SECRET: key_secret } = process.env;
  if (!key_id || !key_secret) throw Object.assign(new Error("Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."), { status: 503 });
  const { default: Razorpay } = await import("razorpay");
  return new Razorpay({ key_id, key_secret });
}

let paymentGatewayFactory = getRazorpay;
export function setPaymentGatewayFactory(factory) {
  paymentGatewayFactory = factory;
}

function paymentOrderPayload(order, accessToken) {
  return {
    order: publicOrder(order),
    accessToken,
    payment: {
      keyId: process.env.RAZORPAY_KEY_ID,
      orderId: order.razorpayOrderId,
      amount: order.total * 100,
      currency: order.currency || "INR",
      name: "CareNSafe",
      description: `Order ${order.orderNumber}`,
      prefill: {
        name: order.address.fullName,
        contact: order.address.phone,
        ...(order.address.email ? { email: order.address.email } : {})
      },
      theme: { color: "#4b0ab4" }
    }
  };
}

app.get("/api/health", (req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" }));

app.get("/api/products", async (req, res, next) => {
  try {
    const products = await Product.find({ active: true })
      .select("catalogId sku name length size type padCount price flow image features averageRating reviewCount")
      .sort({ type: 1, price: 1 }).lean();
    res.json({ products: products.map(({ _id, catalogId, ...product }) => ({ id: catalogId, ...product, _id })) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/products/:productId/reviews", async (req, res, next) => {
  try {
    const product = await Product.findOne({ catalogId: req.params.productId, active: true }).select("_id").lean();
    if (!product) return res.status(404).json({ error: "Product not found." });
    const reviews = await Review.find({ product: product._id, status: "approved" })
      .select("rating title body createdAt user")
      .sort({ createdAt: -1 }).limit(100).populate("user", "fullName").lean();
    res.json({ reviews: reviews.map(review => ({
      id: review._id,
      name: review.user?.fullName || "Verified customer",
      rating: review.rating,
      title: review.title,
      body: review.body,
      createdAt: review.createdAt,
      verifiedPurchase: true
    })) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/reviews/home", async (req, res, next) => {
  try {
    const reviews = await Review.find({ status: "approved" })
      .select("rating title body createdAt user")
      .sort({ createdAt: -1 }).limit(3).populate("user", "fullName").lean();
    res.json({ reviews: reviews.map(review => ({
      id: review._id,
      name: review.user?.fullName || "Verified customer",
      rating: review.rating,
      title: review.title,
      body: review.body,
      createdAt: review.createdAt,
      verifiedPurchase: true
    })) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/payments/orders", paymentLimit, async (req, res, next) => {
  let idempotencyKey;
  let idempotencyKeyHash;
  let idempotencyRequestHash;
  try {
    const { items, address } = req.body || {};
    const suppliedKey = req.get("Idempotency-Key");
    if (!suppliedKey && isProduction) {
      return res.status(400).json({ error: "An Idempotency-Key is required to start checkout." });
    }
    idempotencyKey = suppliedKey || crypto.randomBytes(32).toString("hex");
    if (!/^(?:[a-f\d]{64}|[a-f\d]{8}-[a-f\d]{4}-[1-8][a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12})$/i.test(idempotencyKey)) {
      return res.status(400).json({ error: "Idempotency-Key must be a random UUID or 64-character hex value." });
    }
    idempotencyKeyHash = crypto.createHash("sha256").update(idempotencyKey).digest("hex");
    if (!validateAddress(address) || !Array.isArray(items) || items.length < 1 || items.length > 30) {
      return res.status(400).json({ error: "A delivery address and at least one cart item are required." });
    }
    const combined = new Map();
    for (const item of items) {
      if (!item || typeof item.productId !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
        return res.status(400).json({ error: "Cart item is invalid." });
      }
      const existing = combined.get(item.productId);
      if (existing) return res.status(400).json({ error: "Remove duplicate product lines before checkout." });
      combined.set(item.productId, item);
    }
    const normalizedAddress = Object.fromEntries(
      ["city", "district", "email", "fullName", "house", "landmark", "phone", "pin", "state", "street"]
        .map(field => [field, address[field] || ""])
    );
    const normalizedItems = items.map(item => ({
      productId: item.productId,
      quantity: item.quantity,
      distribution: item.distribution && typeof item.distribution === "object" && !Array.isArray(item.distribution)
        ? Object.fromEntries(Object.entries(item.distribution).sort(([a], [b]) => a.localeCompare(b)))
        : item.distribution || null
    })).sort((a, b) => a.productId.localeCompare(b.productId));
    idempotencyRequestHash = crypto.createHash("sha256")
      .update(JSON.stringify({ address: normalizedAddress, items: normalizedItems })).digest("hex");

    const previousOrder = await Order.findOne({ idempotencyKeyHash })
      .select("+idempotencyRequestHash").lean();
    if (previousOrder) {
      if (previousOrder.idempotencyRequestHash !== idempotencyRequestHash) {
        return res.status(409).json({ error: "This Idempotency-Key was already used with different checkout details." });
      }
      if (previousOrder.paymentStatus === "pending" && previousOrder.razorpayOrderId) {
        return res.status(200).json(paymentOrderPayload(previousOrder, idempotencyKeyHash));
      }
      return res.status(409).json({ error: "This checkout request is already being processed. Retry with the same key, or start a new checkout if it failed." });
    }

    const products = await Product.find({ catalogId: { $in: [...combined.keys()] }, active: true });
    if (products.length !== combined.size) return res.status(400).json({ error: "A product is unavailable. Refresh your cart and try again." });

    const orderItems = products.map(product => {
      const cartItem = combined.get(product.catalogId);
      const distribution = cartItem.distribution || { L: 0, XL: 0, XXL: 0 };
      if (product.type === "FAMILY PACK" && !validFamilyDistribution(distribution)) {
        throw Object.assign(new Error("Custom Value Pack must contain 40 pads in valid size increments."), { status: 400 });
      }
      if (product.type !== "FAMILY PACK" && cartItem.distribution) {
        throw Object.assign(new Error("Only Custom Value Packs accept a size distribution."), { status: 400 });
      }
      return {
        product: product._id, productId: product.catalogId, sku: product.sku, name: product.name, image: product.image,
        quantity: cartItem.quantity, unitPrice: product.price, distribution
      };
    });
    const subtotal = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const shipping = subtotal > 390 ? 0 : 25;
    const total = subtotal + shipping;
    const orderNumber = makeOrderNumber();
    const accessToken = idempotencyKeyHash;
    const order = await Order.create({
      orderNumber, accessTokenHash: crypto.createHash("sha256").update(accessToken).digest("hex"),
      idempotencyKeyHash, idempotencyRequestHash,
      items: orderItems, address,
      subtotal, shipping, total, fulfillmentStatus: "payment_pending"
    });

    try {
      const gateway = await paymentGatewayFactory();
      const gatewayOrder = await gateway.orders.create({
        amount: total * 100,
        currency: "INR",
        receipt: orderNumber,
        notes: { orderNumber }
      });
      order.razorpayOrderId = gatewayOrder.id;
      await order.save();
      res.status(201).json(paymentOrderPayload(order, accessToken));
    } catch (error) {
      order.paymentStatus = "failed";
      await order.save();
      throw error;
    }
  } catch (error) {
    if (error.code === 11000 && idempotencyKeyHash) {
      try {
        const previousOrder = await Order.findOne({ idempotencyKeyHash }).select("+idempotencyRequestHash").lean();
        if (previousOrder) {
          if (previousOrder.idempotencyRequestHash !== idempotencyRequestHash) {
            return res.status(409).json({ error: "This Idempotency-Key was already used with different checkout details." });
          }
          if (previousOrder.paymentStatus === "pending" && previousOrder.razorpayOrderId) {
            return res.status(200).json(paymentOrderPayload(previousOrder, idempotencyKeyHash));
          }
          return res.status(409).json({ error: "This checkout request is already being processed. Retry with the same key." });
        }
      } catch (lookupError) {
        return next(lookupError);
      }
    }
    next(error);
  }
});

app.post("/api/payments/verify", paymentLimit, async (req, res, next) => {
  try {
    const { orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (![orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature].every(value => typeof value === "string")) {
      return res.status(400).json({ error: "Missing payment verification details." });
    }
    const order = await Order.findOne({ orderNumber })
      .select("_id orderNumber items address subtotal shipping total currency paymentStatus fulfillmentStatus carrier trackingNumber trackingUrl shippingUpdates createdAt updatedAt +accessTokenHash")
      .lean();
    if (!order || !hasOrderAccess(req, order) || order.razorpayOrderId !== razorpay_order_id) {
      return res.status(404).json({ error: "Order not found." });
    }
    if (order.paymentStatus === "paid" && order.razorpayPaymentId === razorpay_payment_id) {
      return res.json({ order: publicOrder(order) });
    }
    const expected = razorpayOrderSignature(razorpay_order_id, razorpay_payment_id, process.env.RAZORPAY_KEY_SECRET || "");
    if (!safeHexEqual(razorpay_signature, expected)) return res.status(400).json({ error: "Payment signature is invalid." });

    const gateway = await paymentGatewayFactory();
    const payment = await gateway.payments.fetch(razorpay_payment_id);
    if (payment.order_id !== razorpay_order_id || payment.amount !== order.total * 100 ||
        payment.currency !== "INR" || payment.status !== "captured") {
      return res.status(400).json({ error: "Payment is not captured for the expected amount and order." });
    }
    const paidOrder = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: "pending" },
      { $set: { paymentStatus: "paid", razorpayPaymentId: razorpay_payment_id, fulfillmentStatus: "processing" },
        $push: { shippingUpdates: { status: "processing", message: "Payment received. Order processing started." } } },
      { returnDocument: "after" }
    );
    if (!paidOrder) {
      const current = await Order.findById(order._id);
      if (current?.paymentStatus !== "paid") return res.status(409).json({ error: "Order payment state changed. Contact support." });
      if (current.razorpayPaymentId !== razorpay_payment_id) {
        return res.status(409).json({ error: "This order was already paid with another transaction. Contact support before retrying." });
      }
      return res.json({ order: publicOrder(current) });
    }
    res.json({ order: publicOrder(paidOrder) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders/:orderNumber", async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber })
      .select("_id orderNumber items address subtotal shipping total currency paymentStatus fulfillmentStatus carrier trackingNumber trackingUrl shippingUpdates createdAt updatedAt +accessTokenHash")
      .lean();
    if (!order || !hasOrderAccess(req, order)) return res.status(404).json({ error: "Order not found." });
    res.json({ order: publicOrder(order) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/orders", adminLimit, requireAdmin, async (req, res, next) => {
  try {
    const orders = await Order.find()
      .select("_id orderNumber items address subtotal shipping total currency paymentStatus fulfillmentStatus carrier trackingNumber trackingUrl shippingUpdates createdAt updatedAt user")
      .sort({ createdAt: -1 }).limit(200).populate("user", "fullName email").lean();
    res.json({ orders: orders.map(order => ({ ...publicOrder(order), customer: order.user })) });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/admin/orders/:orderNumber", adminLimit, requireAdmin, async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber });
    if (!order) return res.status(404).json({ error: "Order not found." });
    await Review.deleteMany({ order: order._id });
    await order.deleteOne();
    res.sendStatus(204);
  } catch (error) {
    next(error);
  }
});

app.patch("/api/admin/orders/:orderNumber/fulfillment", adminLimit, requireAdmin, async (req, res, next) => {
  try {
    const { status, message = "" } = req.body || {};
    const { carrier, trackingNumber, trackingUrl } = req.body || {};
    const allowed = ["processing", "shipped", "out_for_delivery", "delivered", "cancelled"];
    if (!allowed.includes(status) ||
        (carrier !== undefined && typeof carrier !== "string") ||
        (trackingNumber !== undefined && typeof trackingNumber !== "string") ||
        (trackingUrl !== undefined && typeof trackingUrl !== "string") ||
        typeof message !== "string" || message.length > 300 ||
        (trackingUrl && !/^https:\/\//i.test(trackingUrl))) {
      return res.status(400).json({ error: "Invalid fulfillment update. Tracking links must use HTTPS." });
    }
    const order = await Order.findOne({ orderNumber: req.params.orderNumber });
    if (!order) return res.status(404).json({ error: "Order not found." });
    if (order.paymentStatus !== "paid") return res.status(409).json({ error: "Only paid orders can be fulfilled." });
    if (order.fulfillmentStatus === "delivered" || order.fulfillmentStatus === "cancelled") {
      return res.status(409).json({ error: "Delivered or cancelled orders cannot be changed." });
    }
    const nextCarrier = carrier === undefined ? order.carrier : carrier.trim();
    const nextTrackingNumber = trackingNumber === undefined ? order.trackingNumber : trackingNumber.trim();
    const nextTrackingUrl = trackingUrl === undefined ? order.trackingUrl : trackingUrl.trim();
    if (status === "shipped" && (!nextCarrier || !nextTrackingNumber)) {
      return res.status(400).json({ error: "Carrier and tracking number are required when shipping." });
    }
    order.fulfillmentStatus = status;
    order.carrier = nextCarrier;
    order.trackingNumber = nextTrackingNumber;
    order.trackingUrl = nextTrackingUrl;
    order.shippingUpdates.push({
      status,
      message: message.trim() || ({
        processing: "Order is being prepared.",
        shipped: `Order shipped${nextCarrier ? ` with ${nextCarrier}` : ""}.`,
        out_for_delivery: "Order is out for delivery.",
        delivered: "Order delivered.",
        cancelled: "Order cancelled."
      })[status]
    });
    await order.save();
    res.json({ order: publicOrder(order) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/reviews", adminLimit, requireAdmin, async (req, res, next) => {
  try {
    const reviews = await Review.find({ status: "pending" }).select("_id productId rating title body createdAt user order").sort({ createdAt: 1 })
      .populate("user", "fullName email").populate("order", "orderNumber").lean();
    res.json({ reviews: reviews.map(review => ({
      id: review._id, productId: review.productId, rating: review.rating, title: review.title,
      body: review.body, createdAt: review.createdAt, customer: review.user, orderNumber: review.order?.orderNumber
    })) });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/admin/reviews/:reviewId", adminLimit, requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!["approved", "rejected"].includes(status)) return res.status(400).json({ error: "Review status must be approved or rejected." });
    const review = await Review.findOneAndUpdate(
      { _id: req.params.reviewId, status: "pending" },
      { $set: { status, moderatedAt: new Date(), moderatedBy: req.adminId } },
      { returnDocument: "after" }
    );
    if (!review) return res.status(404).json({ error: "Pending review not found." });
    const [aggregate] = await Review.aggregate([
      { $match: { product: review.product, status: "approved" } },
      { $group: { _id: "$product", averageRating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } }
    ]);
    await Product.updateOne({ _id: review.product }, {
      $set: { averageRating: aggregate?.averageRating || 0, reviewCount: aggregate?.reviewCount || 0 }
    });
    res.json({ review: { id: review.id, status: review.status } });
  } catch (error) {
    next(error);
  }
});

app.use(express.static(path.join(__dirname, "dist")));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "API endpoint not found." });
  res.sendFile(path.join(__dirname, "dist", "index.html"), error => error && next(error));
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status) return res.status(error.status).json({ error: error.message });
  if (error.name === "ValidationError") return res.status(400).json({ error: "Submitted data is invalid." });
  if (error.name === "CastError") return res.status(400).json({ error: "Invalid identifier." });
  console.error("Request failed:", error.message);
  res.status(500).json({ error: "An unexpected server error occurred." });
});

export async function connectDatabase() {
  requireConfiguration();
  if (mongoose.connection.readyState === 1) return;
  if (!databaseConnection) {
    databaseConnection = mongoose.connect(process.env.MONGO_URI)
      .then(seedProducts)
      .catch(error => {
        databaseConnection = undefined;
        throw error;
      });
  }
  await databaseConnection;
}

export async function startServer() {
  await connectDatabase();
  const port = Number(process.env.PORT || 3001);
  return app.listen(port, () => console.log(`CareNSafe server listening on port ${port}`));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer().catch(error => {
    console.error(`CareNSafe startup failed: ${error.message}`);
    process.exitCode = 1;
  });
}

export default app;
