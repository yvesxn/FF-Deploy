import express from "express";
import autenticar from "../middlewares/authMiddleware.js"
import { 
    listar,
    mostrarProduto,
    cadastrar,
    editar,
    excluir,
    recuperar
} from "../controllers/produtoController.js";
import {
    listarExcluidos,
    excluirDefinitivo
} from "../controllers/produtoController.js";

const router = express.Router();

router.get("/", listar);
// Lixeira: precisa vir antes de "/:id", senão "excluidos" seria lido como ID
router.get("/excluidos", autenticar, listarExcluidos);
router.get("/:id", mostrarProduto);
router.post("/", autenticar,cadastrar);
router.put("/:id", autenticar, editar);
router.delete("/:id", autenticar, excluir);
router.patch("/:id/recuperar", autenticar, recuperar);
router.delete("/:id/definitivo", autenticar, excluirDefinitivo);

export default router;