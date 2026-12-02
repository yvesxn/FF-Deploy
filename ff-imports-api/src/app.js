import express from "express";
import authRoutes from "./routes/authRoutes.js";
import produtoRoutes from "./routes/produtoRoutes.js";
import imagemProdutoRoutes from "./routes/imagemProdutoRoutes.js";
import catalogoRoutes from "./routes/catalogoRoutes.js";
import cors from "cors";
import path from "node:path";

const app = express();

app.use(cors({
    origin: [
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        process.env.FRONTEND_URL || "*"
    ]
}));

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