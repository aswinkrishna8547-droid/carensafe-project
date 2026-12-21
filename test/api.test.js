import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import app, { setPaymentGatewayFactory } from "../server.js";
import vercelApi from "../api/index.js";
import { Order } from "../server/models.js";
import { razorpayOrderSignature, webhookSignature } from "../server/domain.js";
import vercelConfig from "../vercel.json" with { type: "json" };

process.env.JWT_SECRET = "test-only-jwt-secret-that-is-longer-than-thirty-two-characters";
process.env.RAZORPAY_KEY_ID = "rzp_test_fixture";
process.env.RAZORPAY_KEY_SECRET = "test-only-payment-secret";
process.env.RAZORPAY_WEBHOOK_SECRET = "test-only-webhook-secret";
process.env.ADMIN_API_KEY = "test-only-admin-key";

let mongo;
let gatewayOrder;
let gatewayPayment;
const client = request.agent(app);

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const { seedProducts } = await import("../server/models.js");
  await seedProducts();
  setPaymentGatewayFactory(() => ({
    orders: {
      create: async options => {
        gatewayOrder = { id: "order_test_carensafe", amount: options.amount, currency: options.currency };
        return gatewayOrder;
      }
    },
    payments: {
      fetch: async id => ({ id, ...gatewayPayment })
    }
  }));
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

test("authenticated checkout, verified payment, fulfillment, and verified-review moderation work end to end", async () => {
  const signup = await client.post("/api/auth/signup").send({
    fullName: "Test Customer",
    email: "customer@example.test",
    phone: "1234567890",
    password: "a-strong-test-password"
  }).expect(201);
  assert.equal(signup.body.user.email, "customer@example.test");

  const productsResponse = await client.get("/api/products").expect(200);
  assert.equal(productsResponse.body.products.length, 7);
  const product = productsResponse.body.products.find(item => item.id === "value-l");
  assert.equal(product.price, 699);

  const address = {
    fullName: "Test Customer", phone: "1234567890", house: "12 Example Road",
    email: "Customer@Example.Test", street: "Example Road", city: "Pune", state: "Maharashtra", pin: "411001"
  };
  await client.post("/api/account/addresses").send(address).expect(201);
  const invalidFamily = await client.post("/api/cart/family/validate")
    .send({ distribution: { L: 40, XL: 0, XXL: 0 } }).expect(400);
  assert.equal(invalidFamily.body.valid, false);

  const started = await client.post("/api/payments/orders").send({
    address,
    items: [{ productId: "value-l", quantity: 1 }]
  }).expect(201);
  assert.equal(started.body.order.total, 699);
  assert.equal(started.body.payment.amount, 69900);
  assert.equal(started.body.payment.keyId, "rzp_test_fixture");
  assert.equal(started.body.payment.prefill.email, "Customer@Example.Test");
  const { orderNumber } = started.body.order;
  assert.equal((await Order.findOne({ orderNumber })).address.email, "customer@example.test");

  await client.post("/api/products/value-l/reviews").send({
    rating: 5, body: "Comfortable for everyday use.", orderNumber
  }).expect(403);

  gatewayPayment = {
    order_id: gatewayOrder.id,
    amount: gatewayOrder.amount,
    currency: gatewayOrder.currency,
    status: "captured"
  };
  const paymentId = "pay_test_carensafe";
  const signature = razorpayOrderSignature(gatewayOrder.id, paymentId, process.env.RAZORPAY_KEY_SECRET);
  await client.post("/api/payments/verify").send({
    orderNumber,
    razorpay_order_id: gatewayOrder.id,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature
  }).expect(200);

  const admin = request.agent(app);
  const headers = { "X-Admin-Key": process.env.ADMIN_API_KEY };
  await admin.patch(`/api/admin/orders/${orderNumber}/fulfillment`).set(headers).send({
    status: "shipped", carrier: "Test Carrier", trackingNumber: "TRACK-123",
    trackingUrl: "https://carrier.example.test/track/TRACK-123"
  }).expect(200);
  await admin.patch(`/api/admin/orders/${orderNumber}/fulfillment`).set(headers).send({
    status: "delivered"
  }).expect(200);

  await client.post("/api/products/value-l/reviews").send({
    rating: 5, title: "Comfortable", body: "Comfortable for everyday use.", orderNumber
  }).expect(201);
  const pending = await admin.get("/api/admin/reviews").set(headers).expect(200);
  assert.equal(pending.body.reviews.length, 1);
  await admin.patch(`/api/admin/reviews/${pending.body.reviews[0].id}`).set(headers)
    .send({ status: "approved" }).expect(200);

  const approved = await client.get("/api/products/value-l/reviews").expect(200);
  assert.equal(approved.body.reviews.length, 1);
  assert.equal(approved.body.reviews[0].verifiedPurchase, true);
  const updatedProducts = await client.get("/api/products").expect(200);
  assert.equal(updatedProducts.body.products.find(item => item.id === "value-l").averageRating, 5);

  const orderResponse = await client.get(`/api/orders/${orderNumber}`).expect(200);
  assert.equal(orderResponse.body.order.fulfillmentStatus, "delivered");
  assert.equal(orderResponse.body.order.trackingNumber, "TRACK-123");
  assert.equal("razorpayPaymentId" in orderResponse.body.order, false);
  await client.post("/api/auth/logout").expect(204);
  await client.get("/api/orders").expect(401);
});

test("guest checkout works without an account and protects order tracking with its access token", async () => {
  const guest = request.agent(app);
  const address = {
    fullName: "Guest Customer", phone: "1234567890", house: "14 Sample Street",
    street: "Sample Street", city: "Pune", state: "Maharashtra", pin: "411001"
  };
  const started = await guest.post("/api/payments/orders").send({
    address,
    items: [{ productId: "value-xl", quantity: 1 }]
  }).expect(201);
  const { orderNumber } = started.body.order;
  const { accessToken } = started.body;

  assert.match(accessToken, /^[a-f\d]{64}$/i);
  assert.equal("accessTokenHash" in started.body.order, false);
  const savedOrder = await Order.findOne({ orderNumber }).select("+accessTokenHash");
  assert.equal(savedOrder.user == null, true);
  assert.notEqual(savedOrder.accessTokenHash, accessToken);

  await guest.get(`/api/orders/${orderNumber}`).expect(404);
  await guest.get(`/api/orders/${orderNumber}`).set("X-Order-Access-Token", "0".repeat(64)).expect(404);

  gatewayPayment = {
    order_id: gatewayOrder.id,
    amount: gatewayOrder.amount,
    currency: gatewayOrder.currency,
    status: "captured"
  };
  const paymentId = "pay_test_guest_carensafe";
  const signature = razorpayOrderSignature(gatewayOrder.id, paymentId, process.env.RAZORPAY_KEY_SECRET);
  const verified = await guest.post("/api/payments/verify")
    .set("X-Order-Access-Token", accessToken)
    .send({ orderNumber, razorpay_order_id: gatewayOrder.id, razorpay_payment_id: paymentId, razorpay_signature: signature })
    .expect(200);
  assert.equal(verified.body.order.paymentStatus, "paid");

  const tracked = await guest.get(`/api/orders/${orderNumber}`)
    .set("X-Order-Access-Token", accessToken).expect(200);
  assert.equal(tracked.body.order.address.fullName, "Guest Customer");

  const adminOrders = await request(app).get("/api/admin/orders")
    .set("X-Admin-Key", process.env.ADMIN_API_KEY).expect(200);
  const guestOrder = adminOrders.body.orders.find(order => order.orderNumber === orderNumber);
  assert.equal(guestOrder.customer, undefined);
  assert.equal(guestOrder.address.fullName, "Guest Customer");
});

test("admin deletion permanently removes an order and requires the admin key", async () => {
  const created = await request(app).post("/api/payments/orders").send({
    address: {
      fullName: "Delete Test", phone: "1234567890", house: "1 Test Street", street: "Test Street",
      city: "Pune", state: "Maharashtra", pin: "411001"
    },
    items: [{ productId: "value-l", quantity: 1 }]
  }).expect(201);
  const { orderNumber } = created.body.order;

  await request(app).delete(`/api/admin/orders/${orderNumber}`).expect(401);
  await request(app).delete(`/api/admin/orders/${orderNumber}`)
    .set("X-Admin-Key", process.env.ADMIN_API_KEY).expect(204);
  assert.equal(await Order.exists({ orderNumber }), null);
});

test("payment webhook signatures are accepted only for the configured secret", async () => {
  const order = await Order.findOne({ paymentStatus: "paid" });
  const payload = Buffer.from(JSON.stringify({
    event: "payment.captured",
    payload: { payment: { entity: { order_id: order.razorpayOrderId, id: order.razorpayPaymentId } } }
  }));
  const signature = webhookSignature(payload, process.env.RAZORPAY_WEBHOOK_SECRET);
  await request(app).post("/api/payments/webhook").set("Content-Type", "application/json")
    .set("X-Razorpay-Signature", signature).send(payload.toString("utf8")).expect(200);
  await request(app).post("/api/payments/webhook").set("Content-Type", "application/json")
    .set("X-Razorpay-Signature", "00").send(payload.toString("utf8")).expect(400);
});

test("CORS allows the essencewyd.com storefront origin", async () => {
  const apex = await request(app).options("/api/products")
    .set("Origin", "https://essencewyd.com").expect(204);
  assert.equal(apex.headers["access-control-allow-origin"], "https://essencewyd.com");

  const www = await request(app).options("/api/products")
    .set("Origin", "https://www.essencewyd.com").expect(204);
  assert.equal(www.headers["access-control-allow-origin"], "https://www.essencewyd.com");

  await request(app).options("/api/products")
    .set("Origin", "https://untrusted.example").expect(403);
});

test("one Vercel function routes nested API endpoints to Express", async () => {
  const apiRoutes = (await import("node:fs/promises")).readdir(new URL("../api", import.meta.url), { recursive: true });
  const routeFiles = (await apiRoutes).filter(file => file.endsWith(".js"));
  assert.deepEqual(routeFiles, ["index.js"]);
  assert.deepEqual(vercelConfig.rewrites, [
    {
      source: "/api/:path(.*)",
      destination: "/api/index?path=:path"
    },
    {
      source: "/(.*)",
      destination: "/index.html"
    }
  ]);

  const login = await request(vercelApi).post("/api/index?path=auth%2Flogin").send({}).expect(401);
  assert.match(login.headers["content-type"], /application\/json/);
  assert.equal(login.body.error, "Email or password is incorrect.");

  const session = await request(vercelApi).get("/api/index?path=auth%2Fme").expect(401);
  assert.match(session.headers["content-type"], /application\/json/);
  assert.equal(session.body.error, "Sign in to continue.");

  const signup = await request(vercelApi).post("/api/index?path=auth%2Fsignup").send({}).expect(400);
  assert.match(signup.headers["content-type"], /application\/json/);
});
