import test from "node:test";
import assert from "node:assert/strict";
import {
  makeOrderNumber,
  publicOrder,
  razorpayOrderSignature,
  safeHexEqual,
  validateAddress,
  validFamilyDistribution,
  webhookSignature
} from "../server/domain.js";
import { PRODUCTS } from "../src/catalog.js";

test("Custom Value Pack distributions require exactly 40 pads in valid increments", () => {
  assert.equal(validFamilyDistribution({ L: 20, XL: 10, XXL: 10 }), true);
  assert.equal(validFamilyDistribution({ L: 20, XL: 20, XXL: 0 }), true);
  assert.equal(validFamilyDistribution({ L: 10, XL: 10, XXL: 20 }), true);
  assert.equal(validFamilyDistribution({ L: 40, XL: 0, XXL: 0 }), false);
  assert.equal(validFamilyDistribution({ L: 25, XL: 15, XXL: 0 }), false);
  assert.equal(validFamilyDistribution({ L: "20", XL: 10, XXL: 10 }), false);
  assert.equal(validFamilyDistribution({ L: 20, XL: 10, XXL: 10, EXTRA: 1 }), false);
  assert.equal(validFamilyDistribution(null), false);
});

test("catalog copy avoids unverified cotton-composition claims", () => {
  for (const product of PRODUCTS) {
    const copy = [product.name, product.description, product.tagline, ...product.features].join(" ");
    assert.doesNotMatch(copy, /\bcotton\b/i);
  }
});

test("payment and webhook signatures are deterministic and compared safely", () => {
  const paymentSignature = razorpayOrderSignature("order_1", "pay_1", "secret");
  assert.equal(safeHexEqual(paymentSignature, razorpayOrderSignature("order_1", "pay_1", "secret")), true);
  assert.equal(safeHexEqual(paymentSignature, razorpayOrderSignature("order_2", "pay_1", "secret")), false);
  assert.equal(safeHexEqual("xyz", paymentSignature), false);
  assert.equal(webhookSignature(Buffer.from("event"), "secret").length, 64);
});

test("addresses require shipping essentials and order numbers are unique-looking", () => {
  const address = { fullName: "Example Customer", phone: "1234567890", house: "12 Example Road", street: "Example Road", city: "Pune", state: "MH", pin: "411001" };
  assert.equal(validateAddress(address), true);
  assert.equal(validateAddress({ ...address, email: "" }), true);
  assert.equal(validateAddress({ ...address, email: "customer@example.test" }), true);
  assert.equal(validateAddress({ ...address, email: "invalid-email" }), false);
  assert.equal(validateAddress({ ...address, street: "" }), false);
  assert.equal(validateAddress({ ...address, pin: "41100" }), false);
  assert.equal(validateAddress({ ...address, pin: "" }), false);
  assert.notEqual(makeOrderNumber(), makeOrderNumber());
});

test("public order serialization excludes payment credentials and user document", () => {
  const result = publicOrder({
    _id: "id", orderNumber: "CNS-1", user: "private-user", razorpayPaymentId: "pay_secret_id",
    items: [], address: {}, subtotal: 1, shipping: 0, total: 1, currency: "INR",
    paymentStatus: "pending", fulfillmentStatus: "payment_pending", carrier: "", trackingNumber: "",
    trackingUrl: "", shippingUpdates: [], createdAt: new Date(0), updatedAt: new Date(0)
  });
  assert.equal(result.orderNumber, "CNS-1");
  assert.equal("user" in result, false);
  assert.equal("razorpayPaymentId" in result, false);
});
