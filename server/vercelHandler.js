import { handlePublicRead } from "./publicReadHandler.js";

export default async function vercelHandler(req, res) {
  try {
    const requestUrl = new URL(req.url, "http://localhost");
    const routePath = requestUrl.searchParams.get("path");
    if (routePath === null || !routePath) {
      return res.status(404).json({ error: "API endpoint not found." });
    }

    if (await handlePublicRead(req, res, routePath)) return;

    requestUrl.searchParams.delete("path");
    const encodedRoute = routePath.split("/").map(segment => encodeURIComponent(segment)).join("/");
    req.url = `/api/${encodedRoute}${requestUrl.search}`;
    const { default: app, connectDatabase } = await import("../server.js");
    await connectDatabase();
    return app(req, res);
  } catch (error) {
    console.error("API initialization failed:", error.message);
    return res.status(503).json({ error: "API service is temporarily unavailable." });
  }
}
