import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import cors from "cors";

import searchRoutes from "./src/server/routes/searchRoutes";
import aiRoutes from "./src/server/routes/aiRoutes";
import emailRoutes from "./src/server/routes/emailRoutes";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  app.use(cors());
  app.use(express.json());

  app.use("/api", searchRoutes);
  app.use("/api", aiRoutes);
  app.use("/api", emailRoutes);

  // Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[MajoJustiAlert] API-First Server initialized at port ${PORT}`);
  });
}

startServer();
