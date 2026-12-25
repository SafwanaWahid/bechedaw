
import express from "express";
import cors from "cors";
import { env } from "./config/env";
import publicRoutes from "./modules/public.routes";
import marketplaceRoutes from "./modules/marketplace.routes";
import adminRoutes from "./modules/admin.routes";
import aiRoutes from "./modules/ai.routes";
import { notFound, errorHandler } from "./middleware/errors";

const app = express();

app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "Bechedaw API is running",
  });
});

app.use("/api", publicRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api", marketplaceRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
