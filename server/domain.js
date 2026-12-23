import crypto from "node:crypto";

export function validFamilyDistribution(distribution) {
  if (!distribution || typeof distribution !== "object" || Array.isArray(distribution)) return false;
  if (Object.keys(distribution).some(size => !["L", "XL", "XXL"].includes(size))) return false;
  const values = ["L", "XL", "XXL"].map(size => distribution[size] ?? 0);
  return values.every(value => Number.isInteger(value) && value >= 0) &&
    values.reduce((sum, value) => sum + value, 0) === 40 &&
    values.filter(value => value >= 10).length >= 2 &&
    values.every(value => value === 0 || (value >= 10 && value % 10 === 0));
}

export function safeHexEqual(actual, expected) {
  if (typeof actual !== "string" || typeof expected !== "string" ||
      !/^[a-f\d]+$/i.test(actual) || !/^[a-f\d]+$/i.test(expected)) return false;
  const actualBytes = Buffer.from(actual, "hex");
  const expectedBytes = Buffer.from(expected, "hex");
  return actualBytes.length === expectedBytes.length &&
    crypto.timingSafeEqual(actualBytes, expectedBytes);
}

export function razorpayOrderSignature(orderId, paymentId, secret) {
  return crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
}

export function webhookSignature(rawBody, secret) {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function makeOrderNumber() {
  return `CNS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export function validateAddress(address) {
  const required = ["fullName", "phone", "house", "street", "city", "state", "pin"];
  const email = address?.email;
  return address && typeof address === "object" &&
    required.every(key => typeof address[key] === "string" && address[key].trim().length > 0) &&
    address.phone.trim().length <= 24 && /^\d{6}$/.test(address.pin.trim()) &&
    (email === undefined || email === "" || (
      typeof email === "string" && email.trim().length <= 254 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ));
}

export function publicOrder(order) {
  return {
    id: order._id,
    orderNumber: order.orderNumber,
    items: order.items.map(item => ({
      productId: item.productId,
      sku: item.sku,
      name: item.name,
      image: item.image,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      distribution: item.distribution
    })),
    address: order.address,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    currency: order.currency,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    carrier: order.carrier,
    trackingNumber: order.trackingNumber,
    trackingUrl: order.trackingUrl,
    shippingUpdates: order.shippingUpdates,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt
  };
}
