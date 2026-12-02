import express from "express";
import authRoutes from "./routes/authRoutes.js";
import produtoRoutes from "./routes/produtoRoutes.js";
import imagemProdutoRoutes from "./routes/imagemProdutoRoutes.js";
import catalogoRoutes from "./routes/catalogoRoutes.js";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";

const app = express();

// Garante que as pastas de upload existam no servidor (Render)
fs.mkdirSync(path.resolve("uploads", "produtos"), { recursive: true });

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        mensagem: "API FF Imports funcionando!"
    });
});

app.use(
    "/uploads",
    express.static(path.resolve("uploads"))
);

app.use("/api/auth", authRoutes);
app.use("/api", catalogoRoutes);
app.use("/api/produtos", produtoRoutes);
app.use("/api/produtos", imagemProdutoRoutes);

export default app;