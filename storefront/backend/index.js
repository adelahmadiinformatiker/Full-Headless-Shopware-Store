// storefront\backend\index.js
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import morgan from "morgan";
import listEndpoints from "express-list-endpoints";
import authRoutes from "./routes/authRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import webhookRoutes from "./routes/webhookRoutes.js";
import productsRoutes from "./routes/productsRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import { errorHandler } from "./middlewares/error.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

app.use(
  cors({
    origin: CORS_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "sw-context-token", "sw-access-key"],
  })
);

// ✅ Preflight response
app.options(
  "*",
  cors({
    origin: CORS_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "sw-context-token", "sw-access-key"],
  })
);

// ───────────────────────── Middlewares
app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

// ───────────────────────── (Optional) Expose headers for access tokens in responses
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// ───────────────────────── Health
app.get("/ping", (_req, res) => {
  res.send("🟢 Storefront BFF is running.");
});

// ───────────────────────── Routes
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/checkout", cartRoutes);

// ───────────────────────── List all routes (debug)
app.get("/api/_routes", (req, res) => res.json(listEndpoints(app)));

// ───────────────────────── 404 JSON (prevent Unexpected '<')
app.use((req, res) => {
  res.status(404).json({ error: "Not Found", path: req.originalUrl });
});

// ───────────────────────── Error handler (latest middleware)
app.use(errorHandler);

// ───────────────────────── Start
app.listen(PORT, () => {
  console.log(`[BFF] listening on http://localhost:${PORT}`);
  console.log(`[BFF] CORS origin: ${CORS_ORIGIN}`);
});
