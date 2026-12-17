import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const app = express();
app.use(express.json());

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function validFamilyDistribution(distribution) {
  if (!distribution || typeof distribution !== "object") return false;
  const values = ["L", "XL", "XXL"].map(size => Number(distribution[size] ?? 0));
  return values.reduce((sum, value) => sum + value, 0) === 40 &&
    values.filter(value => value >= 10).length >= 2 &&
    values.every(value => value === 0 || (value >= 10 && value % 10 === 0));
}

app.post("/api/cart/family/validate", (req, res) => {
  const valid = validFamilyDistribution(req.body.distribution);
  res.status(valid ? 200 : 400).json({ valid, message: valid ? "Valid distribution" : "Invalid Family Pack distribution" });
});

app.post("/api/payments/create", (req, res) => {
  res.status(503).json({ error: "Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to the environment." });
});

app.post("/api/payments/verify", (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ verified: false, error: "Missing payment verification data" });
  }
  const expected = crypto.createHmac("sha256", secret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
  res.json({ verified: crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature)) });
});

app.use(express.static(path.join(__dirname, "dist")));
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "dist", "index.html")));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`CareNSafe running at http://localhost:${port}`));
