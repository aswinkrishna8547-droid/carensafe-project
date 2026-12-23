import mongoose from "mongoose";
import { PRODUCTS } from "../src/catalog.js";

const { Schema } = mongoose;

const addressSchema = new Schema({
  fullName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true, default: "" },
  house: { type: String, required: true, trim: true },
  street: { type: String, trim: true, default: "" },
  city: { type: String, required: true, trim: true },
  district: { type: String, trim: true, default: "" },
  state: { type: String, required: true, trim: true },
  pin: { type: String, required: true, trim: true },
  landmark: { type: String, trim: true, default: "" }
}, { _id: false });

const userSchema = new Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, trim: true, default: "" },
  passwordHash: { type: String, required: true, select: false }
}, { timestamps: true });

const productSchema = new Schema({
  catalogId: { type: String, required: true, unique: true, index: true },
  sku: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  length: { type: String, required: true },
  size: { type: String, required: true },
  type: { type: String, required: true, enum: ["SINGLE PACK", "VALUE PACK", "FAMILY PACK"] },
  padCount: { type: Number, required: true },
  price: { type: Number, required: true, min: 1 },
  flow: { type: String, required: true },
  image: { type: String, required: true },
  features: { type: [String], default: [] },
  active: { type: Boolean, default: true },
  averageRating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 }
}, { timestamps: true });
productSchema.index({ active: 1, type: 1, price: 1 });

const orderItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  productId: { type: String, required: true },
  sku: { type: String, required: true },
  name: { type: String, required: true },
  image: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true },
  distribution: {
    L: { type: Number, default: 0 },
    XL: { type: Number, default: 0 },
    XXL: { type: Number, default: 0 }
  }
}, { _id: false });

const shippingUpdateSchema = new Schema({
  status: { type: String, required: true },
  message: { type: String, required: true, maxlength: 300 },
  at: { type: Date, default: Date.now }
}, { _id: false });

const orderSchema = new Schema({
  orderNumber: { type: String, required: true, unique: true, index: true },
  idempotencyKeyHash: { type: String, select: false },
  idempotencyRequestHash: { type: String, select: false },
  user: { type: Schema.Types.ObjectId, ref: "User", index: true },
  accessTokenHash: { type: String, select: false },
  items: { type: [orderItemSchema], required: true },
  address: { type: addressSchema, required: true },
  subtotal: { type: Number, required: true },
  shipping: { type: Number, required: true },
  total: { type: Number, required: true },
  currency: { type: String, default: "INR" },
  paymentStatus: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
  fulfillmentStatus: { type: String, enum: ["payment_pending", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"], default: "payment_pending", index: true },
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  carrier: { type: String, trim: true, default: "" },
  trackingNumber: { type: String, trim: true, default: "" },
  trackingUrl: { type: String, trim: true, default: "" },
  shippingUpdates: { type: [shippingUpdateSchema], default: [] }
}, { timestamps: true });
orderSchema.index({ razorpayOrderId: 1, paymentStatus: 1 });
orderSchema.index({ idempotencyKeyHash: 1 }, { unique: true, sparse: true });
orderSchema.index({ createdAt: -1 });

const reviewSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  productId: { type: String, required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  order: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, trim: true, maxlength: 120, default: "" },
  body: { type: String, required: true, trim: true, minlength: 5, maxlength: 2000 },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  moderatedAt: { type: Date },
  moderatedBy: { type: String }
}, { timestamps: true });

reviewSchema.index({ product: 1, user: 1, order: 1 }, { unique: true });
reviewSchema.index({ product: 1, status: 1, createdAt: -1 });
reviewSchema.index({ status: 1, createdAt: 1 });

export const User = mongoose.models.User || mongoose.model("User", userSchema);
export const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
export const Review = mongoose.models.Review || mongoose.model("Review", reviewSchema);

export async function seedProducts() {
  for (const product of PRODUCTS) {
    const { id, ...fields } = product;
    const { sku, ...insertFields } = fields;
    await Product.updateOne({ catalogId: id }, { $set: { sku }, $setOnInsert: { catalogId: id, ...insertFields } }, { upsert: true });
  }
}
