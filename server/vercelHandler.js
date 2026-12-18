import app, { connectDatabase } from "../server.js";

export default async function vercelHandler(req, res) {
  try {
    await connectDatabase();
    return app(req, res);
  } catch (error) {
    console.error("API initialization failed:", error.message);
    return res.status(503).json({ error: "API service is temporarily unavailable." });
  }
}
