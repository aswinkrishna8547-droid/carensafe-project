import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Razorpay from "razorpay";
import { makeOrderNumber, publicOrder, razorpayOrderSignature, safeHexEqual, validFamilyDistribution, validateAddress, webhookSignature } from "./server/domain.js";
import { Order, Product, Review, User, seedProducts } from "./server/models.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === "production";
const sessionCookie = "cns_session";
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: "draft-8", legacyHeaders: false });
const paymentLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false });
let databaseConnection;

function requireConfiguration() {
  const missing = ["MONGO_URI", "JWT_SECRET"].filter(key => !process.env[key]);
  if (isProduction) {
    missing.push(...["APP_ORIGIN", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET", "ADMIN_API_KEY"]
      .filter(key => !process.env[key]));
  }
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  if (process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be at least 32 characters.");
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
  res.set("Access-Control-Allow-Headers", "Content-Type,X-Admin-Key,X-Order-Access-Token");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(cookieParser());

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
      await Order.updateOne(
        { razorpayOrderId: payment.order_id, paymentStatus: "pending" },
        { $set: { paymentStatus: "failed" } }
      );
    }
    res.json({ received: true });
  } catch (error) {
    next(error);
  }
});

app.use(express.json({ limit: "64kb" }));

function signInCookie(res, userId) {
  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: "7d", issuer: "carensafe" });
  res.cookie(sessionCookie, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
  });
}

async function requireUser(req, res, next) {
  try {
    const token = req.cookies[sessionCookie];
    if (!token) return res.status(401).json({ error: "Sign in to continue." });
    const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: "carensafe" });
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ error: "Your session has expired. Sign in again." });
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: "Your session has expired. Sign in again." });
    }
    next(error);
  }
}

async function optionalUser(req, res, next) {
  const token = req.cookies[sessionCookie];
  if (!token) return next();
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: "carensafe" });
    req.user = await User.findById(payload.sub) || undefined;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) return next();
    next(error);
  }
}

function hasOrderAccess(req, order) {
  if (req.user && order.user && String(order.user) === String(req.user._id)) return true;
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

function getRazorpay() {
  const { RAZORPAY_KEY_ID: key_id, RAZORPAY_KEY_SECRET: key_secret } = process.env;
  if (!key_id || !key_secret) throw Object.assign(new Error("Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."), { status: 503 });
  return new Razorpay({ key_id, key_secret });
}

let paymentGatewayFactory = getRazorpay;
export function setPaymentGatewayFactory(factory) {
  paymentGatewayFactory = factory;
}

app.get("/api/health", (req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" }));

app.post("/api/auth/signup", authLimit, async (req, res, next) => {
  try {
    const { fullName, email, phone, password } = req.body || {};
    if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.length > 120 ||
        typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== "string" || password.length < 12 || password.length > 128 ||
        typeof phone !== "string" || phone.trim().length < 7 || phone.length > 24) {
      return res.status(400).json({ error: "Provide a name, valid email, phone number, and password of at least 12 characters." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ error: "An account with that email already exists." });
    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      passwordHash: await bcrypt.hash(password, 12)
    });
    signInCookie(res, user.id);
    res.status(201).json({ user: { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "An account with that email already exists." });
    next(error);
  }
});

app.post("/api/auth/login", authLimit, async (req, res, next) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }
    signInCookie(res, user.id);
    res.json({ user: { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone } });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/logout", (req, res) => {
  res.clearCookie(sessionCookie, { httpOnly: true, secure: isProduction, sameSite: "strict", path: "/" });
  res.sendStatus(204);
});

app.get("/api/auth/me", requireUser, (req, res) => {
  const { id, fullName, email, phone, addresses } = req.user;
  res.json({ user: { id, fullName, email, phone, addresses } });
});

app.get("/api/account/addresses", requireUser, (req, res) => res.json({ addresses: req.user.addresses }));
app.post("/api/account/addresses", requireUser, async (req, res, next) => {
  try {
    if (!validateAddress(req.body)) return res.status(400).json({ error: "Complete the required delivery address fields." });
    req.user.addresses.push(req.body);
    await req.user.save();
    res.status(201).json({ addresses: req.user.addresses });
  } catch (error) {
    next(error);
  }
});

app.get("/api/products", async (req, res, next) => {
  try {
    const products = await Product.find({ active: true }).sort({ type: 1, price: 1 }).lean();
    res.json({ products: products.map(({ _id, catalogId, ...product }) => ({ id: catalogId, ...product, _id })) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/products/:productId/reviews", async (req, res, next) => {
  try {
    const product = await Product.findOne({ catalogId: req.params.productId, active: true }).select("_id");
    if (!product) return res.status(404).json({ error: "Product not found." });
    const reviews = await Review.find({ product: product._id, status: "approved" })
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

app.post("/api/products/:productId/reviews", requireUser, async (req, res, next) => {
  try {
    const { rating, title = "", body, orderNumber } = req.body || {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 ||
        typeof body !== "string" || body.trim().length < 5 || body.length > 2000 ||
        typeof orderNumber !== "string") {
      return res.status(400).json({ error: "Provide a 1–5 star rating, review text, and delivered order number." });
    }
    const [product, order] = await Promise.all([
      Product.findOne({ catalogId: req.params.productId, active: true }),
      Order.findOne({ orderNumber, user: req.user._id, paymentStatus: "paid", fulfillmentStatus: "delivered" })
    ]);
    if (!product) return res.status(404).json({ error: "Product not found." });
    if (!order || !order.items.some(item => item.productId === product.catalogId)) {
      return res.status(403).json({ error: "A delivered, paid order containing this product is required to review it." });
    }
    const review = await Review.create({
      product: product._id, productId: product.catalogId, user: req.user._id, order: order._id,
      rating, title: typeof title === "string" ? title.trim() : "", body: body.trim()
    });
    res.status(201).json({ review: { id: review.id, rating: review.rating, status: review.status } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "You have already reviewed this product for that order." });
    next(error);
  }
});

app.post("/api/cart/family/validate", (req, res) => {
  const valid = validFamilyDistribution(req.body?.distribution);
  res.status(valid ? 200 : 400).json({ valid, message: valid ? "Valid distribution" : "Invalid Custom Value Pack distribution" });
});

app.post("/api/payments/orders", optionalUser, paymentLimit, async (req, res, next) => {
  try {
    const { items, address } = req.body || {};
    if (!validateAddress(address) || !Array.isArray(items) || items.length < 1 || items.length > 30) {
      return res.status(400).json({ error: "A delivery address and at least one cart item are required." });
    }
    const combined = new Map();
    for (const item of items) {
      if (typeof item.productId !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
        return res.status(400).json({ error: "Cart item is invalid." });
      }
      const existing = combined.get(item.productId);
      if (existing) return res.status(400).json({ error: "Remove duplicate product lines before checkout." });
      combined.set(item.productId, item);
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
        product: product._id, productId: product.catalogId, name: product.name, image: product.image,
        quantity: cartItem.quantity, unitPrice: product.price, distribution
      };
    });
    const subtotal = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const shipping = subtotal > 390 ? 0 : 25;
    const total = subtotal + shipping;
    const orderNumber = makeOrderNumber();
    const accessToken = crypto.randomBytes(32).toString("hex");
    const order = await Order.create({
      orderNumber, user: req.user?._id, accessTokenHash: crypto.createHash("sha256").update(accessToken).digest("hex"),
      items: orderItems, address,
      subtotal, shipping, total, fulfillmentStatus: "payment_pending"
    });

    try {
      const gatewayOrder = await paymentGatewayFactory().orders.create({
        amount: total * 100,
        currency: "INR",
        receipt: orderNumber,
        notes: { orderNumber, ...(req.user ? { customerId: req.user.id } : {}) }
      });
      order.razorpayOrderId = gatewayOrder.id;
      await order.save();
      res.status(201).json({
        order: publicOrder(order),
        accessToken,
        payment: {
          keyId: process.env.RAZORPAY_KEY_ID,
          orderId: gatewayOrder.id,
          amount: gatewayOrder.amount,
          currency: gatewayOrder.currency,
          name: "CareNSafe",
          description: `Order ${orderNumber}`,
          prefill: {
            name: address.fullName,
            contact: address.phone,
            ...(address.email ? { email: address.email } : {})
          },
          theme: { color: "#4b0ab4" }
        }
      });
    } catch (error) {
      order.paymentStatus = "failed";
      await order.save();
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

app.post("/api/payments/verify", optionalUser, paymentLimit, async (req, res, next) => {
  try {
    const { orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (![orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature].every(value => typeof value === "string")) {
      return res.status(400).json({ error: "Missing payment verification details." });
    }
    const order = await Order.findOne({ orderNumber }).select("+accessTokenHash");
    if (!order || !hasOrderAccess(req, order) || order.razorpayOrderId !== razorpay_order_id) {
      return res.status(404).json({ error: "Order not found." });
    }
    if (order.paymentStatus === "paid" && order.razorpayPaymentId === razorpay_payment_id) {
      return res.json({ order: publicOrder(order) });
    }
    const expected = razorpayOrderSignature(razorpay_order_id, razorpay_payment_id, process.env.RAZORPAY_KEY_SECRET || "");
    if (!safeHexEqual(razorpay_signature, expected)) return res.status(400).json({ error: "Payment signature is invalid." });

    const payment = await paymentGatewayFactory().payments.fetch(razorpay_payment_id);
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
      return res.json({ order: publicOrder(current) });
    }
    res.json({ order: publicOrder(paidOrder) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders", requireUser, async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ orders: orders.map(publicOrder) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders/:orderNumber", optionalUser, async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber }).select("+accessTokenHash");
    if (!order || !hasOrderAccess(req, order)) return res.status(404).json({ error: "Order not found." });
    res.json({ order: publicOrder(order) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/orders", requireAdmin, async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(200).populate("user", "fullName email").lean();
    res.json({ orders: orders.map(order => ({ ...publicOrder(order), customer: order.user })) });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/admin/orders/:orderNumber", requireAdmin, async (req, res, next) => {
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

app.patch("/api/admin/orders/:orderNumber/fulfillment", requireAdmin, async (req, res, next) => {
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

app.get("/api/admin/reviews", requireAdmin, async (req, res, next) => {
  try {
    const reviews = await Review.find({ status: "pending" }).sort({ createdAt: 1 })
      .populate("user", "fullName email").populate("order", "orderNumber").lean();
    res.json({ reviews: reviews.map(review => ({
      id: review._id, productId: review.productId, rating: review.rating, title: review.title,
      body: review.body, createdAt: review.createdAt, customer: review.user, orderNumber: review.order?.orderNumber
    })) });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/admin/reviews/:reviewId", requireAdmin, async (req, res, next) => {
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
