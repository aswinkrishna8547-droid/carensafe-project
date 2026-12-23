import mongoose from "mongoose";
import { Product, Review, seedProducts } from "./models.js";

let databaseConnection;

async function connectCatalogDatabase() {
  if (!process.env.MONGO_URI) throw new Error("Missing required environment variable: MONGO_URI");
  if (!databaseConnection) {
    const connection = mongoose.connection.readyState === 1
      ? Promise.resolve()
      : mongoose.connect(process.env.MONGO_URI);
    databaseConnection = connection
      .then(seedProducts)
      .catch(error => {
        databaseConnection = undefined;
        throw error;
      });
  }
  await databaseConnection;
}

function applyCors(req, res) {
  const allowedOrigins = [
    ...(process.env.APP_ORIGIN || "http://localhost:5173,http://localhost:4173,http://localhost:3001")
      .split(",").map(value => value.trim()).filter(Boolean),
    "https://essencewyd.com",
    "https://www.essencewyd.com"
  ];
  const origin = req.headers.origin;
  if (origin && !allowedOrigins.includes(origin)) {
    res.status(403).json({ error: "Origin is not allowed." });
    return false;
  }
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  return true;
}

export async function handlePublicRead(req, res, routePath) {
  const normalizedPath = String(routePath || "").replace(/^\/+/, "");
  const reviewMatch = normalizedPath.match(/^products\/([^/]+)\/reviews$/);
  const isHomeReviews = normalizedPath === "reviews/home";
  if (normalizedPath !== "products" && !reviewMatch && !isHomeReviews) return false;
  if (!applyCors(req, res)) return true;
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return true;
  }
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET,OPTIONS");
    res.status(405).json({ error: "Method not allowed." });
    return true;
  }

  try {
    await connectCatalogDatabase();
    if (normalizedPath === "products") {
      const products = await Product.find({ active: true })
        .select("catalogId sku name length size type padCount price flow image features averageRating reviewCount")
        .sort({ type: 1, price: 1 }).lean();
      res.json({ products: products.map(({ _id, catalogId, ...product }) => ({ id: catalogId, ...product, _id })) });
      return true;
    }

    if (isHomeReviews) {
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
      return true;
    }

    const productId = decodeURIComponent(reviewMatch[1]);
    const product = await Product.findOne({ catalogId: productId, active: true }).select("_id").lean();
    if (!product) {
      res.status(404).json({ error: "Product not found." });
      return true;
    }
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
    console.error("Public read API failed:", error.message);
    res.status(503).json({ error: "Catalog service is temporarily unavailable." });
  }
  return true;
}
